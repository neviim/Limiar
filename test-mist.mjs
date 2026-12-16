// Executa o mesmo rasterizador do navegador, com relógio controlado e textura opaca.
// A decodificação do WebP e a composição com o CSS ficam a cargo de test-browser.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compileFunction } from 'node:vm'

const source = readFileSync(new URL('ui/mist.js', import.meta.url), 'utf8')
const noop = () => {}
const target = () => Object.assign(new EventTarget(), { classList: new Set() })
const dispatch = (el, type, fields) => el.dispatchEvent(Object.assign(new Event(type), fields))
async function scene({ reduced = false, readable = true } = {}) {
  let pixels,
    frames = 0,
    next,
    viewport,
    change
  const context = {
    scale: noop,
    translate: noop,
    beginPath: noop,
    arc: noop,
    fill: noop,
    fillRect: noop,
    save: noop,
    restore: noop,
    drawImage: noop,
    createRadialGradient: () => ({ addColorStop: noop }),
    createImageData: (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
    getImageData(_, __, w, h) {
      if (!readable) throw Error('Textura indisponível')
      return { data: new Uint8ClampedArray(w * h * 4).fill(255) }
    },
    putImageData(image) {
      pixels = image
      frames++
    }
  }
  const canvas = () => ({ getContext: () => context, setAttribute: noop })
  const face = { decode: async () => {}, classList: new Set(['on']) }
  const box = Object.assign(target(), {
    firstElementChild: face,
    clientWidth: 180,
    append: noop,
    getBoundingClientRect: () => ({ left: 10, top: 20, width: 180, height: 180 })
  })
  const media = Object.assign(target(), { matches: reduced })
  const document = Object.assign(target(), {
    body: target(),
    createElement: canvas,
    querySelector: (s) => (s === '#screen' ? box : { ...canvas(), clientWidth: 390, clientHeight: 844 })
  })
  for (const el of [box, face, document.body]) {
    el.classList.contains = el.classList.has
    el.classList.remove = el.classList.delete
  }
  const env = {
    document,
    window: target(),
    devicePixelRatio: 2,
    matchMedia: () => media,
    ResizeObserver: class {
      observe() {}
    },
    IntersectionObserver: class {
      constructor(fn) {
        viewport = fn
      }
      observe() {}
    },
    MutationObserver: class {
      constructor(fn) {
        change = fn
      }
      observe() {}
    },
    requestAnimationFrame(fn) {
      assert(!next, 'Dois ciclos de animação ativos')
      next = fn
      return 1
    },
    cancelAnimationFrame() {
      next = null
    }
  }
  compileFunction(source, Object.keys(env))(...Object.values(env))
  await new Promise((resolve) => setImmediate(resolve))
  let now = 1
  function step(count = 1) {
    for (let i = 0; i < count; i++) {
      const draw = next
      next = null
      now += 50
      draw?.(now)
    }
    return frames
  }
  function coverage(low = 129, high = 255) {
    // Fração da área central em um intervalo de opacidade.
    let filled = 0
    const { width, data } = pixels
    for (let y = width / 2 - 30; y < width / 2 + 30; y++)
      for (let x = width / 2 - 30; x < width / 2 + 30; x++) {
        const alpha = data[(y * width + x) * 4 + 3]
        if (alpha >= low && alpha <= high) filled++
      }
    return filled / 3600
  }
  const point = (type, x, pointerType = 'mouse', isPrimary = true) =>
    dispatch(box, type, { clientX: x, clientY: 110, pointerType, isPrimary })
  return { step, coverage, point, box, face, media, document, viewport, change }
}

const s = await scene({ reduced: true })
assert(s.box.classList.has('ready'))
assert.equal(s.step(3), 1)
assert(s.coverage() > 0.99)
s.media.matches = false
dispatch(s.media, 'change')
assert.equal(s.step(), 2)
s.point('pointerdown', 100, 'touch', false)
s.step(2)
assert(s.coverage() > 0.99)
for (const type of ['mouse', 'touch']) {
  // Os dois eventos ficam fora do corpo. Só a passagem entre eles cruza o centro.
  s.point('pointerdown', 13, type)
  s.point('pointermove', 187, type)
  s.point(type === 'mouse' ? 'pointerleave' : 'pointerup', 187, type)
  s.step(3)
  assert(s.coverage() < 0.9, 'O gesto deve dissipar o véu com ' + type)
  assert(s.coverage(16, 235) > 0.45, 'O rastro deve ter transparência gradual com ' + type)
  s.step(38)
  assert(s.coverage() > 0.99, 'O Ghost deve se recompor com ' + type)
  assert(s.coverage(16, 235) < 0.01, 'A névoa do gesto deve se dissipar')
}
const before = s.step()
s.document.body.classList.add('paused')
dispatch(s.document, 'motionchange')
assert.equal(s.step(5), before)
s.document.body.classList.delete('paused')
dispatch(s.document, 'motionchange')
assert.equal(s.step(), before + 1)
s.viewport([{ isIntersecting: false }])
assert.equal(s.step(5), before + 1)
s.viewport([{ isIntersecting: true }])
s.document.hidden = true
dispatch(s.document, 'visibilitychange')
assert.equal(s.step(5), before + 1)
s.document.hidden = false
dispatch(s.document, 'visibilitychange')
s.face.classList.delete('on')
s.change()
assert.equal(s.step(5), before + 1)
s.face.classList.add('on')
s.change()
assert.equal(s.step(), before + 2)
s.point('pointerdown', 100, 'touch')
s.step(3)
assert(s.coverage() < 0.9)
s.media.matches = true
dispatch(s.media, 'change')
assert(s.coverage() > 0.99)
assert.equal(s.step(), s.step(5))
const fallback = await scene({ readable: false })
assert(!fallback.box.classList.has('ready'))
assert.equal(fallback.step(), 0)
console.log('OK • Ghost de névoa, mouse, toque, recomposição, pausa, visibilidade e imagem estática')
