import { abs, cream, ink, sin, round, type Pen } from './pixels'

export function bench({ box, frame, oval }: Pen) {
  oval(0, 1, 62, 5, '#24133078')
  for (const x of [-47, 42]) frame(x, -13, 6, 16, '#743242')
  for (let i = 0; i < 3; i++) {
    frame(-54, -29 + i * 6, 108, 7, '#9a4637')
    box(-53, -28 + i * 6, 106, 2, '#ed9147')
  }
  frame(-57, -13, 114, 7, '#80403a')
  box(-56, -12, 112, 2, '#ffb660')
  for (const x of [-53, 51]) box(x, -10, 2, 2, ink)
}
export function tu(p: Pen, t: number, wave: boolean) {
  const { box, frame, oval, line, glow } = p
  const skin = '#ffb179',
    hair = '#752f29',
    shirt = '#653272'
  // Sneakers, bent knees and hoodie
  for (const x of [-10, 3]) {
    frame(x, -15, 8, 14, '#322854')
    frame(x - 1, -6, 10, 6, ink)
    box(x, -2, 8, 2, cream)
    box(x + 2, -5, 4, 1, '#a184ac')
  }
  oval(0, -23, 13, 13, ink)
  oval(0, -23, 11, 12, shirt)
  box(-9, -27, 18, 13, shirt)
  box(-10, -29, 2, 11, '#aa508d')
  for (const x of [-4, 3]) box(x, -29, 1, 5, cream)
  // Tousled brown hair, glasses and blinking eyes
  p.c.save()
  p.c.translate(0, round(sin(t * 2.4)))
  oval(0, -43, 15, 14, ink)
  oval(0, -44, 14, 13, hair)
  for (let i = -12; i < 13; i += 4) {
    const y = -54 + round(abs(i) * 0.3 + sin(i) * 1.6)
    oval(i, y, 4, 4, ink)
    oval(i, y, 3, 3, hair)
    box(i - 2, y - 2, 4, 1, '#e07837')
  }
  oval(0, -41, 12, 11, '#c76545')
  oval(0, -40, 11, 9, skin)
  for (const x of [-12, 12]) oval(x, -39, 2, 3, skin)
  for (let i = -10; i < 11; i += 4) {
    oval(i, -49 + round(sin(i)), 3, 3, hair)
    box(i, -51 + sin(i), 2, 1, '#ae4923')
  }
  for (const x of [-11, 1]) {
    frame(x, -45, 10, 8, ink)
    box(x + 2, -43, 6, 5, '#ed9768')
    box(x + 4, -42, 2, t % 4 < 0.19 || wave ? 1 : 3, ink)
    box(x + 2, -43, 2, 1, cream)
    box(x + 3, -36, 4, 1, '#ff765c')
  }
  box(-2, -43, 4, 2, ink)
  box(-2, -35, 4, 1, ink)
  if (wave) box(-1, -34, 2, 1, '#df4864')
  p.c.restore()
  // Alternating keystrokes, a coffee break and a wave
  const coffee = !wave && t % 10 > 7.5
  for (const d of [-1, 1]) {
    let x = d * 8,
      y = -23 + round(sin(t * 14 + d) * 1.5)
    if (d === 1 && wave) {
      x = 19 + round(sin(t * 15) * 3)
      y = -43
    }
    if (d === 1 && coffee) {
      x = 9
      y = -34
    }
    line(d * 11, -26, x, y, ink, 5)
    line(d * 11 + 1, -25, x + 1, y + 1, shirt, 3)
    oval(x + 1, y, 3, 3, ink)
    oval(x + 1, y, 2, 2, skin)
    if (coffee && d === 1) {
      frame(x - 6, y - 2, 8, 8, cream)
      box(x - 5, y - 1, 6, 1, '#683842')
      for (let i = 0; i < 3; i++) box(x - 3 + sin(t * 6 + i), y - 5 - i * 3, 2, 2, '#fffad4bb')
    }
  }
  frame(-16, -23, 26, 14, '#524478')
  box(-15, -22, 24, 1, '#b2acf4')
  box(-17, -10, 30, 2, '#b4a6f7')
  p.heart(-3, -19, '#7dfff2')
  glow(-3, -21, 14, '#82c5ff55')
}
export function puppy(p: Pen, t: number, happy: boolean) {
  const { box, line, oval, star } = p,
    fur = '#fff0ce',
    shadow = '#e5995e'
  line(-7, -10, -13, -13 + sin(t * 12) * 4, ink, 4)
  line(-7, -10, -13, -13 + sin(t * 12) * 4, fur, 3)
  oval(0, -10, 9, 10, ink)
  oval(0, -10, 8, 9, shadow)
  oval(0, -9, 6, 7, fur)
  for (const d of [-1, 1]) {
    oval(d * 5, -3, 4, 3, ink)
    oval(d * 5, -3, 3, 2, fur)
  }
  p.c.save()
  p.c.translate(round(sin(t * 2)), happy ? -2 : round(sin(t * 3)))
  for (const d of [-1, 1]) {
    oval(10 * d, -21, 5, 7, ink)
    oval(10 * d, -21, 4, 6, shadow)
    oval(11 * d, -24, 3, 3, '#ffda94')
  }
  oval(0, -22, 11, 10, ink)
  oval(0, -22, 10, 9, fur)
  for (let i = -6; i <= 6; i += 4) {
    oval(i, -30, 3, 3, ink)
    oval(i, -29, 3, 3, fur)
  }
  for (const d of [-1, 1]) {
    if (happy || t % 5 < 0.2) {
      box(d * 5 - 1, -22, 3, 1, ink)
      box(d * 5, -23, 1, 1, ink)
    } else {
      oval(d * 5, -22, 2, 2, ink)
      box(d * 5, -23, 1, 1, 'white')
    }
    box(d * 7 - 1, -19, 3, 1, '#ff9d83')
  }
  oval(0, -18, 4, 3, '#ffdaa1')
  oval(0, -19, 2, 1, ink)
  box(0, -18, 1, 2, ink)
  if (happy) box(-1, -17, 3, 3, '#fc5476')
  p.c.restore()
  box(-6, -13, 13, 2, '#fd5585')
  oval(0, -11, 2, 2, '#105082')
  star(0, -11, 1, '#57eaff')
}
export function pack(p: Pen, open: boolean, t: number) {
  const { oval, box, frame, star } = p
  frame(-5, -27, 10, 7, '#bf75bd')
  oval(0, -15, 11, 10, ink)
  oval(0, -15, 10, 9, '#954495')
  frame(-12, -17, 24, 15, '#6f337c')
  frame(-9, -13, 18, 10, '#c15da4')
  box(-8, -12, 16, 1, '#ffac60')
  box(4, -12, 2, 4, cream)
  if (open) {
    oval(0, -18, 10, 4, ink)
    p.heart(0, -28 + sin(t * 6))
    p.glow(0, -24, 14, '#ffe37a99')
  } else star(0, -18, 3, cream)
}
export function board(p: Pen, active: boolean) {
  const { frame, box, line } = p
  frame(-3, -21, 6, 23, '#8d4139')
  frame(-17, -27, 29, 17, '#b85e3e')
  for (let i = 0; i < 7; i++) box(11 + i, -25 + i, 1, 13 - 2 * i, '#b85e3e')
  line(11, -27, 19, -19, ink)
  line(11, -11, 19, -19, ink)
  box(-16, -26, 26, 2, '#f99f4e')
  p.heart(-8, -21)
  box(0, -19, 9, 2, cream)
  line(6, -22, 10, -18, cream)
  line(6, -15, 10, -19, cream)
  if (active) p.glow(3, -19, 18, '#ffdb5788')
}

// Side-on gait for fetch. Feet alternate in pairs and the ears trail the jump.
export function run(p: Pen, t: number, carrying: boolean) {
  const { oval, line, box, star } = p,
    fur = '#fff1d0',
    ear = '#f3b874',
    stride = round(4 * sin(t * 13))
  line(-10, -13, -16, -17 + stride, ink, 4)
  line(-10, -13, -16, -17 + stride, fur, 3)
  for (const d of [-1, 1]) {
    for (const near of [-1, 1]) {
      const x = d * 7,
        toe = x + stride * d * near,
        y = -4 + near
      line(x, -9, toe, y, ink, 4)
      line(x, -9, toe, y, near === 1 ? fur : ear, 3)
    }
  }
  oval(-1, -12, 13, 7, ink)
  oval(-1, -12, 12, 6, fur)
  oval(9, -20, 9, 9, ink)
  oval(9, -20, 8, 8, fur)
  oval(15, -17, 5, 4, ink)
  oval(15, -17, 5, 3, fur)
  oval(19, -18, 2, 1, ink)
  oval(13, -21, 2, 2, ink)
  box(13, -22, 1, 1, cream)
  oval(2, -19 + stride * 0.45, 5, 6, ink)
  oval(2, -19 + stride * 0.45, 4, 5, ear)
  box(6, -14, 8, 2, '#ff4a8c')
  star(12, -12, 2, '#37caff')
  if (carrying) {
    oval(18, -14, 3, 3, '#fa4259')
    box(16, -15, 5, 1, cream)
  }
}
