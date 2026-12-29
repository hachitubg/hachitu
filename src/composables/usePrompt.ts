import { shallowRef } from 'vue'
type Question = {
  message: string
  kind: 'confirm' | 'name' | 'notice'
  resolve: (v: string | null) => void
}
export const question = shallowRef<Question>()
export function answer(value: string | null = null) {
  const current = question.value
  question.value = undefined
  current?.resolve(value)
}
function request(message: string, kind: Question['kind']) {
  if (question.value) return Promise.resolve(null)
  return new Promise<string | null>((resolve) => {
    question.value = { message, kind, resolve }
  })
}
export const ask = async (message: string) => (await request(message, 'confirm')) !== null
export const askText = (message: string) => request(message, 'name')
export const tell = (message: string) => {
  void request(message, 'notice')
}
