import { Point } from './parts'

export interface TurnedMesh {
  data: Float32Array
  index: Uint16Array
}
/** floats per vertex: point 2, normal 2, opened point 2, opened normal 2, turn/cap/inner 3 */
export const TURNED_STRIDE = 11

const area = (p: Point[]) =>
  p.reduce((sum, [r, y], i) => {
    const [r2, y2] = p[(i + 1) % p.length]
    return sum + r * y2 - r2 * y
  }, 0) / 2

/** outward normal of every edge */
function edgeNormals(p: Point[], ccw: boolean): Point[] {
  return p.map(([r, y], i) => {
    const [r2, y2] = p[(i + 1) % p.length]
    const len = Math.hypot(r2 - r, y2 - y) || 1
    const s = ccw ? 1 : -1
    return [((y2 - y) / len) * s, (-(r2 - r) / len) * s] as Point
  })
}

/** normal at one end of an edge, blended with its neighbour unless the corner is sharp */
function blend(a: Point, b: Point): Point {
  if (a[0] * b[0] + a[1] * b[1] < 0.8) {
    return a
  }
  const n: Point = [a[0] + b[0], a[1] + b[1]]
  const len = Math.hypot(n[0], n[1]) || 1
  return [n[0] / len, n[1] / len]
}

/** ear clipping, enough for these small simple outlines */
function triangulate(p: Point[], ccw: boolean): number[] {
  const left = p.map((_, i) => i)
  const out: number[] = []
  const cross = (a: Point, b: Point, c: Point) =>
    ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * (ccw ? 1 : -1)
  let guard = p.length * p.length
  while (left.length > 3 && guard-- > 0) {
    let clipped = false
    for (let i = 0; i < left.length; i++) {
      const [ia, ib, ic] = [left[(i + left.length - 1) % left.length], left[i], left[(i + 1) % left.length]]
      const [a, b, c] = [p[ia], p[ib], p[ic]]
      if (cross(a, b, c) <= 1e-9) {
        if (Math.abs(cross(a, b, c)) <= 1e-9) {
          left.splice(i, 1) // on a straight line, nothing to draw
          clipped = true
          break
        }
        continue
      }
      const blocked = left.some(
        (k) =>
          k !== ia && k !== ib && k !== ic && cross(a, b, p[k]) > 1e-9 && cross(b, c, p[k]) > 1e-9 && cross(c, a, p[k]) > 1e-9
      )
      if (!blocked) {
        out.push(ia, ib, ic)
        left.splice(i, 1)
        clipped = true
        break
      }
    }
    if (!clipped) {
      break
    }
  }
  return left.length >= 3 ? [...out, left[0], left[1], left[2]] : out
}

export function turnedMesh(outline: Point[], opened: Point[] = outline, segments = 72): TurnedMesh {
  const ccw = area(outline) > 0
  const normals = edgeNormals(outline, ccw)
  const openNormals = edgeNormals(opened, area(opened) > 0)
  const count = outline.length
  const drawn = outline.map((p, i) => i).filter((i) => outline[i][0] >= 0.02 || outline[(i + 1) % count][0] >= 0.02) // the rest run along the axis
  const faces = triangulate(opened, area(opened) > 0)
  const data = new Float32Array((drawn.length * (segments + 1) * 2 + count * 2) * TURNED_STRIDE)
  const index = new Uint16Array(drawn.length * segments * 6 + faces.length * 2)
  let vertex = 0
  let v = 0
  let k = 0

  drawn.forEach((i) => {
    const j = (i + 1) % count
    const before = (i + count - 1) % count
    const inner = normals[i][0] < -0.2 ? 1 : 0
    const ends = [
      [...outline[i], ...blend(normals[i], normals[before]), ...opened[i], ...blend(openNormals[i], openNormals[before])],
      [...outline[j], ...blend(normals[i], normals[j]), ...opened[j], ...blend(openNormals[i], openNormals[j])],
    ]
    for (let s = 0; s <= segments; s++) {
      for (let e = 0; e < 2; e++) {
        data.set(ends[e], v)
        data[v + 8] = s / segments
        data[v + 10] = inner
        v += TURNED_STRIDE
      }
      if (s < segments) {
        const at = vertex + s * 2
        index[k++] = at
        index[k++] = at + 1
        index[k++] = at + 2
        index[k++] = at + 1
        index[k++] = at + 3
        index[k++] = at + 2
      }
    }
    vertex += (segments + 1) * 2
  })

  // flat faces at both sides of the cut
  ;[0, 1].forEach((turn) => {
    outline.forEach((p, i) => {
      data.set([...p, 0, 0, ...opened[i], 0, 0, turn, turn ? 1 : -1, 0], v)
      v += TURNED_STRIDE
    })
    faces.forEach((f) => (index[k++] = vertex + f))
    vertex += count
  })
  return { data, index }
}

/** position + normal, 6 floats per vertex, no index */
export function grainMesh(shape: 'stick' | 'flake' | 'ball'): Float32Array {
  const out: number[] = []
  const tri = (...points: [number[], number[]][]) => points.forEach(([p, n]) => out.push(...p, ...n))
  if (shape === 'ball') {
    const at = (i: number, j: number): [number[], number[]] => {
      const a = (i / 14) * Math.PI
      const b = (j / 20) * Math.PI * 2
      const n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]
      return [n.map((v) => v * 0.5), n]
    }
    for (let i = 0; i < 14; i++) {
      for (let j = 0; j < 20; j++) {
        tri(at(i, j), at(i + 1, j), at(i, j + 1), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1))
      }
    }
    return new Float32Array(out)
  }
  const [radius, half] = shape === 'stick' ? [0.32, 0.72] : [0.55, 0.1]
  const sides = 9
  for (let s = 0; s < sides; s++) {
    const [a, b] = [s, s + 1].map((k) => (k / sides) * Math.PI * 2)
    const ring = (t: number, y: number) => [Math.cos(t) * radius, y, Math.sin(t) * radius]
    const out2 = (t: number) => [Math.cos(t), 0, Math.sin(t)]
    tri([ring(a, -half), out2(a)], [ring(a, half), out2(a)], [ring(b, half), out2(b)])
    tri([ring(a, -half), out2(a)], [ring(b, half), out2(b)], [ring(b, -half), out2(b)])
    ;[half, -half].forEach((y) => {
      const n = [0, Math.sign(y), 0]
      tri([[0, y, 0], n], [ring(a, y), n], [ring(b, y), n])
    })
  }
  return new Float32Array(out)
}
