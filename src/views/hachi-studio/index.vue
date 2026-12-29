<script setup lang="ts">
import type { BatchOptions } from './utils/batch'
import { usePhotoPreview } from './composables/usePhotoPreview'
import { refDebounced, useMediaQuery } from '@vueuse/core'
import SiteBrand from '@/components/SiteBrand.vue'
import StudioStart from './components/StudioStart.vue'
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onMounted,
  onScopeDispose,
  reactive,
  ref,
  shallowRef,
  watch,
} from 'vue'
import { Icon } from '@iconify/vue'
import {
  useUserMedia,
  useObjectUrl,
  useEventListener,
  useDocumentVisibility,
  useElementSize,
  useLocalStorage,
  useTimeoutFn,
} from '@vueuse/core'
import { groups, looks } from './data/looks'
import { thumbnailPainter } from './utils/software'
import { demoScene, dispose, render, snapshot } from './utils/renderer'
import ImageSave from './components/ImageSave.vue'
import LayerEditor from './components/LayerEditor.vue'
import StickerPicker from './components/StickerPicker.vue'
import { decorate, newLayer, loadTextFont } from './utils/decorations'
import { useTextTransform } from './composables/useTextTransform'
import { usePhotoEffects } from './composables/usePhotoEffects'
import { defaultEffects, hasEffects } from './utils/effects'
import PhotoEffectsPanel from './components/PhotoEffectsPanel.vue'
import './assets/fonts.css'
import type { Layer, LayerKind, TextBounds } from './utils/decorations'
import { useMakeup } from './composables/useMakeup'
import { colorControls, NEUTRAL_COLOR } from './utils/color'
import type { ColorAdjustments } from './utils/color'
import { loadLut } from './utils/lut'
import type { LutTexture } from './utils/lut'
import { analyzeColor } from './utils/auto-color'
import { panFraming } from './utils/crop'
import type { Framing } from './utils/crop'
import { useBackground } from './composables/useBackground'
import { useMouseScroll } from './composables/useMouseScroll'

const BatchPhotos = defineAsyncComponent(() => import('./components/BatchPhotos.vue'))
const batchOpen = ref(false)
const compact = useMediaQuery('(max-width:899px), (max-height:550px)')
const CollageStudio = defineAsyncComponent(() => import('./components/CollageStudio.vue'))
const collageOpen = ref(false)
const collageVisited = ref(false)
function openCollage() {
  finishCrop()
  closeSheet()
  stop()
  clip.value?.pause()
  collageVisited.value = true
  collageOpen.value = true
}
function closeCollage() {
  collageOpen.value = false
  if (area.value === 'camera') switchArea('studio')
  void nextTick(draw)
}

const canvas = ref<HTMLCanvasElement>()
const video = ref<HTMLVideoElement>()
const clip = ref<HTMLVideoElement>()
const overlay = ref<HTMLCanvasElement>()
const effectsCanvas = ref<HTMLCanvasElement>()
const photoEffects = usePhotoEffects()
const effectSettings = ref(defaultEffects())
const effectApplied = ref(false)
const effectsEnabled = computed(
  () => area.value === 'studio' && mode.value === 'photo' && hasEffects(effectSettings.value),
)
const stage = ref<HTMLElement>()
const sheet = ref<HTMLElement>()
useMouseScroll(sheet)
const { width: stageWidth, height: stageHeight } = useElementSize(stage)
const frameStyle = computed(() => {
  const width = Math.min(stageWidth.value, stageHeight.value * ratio.value)
  return { width: `${width}px`, height: `${width / ratio.value}px` }
})
const textBounds = shallowRef<TextBounds[]>([])
const saver = ref<InstanceType<typeof ImageSave>>()
const picker = ref<HTMLInputElement>()
const selected = ref(looks[0]!)
const activeLut = shallowRef<LutTexture>()
const lutLoading = ref(false)
let lutVersion = 0
const autoPrevious = shallowRef<ColorAdjustments>()
const autoReport = ref('')
watch(
  () => selected.value.lut,
  async (path) => {
    const version = ++lutVersion
    activeLut.value = undefined
    lutLoading.value = !!path
    if (!path) return
    try {
      const lut = await loadLut(path)
      if (version === lutVersion && !disposed) activeLut.value = lut
    } catch {
      if (version === lutVersion) {
        error.value = 'Không tải được màu film. Hãy thử lại.'
        selected.value = looks[0]!
      }
    } finally {
      if (version === lutVersion) lutLoading.value = false
    }
  },
)
const group = ref('Tất cả')
const favoriteLooks = useLocalStorage<string[]>('hachitu-studio-favorites', [])
const recentLooks = useLocalStorage<string[]>('hachitu-studio-recent', [])
const starred = computed(() => favoriteLooks.value.includes(selected.value.id))
function toggleFavorite() {
  const id = selected.value.id
  favoriteLooks.value = starred.value
    ? favoriteLooks.value.filter((k) => k !== id)
    : [id, ...favoriteLooks.value]
  if (group.value === 'Yêu thích' && !favoriteLooks.value.length) group.value = 'Tất cả'
}
function pickLook(id: string) {
  selectLook(id)
  if (id !== 'original' && group.value !== 'Gần đây')
    recentLooks.value = [id, ...recentLooks.value.filter((k) => k !== id)].slice(0, 12)
}
const strength = ref(100)
const adjustments = reactive<ColorAdjustments>({ ...NEUTRAL_COLOR })
const recipeName = ref('')
interface ColorRecipe {
  id: string
  name: string
  lookId: string
  strength: number
  adjustments: ColorAdjustments
}
const recipes = useLocalStorage<ColorRecipe[]>('hachitu-studio-color-recipes', [])
function resetColor() {
  Object.assign(adjustments, NEUTRAL_COLOR)
}
function saveRecipe() {
  if (!recipeName.value.trim()) return
  recipes.value = [
    ...recipes.value.slice(-19),
    {
      id: crypto.randomUUID(),
      name: recipeName.value.trim().slice(0, 32),
      lookId: selected.value.id,
      strength: strength.value,
      adjustments: { ...adjustments },
    },
  ]
  recipeName.value = ''
  notice.value = 'Đã lưu công thức màu trên thiết bị.'
}
function applyRecipe(recipe: ColorRecipe) {
  selectLook(recipe.lookId)
  strength.value = recipe.strength
  Object.assign(adjustments, NEUTRAL_COLOR, recipe.adjustments)
}
function deleteRecipe(id: string) {
  recipes.value = recipes.value.filter((recipe) => recipe.id !== id)
}
const ratio = ref(3 / 4)
const grid = ref(false)
const pinned = ref(false)
const comparing = computed({
  get: (): boolean => pinned.value || holding.value,
  set: (v: boolean) => {
    pinned.value = v
  },
})
const cropEditing = ref(false)
const cropRatioKey = ref('original')
function setCropRatio(value: number, key: string) {
  ratio.value = value
  cropRatioKey.value = key
  cropPointers.clear()
  cropGesture = undefined
}
const cropBefore = shallowRef<{ ratio: number; framing: Framing }>()
const cropPointers = new Map<number, { x: number; y: number }>()
let cropGesture: { x: number; y: number; distance: number; framing: Framing } | undefined
function sourceAspect() {
  if (mode.value === 'video' && clip.value?.videoWidth)
    return clip.value.videoWidth / clip.value.videoHeight
  const source = still.value
  if (source)
    return source instanceof HTMLImageElement
      ? source.naturalWidth / source.naturalHeight
      : source.width / source.height
  return ratio.value
}
function startCropGesture() {
  const points = [...cropPointers.values()]
  if (!points[0]) {
    cropGesture = undefined
    return
  }
  cropGesture = {
    x: points[0].x,
    y: points[0].y,
    distance: points[1] ? Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y) : 0,
    framing: { ...framing },
  }
}
function finishCrop(cancel = false) {
  if (cancel && cropBefore.value) {
    ratio.value = cropBefore.value.ratio
    Object.assign(framing, cropBefore.value.framing)
  }
  cropEditing.value = false
  cropBefore.value = undefined
  cropPointers.clear()
  cropGesture = undefined
}
function beginCrop() {
  closeSheet()
  comparing.value = false
  clip.value?.pause()
  cropBefore.value = { ratio: ratio.value, framing: { ...framing } }
  cropRatioKey.value =
    ratio.value === sourceAspect()
      ? 'original'
      : ratio.value === 4 / 5
        ? '4:5'
        : ratio.value === 16 / 9
          ? '16:9'
          : ratio.value === 3 / 4
            ? '3:4'
            : ratio.value === 1
              ? '1:1'
              : ratio.value === 4 / 3
                ? '4:3'
                : ratio.value === 9 / 16
                  ? '9:16'
                  : 'custom'
  cropEditing.value = true
  void nextTick(() => stage.value?.focus({ preventScroll: true }))
}
function toggleOriginal() {
  comparing.value = !comparing.value
}
useEventListener(
  stage,
  'wheel',
  (event: WheelEvent) => {
    if (!cropEditing.value || event.ctrlKey || !event.deltaY) return
    event.preventDefault()
    framing.zoom = Math.min(3, Math.max(1, framing.zoom - Math.sign(event.deltaY) * 0.1))
  },
  { passive: false },
)
useEventListener(stage, 'pointerdown', (event: PointerEvent) => {
  if (!cropEditing.value || saving.value || recording.value || !stage.value) return
  if (event.target instanceof HTMLElement && event.target.closest('button,a,input')) return
  cropPointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  stage.value.setPointerCapture(event.pointerId)
  startCropGesture()
  event.preventDefault()
})
useEventListener(stage, 'pointermove', (event: PointerEvent) => {
  if (!cropEditing.value || !cropPointers.has(event.pointerId) || !cropGesture || !canvas.value)
    return
  cropPointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  const points = [...cropPointers.values()]
  if (points[1] && points[0] && cropGesture.distance > 0) {
    framing.zoom = Math.max(
      1,
      Math.min(
        3,
        (cropGesture.framing.zoom *
          Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y)) /
          cropGesture.distance,
      ),
    )
  } else {
    const frame = canvas.value.getBoundingClientRect()
    Object.assign(
      framing,
      panFraming(
        cropGesture.framing,
        event.clientX - cropGesture.x,
        event.clientY - cropGesture.y,
        frame.width,
        frame.height,
        sourceAspect(),
        ratio.value,
      ),
    )
  }
})
useEventListener(
  stage,
  ['pointerup', 'pointercancel', 'lostpointercapture'],
  (event: PointerEvent) => {
    cropPointers.delete(event.pointerId)
    startCropGesture()
  },
)
const facing = ref<'user' | 'environment'>('environment')
useEventListener(stage, 'keydown', (event: KeyboardEvent) => {
  if (!cropEditing.value || event.target !== stage.value || !canvas.value) return
  const moves: Record<string, [number, number]> = {
    ArrowLeft: [-10, 0],
    ArrowRight: [10, 0],
    ArrowUp: [0, -10],
    ArrowDown: [0, 10],
  }
  const move = moves[event.key]
  if (move) {
    event.preventDefault()
    const frame = canvas.value.getBoundingClientRect()
    Object.assign(
      framing,
      panFraming(framing, move[0], move[1], frame.width, frame.height, sourceAspect(), ratio.value),
    )
  }
})
const mode = ref<'demo' | 'camera' | 'photo' | 'video'>('demo')
const area = ref<'camera' | 'studio'>('studio')
watch([selected, mode, area], () => {
  comparing.value = false
})
const studioMode = ref<'demo' | 'photo' | 'video'>('demo')
const freshCapture = ref(false)
const cameraSettings = shallowRef({ look: looks[0]!, strength: 100, ratio: 3 / 4 })
const studioSettings = shallowRef({ look: looks[0]!, strength: 100, ratio: 3 / 4 })
type Tool =
  | 'adjust'
  | 'color'
  | 'crop'
  | 'text'
  | 'sticker'
  | 'makeup'
  | 'background'
  | 'erase'
  | 'blur'
  | 'tools'
  | 'effects'
  | 'sharpen'
const tool = ref<Tool | null>(null)
const tools = [
  ['color', 'Bộ lọc', 'palette'],
  ['adjust', 'Điều chỉnh', 'sliders-horizontal'],
  ['crop', 'Cắt', 'crop'],
  ['text', 'Chữ', 'type'],
  ['effects', 'Hiệu ứng', 'wand-sparkles'],
  ['makeup', 'Làm đẹp', 'sparkles'],
  ['tools', 'Thêm', 'ellipsis'],
] as const
const titles: Record<Tool, string> = {
  color: 'Bộ lọc',
  adjust: 'Điều chỉnh',
  crop: 'Cắt ảnh',
  text: 'Chữ',
  sticker: 'Sticker',
  effects: 'Hiệu ứng',
  sharpen: 'Làm nét ảnh',
  makeup: 'Làm đẹp',
  background: 'Xóa phông',
  erase: 'Xóa vật nhỏ',
  blur: 'Mờ hậu cảnh',
  tools: 'Công cụ khác',
}
const background = useBackground()
const blurEnabled = ref(false)
const blurStrength = ref(45)
const backgroundEffect = computed(() =>
  background.enabled.value && background.mask.value
    ? {
        mask: background.mask.value,
        color: blurEnabled.value ? null : background.color.value,
        blur: blurEnabled.value ? blurStrength.value : undefined,
      }
    : undefined,
)
const eraseMode = ref(false)
const eraseSize = ref(6)
const eraseMask = shallowRef<HTMLCanvasElement>()
const eraseHasMask = ref(false)
const eraseBusy = ref(false)
const eraseUndo = shallowRef<Array<HTMLCanvasElement | HTMLImageElement>>([])
let eraser: Worker | undefined
let eraseVersion = 0
const makeup = useMakeup()
const makeupEffect = computed(() =>
  makeup.face.value && makeup.settings.enabled
    ? { settings: makeup.settings, face: makeup.face.value }
    : undefined,
)
const makeupReady = computed(() => makeup.status.value === 'ready')
const framing = reactive({ zoom: 1, x: 0, y: 0 })
const layers = ref<Layer[]>([])
const activeId = ref(0)
let nextId = 0
const current = computed(() => layers.value.find((l) => l.id === activeId.value))
const hasLayers = computed(() => layers.value.some((l) => l.text.trim()))
const textEditable = computed(
  () =>
    area.value === 'studio' &&
    hasLayers.value &&
    !cropEditing.value &&
    !eraseMode.value &&
    !comparing.value &&
    !recording.value &&
    !batchOpen.value &&
    !collageOpen.value &&
    (!tool.value || tool.value === 'text' || tool.value === 'sticker'),
)
const textTransform = useTextTransform(
  overlay,
  textBounds,
  layers,
  activeId,
  computed(() => textEditable.value && !saving.value),
  editLayer,
)
function editLayer(layer: Layer) {
  activeId.value = layer.id
  tool.value = layer.kind === 'text' ? 'text' : 'sticker'
  textTransform.selected.value = true
  // Selecting an existing layer is for positioning and styling, not typing.
  document.getElementById('photo-text')?.blur()
}
function cleanDrafts() {
  if (layers.value.some((l) => !l.text.trim()))
    layers.value = layers.value.filter((l) => l.text.trim())
}
function addLayer(kind: LayerKind, text = '', icon = '') {
  cleanDrafts()
  const layer = newLayer(++nextId, kind, text, icon)
  const slots = [0.5, 0.68, 0.32, 0.82, 0.18]
  layer.y =
    slots.find((y) =>
      layers.value.every((l) => Math.abs(l.y - y) > 0.1 || Math.abs(l.x - 0.5) > 0.25),
    ) ?? 0.5
  layers.value.push(layer)
  editLayer(layer)
  if (kind === 'text' && !compact.value && navigator.maxTouchPoints === 0)
    void nextTick(() => document.getElementById('photo-text')?.focus({ preventScroll: true }))
}
function chooseSticker() {
  cleanDrafts()
  activeId.value = 0
  textTransform.selected.value = false
}
function removeLayer() {
  const index = layers.value.findIndex((l) => l.id === activeId.value)
  if (index < 0) return
  layers.value.splice(index, 1)
  activeId.value = 0
  textTransform.reset()
  if (tool.value === 'text') closeSheet()
}
function bringForward() {
  const layer = current.value
  if (layer) layers.value = [...layers.value.filter((l) => l !== layer), layer]
}
function returnToLayer() {
  const layer =
    current.value?.kind === 'text'
      ? current.value
      : [...layers.value].reverse().find((l) => l.kind === 'text')
  if (layer) editLayer(layer)
  else addLayer('text')
}
watch(
  () => [...new Set(layers.value.map((l) => l.font))].join(','),
  async (ids) => {
    if (!ids) return
    try {
      await Promise.all(ids.split(',').map(loadTextFont))
    } catch {
      notice.value = 'Chưa tải được phông. Hãy kiểm tra kết nối và chọn lại phông.'
    }
    if (!disposed) queueDraw(true)
  },
)
const keyboardHeight = ref<number>()
function fitKeyboard() {
  const viewport = window.visualViewport
  keyboardHeight.value =
    viewport && compact.value && viewport.scale === 1 && viewport.height < innerHeight - 90
      ? Math.round(viewport.height)
      : undefined
}
useEventListener(window.visualViewport, 'resize', fitKeyboard)
const recording = ref(false)
const clipPlaying = ref(false)
const clipTime = ref(0)
const clipDuration = ref(0)
const recordingProgress = computed(() =>
  Math.round((100 * clipTime.value) / Math.max(1, clipDuration.value)),
)
let recorder: MediaRecorder | undefined
let outputStream: MediaStream | undefined
let discardRecording = false
const composite = document.createElement('canvas')
const exportOverlay = document.createElement('canvas')
const busy = ref(false)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const still = shallowRef<HTMLCanvasElement | HTMLImageElement>()
watch(still, () => makeup.reset())
const demo = shallowRef<HTMLCanvasElement>()
const photoMirrored = ref(false)
const preserveAlpha = ref(false)
const thumbnails = ref<Record<string, string>>({})

const upload = shallowRef<Blob>()
const uploadUrl = useObjectUrl(upload)
const downloadBlob = shallowRef<Blob>()
const downloadUrl = useObjectUrl(downloadBlob)
const exportCanvas = document.createElement('canvas')
const filmStrip = ref<HTMLElement>()
const lookGroups = computed(() => [
  'Tất cả',
  ...(favoriteLooks.value.length ? ['Yêu thích'] : []),
  ...(recentLooks.value.length ? ['Gần đây'] : []),
  ...groups.filter((g) => g !== 'Tất cả'),
])
const visibleLooks = computed(() => {
  const ids =
    group.value === 'Gần đây'
      ? recentLooks.value
      : group.value === 'Yêu thích'
        ? favoriteLooks.value
        : null
  if (ids)
    return [
      looks[0]!,
      ...ids.flatMap((id) => looks.find((l) => l.id === id && id !== 'original') ?? []),
    ]
  return looks.filter((item) => group.value === 'Tất cả' || item.group === group.value)
})
const constraints = computed<MediaStreamConstraints>(() => ({
  audio: false,
  video: { facingMode: { ideal: facing.value }, width: { ideal: 1920 }, height: { ideal: 1440 } },
}))
const { start, stop, isSupported } = useUserMedia({ constraints, autoSwitch: false })
let disposed = false
const visibility = useDocumentVisibility()
const welcome = computed(() => area.value === 'studio' && mode.value === 'demo')
const locked = computed(
  () =>
    batchOpen.value ||
    busy.value ||
    saving.value ||
    recording.value ||
    eraseBusy.value ||
    eraseMode.value ||
    cropEditing.value,
)
const original = shallowRef<typeof still.value>()
const selectedGrade = ref<(typeof colorControls)[number]>(colorControls[0])
const focusEffect = computed(
  () =>
    tool.value === 'effects' &&
    [
      'miniature',
      'zoom',
      'mono',
      'comic',
      'pixel',
      'swirl',
      'bulge',
      'pinch',
      'magazine',
      'radialink',
    ].includes(effectSettings.value.effect),
)
const canPreview = computed(
  () => mode.value === 'photo' && area.value === 'studio' && !collageOpen.value && !locked.value,
)
let remainder = 0
const {
  holding,
  sliding,
  zoom,
  transform,
  reset: resetPreview,
  scaleBy,
} = usePhotoPreview(
  stage,
  canPreview,
  (x, y) => {
    if (focusEffect.value) {
      effectSettings.value.centerX = Math.round(x * 100)
      effectSettings.value.centerY = Math.round(y * 100)
    } else if (tool.value === 'text' && current.value && !current.value.text) {
      current.value.x = x
      current.value.y = y
    }
  },
  (delta) => {
    const { key, min, max, step } = selectedGrade.value
    const value = adjustments[key] + (max - min) * delta + remainder
    const next = Math.min(max, Math.max(min, Number((Math.round(value / step) * step).toFixed(2))))
    remainder = next === min || next === max ? 0 : value - next
    adjustments[key] = next
  },
  computed(() => compact.value && tool.value === 'adjust'),
)
useEventListener(stage, 'pointerdown', () => {
  remainder = 0
})
watch([ratio, stageWidth, stageHeight, cropEditing, area, mode], resetPreview)
watch(compact, () => {
  pinned.value = false
})
const compactPanel = computed(
  () =>
    compact.value &&
    mode.value === 'photo' &&
    area.value === 'studio' &&
    (tool.value === 'color' || tool.value === 'adjust'),
)
const dragging = ref(false)
function clearFeedback() {
  notice.value = ''
  error.value = ''
}

function leaveWorkspace(event: DragEvent) {
  if (
    event.relatedTarget instanceof Node &&
    (event.currentTarget as HTMLElement).contains(event.relatedTarget)
  )
    return
  dragging.value = false
}
function drop(event: DragEvent) {
  dragging.value = false
  const file = event.dataTransfer?.files[0]
  if (file) loadFile(file)
}
useEventListener(window, 'paste', (event: ClipboardEvent) => {
  if (
    collageOpen.value ||
    (event.target instanceof Element && event.target.closest('input,textarea,[contenteditable]'))
  )
    return
  const file = event.clipboardData?.files[0]
  if (file?.type.startsWith('image/')) {
    event.preventDefault()
    loadFile(file)
  }
})
async function camera() {
  if (locked.value) return
  switchArea('camera')
  await nextTick()
  await openCamera()
}
async function trySample() {
  error.value = ''
  try {
    const response = await fetch('/hachi-studio/coast.webp')
    if (!response.ok) throw Error()
    const file = new File([await response.blob()], 'coast.webp', { type: 'image/webp' })
    if (welcome.value) loadFile(file)
  } catch {
    error.value = 'Chưa tải được ảnh mẫu. Hãy thử lại.'
  }
}
const { start: hideNotice } = useTimeoutFn(
  () => {
    notice.value = ''
  },
  3500,
  { immediate: false },
)
watch(notice, (value) => {
  if (value && !eraseMode.value) hideNotice()
})
function readyToEdit() {
  original.value = still.value
  resetPreview()
  comparing.value = false
  grid.value = false
  group.value = 'Tất cả'
  if (filmStrip.value) filmStrip.value.scrollLeft = 0
  const categories = sheet.value?.querySelector('.collection-tabs')
  if (categories) categories.scrollLeft = 0
  tool.value = 'color'
  if (sheet.value) sheet.value.scrollTop = 0
  clearHistory()
}

// Use a lighter preview during continuous adjustments. The saved file always
// uses the full export path, even before the final preview is drawn.
const scrubbing = ref(false)
const rangePointer = ref<number>()
useEventListener(sheet, 'pointerdown', (event: PointerEvent) => {
  if (
    event.target instanceof HTMLInputElement &&
    event.target.type === 'range' &&
    event.isPrimary
  ) {
    rangePointer.value = event.pointerId
    lastControl = null
  }
})
useEventListener(window, ['pointerup', 'pointercancel'], (event: PointerEvent) => {
  if (event.pointerId === rangePointer.value) rangePointer.value = undefined
})
useEventListener(window, 'blur', () => {
  rangePointer.value = undefined
})
const { start: settle } = useTimeoutFn(
  () => {
    scrubbing.value = false
  },
  210,
  { immediate: false },
)
function quickPreview() {
  if (mode.value !== 'photo' || tool.value === 'text' || tool.value === 'sticker') return
  scrubbing.value = true
  settle()
}
useEventListener(sheet, 'input', (e: Event) => {
  if (e.target instanceof HTMLInputElement && e.target.type === 'range') quickPreview()
})
watch(
  [sliding, framing],
  () => {
    if (sliding.value || cropEditing.value) quickPreview()
  },
  { deep: true },
)
// Don't rebuild the canvas on the first event of a pinch.
const settledZoom = refDebounced(zoom, 180)
const detailedPreview = computed(() => !compact.value || settledZoom.value > 1)
const previewSize = computed(() => {
  if (mode.value !== 'photo') return 720
  if (scrubbing.value || sliding.value) return compact.value ? 448 : 800
  return detailedPreview.value || cropEditing.value || eraseMode.value ? 1280 : 960
})
function drawLayers() {
  if (!canvas.value || !overlay.value) return
  textBounds.value = decorate(
    overlay.value,
    canvas.value.width,
    canvas.value.height,
    comparing.value || area.value === 'camera' ? [] : layers.value,
  )
}
function draw() {
  const source =
    mode.value === 'camera'
      ? video.value
      : mode.value === 'video'
        ? clip.value
        : mode.value === 'photo'
          ? comparing.value
            ? original.value
            : still.value
          : demo.value
  if (!source || !canvas.value || welcome.value || collageOpen.value) return
  if (source instanceof HTMLVideoElement && source.readyState < 2) return
  // Keep the last preview visible while the next color table downloads.
  if (mode.value === 'photo' && lutLoading.value && !comparing.value) return
  try {
    render(
      canvas.value,
      source,
      selected.value,
      comparing.value ? 0 : strength.value / 100,
      ratio.value,
      previewSize.value,
      mode.value === 'camera' ? facing.value === 'user' : photoMirrored.value,
      area.value === 'camera' ? { zoom: 1, x: 0, y: 0 } : framing,
      area.value === 'studio' && mode.value === 'photo' && !comparing.value
        ? makeupEffect.value
        : undefined,
      area.value === 'studio' && !comparing.value ? adjustments : undefined,
      area.value === 'studio' && mode.value === 'photo' && !comparing.value
        ? backgroundEffect.value
        : undefined,
      comparing.value ? undefined : activeLut.value,
    )
    effectApplied.value = !!(
      effectsEnabled.value &&
      !comparing.value &&
      effectsCanvas.value &&
      photoEffects.apply(canvas.value, effectsCanvas.value, effectSettings.value)
    )
    drawLayers()
    if (overlay.value && eraseMode.value && eraseMask.value && !comparing.value) {
      const ctx = overlay.value.getContext('2d')!
      const cx =
        Math.min(1, ratio.value / (eraseMask.value.width / eraseMask.value.height)) / framing.zoom
      const cy =
        Math.min(1, eraseMask.value.width / eraseMask.value.height / ratio.value) / framing.zoom
      const left = 0.5 + ((photoMirrored.value ? -1 : 1) * framing.x * (1 - cx)) / 2 - cx / 2
      const top = 0.5 + (framing.y * (1 - cy)) / 2 - cy / 2
      ctx.save()
      ctx.globalAlpha = 0.6
      if (photoMirrored.value) {
        ctx.translate(overlay.value.width, 0)
        ctx.scale(-1, 1)
      }
      ctx.drawImage(
        eraseMask.value,
        left * eraseMask.value.width,
        top * eraseMask.value.height,
        cx * eraseMask.value.width,
        cy * eraseMask.value.height,
        0,
        0,
        overlay.value.width,
        overlay.value.height,
      )
      ctx.restore()
    }
    if (recording.value) {
      const ctx = composite.getContext('2d')
      ctx?.drawImage(canvas.value, 0, 0)
      if (overlay.value) ctx?.drawImage(overlay.value, 0, 0)
    }
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : 'Không thể hiển thị ảnh.'
  }
}

let lastFrame = 0
let scheduled = 0
let previewDirty = false
const live = computed(
  () =>
    mode.value === 'camera' || (mode.value === 'video' && (clipPlaying.value || recording.value)),
)
function queueDraw(layersOnly = false) {
  if (!layersOnly || eraseMode.value) previewDirty = true
  if (scheduled || disposed || visibility.value !== 'visible' || collageOpen.value) return
  scheduled = requestAnimationFrame((timestamp) => {
    scheduled = 0
    if (disposed || visibility.value !== 'visible' || collageOpen.value) return
    if (previewDirty || (live.value && timestamp - lastFrame >= (recording.value ? 40 : 65))) {
      previewDirty = false
      lastFrame = timestamp
      draw()
    } else if (!live.value) drawLayers()
    if (live.value) queueDraw(true)
  })
}
watch(layers, () => queueDraw(true), { deep: true })
watch([visibility, live, collageOpen], () => queueDraw())
watch(
  [
    selected,
    previewSize,
    strength,
    ratio,
    comparing,
    mode,
    still,
    framing,
    area,
    makeupEffect,
    adjustments,
    backgroundEffect,
    eraseMode,
    activeLut,
    lutLoading,
    effectSettings,
    photoEffects.ready,
    photoEffects.error,
  ],
  () => {
    queueDraw()
  },
  { flush: 'post', deep: true },
)

function resetEdits() {
  effectSettings.value = defaultEffects()
  effectApplied.value = false
  finishCrop()
  autoPrevious.value = undefined
  autoReport.value = ''
  blurEnabled.value = false
  blurStrength.value = 45
  background.reset()
  eraseVersion++
  eraser?.terminate()
  eraser = undefined
  eraseMode.value = false
  eraseBusy.value = false
  eraseMask.value = undefined
  eraseHasMask.value = false
  eraseUndo.value = []
  resetColor()
  makeup.reset()
  Object.assign(framing, { zoom: 1, x: 0, y: 0 })
  layers.value = []
  activeId.value = 0
  textTransform.reset()
}

let swipePoint: Touch | undefined
function beginSwipe(e: TouchEvent) {
  swipePoint = undefined
  if (
    !compact.value ||
    locked.value ||
    e.touches.length !== 1 ||
    !(e.target instanceof Element) ||
    e.target.closest('input,textarea,select,[role=slider]')
  )
    return
  const scroll = e.target.closest('.sheet-content')
  if ((scroll?.scrollTop ?? 0) > 1 || (sheet.value?.scrollTop ?? 0) > 1) return
  swipePoint = e.touches[0]
}
function finishSwipe(e: TouchEvent) {
  const start = swipePoint,
    end = e.changedTouches[0]
  swipePoint = undefined
  if (
    start &&
    end &&
    !locked.value &&
    end.clientY - start.clientY > 68 &&
    Math.abs(end.clientX - start.clientX) < 40
  )
    closeSheet()
}
function closeSheet() {
  cleanDrafts()
  textTransform.reset()
  tool.value = null
}
function switchArea(next: 'camera' | 'studio') {
  if (next === area.value || busy.value || saving.value || recording.value || eraseBusy.value)
    return
  finishErase()
  finishCrop()
  closeSheet()
  stop()
  clip.value?.pause()
  error.value = ''
  notice.value = ''
  const settings = { look: selected.value, strength: strength.value, ratio: ratio.value }
  if (area.value === 'studio') {
    studioSettings.value = settings
    if (mode.value !== 'camera') studioMode.value = mode.value
  } else cameraSettings.value = settings
  const target =
    next === 'studio' && freshCapture.value
      ? settings
      : next === 'studio'
        ? studioSettings.value
        : cameraSettings.value
  selected.value = target.look
  strength.value = target.strength
  ratio.value = target.ratio
  area.value = next
  mode.value = next === 'studio' ? (freshCapture.value ? 'photo' : studioMode.value) : 'demo'
  if (next === 'studio' && freshCapture.value) {
    studioMode.value = 'photo'
    freshCapture.value = false
  }
}
function openStudioImport() {
  switchArea('studio')
  chooseImage()
}
function openTool(next: Tool) {
  if (locked.value || (area.value === 'camera' && next !== 'color')) return
  error.value = ''
  if (tool.value === next) {
    closeSheet()
    return
  }
  comparing.value = false
  if (next === 'crop') {
    beginCrop()
    return
  }
  cleanDrafts()
  tool.value = next
  if (next === 'text') returnToLayer()
  if (next === 'sticker') chooseSticker()
  if (next === 'effects' || next === 'sharpen') void photoEffects.start()
  if (next === 'background') blurEnabled.value = false
  if (next === 'blur') {
    blurEnabled.value = true
    if (background.mask.value) background.enabled.value = true
  }
  if ((next === 'background' || next === 'blur') && still.value && !background.mask.value)
    void background.remove(still.value)
  if (next === 'makeup' && mode.value === 'photo' && still.value && makeup.status.value === 'idle')
    void makeup.detect(still.value)
}
function retryBackground() {
  if (still.value) void background.remove(still.value)
}
function clearErase() {
  eraseMask.value?.getContext('2d')?.clearRect(0, 0, eraseMask.value.width, eraseMask.value.height)
  eraseHasMask.value = false
  draw()
}
function beginErase() {
  if (!still.value || eraseBusy.value) return
  const source = still.value
  if (!eraseMask.value) {
    const m = document.createElement('canvas')
    m.width = source instanceof HTMLImageElement ? source.naturalWidth : source.width
    m.height = source instanceof HTMLImageElement ? source.naturalHeight : source.height
    eraseMask.value = m
  }
  closeSheet()
  eraseMode.value = true
  notice.value = 'Tô lên chi tiết cần xóa, rồi bấm Xóa vùng.'
}
function finishErase() {
  clearErase()
  eraseMode.value = false
  notice.value = ''
}
function undoErase() {
  const previous = eraseUndo.value[eraseUndo.value.length - 1]
  if (previous) {
    eraseUndo.value = eraseUndo.value.slice(0, -1)
    still.value = previous
    clearErase()
  }
}
function applyErase() {
  if (!still.value || !eraseMask.value || !eraseHasMask.value || eraseBusy.value) return
  const source = still.value,
    mask = eraseMask.value,
    request = ++eraseVersion
  const input = document.createElement('canvas')
  input.width = mask.width
  input.height = mask.height
  const ctx = input.getContext('2d')!
  ctx.drawImage(source, 0, 0, input.width, input.height)
  const pixels = ctx.getImageData(0, 0, input.width, input.height)
  const marked = mask.getContext('2d')!.getImageData(0, 0, mask.width, mask.height)
  eraser?.terminate()
  eraser = new Worker(new URL('./utils/inpaint.worker.ts', import.meta.url), { type: 'module' })
  eraseBusy.value = true
  error.value = ''
  notice.value = 'Đang xóa vùng đã tô…'
  eraser.onmessage = (event: MessageEvent<{ result?: Uint8ClampedArray; error?: string }>) => {
    if (request !== eraseVersion) return
    eraseBusy.value = false
    eraser?.terminate()
    eraser = undefined
    if (event.data.error) {
      error.value = event.data.error
      notice.value = ''
      return
    }
    if (!event.data.result) return
    ctx.putImageData(
      new ImageData(new Uint8ClampedArray(event.data.result), input.width, input.height),
      0,
      0,
    )
    eraseUndo.value = [...eraseUndo.value.slice(-1), source]
    still.value = snapshot(input)
    clearErase()
    notice.value = 'Đã xóa. Có thể Hoàn tác nếu chưa ưng ý.'
  }
  eraser.onerror = () => {
    eraseBusy.value = false
    eraser?.terminate()
    eraser = undefined
    error.value = 'Không xử lý được vùng này. Hãy thử vùng nhỏ hơn.'
  }
  eraser.postMessage(
    { image: pixels.data, mask: marked.data, width: input.width, height: input.height },
    [pixels.data.buffer, marked.data.buffer],
  )
}
let erasePoint: { x: number; y: number; id: number } | undefined
function paintErase(event: PointerEvent) {
  if (!eraseMask.value || !overlay.value) return
  const rect = overlay.value.getBoundingClientRect(),
    u = (event.clientX - rect.left) / rect.width,
    v = (event.clientY - rect.top) / rect.height
  const cx =
    Math.min(1, ratio.value / (eraseMask.value.width / eraseMask.value.height)) / framing.zoom
  const cy =
    Math.min(1, eraseMask.value.width / eraseMask.value.height / ratio.value) / framing.zoom
  let x = (u - 0.5) * cx + 0.5 + (framing.x * (1 - cx)) / 2
  if (photoMirrored.value) x = 1 - x
  const y = (v - 0.5) * cy + 0.5 + (framing.y * (1 - cy)) / 2
  const point = { x: x * eraseMask.value.width, y: y * eraseMask.value.height, id: event.pointerId }
  const ctx = eraseMask.value.getContext('2d')!
  ctx.strokeStyle = '#d9654f'
  ctx.fillStyle = '#d9654f'
  ctx.lineWidth = (eraseSize.value / 100) * cx * eraseMask.value.width
  ctx.lineCap = 'round'
  if (erasePoint) {
    ctx.beginPath()
    ctx.moveTo(erasePoint.x, erasePoint.y)
    ctx.lineTo(point.x, point.y)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(point.x, point.y, ctx.lineWidth / 2, 0, Math.PI * 2)
  ctx.fill()
  erasePoint = point
  eraseHasMask.value = true
  queueDraw()
}
function retryMakeup() {
  if (still.value && mode.value === 'photo') void makeup.detect(still.value)
}
watch(tool, async () => {
  await nextTick()
  if (sheet.value) sheet.value.scrollTop = 0
  if (compactPanel.value) {
    const active = sheet.value?.querySelector<HTMLElement>(
      '.grade-picker [aria-pressed=true],.film-look.active',
    )
    if (active?.parentElement)
      active.parentElement.scrollLeft =
        active.offsetLeft - active.parentElement.clientWidth / 2 + active.offsetWidth / 2
  }
})
function resetCrop() {
  if (cropEditing.value) setCropRatio(sourceAspect(), 'original')
  Object.assign(framing, { zoom: 1, x: 0, y: 0 })
}
function saveMedia() {
  if (lutLoading.value) return
  comparing.value = false
  if (mode.value === 'video') void saveVideo()
  else void savePhoto()
}
function autoColor() {
  if (!still.value || mode.value !== 'photo' || area.value !== 'studio') return
  const sample = document.createElement('canvas')
  try {
    render(
      sample,
      still.value,
      selected.value,
      strength.value / 100,
      ratio.value,
      256,
      photoMirrored.value,
      framing,
      makeupEffect.value,
      NEUTRAL_COLOR,
      backgroundEffect.value,
      activeLut.value,
    )
    const analysis = document.createElement('canvas')
    analysis.width = sample.width
    analysis.height = sample.height
    const ctx = analysis.getContext('2d')!
    ctx.drawImage(sample, 0, 0)
    const result = analyzeColor(ctx.getImageData(0, 0, analysis.width, analysis.height).data)
    autoPrevious.value = { ...adjustments }
    Object.assign(adjustments, result.adjustments)
    autoReport.value = 'Đã cân sáng, tương phản và màu nhẹ. Bạn vẫn có thể chỉnh tiếp.'
    if (compactPanel.value) notice.value = 'Đã cân màu tự động.'
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : 'Chưa phân tích được ảnh.'
  } finally {
    dispose(sample)
  }
}
function undoAuto() {
  if (autoPrevious.value) {
    Object.assign(adjustments, autoPrevious.value)
    autoPrevious.value = undefined
    autoReport.value = 'Đã hoàn tác cân màu tự động.'
    if (compactPanel.value) notice.value = autoReport.value
  }
}
useEventListener(overlay, 'pointerdown', (event: PointerEvent) => {
  if (cropEditing.value || comparing.value) return
  if (eraseMode.value && !eraseBusy.value && !tool.value && overlay.value) {
    overlay.value.setPointerCapture(event.pointerId)
    paintErase(event)
    event.preventDefault()
  }
})
useEventListener(overlay, 'pointermove', (event: PointerEvent) => {
  if (eraseMode.value && erasePoint?.id === event.pointerId && !eraseBusy.value) paintErase(event)
})
useEventListener(overlay, ['pointerup', 'pointercancel', 'lostpointercapture'], () => {
  erasePoint = undefined
})

async function toggleClip() {
  if (!clip.value || recording.value) return
  if (clip.value.paused) {
    try {
      await clip.value.play()
    } catch {
      error.value = 'Không phát được video này.'
    }
  } else clip.value.pause()
}

function stopRecording(discard = false) {
  discardRecording = discard
  if (recorder && recorder.state !== 'inactive') recorder.stop()
}

async function saveVideo() {
  const source = clip.value
  if (!source || !canvas.value || recording.value) return
  if (!Number.isFinite(source.duration) || source.duration <= 0 || source.duration > 60) {
    error.value = 'Hãy chọn clip hợp lệ tối đa 60 giây.'
    return
  }
  if (typeof MediaRecorder === 'undefined' || !composite.captureStream) {
    error.value =
      'Trình duyệt này chưa hỗ trợ xuất video. Bạn có thể xem thử màu hoặc dùng Chrome/Safari mới hơn.'
    return
  }
  const mimeType = ['video/mp4', 'video/webm;codecs=vp8', 'video/webm'].find((type) =>
    MediaRecorder.isTypeSupported(type),
  )
  if (!mimeType) {
    error.value = 'Thiết bị không có định dạng xuất video phù hợp.'
    return
  }
  error.value = ''
  notice.value = ''
  discardRecording = false
  comparing.value = false
  source.pause()
  source.currentTime = 0
  source.loop = false
  composite.width = canvas.value.width
  composite.height = canvas.value.height
  outputStream = composite.captureStream(24)
  const chunks: Blob[] = []
  try {
    recorder = new MediaRecorder(outputStream, { mimeType, videoBitsPerSecond: 4000000 })
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data)
    }
    recorder.onstop = async () => {
      recording.value = false
      source.pause()
      outputStream?.getTracks().forEach((track) => track.stop())
      if (discardRecording || disposed) return
      const blob = new Blob(chunks, { type: mimeType })
      if (!blob.size) {
        error.value = 'Không tạo được video. Hãy thử lại.'
        return
      }
      downloadBlob.value = blob
      await nextTick()
      if (!downloadUrl.value) return
      const link = document.createElement('a')
      link.href = downloadUrl.value
      link.download = `HACHI-${selected.value.id}-${Date.now()}.${mimeType.includes('mp4') ? 'mp4' : 'webm'}`
      link.click()
      notice.value = 'Đã xuất video màu không tiếng.'
    }
    recorder.onerror = () => {
      error.value = 'Xuất video thất bại. Hãy thử clip ngắn hơn.'
      stopRecording(true)
    }
    recording.value = true
    draw()
    recorder.start(500)
    await source.play()
  } catch {
    error.value = 'Không thể xuất video trên thiết bị này.'
    stopRecording(true)
    recording.value = false
    outputStream?.getTracks().forEach((track) => track.stop())
  }
}

useEventListener(clip, 'ended', () => {
  clipPlaying.value = false
  if (recording.value) stopRecording()
})
useEventListener(clip, 'play', () => {
  clipPlaying.value = true
})
useEventListener(clip, 'pause', () => {
  clipPlaying.value = false
})
useEventListener(clip, 'seeked', () => queueDraw())
useEventListener(clip, 'timeupdate', () => {
  clipTime.value = clip.value?.currentTime ?? 0
})
watch(visibility, (value) => {
  if (value !== 'visible' && recording.value) {
    stopRecording(true)
    notice.value = 'Đã hủy xuất khi bạn rời màn hình. Giữ trang mở khi xuất video nhé.'
  }
})

async function openCamera() {
  if (busy.value) return
  if (!isSupported.value || !window.isSecureContext) {
    error.value = 'Camera cần HTTPS và trình duyệt có hỗ trợ. Bạn vẫn có thể chọn ảnh từ máy.'
    return
  }
  busy.value = true
  error.value = ''
  notice.value = ''
  clip.value?.pause()
  stop()
  try {
    const media = await start()
    if (disposed) {
      stop()
      return
    }
    if (!media || !video.value) throw new Error('Không thể mở camera.')
    video.value.srcObject = media
    await video.value.play()
    mode.value = 'camera'
    closeSheet()
  } catch (reason) {
    stop()
    mode.value = 'demo'
    const name = reason instanceof Error ? reason.name : ''
    error.value =
      name === 'NotAllowedError'
        ? 'Chưa được cấp quyền camera. Cho phép camera trong cài đặt trình duyệt rồi thử lại.'
        : name === 'NotFoundError'
          ? 'Không tìm thấy camera. Hãy chọn ảnh từ máy để thử màu.'
          : 'Không mở được camera. Camera có thể đang được ứng dụng khác sử dụng.'
  } finally {
    busy.value = false
  }
}

async function switchCamera() {
  facing.value = facing.value === 'user' ? 'environment' : 'user'
  await openCamera()
}

function capture() {
  if (lutLoading.value) return
  preserveAlpha.value = false
  const source = video.value
  if (mode.value !== 'camera' || !source?.videoWidth || busy.value) return
  const raw = document.createElement('canvas')
  const scale = Math.min(1, 2560 / Math.max(source.videoWidth, source.videoHeight))
  raw.width = Math.round(source.videoWidth * scale)
  raw.height = Math.round(source.videoHeight * scale)
  raw.getContext('2d')?.drawImage(source, 0, 0, raw.width, raw.height)
  still.value = snapshot(raw)
  resetEdits()
  studioMode.value = 'photo'
  freshCapture.value = true
  photoMirrored.value = facing.value === 'user'
  mode.value = 'photo'
  switchArea('studio')
  readyToEdit()
}

function chooseImage() {
  picker.value?.click()
}
function importImage(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (file) loadFile(file)
}
function loadFile(file: File) {
  if (locked.value || collageOpen.value) return
  if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
    error.value = 'Hãy chọn một file ảnh hoặc video.'
    return
  }
  if (file.size > (file.type.startsWith('video/') ? 120 : 30) * 1024 * 1024) {
    error.value = 'Hãy chọn ảnh dưới 30 MB hoặc video dưới 120 MB.'
    return
  }
  switchArea('studio')
  upload.value = file
}
let importVersion = 0
watch(uploadUrl, async (url) => {
  if (!url) return
  const version = ++importVersion
  busy.value = true
  error.value = ''
  notice.value = ''
  if (upload.value?.type.startsWith('video/')) {
    const source = clip.value
    if (!source) {
      busy.value = false
      return
    }
    source.pause()
    source.src = url
    source.load()
    return
  }
  try {
    if (!upload.value) return
    const raw = await decodePhoto(upload.value)
    if (version !== importVersion) return
    stop()
    clip.value?.pause()
    resetEdits()
    selected.value = looks[0]!
    strength.value = 100
    still.value = snapshot(raw)
    ratio.value = raw.width / raw.height
    preserveAlpha.value = upload.value?.type === 'image/png'
    photoMirrored.value = false
    mode.value = 'photo'
    studioMode.value = 'photo'
    area.value = 'studio'
    readyToEdit()
  } catch {
    error.value = 'Không đọc được ảnh này. Hãy thử JPEG, PNG hoặc WebP.'
  } finally {
    if (version === importVersion) busy.value = false
  }
})

useEventListener(clip, 'loadeddata', () => {
  const source = clip.value
  if (!source) return
  busy.value = false
  if (!Number.isFinite(source.duration) || source.duration > 60 || source.duration <= 0) {
    mode.value = still.value ? 'photo' : 'demo'
    error.value = 'Bản này hỗ trợ clip tối đa 60 giây. Hãy chọn clip ngắn hơn.'
    return
  }
  stop()
  resetEdits()
  selected.value = looks[0]!
  strength.value = 100
  still.value = undefined
  photoMirrored.value = false
  clipDuration.value = source.duration
  clipTime.value = 0
  mode.value = 'video'
  studioMode.value = 'video'
  area.value = 'studio'
  closeSheet()
  ratio.value = source.videoWidth / source.videoHeight
  readyToEdit()
  draw()
})
useEventListener(clip, 'error', () => {
  busy.value = false
  if (mode.value === 'video') mode.value = still.value ? 'photo' : 'demo'
  error.value = 'Không đọc được video. Hãy thử MP4 hoặc WebM.'
})

async function decodePhoto(file: Blob) {
  if (file.size > 30 * 1024 * 1024) throw Error('Ảnh vượt 30 MB')
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const raw = document.createElement('canvas')
    const scale = Math.min(1, 2560 / Math.max(image.naturalWidth, image.naturalHeight))
    raw.width = Math.max(1, Math.round(image.naturalWidth * scale))
    raw.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const ctx = raw.getContext('2d')
    if (!ctx) throw Error()
    ctx.drawImage(image, 0, 0, raw.width, raw.height)
    return raw
  } catch {
    throw Error('Không đọc được ảnh')
  } finally {
    URL.revokeObjectURL(url)
  }
}
async function encodePhoto(file?: File, options?: BatchOptions) {
  const master = !file
  const source = file ? await decodePhoto(file) : still.value
  if (!source || disposed) throw Error('Không có ảnh')
  const crop = master || options?.crop
  const size = Math.min(
    2560,
    source instanceof HTMLImageElement
      ? Math.max(source.naturalWidth, source.naturalHeight)
      : Math.max(source.width, source.height),
  )
  render(
    exportCanvas,
    source,
    selected.value,
    strength.value / 100,
    crop ? ratio.value : source.width / source.height,
    size,
    master && photoMirrored.value,
    crop ? framing : undefined,
    master ? makeupEffect.value : undefined,
    area.value === 'studio' ? adjustments : undefined,
    master ? backgroundEffect.value : undefined,
    activeLut.value,
  )

  const output = document.createElement('canvas')
  output.width = exportCanvas.width
  output.height = exportCanvas.height
  const ctx = output.getContext('2d')
  if (!ctx) throw new Error('Không đủ bộ nhớ để xuất ảnh. Hãy thử ảnh nhỏ hơn.')
  if (effectsEnabled.value && (master || options?.effects)) {
    if (
      !(await photoEffects.start()) ||
      !photoEffects.apply(exportCanvas, output, effectSettings.value)
    )
      throw new Error('Chưa áp dụng được hiệu ứng. Hãy thử lại hoặc tắt hiệu ứng rồi lưu ảnh.')
  } else ctx.drawImage(exportCanvas, 0, 0)
  if ((master || options?.text) && hasLayers.value) {
    await Promise.all([...new Set(layers.value.map((l) => l.font))].map(loadTextFont))
    await document.fonts.ready
    decorate(exportOverlay, output.width, output.height, layers.value)
    ctx.drawImage(exportOverlay, 0, 0)
  }
  const transparent = file
    ? file.type === 'image/png' || file.type === 'image/webp'
    : area.value === 'studio' &&
      (backgroundEffect.value
        ? backgroundEffect.value.blur !== undefined
          ? preserveAlpha.value
          : backgroundEffect.value.color === null
        : preserveAlpha.value)
  const blob = await new Promise<Blob | null>((resolve) =>
    output.toBlob(resolve, transparent ? 'image/png' : 'image/jpeg', 0.95),
  )
  if (!blob) throw new Error('Không thể tạo ảnh.')
  return blob
}

async function savePhoto() {
  if (!still.value || mode.value !== 'photo' || saving.value) return
  const selection = textTransform.selected.value
  saving.value = true
  error.value = ''
  try {
    const blob = await encodePhoto()
    if (!saver.value || disposed) return
    notice.value = ''
    await saver.value.save(
      blob,
      `HACHI-${selected.value.id}-${Date.now()}.${blob.type === 'image/png' ? 'png' : 'jpg'}`,
    )
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : 'Không thể lưu ảnh.'
  } finally {
    saving.value = false
    textTransform.selected.value = selection
  }
}

// Store only edit parameters. Full-resolution pixels and masks stay outside the timeline.
const edits = computed(() =>
  JSON.stringify({
    look: selected.value.id,
    strength: strength.value,
    adjustments,
    framing,
    ratio: ratio.value,
    layers: layers.value.filter((l) => l.text.trim()),
    effects: effectSettings.value,
    makeup: makeup.settings,
    background: background.enabled.value,
    color: background.color.value,
    blur: blurEnabled.value,
    blurStrength: blurStrength.value,
  }),
)
const history = ref<string[]>([])
const cursor = ref(-1)
let lastChange = 0
let lastControl: Element | null = null
watch(textTransform.moving, (moving) => {
  if (moving) lastControl = null
  else if (current.value && (tool.value === 'text' || tool.value === 'sticker'))
    tool.value = current.value.kind === 'text' ? 'text' : 'sticker'
})
function clearHistory() {
  history.value = [edits.value]
  cursor.value = 0
  lastControl = null
}
watch(
  [
    () =>
      textTransform.moving.value || sliding.value || rangePointer.value !== undefined
        ? null
        : edits.value,
    cropEditing,
  ],
  ([state]) => {
    if (
      area.value !== 'studio' ||
      welcome.value ||
      !state ||
      cropEditing.value ||
      history.value[cursor.value] === state
    )
      return
    comparing.value = false
    const active = document.activeElement
    const now = performance.now()
    const merge =
      active?.matches('input,textarea') &&
      active === lastControl &&
      now - lastChange < 550 &&
      cursor.value > 0
    history.value.splice(cursor.value + (merge ? 0 : 1))
    history.value.push(state)
    if (history.value.length > 40) history.value.shift()
    cursor.value = history.value.length - 1
    lastControl = active
    lastChange = now
  },
)
function travel(direction: 1 | -1) {
  const saved = history.value[cursor.value + direction]
  if (!saved || locked.value) return
  cursor.value += direction
  lastControl = null
  const state = JSON.parse(saved)
  selectLook(state.look)
  strength.value = state.strength
  Object.assign(adjustments, state.adjustments)
  Object.assign(framing, state.framing)
  ratio.value = state.ratio
  layers.value = state.layers
  const restored = current.value ?? layers.value[layers.value.length - 1]
  activeId.value = restored?.id ?? 0
  textTransform.reset()
  if (tool.value === 'text' || tool.value === 'sticker') {
    tool.value = restored ? (restored.kind === 'text' ? 'text' : 'sticker') : null
  }
  effectSettings.value = state.effects
  Object.assign(makeup.settings, state.makeup)
  background.enabled.value = state.background
  background.color.value = state.color
  blurEnabled.value = state.blur
  blurStrength.value = state.blurStrength
  comparing.value = false
  autoReport.value = ''
  autoPrevious.value = undefined
}

useEventListener(sheet, 'click', (event: MouseEvent) => {
  if (!compactPanel.value || !(event.target instanceof Element)) return
  const button = event.target.closest('button')
  const strip = button?.parentElement
  if (!button || !strip?.matches('.film-strip, .collection-tabs, .grade-picker')) return
  const delta = button.getBoundingClientRect().left - strip.getBoundingClientRect().left
  if (delta < 4 || delta + button.offsetWidth > strip.clientWidth - 4)
    strip.scrollLeft += delta - (strip.clientWidth - button.offsetWidth) / 2
})

function selectLook(id: string) {
  if (selected.value.id !== id && compact.value && tool.value === 'color') quickPreview()
  selected.value = looks.find((item) => item.id === id) ?? looks[0]!
}
useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  if (collageOpen.value || batchOpen.value) return
  const typing =
    event.target instanceof Element &&
    event.target.closest('input:not([type=range]),textarea,[contenteditable]')
  if (
    !typing &&
    !locked.value &&
    textTransform.selected.value &&
    (event.key === 'Delete' || event.key === 'Backspace')
  ) {
    event.preventDefault()
    removeLayer()
    return
  }
  if ((event.ctrlKey || event.metaKey) && !typing && !locked.value) {
    const key = event.key.toLowerCase()
    if (key === 'o') {
      event.preventDefault()
      openStudioImport()
      return
    }
    if (!welcome.value && area.value === 'studio') {
      if (key === 's') {
        event.preventDefault()
        saveMedia()
        return
      }
      if (key === 'z') {
        event.preventDefault()
        travel(event.shiftKey ? 1 : -1)
        return
      }
    }
  }
  if (event.key === 'Escape' && !tool.value && area.value === 'camera') {
    switchArea('studio')
    return
  }
  if (tool.value && event.key === 'Escape') {
    event.preventDefault()
    closeSheet()
    return
  }
  if (cropEditing.value && event.key === 'Escape') {
    event.preventDefault()
    finishCrop(true)
    return
  }
  if (
    event.key !== ' ' ||
    event.repeat ||
    (event.target instanceof HTMLElement && event.target.closest('button, input, a, select'))
  )
    return
  if (mode.value === 'camera') {
    event.preventDefault()
    capture()
  }
})

onMounted(() => {
  demo.value = demoScene()
  queueDraw()
})
// Only render nearby thumbnails, at most one per frame.
watch([still, mode], () => {
  thumbnails.value = {}
})
watch(
  [tool, group, still, demo, mode, filmStrip],
  (_, __, cleanup) => {
    const strip = filmStrip.value
    const source = mode.value === 'photo' ? still.value : demo.value
    if (!strip || tool.value !== 'color' || !source) return
    let paint: ReturnType<typeof thumbnailPainter> | undefined
    const queue = new Set<string>()
    let stopped = false
    let pending = false
    let frame = 0
    function schedule() {
      if (stopped || pending || !queue.size) return
      pending = true
      frame = requestAnimationFrame(async () => {
        if (scrubbing.value || rangePointer.value !== undefined) {
          pending = false
          schedule()
          return
        }
        const id = queue.values().next().value
        const look = looks.find((item) => item.id === id)
        if (id) queue.delete(id)
        try {
          if (!source || !look || thumbnails.value[look.id]) return
          const lut = look.lut ? await loadLut(look.lut) : undefined
          if (stopped) return
          paint ??= thumbnailPainter(source, compact.value ? 112 : 144)
          thumbnails.value[look.id] = paint(look, lut)
        } catch {
          if (!stopped) error.value = 'Chưa tải được ảnh xem trước. Bạn vẫn có thể chọn bộ lọc.'
        } finally {
          pending = false
          schedule()
        }
      })
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.look
          if (!id || thumbnails.value[id]) continue
          if (entry.isIntersecting) queue.add(id)
          else queue.delete(id)
        }
        schedule()
      },
      { root: strip, rootMargin: '0px 88px' },
    )
    for (const item of strip.children) observer.observe(item)
    cleanup(() => {
      stopped = true
      observer.disconnect()
      cancelAnimationFrame(frame)
    })
  },
  { flush: 'post' },
)
onScopeDispose(() => {
  eraseVersion++
  eraser?.terminate()
  disposed = true
  cancelAnimationFrame(scheduled)
  importVersion++
  stop()
  stopRecording(true)
  outputStream?.getTracks().forEach((track) => track.stop())
  clip.value?.pause()
  if (canvas.value) dispose(canvas.value)
  dispose(exportCanvas)
})
</script>

<template>
  <div class="studio-app font-body">
    <ImageSave ref="saver" @notice="notice = $event" />
    <BatchPhotos
      v-if="batchOpen"
      :render-photo="encodePhoto"
      :has-text="hasLayers"
      :has-effect="effectsEnabled"
      :has-crop="ratio !== sourceAspect() || framing.zoom !== 1"
      :look="selected.id === 'original' ? 'Gốc' : selected.name"
      @close="batchOpen = false"
    />
    <CollageStudio v-if="collageVisited" v-show="collageOpen" @close="closeCollage" />
    <div
      v-show="!collageOpen"
      class="workspace"
      :style="
        keyboardHeight
          ? {
              height: keyboardHeight + 'px',
              '--keyboard-panel': Math.round(keyboardHeight * 0.46) + 'px',
            }
          : undefined
      "
      :data-keyboard="!!keyboardHeight"
      :class="{
        editing: !!tool,
        'compact-panel': compactPanel,
        landing: welcome,
        shooting: area === 'camera',
        framing: cropEditing || eraseMode,
      }"
      @dragover.prevent="
        dragging = !locked && $event.dataTransfer?.types.includes('Files') === true
      "
      @dragleave="leaveWorkspace"
      @drop.prevent="drop"
    >
      <header class="app-top">
        <SiteBrand arcade icon-only />
        <h2 class="app-brand">{{ area === 'camera' ? 'Camera' : 'Chỉnh sửa ảnh' }}</h2>
        <template v-if="!welcome && area === 'studio'">
          <button
            title="Mở ảnh hoặc video khác (Ctrl+O)"
            aria-label="Mở ảnh khác"
            :disabled="locked"
            @click="chooseImage"
          >
            <Icon icon="lucide:image-plus" width="20" /><span>Đổi ảnh</span>
          </button>
          <button aria-label="Chụp ảnh" title="Chụp ảnh" :disabled="locked" @click="camera">
            <Icon icon="lucide:camera" width="20" />
          </button>
          <button
            class="desktop-extra"
            aria-label="Ghép ảnh"
            :disabled="locked"
            @click="openCollage"
          >
            <Icon icon="lucide:panels-top-left" width="20" />Ghép ảnh
          </button>
          <button
            class="desktop-extra batch-open"
            v-if="mode === 'photo' && !compact"
            :disabled="locked || lutLoading"
            @click="batchOpen = true"
          >
            <Icon icon="lucide:layers" width="19" />Áp dụng nhiều ảnh
          </button>
          <button
            class="top-save"
            :disabled="locked || lutLoading"
            @click="saveMedia"
            v-if="!recording"
          >
            <Icon
              :icon="saving ? 'lucide:loader-circle' : 'lucide:download'"
              :class="{ 'animate-spin': saving }"
              width="18"
            />{{ saving ? 'Đang lưu' : 'Lưu' }}
          </button>
          <button v-else class="top-save" @click="stopRecording(true)">
            Hủy {{ recordingProgress }}%
          </button>
        </template>
        <template v-else-if="area === 'camera'">
          <button :aria-pressed="grid" aria-label="Lưới bố cục" @click="grid = !grid">
            <Icon icon="lucide:grid-3x3" width="19" />
          </button>
          <button :disabled="busy" @click="switchArea('studio')">
            <Icon icon="lucide:x" width="18" />Đóng
          </button>
        </template>
      </header>

      <main
        ref="stage"
        class="camera-stage"
        @contextmenu="canPreview && $event.preventDefault()"
        :data-preview="canPreview"
        :data-zoomed="zoom > 1"
        :tabindex="cropEditing ? 0 : -1"
        :aria-label="cropEditing ? 'Kéo trong hoặc ngoài ảnh để crop.' : 'Khung hiển thị ảnh'"
        :class="{
          'crop-active': cropEditing,
          'transparent-bg':
            area === 'studio' &&
            backgroundEffect?.color === null &&
            backgroundEffect.blur === undefined,
        }"
      >
        <div
          v-show="!welcome"
          class="media-frame"
          :class="{ 'is-cropping': cropEditing }"
          :style="{ ...frameStyle, transform }"
        >
          <canvas ref="canvas" class="photo-canvas" aria-label="Ảnh xem trước với màu đã chọn" />
          <canvas
            ref="effectsCanvas"
            v-show="effectApplied && !comparing"
            class="effects-canvas"
            aria-label="Ảnh xem trước với hiệu ứng và làm nét"
          />
          <canvas
            ref="overlay"
            class="text-overlay"
            :class="{
              draggable: textEditable || eraseMode,
            }"
            aria-label="Chữ và sticker trên ảnh, kéo để thay đổi vị trí"
          />
          <template v-if="textEditable && textTransform.moving.value">
            <i v-if="current?.x === 0.5" class="snap-mark vertical" /><i
              v-if="current?.y === 0.5"
              class="snap-mark horizontal"
            />
          </template>
          <div
            v-if="textEditable && textTransform.selected.value && textTransform.box.value"
            class="text-selection"
            :style="textTransform.selectionStyle.value"
          >
            <button
              class="text-resize-handle"
              aria-label="Kéo để đổi cỡ và xoay"
              @pointerdown.stop="textTransform.startResize"
              @keydown.up.prevent="textTransform.resizeBy(1.1)"
              @keydown.down.prevent="textTransform.resizeBy(1 / 1.1)"
              @keydown.right.prevent="textTransform.resizeBy(1.1)"
              @keydown.left.prevent="textTransform.resizeBy(1 / 1.1)"
            >
              <Icon icon="lucide:move-diagonal-2" class="size-4" />
            </button>
            <button
              class="remove-layer"
              aria-label="Xóa lớp đang chọn"
              @pointerdown.stop
              @click.stop="removeLayer"
            >
              <Icon icon="lucide:x" width="16" />
            </button>
          </div>
          <video ref="video" muted playsinline class="hidden-video" aria-hidden="true" />
          <video
            ref="clip"
            muted
            playsinline
            preload="metadata"
            class="hidden-video"
            aria-hidden="true"
          />
          <span
            v-if="focusEffect && !comparing"
            class="effect-center"
            :style="{
              left: (effectSettings.effect === 'miniature' ? 50 : effectSettings.centerX) + '%',
              top: effectSettings.centerY + '%',
            }"
          />
          <div v-if="grid || cropEditing" class="composition-grid" aria-hidden="true">
            <i /><i /><i /><i />
          </div>
        </div>
        <button
          v-if="mode === 'video'"
          class="video-play"
          :disabled="recording"
          :aria-label="clipPlaying ? 'Tạm dừng video' : 'Phát video'"
          @click="toggleClip"
        >
          <Icon :icon="clipPlaying ? 'lucide:pause' : 'lucide:play'" class="size-5" />{{
            Math.floor(clipTime)
          }}
          / {{ Math.ceil(clipDuration) }}s
        </button>
        <div
          v-if="busy || lutLoading"
          class="loading-mask"
          :class="{ 'loading-color': lutLoading && !busy && mode === 'photo' }"
          role="status"
        >
          <Icon icon="lucide:loader-circle" class="size-7 animate-spin" />{{
            lutLoading ? 'Đang tải màu film…' : 'Đang chuẩn bị…'
          }}
        </div>
        <div v-if="holding" class="original-tag">Ảnh gốc</div>
        <StudioStart
          v-if="welcome"
          :busy="busy"
          @camera="camera"
          @sample="trySample"
          @choose="chooseImage"
          @collage="openCollage"
        />
        <button v-else-if="mode === 'demo' && !busy" class="retry" @click="openCamera">
          Thử mở camera lại
        </button>
      </main>
      <div v-if="!welcome && area === 'studio'" class="preview-actions">
        <button
          title="Hoàn tác (Ctrl+Z)"
          aria-label="Hoàn tác"
          :disabled="locked || cursor <= 0"
          @click="travel(-1)"
        >
          <Icon icon="lucide:undo-2" width="18" />
        </button>
        <button
          title="Làm lại (Ctrl+Shift+Z)"
          aria-label="Làm lại"
          :disabled="locked || cursor >= history.length - 1"
          @click="travel(1)"
        >
          <Icon icon="lucide:undo-2" width="18" style="transform: scaleX(-1)" />
        </button>
        <span v-if="compact && mode === 'photo'">{{
          holding
            ? 'Ảnh gốc'
            : focusEffect
              ? 'Chạm ảnh để đặt tâm'
              : tool === 'adjust' && zoom === 1
                ? 'Vuốt ngang để chỉnh'
                : zoom > 1
                  ? 'Kéo để di chuyển'
                  : 'Giữ ảnh để xem gốc'
        }}</span>
        <span v-else>{{
          comparing
            ? 'Ảnh gốc'
            : mode === 'video'
              ? 'Video'
              : selected.id === 'original'
                ? 'Gốc'
                : selected.name
        }}</span>
        <template v-if="canPreview">
          <button v-if="!compact" aria-label="Thu nhỏ" :disabled="zoom <= 1" @click="scaleBy(0.8)">
            <Icon icon="lucide:zoom-out" width="18" />
          </button>
          <button
            v-if="zoom > 1 || !compact"
            aria-label="Vừa khung"
            title="Vừa khung"
            @click="resetPreview"
          >
            {{ Math.round(zoom * 100) }}% <Icon v-if="zoom > 1" icon="lucide:shrink" width="15" />
          </button>
          <button
            v-if="!compact"
            aria-label="Phóng to"
            :disabled="zoom >= 5"
            @click="scaleBy(1.25)"
          >
            <Icon icon="lucide:zoom-in" width="18" />
          </button>
        </template>
        <button
          aria-label="Lưới bố cục"
          title="Lưới bố cục"
          :aria-pressed="grid"
          @click="grid = !grid"
        >
          <Icon icon="lucide:grid-3x3" width="17" />
        </button>
        <button
          :disabled="locked"
          class="compare-shortcut"
          v-if="!compact || mode === 'video'"
          :aria-pressed="comparing"
          @click="toggleOriginal"
        >
          <Icon icon="lucide:split-square-horizontal" width="18" />{{
            comparing ? 'Ảnh chỉnh' : 'Ảnh gốc'
          }}
        </button>
        <button v-if="compactPanel && !keyboardHeight" class="finish-panel" @click="closeSheet">
          Xong <Icon icon="lucide:check" width="15" />
        </button>
      </div>
      <div v-if="dragging" class="drop-zone" @dragleave="dragging = false">
        Thả để mở ảnh hoặc video
      </div>
      <div
        v-if="error || notice"
        class="app-feedback"
        :class="{ error }"
        :role="error ? 'alert' : 'status'"
      >
        {{ error || notice }}
        <button aria-label="Đóng thông báo" @click="clearFeedback">
          <Icon icon="lucide:x" width="18" />
        </button>
      </div>
      <footer v-if="!welcome" class="camera-dock" :class="{ special: cropEditing || eraseMode }">
        <div v-if="area === 'camera'" class="camera-color-bar">
          <button :disabled="busy || saving" @click="openTool('color')">
            <Icon icon="lucide:palette" class="size-5" /><span>{{ selected.name }}</span
            ><Icon icon="lucide:chevron-up" class="size-4" /></button
          ><span>{{ looks.length }} màu</span>
        </div>
        <nav
          v-else-if="!eraseMode && !cropEditing"
          class="tool-shortcuts"
          aria-label="Công cụ chỉnh sửa"
        >
          <button
            v-for="[key, label, icon] in tools"
            :key="key"
            :class="'tool-' + key"
            :aria-pressed="
              tool === key ||
              (key === 'tools' &&
                ['sticker', 'sharpen', 'blur', 'background', 'erase'].includes(tool || ''))
            "
            :disabled="locked || (mode !== 'photo' && (key === 'makeup' || key === 'effects'))"
            @click="openTool(key)"
          >
            <Icon :icon="'lucide:' + icon" width="21" /><span>{{ label }}</span>
          </button>
        </nav>
        <div v-if="area === 'camera'" class="shutter-row">
          <button
            class="dock-button"
            :disabled="busy || recording || saving"
            aria-label="Mở ảnh trong Studio"
            @click="openStudioImport"
          >
            <Icon icon="lucide:image-plus" class="size-6" />
          </button>
          <button
            class="shutter"
            :disabled="busy"
            :aria-label="mode === 'camera' ? 'Chụp ảnh' : 'Mở camera'"
            @click="mode === 'camera' ? capture() : openCamera()"
          >
            <span />
          </button>
          <button
            class="dock-button"
            :disabled="busy || mode !== 'camera'"
            aria-label="Đổi camera trước sau"
            @click="switchCamera"
          >
            <Icon icon="lucide:switch-camera" width="24" />
          </button>
        </div>
        <div v-if="eraseMode" class="erase-dock">
          <label class="slider-label" for="erase-brush"
            >Cỡ cọ<span>{{ eraseSize }}%</span></label
          ><input
            id="erase-brush"
            v-model.number="eraseSize"
            type="range"
            min="2"
            max="15"
            :disabled="eraseBusy"
          />
          <div>
            <button :disabled="eraseBusy || !eraseHasMask" @click="clearErase">Xóa nét tô</button
            ><button :disabled="eraseBusy || !eraseUndo.length" @click="undoErase">
              <Icon icon="lucide:undo-2" class="size-4" />Hoàn tác</button
            ><button :disabled="eraseBusy || !eraseHasMask" class="erase-apply" @click="applyErase">
              {{ eraseBusy ? 'Đang xử lý…' : 'Xóa vùng' }}</button
            ><button :disabled="eraseBusy" @click="finishErase">Xong</button>
          </div>
        </div>
        <div v-if="cropEditing" class="crop-dock">
          <div class="crop-dock-top">
            <strong>Chỉnh khung ảnh</strong
            ><button @click="resetCrop">
              <Icon icon="lucide:rotate-ccw" class="size-4" />Đặt lại
            </button>
          </div>
          <div class="ratio-choices">
            <button
              :aria-pressed="cropRatioKey === 'original'"
              :class="{ active: cropRatioKey === 'original' }"
              @click="setCropRatio(sourceAspect(), 'original')"
            >
              Gốc</button
            ><button
              v-for="option in [
                { label: '4:5', value: 4 / 5 },
                { label: '3:4', value: 3 / 4 },
                { label: '16:9', value: 16 / 9 },
                { label: '1:1', value: 1 },
                { label: '4:3', value: 4 / 3 },
                { label: '9:16', value: 9 / 16 },
              ]"
              :key="option.label"
              :aria-pressed="cropRatioKey === option.label"
              :class="{ active: cropRatioKey === option.label }"
              @click="setCropRatio(option.value, option.label)"
            >
              {{ option.label }}
            </button>
          </div>
          <label class="slider-label" for="crop-zoom"
            >Phóng to<span>{{ framing.zoom.toFixed(1) }}×</span></label
          ><input
            id="crop-zoom"
            v-model.number="framing.zoom"
            type="range"
            min="1"
            max="3"
            step=".05"
          />
          <div class="crop-dock-actions">
            <button @click="finishCrop(true)">Hủy</button
            ><button class="crop-confirm" @click="finishCrop()">
              <Icon icon="lucide:check" class="size-4" />Xong
            </button>
          </div>
        </div>
        <p v-if="cropEditing || mode === 'video'" class="dock-hint">
          {{
            cropEditing
              ? 'Kéo để căn ảnh. Cuộn chuột hoặc chụm hai ngón để thu phóng.'
              : 'Video tối đa 60 giây · Xuất không tiếng'
          }}
        </p>
      </footer>
      <aside
        v-show="tool"
        :inert="saving || recording || busy"
        ref="sheet"
        @touchstart.passive="beginSwipe"
        @touchend.passive="finishSwipe"
        @touchcancel="swipePoint = undefined"
        class="editor-sheet"
        :data-panel="tool"
        :aria-label="tool ? titles[tool] : undefined"
      >
        <div v-if="!compactPanel || keyboardHeight" class="sheet-top">
          <button
            v-if="
              ['crop', 'sticker', 'background', 'erase', 'blur', 'sharpen'].includes(tool || '')
            "
            class="tools-back"
            aria-label="Về Công cụ"
            @click="openTool('tools')"
          >
            <Icon icon="lucide:arrow-left" class="size-4" />
          </button>
          <h2 id="sheet-title">{{ tool ? titles[tool] : '' }}</h2>
          <button class="done-button" @click="closeSheet">
            Xong <Icon icon="lucide:check" class="size-4" />
          </button>
        </div>
        <div class="sheet-content" :data-tool="tool">
          <PhotoEffectsPanel
            v-if="tool === 'effects' || tool === 'sharpen'"
            v-model="effectSettings"
            :sharpen-only="tool === 'sharpen'"
            :loading="photoEffects.loading.value"
            :error="photoEffects.error.value"
            @retry="photoEffects.retry"
          />
          <template v-if="tool === 'tools'"
            ><div class="studio-tools-grid">
              <button class="collage-tool" :disabled="locked" @click="openCollage">
                <Icon icon="lucide:panels-top-left" class="size-6" /><strong>Ghép ảnh</strong
                ><span>Mở trình ghép nhiều ảnh</span>
              </button>
              <button class="extra-mobile" :disabled="mode !== 'photo'" @click="openTool('makeup')">
                <Icon icon="lucide:sparkles" class="size-6" /><strong>Làm đẹp</strong
                ><span>Chỉnh da, môi và má</span>
              </button>
              <button aria-label="Sticker" @click="openTool('sticker')">
                <Icon icon="lucide:sticker" class="size-6" /><strong>Sticker</strong
                ><span>Giờ, địa điểm, thời tiết và emoji</span>
              </button>
              <button :disabled="mode !== 'photo'" @click="openTool('sharpen')">
                <Icon icon="lucide:focus" class="size-6" /><strong>Làm nét ảnh</strong
                ><span>Tăng chi tiết và giảm nhiễu</span>
              </button>
              <button :disabled="mode !== 'photo'" @click="openTool('blur')">
                <Icon icon="lucide:focus" class="size-6" /><strong>Mờ hậu cảnh</strong
                ><span>Giữ người nét, làm mờ nền</span></button
              ><button :disabled="mode !== 'photo'" @click="openTool('background')">
                <Icon icon="lucide:scissors" class="size-6" /><strong>Xóa phông</strong
                ><span>Nền trong suốt hoặc màu trơn</span></button
              ><button :disabled="mode !== 'photo'" @click="openTool('erase')">
                <Icon icon="lucide:eraser" class="size-6" /><strong>Xóa vật</strong
                ><span>Tô và xóa các chi tiết nhỏ</span>
              </button>
            </div>
            <p class="makeup-note">Tách nền và xóa vật chỉ áp dụng cho ảnh.</p></template
          >
          <template v-if="tool === 'blur'"
            ><div v-if="background.loading.value" class="makeup-loading" role="status">
              <Icon icon="lucide:loader-circle" class="size-6 animate-spin" /><strong
                >Đang tìm chủ thể…</strong
              ><span>Lần đầu cần tải model. Ảnh được xử lý trên thiết bị.</span>
            </div>
            <div v-else-if="!background.mask.value" class="makeup-loading" role="status">
              <Icon icon="lucide:scan-face" class="size-7" /><span>{{
                background.message.value
              }}</span
              ><button class="done-button" @click="retryBackground">Thử lại</button>
            </div>
            <template v-else
              ><p class="blur-intro">Một chút chiều sâu cho ảnh chân dung.</p>
              <div class="blur-presets">
                <button
                  v-for="item in [
                    { name: 'Nhẹ', value: 20 },
                    { name: 'Chân dung', value: 45 },
                    { name: 'Đậm', value: 80 },
                  ]"
                  :key="item.value"
                  :aria-pressed="blurStrength === item.value"
                  @click="blurStrength = item.value"
                >
                  {{ item.name }}
                </button>
              </div>
              <label class="slider-label" for="background-blur"
                >Độ mờ<span>{{ blurStrength }}%</span></label
              ><input
                id="background-blur"
                v-model.number="blurStrength"
                type="range"
                min="0"
                max="100"
                :disabled="!background.enabled.value"
              /><button
                class="done-button"
                @click="background.enabled.value = !background.enabled.value"
              >
                {{ background.enabled.value ? 'Tắt mờ hậu cảnh' : 'Bật mờ hậu cảnh' }}
              </button>
              <p class="makeup-note">
                Hiệu ứng chân dung giữ người rõ nét. Tóc và vật che khuất có thể chưa hoàn hảo; bấm
                Ảnh gốc để so sánh.
              </p></template
            ></template
          >
          <template v-if="tool === 'background'">
            <div v-if="background.loading.value" class="makeup-loading" role="status">
              <Icon icon="lucide:loader-circle" class="size-6 animate-spin" /><strong
                >Đang tách người khỏi nền…</strong
              ><span>Lần đầu cần tải model. Ảnh được xử lý trên thiết bị.</span>
            </div>
            <template v-else
              ><p class="makeup-note">
                {{
                  background.message.value ||
                  'Tách người khỏi nền. Phù hợp ảnh chân dung và ảnh toàn thân.'
                }}
              </p>
              <button v-if="!background.mask.value" class="done-button" @click="retryBackground">
                Thử lại</button
              ><template v-else
                ><div class="background-options">
                  <button
                    :aria-pressed="background.color.value === null"
                    @click="background.color.value = null"
                  >
                    Trong suốt (PNG)</button
                  ><button
                    v-for="item in [
                      { color: '#fffaf4', name: 'Nền kem' },
                      { color: '#2f241f', name: 'Nền tối' },
                      { color: '#d9654f', name: 'Nền coral' },
                    ]"
                    :key="item.color"
                    :aria-pressed="background.color.value === item.color"
                    @click="background.color.value = item.color"
                  >
                    {{ item.name }}
                  </button>
                </div>
                <label class="background-picker"
                  >Màu nền tùy ý<input
                    type="color"
                    :value="background.color.value || '#fffaf4'"
                    @input="
                      background.color.value = ($event.target as HTMLInputElement).value
                    " /></label
                ><button
                  class="done-button"
                  @click="background.enabled.value = !background.enabled.value"
                >
                  {{ background.enabled.value ? 'Khôi phục phông gốc' : 'Áp dụng xóa phông' }}
                </button>
                <p class="makeup-note">
                  Nền trong suốt lưu bằng PNG. Tóc, vật che khuất và ánh sáng yếu có thể cần tinh
                  chỉnh thêm.
                </p></template
              ></template
            >
          </template>
          <template v-if="tool === 'erase'"
            ><div class="makeup-loading">
              <Icon icon="lucide:eraser" class="size-7" /><strong>Tô chi tiết muốn xóa</strong
              ><span
                >Tốt nhất với vết nhỏ, dây hoặc vật nhỏ trên nền đơn giản. Vùng lớn và nền nhiều họa
                tiết có thể bị nhòe.</span
              ><button class="done-button" @click="beginErase">
                Bắt đầu tô<Icon icon="lucide:arrow-right" class="size-4" />
              </button></div
          ></template>
          <template v-if="tool === 'makeup'">
            <div v-if="makeup.status.value === 'loading'" class="makeup-loading" role="status">
              <Icon icon="lucide:loader-circle" class="size-6 animate-spin" /><strong
                >Đang chuẩn bị Makeup…</strong
              ><span>Lần đầu cần tải bộ nhận diện. Ảnh vẫn ở trên thiết bị của bạn.</span>
            </div>
            <div v-else-if="!makeupReady" class="makeup-loading" role="status">
              <Icon icon="lucide:scan-face" class="size-7" /><strong>{{
                makeup.status.value === 'no-face' ? 'Chưa thấy khuôn mặt' : 'Chưa tải được Makeup'
              }}</strong
              ><span>{{ makeup.message.value }}</span
              ><button class="done-button" @click="retryMakeup">Thử lại</button>
            </div>
            <template v-else>
              <div class="makeup-actions">
                <span><Icon icon="lucide:scan-face" class="size-4" />1 khuôn mặt</span
                ><button
                  :aria-pressed="makeup.settings.enabled"
                  @click="makeup.settings.enabled = !makeup.settings.enabled"
                >
                  {{ makeup.settings.enabled ? 'Đang bật' : 'Đã tắt' }}
                </button>
              </div>
              <div class="makeup-presets">
                <button @click="makeup.natural">
                  Tự nhiên <Icon icon="lucide:sparkles" class="size-4" /></button
                ><button @click="makeup.resetLevels">Đặt lại</button>
              </div>
              <fieldset :disabled="!makeup.settings.enabled" class="makeup-sliders">
                <label class="slider-label" for="beauty-smooth"
                  >Mịn da <span>{{ makeup.settings.smooth }}%</span></label
                ><input
                  id="beauty-smooth"
                  v-model.number="makeup.settings.smooth"
                  type="range"
                  min="0"
                  max="100"
                />
                <label class="slider-label" for="beauty-bright"
                  >Sáng da <span>{{ makeup.settings.brighten }}%</span></label
                ><input
                  id="beauty-bright"
                  v-model.number="makeup.settings.brighten"
                  type="range"
                  min="0"
                  max="100"
                />
                <label class="slider-label" for="beauty-slim"
                  >Thon mặt <span>{{ makeup.settings.slim }}%</span></label
                ><input
                  id="beauty-slim"
                  v-model.number="makeup.settings.slim"
                  type="range"
                  min="0"
                  max="100"
                />
                <label class="slider-label" for="beauty-lips"
                  >Son môi <span>{{ makeup.settings.lipstick }}%</span></label
                ><input
                  id="beauty-lips"
                  v-model.number="makeup.settings.lipstick"
                  type="range"
                  min="0"
                  max="100"
                />
                <div class="makeup-colors" aria-label="Màu son">
                  <button
                    v-for="item in [
                      { hex: '#b6414a', name: 'Đỏ hồng' },
                      { hex: '#cf746b', name: 'Cam đào' },
                      { hex: '#954954', name: 'Hồng đất' },
                      { hex: '#a8323e', name: 'Đỏ trầm' },
                    ]"
                    :key="item.hex"
                    :style="{ background: item.hex }"
                    :aria-label="item.name"
                    :aria-pressed="makeup.settings.lipColor === item.hex"
                    @click="makeup.settings.lipColor = item.hex"
                  />
                </div>
                <label class="slider-label" for="beauty-blush"
                  >Má hồng <span>{{ makeup.settings.blush }}%</span></label
                ><input
                  id="beauty-blush"
                  v-model.number="makeup.settings.blush"
                  type="range"
                  min="0"
                  max="100"
                />
                <div class="makeup-colors" aria-label="Màu má hồng">
                  <button
                    v-for="item in [
                      { hex: '#d87b78', name: 'Hồng dịu' },
                      { hex: '#e49a78', name: 'Đào ấm' },
                      { hex: '#b96773', name: 'Hồng rose' },
                    ]"
                    :key="item.hex"
                    :style="{ background: item.hex }"
                    :aria-label="item.name"
                    :aria-pressed="makeup.settings.blushColor === item.hex"
                    @click="makeup.settings.blushColor = item.hex"
                  />
                </div>
              </fieldset>
              <p class="makeup-note">Giữ ảnh để so sánh trước và sau khi chỉnh.</p>
            </template>
          </template>
          <template v-if="tool === 'adjust'">
            <div v-if="area === 'studio' && !compactPanel" class="auto-color-row">
              <button v-if="mode === 'photo'" :disabled="busy || lutLoading" @click="autoColor">
                <Icon icon="lucide:wand-sparkles" class="size-4" />Cân màu tự động</button
              ><button v-if="autoPrevious" @click="undoAuto">Hoàn tác Auto</button>
            </div>
            <p
              v-if="!compactPanel && autoReport && area === 'studio'"
              class="auto-color-note"
              role="status"
            >
              {{ autoReport }}
            </p>
            <div class="custom-grade">
              <div class="grade-picker" v-if="compact">
                <button
                  v-if="compactPanel"
                  class="auto-grade"
                  :disabled="busy || lutLoading"
                  :aria-label="autoPrevious ? 'Hoàn tác Auto' : 'Cân màu tự động'"
                  @click="autoPrevious ? undoAuto() : autoColor()"
                >
                  <Icon
                    :icon="autoPrevious ? 'lucide:undo-2' : 'lucide:wand-sparkles'"
                    width="16"
                  />
                  {{ autoPrevious ? 'Hoàn tác' : 'Tự động' }}
                </button>
                <button
                  v-for="item in colorControls"
                  :key="item.key"
                  :class="{ changed: adjustments[item.key] !== 0 }"
                  :aria-pressed="selectedGrade.key === item.key"
                  @click="selectedGrade = item"
                >
                  {{ item.label }}
                </button>
              </div>
              <div
                class="grade-control"
                v-for="control in compact ? [selectedGrade] : colorControls"
                :key="control.key"
              >
                <label class="slider-label" :for="'grade-' + control.key"
                  >{{ control.label }}<span>{{ adjustments[control.key] }}</span></label
                ><input
                  :id="'grade-' + control.key"
                  v-model.number="adjustments[control.key]"
                  type="range"
                  :min="control.min"
                  :max="control.max"
                  :step="control.step"
                />
                <button
                  v-if="compactPanel"
                  class="reset-grade"
                  :aria-label="'Đặt lại ' + control.label"
                  :disabled="!adjustments[control.key]"
                  @click="adjustments[control.key] = 0"
                >
                  <Icon icon="lucide:rotate-ccw" width="17" />
                </button>
              </div>
              <button class="done-button" @click="resetColor">
                {{ compactPanel ? 'Đặt lại tất cả' : 'Đặt lại tùy chỉnh' }}
              </button>
              <details>
                <summary>Lưu công thức màu</summary>
                <form class="recipe-form" @submit.prevent="saveRecipe">
                  <input
                    v-model="recipeName"
                    maxlength="32"
                    aria-label="Tên công thức màu"
                    placeholder="Đặt tên màu của bạn…"
                  /><button :disabled="!recipeName.trim()">Lưu màu</button>
                </form>
                <p>Công thức được lưu trên thiết bị này.</p>
              </details>
            </div></template
          >
          <template v-if="tool === 'color'">
            <div
              v-if="area === 'studio' && recipes.length"
              class="saved-recipes"
              aria-label="Công thức màu đã lưu"
            >
              <div v-for="recipe in recipes" :key="recipe.id">
                <button @click="applyRecipe(recipe)">{{ recipe.name }}</button
                ><button
                  :aria-label="'Xóa công thức ' + recipe.name"
                  @click="deleteRecipe(recipe.id)"
                >
                  <Icon icon="lucide:x" class="size-3" />
                </button>
              </div>
            </div>
            <div class="collection-tabs" aria-label="Nhóm màu">
              <button
                v-for="item in lookGroups"
                :key="item"
                :aria-pressed="group === item"
                :class="{ active: group === item }"
                @click="group = item"
              >
                {{ item }}
              </button>
            </div>
            <div
              :key="group === 'Yêu thích' ? favoriteLooks.join(',') : group"
              ref="filmStrip"
              class="film-strip"
              aria-label="Thư viện màu"
            >
              <button
                v-for="look in visibleLooks"
                :key="look.id"
                v-memo="[selected.id === look.id, thumbnails[look.id]]"
                :data-look="look.id"
                class="film-look"
                :title="look.note"
                :aria-pressed="selected.id === look.id"
                :class="{ active: selected.id === look.id }"
                @click="pickLook(look.id)"
              >
                <div>
                  <img
                    v-if="thumbnails[look.id]"
                    :src="thumbnails[look.id]"
                    alt=""
                    loading="lazy"
                  /><i v-else class="look-placeholder" aria-hidden="true" /><span
                    v-if="selected.id === look.id"
                    ><Icon icon="lucide:check" class="size-3"
                  /></span>
                </div>
                <span>{{ look.id === 'original' ? 'Gốc' : look.name }}</span>
              </button>
            </div>
            <div class="strength-control" v-if="selected.id !== 'original'">
              <button
                class="star-look"
                :aria-pressed="starred"
                :aria-label="starred ? 'Bỏ yêu thích bộ lọc' : 'Yêu thích bộ lọc'"
                @click="toggleFavorite"
              >
                {{ starred ? '★' : '☆' }}
              </button>
              <label class="slider-label strength-label" for="color-strength"
                >Độ mạnh <span>{{ strength }}%</span></label
              ><input
                id="color-strength"
                v-model.number="strength"
                type="range"
                min="0"
                max="100"
              />
            </div>

            <details
              class="lut-credits"
              :class="{ 'credits-original': selected.id === 'original' }"
            >
              <summary>Nguồn màu film</summary>
              <p>
                12 LUT từ RawTherapee Film Simulation: Pat David, Pavlov Dmitry, Michael Ezra. Phân
                phối qua
                <a
                  href="https://github.com/cedeber/hald-clut"
                  target="_blank"
                  rel="noopener noreferrer"
                  >cedeber/hald-clut</a
                >. CC BY-SA 4.0. HACHITU chuyển đổi bảng màu về lưới 32 để tối ưu điện thoại; giữ
                giấy phép cho dữ liệu phái sinh. Tên film chỉ mô tả kiểu mô phỏng, không phải màu do
                hãng cung cấp.
              </p>
              <a
                href="/hachi-studio/luts/SOURCE-LICENSE.txt"
                target="_blank"
                rel="noopener noreferrer"
                >Giấy phép và ghi nguồn đầy đủ</a
              >
            </details>
          </template>

          <template v-if="tool === 'text' || tool === 'sticker'">
            <LayerEditor
              v-if="current"
              :key="current.id"
              :model-value="current"
              :layers="layers"
              @remove="removeLayer"
              @front="bringForward"
              @select="editLayer"
              @add="tool === 'text' ? addLayer('text') : chooseSticker()"
            />
            <StickerPicker v-else-if="tool === 'sticker'" @add="addLayer" />
          </template>
        </div>
      </aside>
      <input
        ref="picker"
        type="file"
        accept="image/*,video/*"
        class="hidden"
        @change="importImage"
      />
    </div>
  </div>
</template>

<style scoped>
.crop-dock-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
  margin: 0 0 8px;
}
.crop-dock-top button {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  color: var(--color-accent-coral);
  font-size: 12px;
}
.crop-dock .ratio-choices {
  gap: 5px;
  margin-bottom: 8px;
}
.crop-dock-actions {
  display: flex;
  gap: 10px;
  margin-top: 8px;
}
.crop-dock-actions button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex: 1;
  min-height: 44px;
  border: 1px solid var(--color-border-default);
  font-size: 12px;
}
.crop-dock-actions .crop-confirm {
  background: var(--color-accent-coral);
  color: var(--color-bg-surface);
  border-color: var(--color-accent-coral);
}
.camera-stage.crop-active {
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  cursor: grab;
  outline: none;
}
.camera-stage.crop-active:active {
  cursor: grabbing;
}
.media-frame.is-cropping::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 2px solid var(--color-accent-coral);
  pointer-events: none;
}
.compare-shortcut {
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  touch-action: manipulation;
}
.compare-shortcut[aria-pressed='true'] {
  color: var(--color-accent-coral);
}
.auto-color-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 4px 0 14px;
}
.auto-color-row button {
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 42px;
  padding: 10px 12px;
  font-size: 12px;
  border: 1px solid var(--color-border-default);
  color: var(--color-accent-coral);
  background: var(--color-bg-elevated);
}
.auto-color-row button + button {
  background: transparent;
}
.auto-color-note {
  font-size: 12px;
  line-height: 1.6;
  color: var(--color-text-secondary);
  margin-bottom: 12px;
}
.lut-credits {
  font-size: 12px;
  line-height: 1.7;
  color: var(--color-text-dim);
  margin-top: 16px;
  border-top: 1px solid var(--color-border-default);
  padding-top: 12px;
}
.lut-credits summary {
  cursor: pointer;
  min-height: 36px;
}
.lut-credits a {
  color: var(--color-accent-sky);
  text-decoration: underline;
}
.studio-tools-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin: 8px 0 16px;
}
.studio-tools-grid button {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  padding: 18px 14px;
  text-align: left;
  min-height: 125px;
  border: 1px solid var(--color-border-default);
  background: var(--color-bg-deep);
}
.studio-tools-grid svg {
  color: var(--color-accent-coral);
}
.studio-tools-grid strong {
  font-size: 12px;
}
.studio-tools-grid span {
  font-size: 12px;
  color: var(--color-text-secondary);
  line-height: 1.5;
}
.tools-back {
  display: grid;
  place-items: center;
  min-width: 36px;
  height: 40px;
  color: var(--color-text-secondary);
}
.blur-intro {
  font-family: var(--font-display);
  font-size: 18px;
  line-height: 1.4;
  margin: 8px 0 20px;
}
.blur-presets {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}
.blur-presets button {
  flex: 1;
  border: 1px solid var(--color-border-default);
  min-height: 44px;
  font-size: 12px;
  padding: 8px;
}
.blur-presets button[aria-pressed='true'] {
  background: var(--color-bg-elevated);
  color: var(--color-accent-coral);
  border-color: var(--color-accent-coral);
}
.camera-stage.transparent-bg {
  background-color: var(--color-bg-surface);
  background-image: conic-gradient(
    var(--color-border-default) 25%,
    transparent 0 50%,
    var(--color-border-default) 0 75%,
    transparent 0
  );
  background-size: 20px 20px;
}
.background-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin: 20px 0;
}
.background-options button {
  border: 1px solid var(--color-border-default);
  padding: 12px 8px;
  min-height: 44px;
  font-size: 12px;
}
.background-options button[aria-pressed='true'] {
  color: var(--color-accent-coral);
  border-color: var(--color-accent-coral);
  background: var(--color-bg-elevated);
}
.background-picker {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  min-height: 44px;
}
.background-picker input {
  width: 48px;
  height: 32px;
}
.erase-dock > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.erase-dock button {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 44px;
  padding: 8px 6px;
  font-size: 12px;
}
.erase-dock .erase-apply {
  color: var(--color-bg-surface);
  background: var(--color-accent-coral);
}
.custom-grade {
  border-top: 1px solid var(--color-border-default);
  padding-top: 12px;
  margin-top: 12px;
}
.custom-grade p {
  font-size: 12px;
  line-height: 1.6;
  color: var(--color-text-dim);
  margin-top: 10px;
}
.recipe-form {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}
.recipe-form input {
  min-width: 0;
  flex: 1;
  border: 1px solid var(--color-border-default);
  background: var(--color-bg-deep);
  padding: 10px;
  font-size: 16px;
}
.recipe-form button {
  padding: 10px 12px;
  background: var(--color-accent-coral);
  color: var(--color-bg-surface);
  font-size: 12px;
}
.saved-recipes {
  display: flex;
  gap: 8px;
  overflow: auto;
  margin-bottom: 12px;
}
.saved-recipes > div {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  border: 1px solid var(--color-border-default);
  background: var(--color-bg-elevated);
}
.saved-recipes button {
  min-height: 38px;
  padding: 8px;
  font-size: 12px;
}
.makeup-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 28px 12px;
  text-align: center;
  color: var(--color-text-secondary);
}
.makeup-loading strong {
  font-size: 13px;
}
.makeup-loading span {
  font-size: 12px;
  line-height: 1.7;
  max-width: 300px;
}
.makeup-actions,
.makeup-presets {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 8px 0 12px;
  font-size: 12px;
}
.makeup-actions > span,
.makeup-presets > button:first-child {
  display: flex;
  align-items: center;
  gap: 6px;
}
.makeup-actions button,
.makeup-presets button {
  min-height: 40px;
  padding: 8px 12px;
  border: 1px solid var(--color-border-default);
  color: var(--color-accent-coral);
}
.makeup-presets > button:first-child {
  background: var(--color-bg-elevated);
}
.makeup-sliders {
  border: 0;
  padding: 0;
}
.makeup-sliders:disabled {
  opacity: 0.4;
}
.makeup-colors {
  display: flex;
  gap: 12px;
  padding: 8px 3px 12px;
}
.makeup-colors button {
  width: 32px;
  height: 32px;
  border: 2px solid var(--color-bg-surface);
  border-radius: 50%;
}
.makeup-colors button[aria-pressed='true'] {
  outline: 2px solid var(--color-accent-coral);
  outline-offset: 2px;
}
.makeup-note {
  font-size: 12px;
  line-height: 1.7;
  color: var(--color-text-dim);
  margin: 12px 0 0;
}
.camera-stage {
  flex: 1;
  min-height: 0;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg-deep);
  overflow: hidden;
}
.camera-color-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 10px;
  font-size: 12px;
  color: var(--color-text-dim);
}
.camera-color-bar button {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  font-size: 12px;
  color: var(--color-text-primary);
}
.media-frame {
  position: relative;
  flex-shrink: 0;
  overflow: hidden;
}
.photo-canvas,
.text-overlay {
  display: block;
  width: 100%;
  height: 100%;
}
.effects-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.tool-shortcuts {
  overflow-x: auto;
  scrollbar-width: thin;
}
.text-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.text-overlay.draggable {
  pointer-events: auto;
  touch-action: none;
  cursor: grab;
}
.text-overlay.draggable:active {
  cursor: grabbing;
}
.snap-mark {
  position: absolute;
  pointer-events: none;
  z-index: 4;
  background: #ffe675;
  box-shadow: 0 0 2px #30313b;
}
.snap-mark.vertical {
  top: 0;
  left: 50%;
  height: 100%;
  width: 1px;
}
.snap-mark.horizontal {
  top: 50%;
  left: 0;
  height: 1px;
  width: 100%;
}
.look-placeholder {
  display: block;
  width: 100%;
  height: 100%;
  background: linear-gradient(130deg, #ddd5ec, #f3f0fb 50%, #e1d7f3);
  border-radius: inherit;
}
.workspace .strength-control {
  position: relative;
  padding-left: 46px;
}
.workspace .strength-control .star-look {
  position: absolute;
  left: 1px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 25px;
  line-height: 1;
  background: #f1ebff;
  color: #603bb0;
  width: 40px;
  height: 40px;
  border-radius: 12px;
}
.workspace .star-look[aria-pressed='true'] {
  color: #a25b07;
  background: #ffefc8;
}
.text-selection {
  position: absolute;
  border-radius: 8px;
  border: 1px dashed #fff;
  outline: 1px solid #2f241f88;
  pointer-events: none;
  z-index: 3;
}
.remove-layer {
  position: absolute;
  top: -25px;
  left: -25px;
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: white;
  background: #171524df;
  pointer-events: auto;
}
.text-resize-handle {
  border-radius: 50%;
  position: absolute;
  right: -28px;
  bottom: -28px;
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  background: var(--color-bg-surface);
  color: var(--color-text-primary);
  border: 1px solid var(--color-accent-coral);
  pointer-events: auto;
  touch-action: none;
  cursor: nwse-resize;
}
.text-overlay {
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.hidden-video {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.shutter-row {
  display: flex;
  justify-content: space-evenly;
  align-items: center;
  gap: 24px;
  margin-top: 12px;
}
.shutter {
  width: 66px;
  height: 66px;
  border-radius: 50%;
  border: 2px solid var(--color-accent-coral);
  padding: 5px;
}
.shutter span {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--color-accent-coral);
  border-radius: 50%;
}
.shutter:active span {
  transform: scale(0.92);
}
.dock-hint {
  color: var(--color-text-dim);
  font-size: 12px;
  text-align: center;
  margin: 10px 0 0;
}
.video-play {
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  color: var(--color-bg-surface);
  background: color-mix(in srgb, var(--color-text-primary) 70%, transparent);
  font-size: 12px;
  min-height: 44px;
}
.loading-mask {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: color-mix(in srgb, var(--color-text-primary) 60%, transparent);
  color: var(--color-bg-surface);
  font-size: 12px;
}
.composition-grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.composition-grid i {
  position: absolute;
  background: color-mix(in srgb, var(--color-bg-surface) 40%, transparent);
}
.composition-grid i:nth-child(1),
.composition-grid i:nth-child(2) {
  width: 1px;
  height: 100%;
  left: 33.333%;
}
.composition-grid i:nth-child(2) {
  left: 66.666%;
}
.composition-grid i:nth-child(3),
.composition-grid i:nth-child(4) {
  width: 100%;
  height: 1px;
  top: 33.333%;
}
.composition-grid i:nth-child(4) {
  top: 66.666%;
}
.sheet-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 18px 12px;
  position: sticky;
  top: 0;
  background: var(--color-bg-surface);
  z-index: 1;
}
.sheet-top h2 {
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 600;
}
.done-button {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--color-accent-coral);
  min-height: 40px;
  padding: 8px;
}
.sheet-content {
  padding: 0 18px max(18px, env(safe-area-inset-bottom));
}
.collection-tabs,
.film-strip {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;
  padding: 4px 2px 12px;
}
.collection-tabs::-webkit-scrollbar,
.film-strip::-webkit-scrollbar {
  display: none;
}
.collection-tabs button {
  white-space: nowrap;
  min-height: 36px;
  padding: 8px 10px;
  font-size: 12px;
  border: 1px solid var(--color-border-default);
}
.collection-tabs button.active {
  color: var(--color-bg-surface);
  background: var(--color-text-primary);
  border-color: var(--color-text-primary);
}
.film-look {
  flex: 0 0 70px;
  text-align: center;
}
.film-look > div {
  aspect-ratio: 3/4;
  position: relative;
  background: var(--color-bg-elevated);
}
.film-look img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.film-look > span {
  display: block;
  font-size: 12px;
  margin-top: 6px;
}
.film-look.active > div {
  outline: 2px solid var(--color-accent-coral);
  outline-offset: 2px;
}
.film-look > div > span {
  position: absolute;
  bottom: 4px;
  right: 4px;
  background: var(--color-accent-coral);
  color: var(--color-bg-surface);
  padding: 2px;
}
.slider-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  margin: 10px 0 0;
}
.slider-label span {
  color: var(--color-accent-coral);
  font-variant-numeric: tabular-nums;
}
input[type='range'] {
  width: 100%;
  height: 30px;
  accent-color: var(--color-accent-coral);
  cursor: pointer;
}
.ratio-choices {
  display: flex;
  gap: 8px;
  margin: 4px 0 16px;
}
.ratio-choices button {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 12px 6px;
  min-height: 44px;
  font-size: 12px;
  border: 1px solid var(--color-border-default);
}
.ratio-choices button.active {
  border-color: var(--color-accent-coral);
  color: var(--color-accent-coral);
  background: var(--color-bg-elevated);
}
button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
button:focus-visible,
a:focus-visible {
  outline: 2px solid var(--color-accent-sky);
  outline-offset: 3px;
}
@keyframes sheet-up {
  from {
    transform: translateY(30px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}
</style>

<style scoped src="./assets/workspace.css"></style>
