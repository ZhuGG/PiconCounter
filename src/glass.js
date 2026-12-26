import { clamp, smooth, createFluid, impulse, integrate, profileHeight } from './fluid.js'

const tau = Math.PI * 2
const gold = ['#9d4006', '#f38c08', '#ffcd37', '#fff0a3']
const forms = {
  tall: [
    [0, 46],
    [8, 48],
    [80, 55],
    [124, 62],
    [147, 65],
    [171, 65],
    [216, 62],
  ],
  water: [
    [0, 52],
    [8, 54],
    [196, 68],
  ],
  tulip: [
    [0, 8],
    [4, 24],
    [12, 39],
    [25, 52],
    [42, 60],
    [60, 63],
    [77, 62],
    [100, 57],
    [138, 46],
  ],
  flute: [
    [0, 7],
    [7, 15],
    [23, 23],
    [52, 30],
    [94, 34],
    [130, 33],
    [166, 29],
  ],
  rocks: [
    [0, 62],
    [5, 65],
    [126, 71],
  ],
  coupe: [
    [0, 6],
    [9, 21],
    [32, 53],
    [51, 70],
    [68, 79],
    [82, 81],
    [92, 81],
  ],
}
const looks = {
  water: ['water', ['#198093', '#4cc7d3', '#a0eff4', '#ecffff'], 0.66, 52],
  picon: ['tall', ['#491602', '#9f3706', '#ec7811', '#ffbc41'], 0.78, 154, 19],
  beer: ['tall', gold, 0.78, 165, 21],
  wine: ['tulip', ['#36031c', '#750a31', '#ab163d', '#ec4669'], 0.4, 0],
  bubbles: ['flute', ['#ac6613', '#e6ac2d', '#ffe07b', '#fff5ba'], 0.72, 125, 3],
  cider: ['tulip', gold, 0.62, 95, 4],
  aperitif: ['rocks', ['#8b2608', '#ea5213', '#ff9143', '#ffc971'], 0.58, 18],
  spirit: ['rocks', ['#59220b', '#ad540c', '#f8992e', '#ffd475'], 0.35, 0],
  liqueur: ['coupe', ['#310f28', '#771543', '#d53463', '#f88688'], 0.48, 0],
  cocktail: ['coupe', ['#ac280c', '#ee522f', '#ff9953', '#ffd879'], 0.68, 12, 4],
  other: ['water', gold, 0.5, 28],
}
const poster = new Image()
poster.src = new URL('../assets/lac.webp', import.meta.url).href
// Positions reproductibles des bulles, gouttes et alvéoles de mousse.
const samples = Array.from({ length: 490 }, (_, i) => {
  const rand = (n) => Math.abs(Math.sin((i + 1) * n) * 7837.13) % 1
  return { u: rand(1), v: rand(3), w: rand(7), k: rand(9) }
})

function gradient(ctx, x, y, toX, toY, stops) {
  const g = ctx.createLinearGradient(x, y, toX, toY)
  stops.forEach(([at, color]) => g.addColorStop(at, color))
  return g
}
function ellipse(c, x, y, rx, ry, fill, stroke, width = 1, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, Math.abs(rx), Math.abs(ry), angle, 0, tau)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.lineWidth = width
    c.strokeStyle = stroke
    c.stroke()
  }
}
function line(c, points, color, width) {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}
function radius(form, y) {
  for (let i = 1; i < form.length; i++) {
    const [top, b] = form[i],
      [bottom, a] = form[i - 1]
    if (y <= top) return a + (b - a) * clamp((y - bottom) / (top - bottom), 0, 1)
  }
  return form.at(-1)[1]
}
function outline(form, offset, eye) {
  const path = new Path2D()
  for (const [h, r] of form) path.lineTo(-r - offset, -h)
  const [height, top] = form.at(-1)
  path.ellipse(0, -height, top + offset, (top + offset) * eye, 0, Math.PI, tau)
  for (const [h, r] of [...form].reverse()) path.lineTo(r + offset, -h)
  path.ellipse(0, 0, form[0][1] + offset, (form[0][1] + offset) * eye, 0, 0, Math.PI)
  path.closePath()
  return path
}

// Petit solide translucide projeté sur trois faces. Les arêtes tournent avec la houle.
function ice(c, x, y, side, roll, yaw, opacity) {
  c.save()
  c.translate(x, y)
  c.rotate(roll)
  c.globalAlpha = opacity
  const dx = side * Math.cos(yaw),
    dz = side * Math.sin(yaw)
  const heights = [
    [-dx - dz, dz - dx],
    [dx - dz, -dz - dx],
    [dx + dz, dx - dz],
    [-dx + dz, dz + dx],
  ]
  const upper = heights.map(([a, b]) => [a, b * 0.46 - side * 0.82])
  const lower = upper.map(([a, b]) => [a, b + side * 1.65])
  const poly = (points, stops) => {
    const g = gradient(c, -side, -side, side, side, stops)
    c.beginPath()
    for (const [a, b] of points) c.lineTo(a, b)
    c.closePath()
    c.strokeStyle = '#edffffb5'
    c.lineWidth = 1.5
    c.stroke()
    c.fillStyle = g
    c.fill()
  }
  poly(
    [upper[1], upper[2], lower[2], lower[1]],
    [
      [0, '#ffffffaa'],
      [0.56, '#cdf4ff55'],
      [1, '#3985876b'],
    ],
  )
  poly(
    [upper[2], upper[3], lower[3], lower[2]],
    [
      [0, '#dffcffed'],
      [0.3, '#ffffff7c'],
      [1, '#ccf7ffa1'],
    ],
  )
  poly(upper, [
    [0, '#ffffffa1'],
    [0.5, '#eeffffee'],
    [1, '#ffffff87'],
  ])
  line(c, [upper[3], upper[2], lower[2]], '#ffffffce', 2)
  line(
    c,
    [
      [-side * 0.62, -side * 0.37],
      [-side * 0.28, 0],
      [-side * 0.44, side * 0.4],
      [-side * 0.23, side * 0.61],
    ],
    '#ffffffa0',
    0.85,
  )
  for (const s of samples.slice(0, 12))
    ellipse(c, (s.v - 0.5) * side * 1.5, (s.w - 0.5) * side * 1.6, s.k * 0.95, s.k * 1.15, '#ffffffaa')
  c.restore()
}

function drawGlass(c, kind, f, t, stream) {
  const [shape, palette, , carbonation, head = 0] = looks[kind]
  const [dark, mid, light, shine] = palette
  const form = forms[shape],
    [height, lip] = form.at(-1),
    foot = form[0][1]
  const stem = foot < 10
  const base = stem ? 230 - height : 15
  const eye = 0.177 + f.depth * 0.61
  const full = Math.max(...form.map((p) => p[1]))
  const y = profileHeight(form, f.fill)
  const slosh = clamp(f.x, -0.4, 0.4)
  const slope = clamp(0.17 + f.z + 0.5 * f.depth, 0.03, 0.43)
  const xGrad = (r, stops) => gradient(c, -r, 0, r, 0, stops)
  const crystal = xGrad(full, [
    [0, '#1b585a99'],
    [0.035, '#ffffffea'],
    [0.09, '#dbfeff7d'],
    [0.16, '#ffffff98'],
    [0.26, '#d7f6f733'],
    [0.5, '#ffffff18'],
    [0.73, '#5680841a'],
    [0.88, '#aff6ff88'],
    [0.93, '#fffccaee'],
    [0.98, '#ffffff80'],
    [1, '#36534dbb'],
  ])
  const glow = xGrad(lip, [
    [0, '#d2fafa'],
    [0.32, '#ffffffaa'],
    [0.65, '#fefffa'],
    [0.85, '#fff299'],
    [1, '#fffffc'],
  ])
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.translate(185, 268)
  // Caustique au pied du verre et ombre de contact.
  c.save()
  c.scale(1, 0.17)
  const shade = c.createRadialGradient(0, 0, 9, 0, 0, 124)
  shade.addColorStop(0, '#092728a6')
  shade.addColorStop(0.52, '#133b3979')
  shade.addColorStop(1, '#17424700')
  ellipse(c, 0, 0, 124, 124, shade)
  c.restore()
  c.rotate(f.tilt)
  if (stem) {
    ellipse(c, 0, 0, 49, 9, crystal, '#f1ffffdc', 2)
    ellipse(c, 0, -2, 44, 6, '#efefed59', '#0e354560')
    c.fillStyle = xGrad(7, [
      [0, '#dcfffdbb'],
      [0.22, '#1b6c71b0'],
      [0.4, '#c7ffffcc'],
      [0.7, '#fff'],
      [1, '#4a7272df'],
    ])
    c.beginPath()
    c.moveTo(-26, 0)
    c.bezierCurveTo(-3, -4, -4, -8, -4, -23)
    c.lineTo(-4, -base + 15)
    c.quadraticCurveTo(-5, -base, -12, -base)
    c.lineTo(12, -base)
    c.quadraticCurveTo(5, -base, 4, -base + 15)
    c.lineTo(4, -23)
    c.bezierCurveTo(4, -8, 3, -4, 26, 0)
    c.fill()
  } else {
    ellipse(c, 0, 0, foot + 3, (foot + 3) * eye, crystal, '#bde6e7', 1.8)
    c.fillStyle = crystal
    c.fillRect(-foot - 3, -base, foot * 2 + 6, base)
    for (let i = 1; i < 5; i++)
      ellipse(
        c,
        0,
        -i * 3,
        foot + 3,
        foot * eye,
        i === 4 ? '#f5feffc7' : null,
        i % 2 ? '#f5ffffb0' : '#03343c80',
        1.6,
      )
  }
  c.translate(0, -base)
  const shell = outline(form, 3, eye)
  c.save()
  c.clip(shell)
  c.fillStyle = '#a1dadbbb'
  c.fillRect(-100, -height - 25, 200, height + 50)
  // Réfraction du panorama, par bandes cylindriques.
  if (poster.naturalWidth) {
    c.globalAlpha = 0.6
    for (let i = -full - 3; i <= full + 3; i += 3) {
      const u = i / (full + 4)
      c.drawImage(
        poster,
        poster.width * (0.57 - 0.14 * Math.asin(u)),
        110,
        10,
        610,
        i,
        -height - 24,
        3.2,
        height + 50,
      )
    }
    c.globalAlpha = 1
  }
  c.fillStyle = crystal
  c.fillRect(-100, -height - 25, 200, height + 50)
  c.restore()
  c.strokeStyle = '#25555d9e'
  c.lineWidth = 1.5
  c.stroke(shell)
  ellipse(c, 0, -height, lip + 3, (lip + 3) * eye, '#efffff42', '#ffffffc9', 2)
  ellipse(c, 0, -height + 1, lip, lip * eye, null, '#18434999', 1.2)
  c.save()
  c.clip(outline(form, 0, eye))

  // Projection de la surface libre. La profondeur z commande la perspective
  // et l'impact du filet produit des ondes radiales amorties.
  function wave(x, z) {
    const d = Math.hypot(x + 9, z)
    return (
      slosh * x +
      z * slope +
      (1.15 + f.energy * 4.5) * Math.sin(0.067 * x + 0.03 * z + t * 2.7) +
      f.energy * 4 * Math.cos(d * 0.24 - 12 * t) * Math.exp(-d / 40)
    )
  }
  function surface(lift) {
    const ring = []
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * tau,
        dx = Math.cos(a),
        dz = Math.sin(a)
      let r = radius(form, y + lift)
      for (let j = 0; j < 3; j++) r = radius(form, y + lift - wave(dx * r, dz * r) + dz * r * eye)
      ring.push([dx * r, -y - lift + wave(dx * r, dz * r)])
    }
    return ring
  }
  const foam = head * (1 + 0.25 * f.energy) * smooth(clamp(f.fill * 8, 0, 1))
  const ring = surface(0),
    cap = foam ? surface(foam) : ring
  function volume(points) {
    const body = new Path2D()
    for (const [x, py] of points.slice(48)) body.lineTo(x, py)
    body.lineTo(115, points[0][1])
    body.lineTo(115, 40)
    body.lineTo(-115, 40)
    body.lineTo(-115, points[48][1])
    body.closePath()
    return body
  }
  if (f.fill > 0.003) {
    const body = volume(ring)
    c.save()
    c.clip(body)
    c.globalAlpha = kind === 'water' ? 0.66 : 0.99
    c.fillStyle = xGrad(full, [
      [0, dark],
      [0.11, mid],
      [0.29, light],
      [0.52, mid],
      [0.76, light],
      [0.92, mid],
      [1, dark],
    ])
    c.fillRect(-100, -280, 200, 315)
    c.globalAlpha = 1
    c.fillStyle = gradient(c, 0, -y, 0, 4, [
      [0, shine + '99'],
      [0.12, shine + '10'],
      [0.78, dark + '40'],
      [1, shine + 'a0'],
    ])
    c.fillRect(-100, -y, 200, y + 18)
    for (let i = 0; i < carbonation; i++) {
      const { u, v, w, k } = samples[i]
      const progress = (v + t * (0.054 + 0.17 * w)) % 1
      const h = progress * y,
        r = radius(form, h) - 3,
        a = k * tau + 0.05 * Math.sin(t * 4 + v * 15)
      const x = Math.cos(a) * u * r + Math.sin(t * 3 + w * 12) * 2,
        z = u * r * Math.sin(a)
      const size = (0.38 + 1.48 * k * k) * (1 + z * 0.004) * Math.sin(progress * Math.PI) ** 0.25
      ellipse(c, x, -h + z * eye, size, size * 1.15, '#ffffff50', shine + 'cc', 0.55)
      if (size > 1) ellipse(c, x - size * 0.24, -h + z * eye - size * 0.5, 0.51, 0.5, 'white')
    }
    c.restore()
    const plane = new Path2D()
    for (const [x, py] of cap) plane.lineTo(x, py)
    plane.closePath()
    if (foam) {
      // Le col de mousse suit le bord avant de la vague.
      const band = new Path2D()
      for (const [x, py] of cap.slice(48)) band.lineTo(x, py)
      for (const [x, py] of ring.slice(0, 49)) band.lineTo(x, py + Math.sin(x * 0.8) * 1.3)
      band.closePath()
      c.fillStyle = xGrad(full, [
        [0, '#cba774'],
        [0.24, '#fff9de'],
        [0.65, '#fbeec6'],
        [1, '#f2cd88'],
      ])
      c.fill(band)
      c.fillStyle = '#fffae5'
      c.fill(plane)
      c.save()
      c.clip(band)
      for (const s of samples) {
        const x = (s.u * 2 - 1) * full
        const py = -y - foam + s.v * (foam + 20) + x * slosh + Math.sin(t * 1.5 + s.w * 21)
        ellipse(c, x, py, 0.3 + s.k * 1.75, 0.3 + s.k * 1.42, '#fffdf999', '#bd925945', 0.72)
      }
      c.restore()
    } else {
      c.fillStyle = xGrad(full, [
        [0, mid],
        [0.28, shine],
        [0.6, light],
        [1, shine],
      ])
      c.fill(plane)
    }
    c.strokeStyle = '#fffefabb'
    c.lineWidth = 1.6
    c.stroke(plane)
    c.save()
    c.clip(plane)
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.63 + i / 3) % 1
      c.globalAlpha = (1 - u) * (0.32 + f.energy * 0.66)
      ellipse(c, -9, -y - foam, u * full, u * full * slope, null, '#ffffff', 1.8, slosh)
    }
    c.restore()
    if (['water', 'spirit', 'aperitif'].includes(kind)) {
      const lift = smooth(clamp((y - 10) / 40, 0, 1))
      for (const i of [-1, 1]) {
        const phase = 0.95 * t + 2 * i
        const x = i * (22 + Math.sin(phase) * 2) + f.x * 13
        const h = -y + wave(x, i * 10) + 13 + Math.cos(phase) * 1.6
        ice(
          c,
          x,
          h,
          15 + i * 1.25,
          slosh + Math.cos(phase) * 0.12 + i * 0.21,
          0.65 + 0.16 * Math.sin(phase) + f.z * 0.41,
          lift * 0.76,
        )
      }
    }
  }
  c.restore()

  // Reflets spéculaires le long du profil et microgouttes de condensation.
  c.save()
  c.clip(shell)
  for (const [x, width, col] of [
    [-0.965, 3, '#ffffffd9'],
    [-0.85, 9, '#ffffff59'],
    [-0.77, 2, '#ffffffce'],
    [0.73, 3, '#fffbe699'],
    [0.92, 6, '#fffecaad'],
    [0.99, 2, '#fff'],
  ]) {
    const coords = []
    for (let h = 3; h < height - 4; h += 2)
      coords.push([(radius(form, h) + 3) * (x + Math.sin(h * 0.025 + t * 0.8) * 0.009 + f.tilt * 0.14), -h])
    line(c, coords, col, width)
  }
  for (const { u, v, w, k } of samples.slice(0, stem ? 40 : 98)) {
    const h = 8 + ((v - t * 0.002 * k * k + 100) % 1) * (height - 23),
      x = (u * 2 - 1) * radius(form, h)
    const r = 0.45 + 1.9 * w ** 3
    ellipse(c, x, -h, r, r * 1.23, '#faffff24', '#132a3233', 0.6)
    ellipse(c, x - r * 0.28, -h - r * 0.6, r * 0.47, r * 0.34, '#ffffffc0')
  }
  c.restore()
  ellipse(c, 0, -height, lip + 2, (lip + 2) * eye, null, glow, 2.4)
  // Éclats brefs sur les parois, selon l'incidence de la lumière.
  for (const side of [-1, 1]) {
    const phase = t * 0.78 + side * 1.44 + f.tilt * 4
    const alpha = Math.pow(Math.max(0, Math.sin(phase)), 13)
    if (alpha < 0.005) continue
    c.save()
    c.globalAlpha = alpha
    const h = (side === 1 ? 0.75 : 0.29) * height + Math.cos(phase) * 14
    const x = side * radius(form, h) * 0.94
    const flare = c.createRadialGradient(x, -h, 0, x, -h, 13)
    flare.addColorStop(0, '#fff')
    flare.addColorStop(0.24, '#ffffef99')
    flare.addColorStop(1, '#fffed000')
    ellipse(c, x, -h, 13, 13, flare)
    ellipse(c, x, -h, 1.4, 10, '#ffffffdf')
    ellipse(c, x, -h, 7, 0.85, '#ffffffcc')
    c.restore()
  }
  if (stream > 0) {
    const from = -295 + base,
      to = -y - foam + wave(-9, 0),
      width = 5.5 * stream
    const points = []
    for (let h = from; h < to; h += 3)
      points.push([-9 + (h - to) * Math.tan(f.tilt) + Math.sin(t * 29 + h * 0.09) * 0.8, h])
    line(c, points, light + 'dc', 2 * width)
    line(
      c,
      points.map(([x, h]) => [x - 2, h]),
      '#ffffff9c',
      0.48 * width,
    )
    for (const { u, v, w } of samples.slice(0, 18)) {
      const a = (u + t * 2.7) % 1
      ellipse(
        c,
        -9 + (v - 0.5) * a * 66,
        to - 90 * w * a * (1 - a),
        stream * 1.5,
        stream * 2,
        shine,
        '#ffffff88',
        0.55,
      )
    }
  }
  c.restore()
}

export function mountGlass(canvas, kind, paused = false, pour = false) {
  const c = canvas.getContext('2d')
  const target = { x: 0, z: 0 }
  const f = createFluid()
  const controller = new AbortController()
  const on = (node, event, handler) => node.addEventListener(event, handler, { signal: controller.signal })
  let t = 0,
    last = 0,
    frame = 0,
    visible = true,
    start,
    elapsed,
    level
  function paint() {
    if (!canvas.width) return
    c.setTransform(canvas.width / 370, 0, 0, canvas.height / 300, 0, 0)
    c.clearRect(0, 0, 370, 300)
    const stream = elapsed < 1.6 ? Math.min(1, elapsed * 6, (1.6 - elapsed) * 5) : 0
    drawGlass(c, kind, f, t, stream)
  }
  function play(type, animate = true) {
    kind = type
    level = looks[kind][2]
    elapsed = paused || !animate ? 2 : 0
    f.fill = elapsed ? level : 0
    f.energy = 0
    last = 0
    paint()
  }
  function tick(now) {
    const delta = last ? (now - last) / 1000 : 0.016
    if (delta >= (elapsed < 2 || start || f.energy > 0.15 ? 0.014 : 0.032)) {
      const dt = Math.min(0.06, delta)
      last = now
      t += dt
      elapsed += dt
      f.fill = level * smooth(Math.min(1, elapsed / 1.6))
      if (elapsed < 1.6) f.energy = Math.min(1, elapsed * 4)
      integrate(f, target, dt)
      paint()
    }
    frame = requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame)
    last = 0
    if (!paused && !document.hidden && visible) frame = requestAnimationFrame(tick)
    else paint()
  }
  const size = new ResizeObserver(() => {
    const dpr = Math.min(devicePixelRatio, 2.5)
    canvas.width = Math.round(canvas.clientWidth * dpr)
    canvas.height = Math.round(canvas.clientHeight * dpr)
    paint()
  })
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  size.observe(canvas)
  observer.observe(canvas)
  on(document, 'visibilitychange', sync)
  on(poster, 'load', paint)
  on(canvas, 'pointerdown', (e) => {
    if (paused) return
    start = { x: e.clientX, y: e.clientY }
    canvas.setPointerCapture(e.pointerId)
    impulse(f, 0.86, 0.54)
  })
  on(canvas, 'pointermove', (e) => {
    if (!start) return
    const x = clamp((e.clientX - start.x) * 0.004, -0.29, 0.29)
    const z = clamp((e.clientY - start.y) * 0.002, -0.16, 0.16)
    impulse(f, (target.x - x) * 3, (target.z - z) * 2)
    target.x = x
    target.z = z
  })
  on(canvas, 'lostpointercapture', () => {
    start = null
    target.x = target.z = 0
  })
  on(canvas, 'keydown', (e) => {
    if (paused) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      play(kind)
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      impulse(f, e.key === 'ArrowLeft' ? -3 : 3, 1)
    }
  })
  play(kind, pour)
  sync()
  return {
    play,
    tilt(x, z) {
      if (!start) {
        target.x = clamp(x, -0.29, 0.29)
        target.z = clamp(z, -0.16, 0.16)
      }
    },
    dispose() {
      controller.abort()
      size.disconnect()
      observer.disconnect()
      cancelAnimationFrame(frame)
    },
  }
}
