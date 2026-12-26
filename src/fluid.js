// État physique du récipient, de la surface libre et de l'onde d'impact.
// x, z en radians, volumes exprimés en fractions de la capacité du verre.
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const smooth = (t) => t * t * (3 - 2 * t)

export function createFluid(fill = 0) {
  return { fill, tilt: 0, depth: 0, speed: 0, pitch: 0, x: 0, z: 0, vx: 0, vz: 0, energy: 0 }
}

export function impulse(f, x, z) {
  f.vx = clamp(f.vx + x, -4, 4)
  f.vz = clamp(f.vz + z, -4, 4)
  f.energy = Math.min(1, f.energy + Math.hypot(x, z) * 0.28)
}

export function integrate(f, target, dt) {
  // Sous-pas bornés pour garder un amortissement stable sur écrans à faible fréquence.
  let remaining = clamp(dt, 0, 0.08)
  while (remaining > 0) {
    const h = Math.min(remaining, 1 / 120)
    f.speed += (180 * (target.x - f.tilt) - 19 * f.speed) * h
    f.pitch += (160 * (target.z - f.depth) - 18 * f.pitch) * h
    f.tilt += f.speed * h
    f.depth += f.pitch * h
    f.vx += (-52 * (f.x + f.tilt) - 3.9 * f.vx - 3 * f.speed) * h
    f.vz += (-58 * (f.z + f.depth) - 4.2 * f.vz - 3 * f.pitch) * h
    f.x = clamp(f.x + f.vx * h, -0.52, 0.52)
    f.z = clamp(f.z + f.vz * h, -0.46, 0.46)
    f.energy *= Math.exp(-1.6 * h)
    remaining -= h
  }
}

// Intégration de la section circulaire. Le niveau d'un verre évasé est non linéaire.
export function profileHeight(points, fill) {
  const sums = [0]
  for (let i = 1; i < points.length; ++i) {
    const [y, a] = points[i - 1],
      [top, b] = points[i]
    sums.push(sums.at(-1) + (top - y) * (a * a + a * b + b * b))
  }
  const volume = clamp(fill, 0, 1) * sums.at(-1)
  const i = Math.max(
    1,
    sums.findIndex((n) => n >= volume),
  )
  const [y, a] = points[i - 1],
    [top, b] = points[i]
  const u = (volume - sums[i - 1]) / (sums[i] - sums[i - 1])
  const t = a === b ? u : (Math.cbrt(a * a * a + u * (b * b * b - a * a * a)) - a) / (b - a)
  return y + t * (top - y)
}
