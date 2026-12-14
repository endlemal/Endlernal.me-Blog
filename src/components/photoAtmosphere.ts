type RGB = [number, number, number]
type Sample = ReturnType<typeof sample>

function glowLight(x: number, y: number, rx: number, ry: number, color: number[], power: number) {
  return {
    x,
    y,
    rx,
    ry,
    color: color.map(c => c * power),
  }
}

function strongest(a: Sample, b: Sample) {
  return a.weight >= b.weight
    ? a
    : b
}

function sample() {
  return {
    weight: 0,
    x: 0,
    y: 0,
    rgb: [0, 0, 0] as RGB,
  }
}

function add(target: Sample, weight: number, x: number, y: number, r: number, g: number, b: number) {
  target.weight += weight
  target.x += weight * x
  target.y += weight * y
  target.rgb[0] += weight * r
  target.rgb[1] += weight * g
  target.rgb[2] += weight * b
}

function hue(rgb: RGB): RGB {
  const low = Math.min(...rgb)
  const range = Math.max(...rgb) - low || 1
  return rgb.map(value => ((value - low) / range) ** 0.85) as RGB
}

function sameFamily(a: number, b: number, bins: number) {
  const distance = Math.abs(a - b)
  return Math.min(distance, bins - distance) <= 1
}

// A broad field of colour gives the lightbox a stable key light. A small,
// bright object (e.g. a sign) can tint the reflection without moving the key.
function broadLighting(area: Sample, count: number, accent?: Sample) {
  const primary = area.rgb.map(c => c / area.weight)
  const glow = Math.min(1, 0.65 + 0.65 * area.weight / count)
  const base = accent
    ? primary.map(t => 18 + 36 * t)
    : primary.map(t => 14 + 62 * t)
  const key = accent
    ? primary.map(t => 148 + 21 * t)
    : primary.map(t => 96 + 102 * t ** 0.85)
  const reflection = accent
    ? hue(accent.rgb).map(t => 52 + 106 * t ** 1.3)
    : primary.map(t => 72 + 38 * Math.sqrt(t))
  const x = accent
    ? 0.5 + (accent.x / accent.weight - 0.5) * 0.6
    : 0.55
  const power = accent
    ? Math.min(1, Math.sqrt(accent.weight / count) / 11)
    : glow
  return {
    base,
    lights: [
      glowLight(0.21, 0.15, 0.19, 0.24, key, glow),
      glowLight(x, 0.82, 0.21, 0.26, reflection, power),
      glowLight(0.73, 0.54, 0.11, 0.235, primary.map(t => 86 - 9 * t), glow),
      glowLight(0.88, 0.23, 0.14, 0.25, primary.map(t => 10 + 24 * t), glow),
    ],
  }
}

function lighting(colors: Sample[], corners: Sample[], families: Sample[], count: number) {
  const vivid = colors.reduce(strongest)
  const index = colors.indexOf(vivid)
  const area = families.reduce(strongest)
  const strength = Math.min(1, Math.sqrt(vivid.weight / count) / 22)

  // Preserve a contrasting reflection when the most vivid hue covers
  // much less of the photograph than the dominant colour family.
  if (!sameFamily(index, families.indexOf(area), colors.length)
    && area.weight > Math.max(count * 0.2, families[index].weight * 1.5)) {
    return broadLighting(area, count, vivid)
  }

  // When one hue covers two thirds of the frame, reflect its softer tones.
  if (area.weight >= count * 2 / 3 && strength === 1)
    return broadLighting(area, count)

  const key = corners.reduce(strongest)
  const x = key.x / (key.weight || 1)
  const y = key.y / (key.weight || 1)
  const edge = Number(y > 0.5)
  const accent = colors.filter((_, i) => !sameFamily(index, i, colors.length)).reduce(strongest)
  const secondary = hue(accent.rgb)
  const power = Math.min(1, Math.sqrt(accent.weight / count) / 11)
  const offset = accent.x / (accent.weight || 1) - 0.5

  // Let nearly monochrome photographs approach a neutral charcoal background.
  const primary = hue(vivid.rgb).map(c => 0.25 + (c - 0.25) * strength)
  const glow = Math.min(1, 0.48 + 4 * key.weight / count)
  const reflection = primary.map((t, i) => 33 + 17 * t + 117 * secondary[i])
  return {
    base: primary.map(t => 20 + 61 * t),
    lights: [
      glowLight(x, (y + edge) / 2, 0.22, 0.25, primary.map(t => 141 + 24 * t), glow),
      glowLight(0.5 + offset * 0.2, accent.y / (accent.weight || 1), 0.21, 0.33, reflection, power),
      glowLight(1 - x, 0.54, 0.19, 0.34, primary.map(t => 32 + 12 * t), glow),
    ],
  }
}

// Paint a small opaque color field so a new fade can start from any intermediate frame.
export function paintAtmosphere(ctx: CanvasRenderingContext2D, image: HTMLImageElement) {
  const { width, height } = ctx.canvas
  ctx.drawImage(image, 0, 0, width, height)
  const frame = ctx.getImageData(0, 0, width, height)
  const { data } = frame
  const colors = Array.from({ length: 12 }, sample)
  const corners = Array.from({ length: 4 }, sample)
  const families = colors.map(sample)
  const count = width * height

  for (let i = 0; i < count; i++) {
    const x = (i % width + 0.5) / width
    const y = (Math.floor(i / width) + 0.5) / height
    const r = data[i * 4]
    const g = data[i * 4 + 1]
    const b = data[i * 4 + 2]
    const light = (0.213 * r + 0.715 * g + 0.072 * b) / 255
    const quadrant = Number(x >= 0.5) + 2 * Number(y >= 0.5)
    add(corners[quadrant], light ** 3, x, y, r, g, b)

    // Weight hue by chroma so white sky and grey pavement contribute light, not tint.
    const low = Math.min(r, g, b)
    const chroma = Math.max(r, g, b) - low
    const angle = Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b)
    const bin = (Math.round(angle * 6 / Math.PI) + 12) % 12
    add(colors[bin], chroma ** 2, x, y, r, g, b)

    // A small vivid patch can win the chroma vote over an entire landscape.
    // Count each pixel at most once per hue family, discounting near-greys.
    if (chroma > 0) {
      const coverage = Math.min(chroma / 24, 1) ** 2
      for (let offset = -1; offset <= 1; offset++) {
        const family = families[(bin + offset + colors.length) % colors.length]
        add(family, coverage, x, y, (r - low) / chroma, (g - low) / chroma, (b - low) / chroma)
      }
    }
  }

  const field = lighting(colors, corners, families, count)
  // The outer tenth of each edge is overscan for the CSS blur.
  for (let i = 0; i < count; i++) {
    const u = ((i % width + 0.5) / width - 0.5) * 1.25 + 0.5
    const v = ((Math.floor(i / width) + 0.5) / height - 0.5) * 1.25 + 0.5
    let [r, g, b] = field.base
    for (const source of field.lights) {
      const dx = (u - source.x) / source.rx
      const dy = (v - source.y) / source.ry
      const gain = Math.exp(-dx * dx - dy * dy)
      r += source.color[0] * gain
      g += source.color[1] * gain
      b += source.color[2] * gain
    }
    data[i * 4] = r
    data[i * 4 + 1] = g
    data[i * 4 + 2] = b
    data[i * 4 + 3] = 255
  }
  ctx.putImageData(frame, 0, 0)
}
