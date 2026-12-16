// O fundo é estático. A malha do Ghost é renderizada apenas enquanto visível.
;(() => {
  const { sin, cos, PI, abs, min, max, exp } = Math
  let seed = 81357
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const dust = document.querySelector('#dust'),
    bg = dust.getContext('2d', { willReadFrequently: true })
  function atmosphere() {
    if (!bg) return
    seed = 7342
    const w = dust.clientWidth,
      h = dust.clientHeight
    const ratio = min(2, devicePixelRatio)
    dust.width = w * ratio
    dust.height = h * ratio
    bg.scale(ratio, ratio)
    const mobile = w <= 860
    for (let i = 0; i < (w * h) / 1650; i++) {
      const x = random() * w,
        y = random() * h,
        r = random() ** 4
      bg.globalAlpha = (0.09 + random() * 0.55) * min(1, y / 150, (h - y) / 130)
      bg.fillStyle = i % 2 ? '#8cd2d7' : '#5ddcd0'
      bg.beginPath()
      bg.arc(x, y, 0.45 + r * 0.8, 0, PI * 2)
      bg.fill()
    }
    // Ondas de pontos que atravessam o plano por trás do mostrador.
    const y0 = mobile ? 215 : h * 0.53
    const w0 = mobile ? w * 1.5 : w
    bg.fillStyle = '#52e5db'
    for (let j = 0; j < 94; j++) {
      const f = j / 94
      for (let x = -4; x < w; x += 4) {
        const u = x / w0
        const y =
          y0 +
          sin(u * 12 + f * 2.6 - 2.4) * 55 +
          cos(u * 16 + f * 1.5) * 38 +
          f * 53 +
          sin(f * 4 + u * 8) * 25
        const a = (0.24 + 0.76 * cos(u * 9 - 1) ** 2) * sin(f * PI) ** 0.8
        bg.globalAlpha = (0.04 + 0.22 * random()) * a
        const size = 0.5 + random() * 0.9
        bg.fillRect(x + random() * 1.5, y + random() * 4, size, size)
      }
    }
  }
  let resize
  atmosphere()
  new ResizeObserver(() => {
    clearTimeout(resize)
    resize = setTimeout(atmosphere, 130)
  }).observe(dust)
  const box = document.querySelector('#screen'),
    face = box.firstElementChild
  const canvas = document.createElement('canvas')
  canvas.className = 'figure'
  canvas.setAttribute('aria-hidden', 'true')
  const sky = document.createElement('canvas')
  sky.setAttribute('aria-hidden', 'true')
  sky.width = sky.height = 720
  const lights = sky.getContext('2d')
  const ctx = canvas.getContext('2d')
  if (!lights || !ctx) return
  lights.scale(1.44, 1.44)
  function halo(x, y, w, h, color, alpha) {
    lights.save()
    lights.translate(x, y)
    lights.scale(w, h)
    const brush = lights.createRadialGradient(0, 0, 0, 0, 0, 1)
    brush.addColorStop(0, color)
    brush.addColorStop(0.5, color + '52')
    brush.addColorStop(1, color + '00')
    lights.fillStyle = brush
    lights.globalAlpha = alpha
    lights.fillRect(-1, -1, 2, 2)
    lights.restore()
  }
  halo(250, 232, 211, 218, '#2d788a', 0.42)
  halo(250, 302, 184, 110, '#78b4dc', 0.13)
  halo(250, 396, 97, 13, '#9be3f9', 0.21)
  halo(250, 396, 68, 3, '#dcfaff', 0.26)
  lights.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 325; i++) {
    const a = random() * 2 * PI,
      r = 94 + random() ** 1.6 * 106
    const x = 250 + cos(a) * r,
      y = 248 + sin(a) * r,
      size = random() ** 4 * 1.1 + 0.4
    if (i % 16 === 0) halo(x, y, 5, 5, '#9ae5ff', 0.25 * random())
    lights.globalAlpha = random() * 0.42
    lights.fillStyle = i % 3 ? '#a2dfe9' : '#def3ff'
    lights.fillRect(x, y, size, size)
  }
  const clamp = (x, lo = 0, hi = 1) => min(hi, max(lo, x))
  const square = (x) => x * x
  function smooth(a, b, x) {
    const k = clamp((x - a) / (b - a))
    return k * k * (3 - 2 * k)
  }

  // Superfície contínua. A projeção em repouso usa as medidas de arte/nevoa.cpp.
  // A margem externa recebe a fumaça que escapa pelas laterais do véu.
  const cell = 5,
    half = 40,
    side = 2 * half + 1,
    count = side * side
  const vertices = [],
    faces = []
  function vertex(x, y) {
    const t = clamp((y + 60) / 173),
      lift = smooth(18, 88, y)
    const width = 73 + 6 * t + 17 * t * t + 33 * lift * lift + 5 * sin(4 * t) * t
    const u = (x - 5 + 12 * t * t + 3 * t * sin(6 * t) + 6 * lift) / width
    const dome = min(0, (y + 51) / 81)
    const radius = 1 - u * u - dome * dome
    const a = Math.asin(clamp(0.91 * u, -0.999, 0.999))
    const phi = 13 * a - 0.8 * sin(4 * a + 1.4) + 0.68 * sin(y * 0.025 + u * 3)
    const fold = 0.68 * cos(phi) + 0.26 * cos(23 * a + 1.4 * cos(9 * a) + y * 0.017) + 0.16 * sin(6 * a)
    const z =
      Math.sqrt(max(0, radius)) * (74 + 15 * t) +
      14 * fold * t * smooth(-58, 29, y) * smooth(1.07, 0.76, abs(u))
    const eye = smooth(4, 1, square((x - (x > 15 ? 46 : -17)) / 17) + square((y + (x > 15 ? 52 : 49)) / 22))
    const edge = exp(-square((abs(u) - 1) / 0.31) - square((y - 61) / 75))
    const hem = exp(-square((y - 110 + 27 * u * u) / 24) - square(x / 110))
    const source = (edge * 0.76 + hem) * (0.57 + 0.43 * cos(phi))
    const loose = smooth(-35, 120, y)
    return {
      x,
      y,
      z,
      eye,
      source,
      loose,
      fold,
      phase: x * 0.036 + y * 0.021,
      cover: smooth(-0.54, 0.16, radius) * smooth(135, 80, y),
      fade: smooth(197, 154, max(abs(x), abs(y))),
      px: 0,
      py: 0,
      tx: 0,
      ty: 0,
      alpha: 1,
      fog: 0,
      flow: 0
    }
  }
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) {
      const k = vertices.length
      const v = vertex((i - half) * cell, (j - half) * cell)
      vertices.push(v)
      if (!i || !j) continue
      const a = vertices[k - side - 1],
        b = vertices[k - side],
        c = vertices[k - 1]
      faces.push([a, b, v], [a, v, c])
    }

  // Dois campos de densidade. Um carrega o vapor, o outro a abertura deixada
  // pelo gesto. As leituras sempre usam o quadro anterior, sem realimentação.
  let vapor = new Float32Array(count),
    nextVapor = new Float32Array(count)
  let gap = new Float32Array(count),
    nextGap = new Float32Array(count)
  const windX = new Float32Array(count),
    windY = new Float32Array(count)
  function sample(field, x, y) {
    const i = x | 0,
      j = y | 0
    if (x < 0 || y < 0 || i >= side - 1 || j >= side - 1) return 0
    const k = i + j * side,
      u = x - i,
      v = y - j
    return (
      (field[k] * (1 - u) + field[k + 1] * u) * (1 - v) +
      (field[k + side] * (1 - u) + field[k + side + 1] * u) * v
    )
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const paused = () => reduce.matches || document.body.classList.contains('paused')
  const stroke = []
  let pointer = null,
    visible = true,
    frame = 0,
    last = 0,
    clock = 0,
    lookX = 0,
    lookY = 0
  let material, textureWidth, density, picture
  let floatX = 0,
    floatY = -7
  function locate(e) {
    if (paused() || !e.isPrimary || !inView()) return
    const r = box.getBoundingClientRect()
    if (!r.width || !r.height) return
    const point = {
      x: ((e.clientX - r.left) / r.width) * 500 - 250,
      y: ((e.clientY - r.top) / r.height) * 500 - 250,
      time: e.timeStamp
    }
    if (pointer && e.type !== 'pointerdown') {
      const x = point.x - pointer.x,
        y = point.y - pointer.y,
        length = Math.hypot(x, y)
      if (length > 0) {
        const speed = clamp(length / max(6, point.time - pointer.time) / 1.6)
        stroke.push({ x: pointer.x, y: pointer.y, dx: x, dy: y, length, speed })
      }
    } else {
      stroke.push({ x: point.x, y: point.y, dx: 0, dy: 0, length: 0, speed: 0.22 })
    }
    if (stroke.length > 12) stroke.shift()
    pointer = point
  }
  function leave() {
    pointer = null
  }
  box.addEventListener('pointermove', locate)
  box.addEventListener('pointerenter', locate)
  box.addEventListener('pointerdown', locate)
  box.addEventListener('pointerleave', (e) => {
    if (e.isPrimary) leave()
  })
  box.addEventListener('pointercancel', (e) => {
    if (e.isPrimary) leave()
  })
  box.addEventListener('pointerup', (e) => {
    if (e.isPrimary && e.pointerType !== 'mouse') leave()
  })
  window.addEventListener('blur', leave)

  // Aplica um sopro ao longo de todo o segmento entre dois eventos.
  // O centro se torna translúcido e a névoa escapa pelas bordas do rastro.
  function blow(x, y, dx, dy, length, speed) {
    x -= floatX
    y -= floatY
    const radius = 48 + speed * 24
    const i0 = max(0, Math.floor((min(x, x + dx) - radius) / cell) + half)
    const i1 = min(side - 1, Math.ceil((max(x, x + dx) + radius) / cell) + half)
    const j0 = max(0, Math.floor((min(y, y + dy) - radius) / cell) + half)
    const j1 = min(side - 1, Math.ceil((max(y, y + dy) + radius) / cell) + half)
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = i + j * side,
          v = vertices[k]
        const a = v.x - x,
          b = v.y - y
        const u = length ? clamp((a * dx + b * dy) / (length * length)) : 0
        const rx = a - u * dx,
          ry = b - u * dy
        const r = Math.sqrt(rx * rx + ry * ry)
        if (r >= radius) continue
        const power = smooth(radius, 0, r)
        gap[k] = max(gap[k], power * 1.16)
        const plume = power * (1 - power * 0.76) * v.cover
        vapor[k] = max(vapor[k], plume * (1.08 + 0.54 * speed))
        const push = power * (55 + 75 * speed)
        windX[k] = push * ((rx + 0.38 * ry) / (r + 3) + (0.36 * dx) / (1 + length))
        windY[k] = push * ((ry - 0.38 * rx) / (r + 3) + (0.36 * dy) / (1 + length) - 0.22)
      }
  }

  function simulate(dt) {
    const follow = 1 - exp(-dt * 7)
    lookX += ((pointer ? clamp(pointer.x / 110, -1, 1) : 0) - lookX) * follow
    lookY += ((pointer ? clamp((pointer.y + 48) / 120, -1, 1) : 0) - lookY) * follow
    floatX = 3 * sin(clock * 1.16)
    floatY = -7 * cos(clock * 1.16)
    for (const s of stroke) blow(s.x, s.y, s.dx, s.dy, s.length, s.speed)
    if (pointer && !stroke.length) blow(pointer.x, pointer.y, 0, 0, 0, 0)
    stroke.length = 0

    // Advecção semilagrangiana. O vapor sobe, gira com a corrente local
    // e se dissipa. O campo de transparência se fecha mais rapidamente.
    const drag = exp(-4 * dt),
      dissipation = exp(-1.7 * dt),
      returnRate = exp(-2.95 * dt)
    for (let k = 0; k < count; k++) {
      const v = vertices[k],
        i = k % side,
        j = (k / side) | 0
      const a = 0.063 * v.x + clock * 1.2,
        b = 0.057 * v.y - clock * 1.35
      const vx = windX[k] + 23 * sin(b) + 9 * cos(a + b) + v.x * 0.14
      const vy = windY[k] - 24 - 20 * sin(a) - 9 * cos(a + b)
      const x = (vx * dt) / cell,
        y = (vy * dt) / cell
      nextGap[k] = sample(gap, i - 0.51 * x, j - 0.51 * y) * returnRate
      nextVapor[k] =
        v.fade *
        (sample(vapor, i - x, j - y) * dissipation +
          v.source * dt * (0.51 + 0.32 * sin(v.phase * 4 + clock * 2)))
      windX[k] *= drag
      windY[k] *= drag
    }
    ;[gap, nextGap] = [nextGap, gap]
    ;[vapor, nextVapor] = [nextVapor, vapor]
  }
  function prepare() {
    const width = Math.round(clamp(box.clientWidth * max(1.35, devicePixelRatio), 360, 840))
    if (canvas.width === width && picture) return false
    const map = document.createElement('canvas')
    const size = (map.width = map.height = Math.ceil((320 * width) / 500))
    const layer = map.getContext('2d', { willReadFrequently: true })
    if (!layer) throw Error('Canvas indisponível')
    layer.imageSmoothingQuality = 'high'
    layer.drawImage(face, 0, 0, size, size)
    material = layer.getImageData(0, 0, size, size).data
    textureWidth = size
    canvas.width = canvas.height = width
    density = width / 500
    picture = ctx.createImageData(width, width)
    for (const v of vertices) {
      v.tx = ((v.x + 170) * textureWidth) / 340 - 0.5
      v.ty = ((v.y + 170) * textureWidth) / 340 - 0.5
    }
    return true
  }
  // O movimento parte da cabeça e chega à bainha com atraso.
  // A profundidade determina o deslocamento aparente nas pequenas rotações.
  function surface() {
    const yaw = 0.034 * sin(clock * 1.27) + 0.068 * lookX
    const pitch = 0.029 * cos(clock * 1.16) + 0.045 * lookY
    for (let k = 0; k < count; k++) {
      const v = vertices[k]
      const wave = sin(v.phase + clock * 1.86)
      const roll = cos(0.056 * v.x - 0.035 * v.y - clock * 1.47)
      const loose = v.loose
      const z = v.z + loose * (wave * 8 + v.fold * roll * 6)
      const x =
        v.x + floatX + z * yaw + v.eye * lookX * 2.1 + loose * (10 * wave + 4 * roll) + windX[k] * 0.055
      const y =
        v.y + floatY + z * pitch + v.eye * lookY * 1.8 + loose * (6 * roll + 4 * wave) + windY[k] * 0.055
      v.px = (250 + x) * density - 0.5
      v.py = (250 + y) * density - 0.5
      const a = 0.079 * v.x + wave * 1.8 + 0.014 * windX[k]
      const b = 0.088 * v.y + clock * 2.5 + roll * 1.8 + 0.014 * windY[k]
      const swirl = sin(b + 1.6 * cos(a)) + 0.6 * cos(a + sin(b + wave))
      v.alpha = 1 - 0.97 * smooth(0.04, 0.72, gap[k] * (1 + 0.25 * swirl))
      v.fog = clamp(vapor[k] * (0.95 + 0.16 * swirl + wave * 0.12), 0, 0.6)
      v.flow = swirl + gap[k] * 1.17 - 0.45
    }
  }
  // As faces são contínuas e compartilham os vértices. Interpolar a opacidade
  // junto com a cor evita arestas sólidas na região de transição para a névoa.
  function facet(a, b, c) {
    const bx = b.px - a.px,
      by = b.py - a.py,
      cx = c.px - a.px,
      cy = c.py - a.py
    const det = bx * cy - by * cx
    if (det < 0.01) return
    const w = picture.width,
      out = picture.data
    const left = max(0, Math.ceil(min(a.px, b.px, c.px))),
      right = min(w - 1, Math.floor(max(a.px, b.px, c.px)))
    const top = max(0, Math.ceil(min(a.py, b.py, c.py))),
      bottom = min(w - 1, Math.floor(max(a.py, b.py, c.py)))
    const du = cy / det,
      dv = -by / det
    const stride = textureWidth * 4
    const margin =
      min(a.tx, b.tx, c.tx) < 0 ||
      min(a.ty, b.ty, c.ty) < 0 ||
      max(a.tx, b.tx, c.tx) >= textureWidth - 1 ||
      max(a.ty, b.ty, c.ty) >= textureWidth - 1
    if (margin && max(a.fog, b.fog, c.fog) < 0.002) return
    for (let y = top; y <= bottom; y++) {
      let u = (left - a.px) * du - ((y - a.py) * cx) / det,
        v = (left - a.px) * dv + ((y - a.py) * bx) / det
      let index = y * w + left
      for (let x = left; x <= right; x++, index++, u += du, v += dv) {
        if (u < 0 || v < 0 || u + v > 1) continue
        const t = 1 - u - v,
          dst = index * 4
        let mist = t * a.fog + u * b.fog + v * c.fog
        if (mist > 0.001) {
          // Filetes claros acompanham as curvas de densidade do vapor.
          const flow = t * a.flow + u * b.flow + v * c.flow
          mist *= 0.59 + 0.86 / (1 + square(4.5 * flow)) + 0.43 / (1 + square(10 * (flow - 0.48)))
        }
        if (margin) {
          out[dst] = 179
          out[dst + 1] = 225
          out[dst + 2] = 250
          out[dst + 3] = 255 * mist
          continue
        }
        const tx = t * a.tx + u * b.tx + v * c.tx,
          ty = t * a.ty + u * b.ty + v * c.ty
        const i = tx | 0,
          j = ty | 0,
          src = j * stride + i * 4
        const fx = tx - i,
          fy = ty - j
        const tl = (1 - fx) * (1 - fy),
          tr = fx * (1 - fy),
          bl = (1 - fx) * fy,
          br = fx * fy
        const alpha =
          (tl * material[src + 3] +
            tr * material[src + 7] +
            bl * material[src + stride + 3] +
            br * material[src + stride + 7]) *
          (t * a.alpha + u * b.alpha + v * c.alpha) *
          (1 - mist)
        const total = alpha + 255 * mist
        if (total < 1) continue
        const weight = alpha / total
        for (let channel = 0; channel < 3; channel++) {
          const k = src + channel
          const texel =
            tl * material[k] +
            tr * material[k + 4] +
            bl * material[k + stride] +
            br * material[k + stride + 4]
          out[dst + channel] =
            weight * texel + (1 - weight) * (channel === 0 ? 179 : channel === 1 ? 225 : 250)
        }
        out[dst + 3] = total
      }
    }
  }
  function render() {
    picture.data.fill(0)
    surface()
    for (const [a, b, c] of faces) facet(a, b, c)
    ctx.putImageData(picture, 0, 0)
  }
  const inView = () => visible && !document.hidden && face.classList.contains('on')
  function draw(now) {
    frame = requestAnimationFrame(draw)
    // Fora do gesto, basta atualizar a flutuação a 30 quadros por segundo.
    const fps = stroke.length ? 60 : 30
    if (last && now - last < 1000 / fps - 1) return
    const dt = last ? min(0.05, (now - last) / 1000) : 1 / 60
    last = now
    clock += dt
    simulate(dt)
    render()
  }
  function sync() {
    cancelAnimationFrame(frame)
    last = 0
    leave()
    stroke.length = 0
    if (!inView() || paused()) return
    frame = requestAnimationFrame(draw)
  }
  function motionPreference() {
    sync()
    // Quem ativa movimento reduzido durante um gesto vê o personagem inteiro.
    if (reduce.matches) {
      for (const field of [gap, vapor, windX, windY]) field.fill(0)
      lookX = lookY = 0
      render()
    }
  }
  function init() {
    prepare()
    render()
    box.append(sky, canvas)
    box.classList.add('ready')
    new MutationObserver(sync).observe(face, { attributes: true, attributeFilter: ['class'] })
    new IntersectionObserver((entries) => {
      visible = entries.at(-1).isIntersecting
      sync()
    }).observe(box)
    let rescale
    new ResizeObserver(() => {
      clearTimeout(rescale)
      rescale = setTimeout(() => {
        // Redimensiona também quando a animação estiver pausada.
        if (prepare()) render()
      }, 160)
    }).observe(box)
    document.addEventListener('visibilitychange', sync)
    document.addEventListener('motionchange', sync)
    reduce.addEventListener('change', motionPreference)
    sync()
  }
  // A imagem original continua visível se o navegador não puder ler o material.
  face
    .decode()
    .then(init)
    .catch(() => box.classList.remove('ready'))
})()
