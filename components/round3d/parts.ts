/**
 * Turns a line of cartridge-data into the solid parts of a round, in millimetres.
 * Every turned part is a closed outline [radius, height] spun around the axis; the shader
 * can open a wedge in it to show the inside. Height 0 is the base of the case.
 *
 * Diameters and lengths come from the data table. Wall thickness, seating depth and the
 * powder charge are drawn to look right and are not specifications.
 */
import { cartridges, shells, Cartridge } from '../cartridge-data'

export type Point = [number, number]
export type Material = 'brass' | 'copper' | 'lead' | 'nickel' | 'hull' | 'wad' | 'priming' | 'powder' | 'shot'

export interface Turned {
  material: Material
  outline: Point[]
  /** outline when fully exploded, same number of points (the crimp unfolding) */
  opened?: Point[]
  /** how far the wedge opens, 0 to 1 of the stage's cut angle */
  cut?: number
  /** radius and height of the flat face that carries the headstamp */
  stamp?: boolean
  slits?: number
}
export interface Grains {
  material: Material
  shape: 'stick' | 'flake' | 'ball'
  size: number
  positions: Float32Array
}
export interface Part {
  id: 'bullet' | 'powder' | 'case' | 'primer' | 'priming' | 'shot' | 'wad' | 'hull' | 'head'
  bottom: number
  top: number
  radius: number
  turned: Turned[]
  grains?: Grains
}
export interface Round {
  name: string
  length: number
  radius: number
  hull?: string
  /** height of the shoulder on a bottleneck case */
  shoulder?: number
  /** top to bottom */
  parts: Part[]
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** repeatable random numbers, so a round looks the same every time */
function random(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

/** radius of an outline (listed bottom to top) at a height */
function radiusAt(points: Point[], y: number) {
  for (let i = 1; i < points.length; i++) {
    const [r0, y0] = points[i - 1]
    const [r1, y1] = points[i]
    if (y >= y0 && y <= y1 && y1 > y0) {
      return lerp(r0, r1, (y - y0) / (y1 - y0))
    }
  }
  return points[points.length - 1][0]
}

function curve(from: Point, c1: Point, c2: Point, to: Point, steps = 14): Point[] {
  const out: Point[] = []
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const u = 1 - t
    const at = (k: 0 | 1) =>
      u * u * u * from[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * to[k]
    out.push([at(0), at(1)])
  }
  return out
}

/** bullet side, bottom to top, matching the 2D drawing's nose shapes */
function bulletSide(half: number, seat: number, mouth: number, top: number, shape: Cartridge['bullet'], boat: boolean) {
  const nose = top - mouth
  const heel: Point[] = boat
    ? [
        [half * 0.8, seat],
        [half, seat + half * 1.1],
      ]
    : [
        [half * 0.94, seat],
        [half, seat + half * 0.12],
      ]
  if (shape === 'pointed') {
    const start: Point = [half, mouth + nose * 0.14]
    return [...heel, start, ...curve(start, [half * 0.96, mouth + nose * 0.5], [half * 0.55, mouth + nose * 0.8], [half * 0.1, top], 20)]
  }
  if (shape === 'flat') {
    const start: Point = [half, mouth + nose * 0.25]
    return [...heel, start, ...curve(start, [half * 0.98, mouth + nose * 0.6], [half * 0.75, mouth + nose * 0.88], [half * 0.52, top], 14)]
  }
  const start: Point = [half, mouth + nose * 0.22]
  return [...heel, start, ...curve(start, [half, mouth + nose * 0.7], [half * 0.55, top], [0.02, top], 20)]
}

/** shrink a side towards the axis to get the core under a jacket */
const inset = (side: Point[], by: number, floor: number, ceiling: number): Point[] =>
  side.map(([r, y]) => [Math.max(r - by, 0.01), Math.min(Math.max(y, floor), ceiling)] as Point)

const solid = (side: Point[]): Point[] => [[0, side[0][1]], ...side, [0, side[side.length - 1][1]]]

/** scatter grains inside a cavity */
function fill(
  count: number,
  bottom: number,
  top: number,
  radius: (y: number) => number,
  size: number,
  seed: number,
  spacing = 0
) {
  const rnd = random(seed)
  const out: number[] = []
  let tries = 0
  while (out.length < count * 3 && tries++ < count * 60) {
    const y = lerp(bottom, top, rnd())
    const max = Math.max(radius(y) - size * 0.6, 0.05)
    const r = max * Math.sqrt(rnd())
    const a = rnd() * Math.PI * 2
    const p = [r * Math.cos(a), y, r * Math.sin(a)]
    let free = true
    for (let i = 0; spacing && free && i < out.length; i += 3) {
      const [dx, dy, dz] = [out[i] - p[0], out[i + 1] - p[1], out[i + 2] - p[2]]
      free = dx * dx + dy * dy + dz * dz > spacing * spacing
    }
    if (free) {
      out.push(...p)
    }
  }
  return new Float32Array(out)
}

function cartridgeParts(name: string, spec: Cartridge): Round {
  const [bulletD, neckD, shoulderD, baseD, rimD, caseLength, length] = spec.mm
  const [half, neck, shoulder, base, rim] = [bulletD, neckD, shoulderD, baseD, rimD].map((d) => d / 2)
  const rimfire = spec.family === 'rimfire'
  const rimTop = rimfire ? 1.05 : 1.3
  const chamfer = 0.18

  // ---- outside of the case, bottom to top
  const outside: Point[] = [
    [rim - chamfer, 0],
    [rim, chamfer],
    [rim, rimTop - chamfer],
    [rim - chamfer, rimTop],
  ]
  if (spec.rimmed) {
    outside.push([base, rimTop + 0.05])
  } else {
    const groove = Math.min(base, rim) * 0.86
    outside.push([groove, rimTop + 0.1], [groove, rimTop + 1.1], [base, rimTop + 1.9])
  }
  if (spec.belted) {
    outside.push([rim, rimTop + 2.0], [rim, rimTop + 5.2], [base, rimTop + 5.4])
  }
  if (shoulder) {
    const neckStart = caseLength - bulletD * 0.95
    const bodyEnd = neckStart - (shoulder - neck) / Math.tan(0.44)
    outside.push([shoulder, bodyEnd], [neck, neckStart])
  }
  outside.push([neck, caseLength])

  // ---- inside of the case
  const wall = Math.min(0.42, base * 0.09)
  const web = rimfire ? 0.45 : Math.min(4.4, caseLength * 0.2)
  const pocket = base > 9.5 ? 4 : base > 5.25 ? 2.67 : Math.min(2.22, base * 0.62)
  const pocketDepth = Math.min(3, web * 0.7)
  const wallAt = (y: number) => lerp(wall * 2.6, wall, Math.min((y - web) / (caseLength * 0.35), 1))
  const mouth: Point = [Math.max(neck - wall, half * 0.97), caseLength]
  const inside: Point[] = []
  if (rimfire) {
    inside.push([0.01, web], [rim - wall * 1.1, web], [rim - wall * 1.1, rimTop - wall], [base - wall * 1.4, rimTop + 0.4])
  } else {
    inside.push([0.01, web], [base * 0.5, web], [base - wallAt(web + 1.6), web + 1.6])
  }
  outside
    .filter(([, y]) => y > web + 2.2 && y < caseLength)
    .forEach(([r, y]) => inside.push([Math.min(r, base) - wallAt(y), y]))
  inside.push(mouth)

  const bottomFace: Point[] = rimfire
    ? [[0, 0]]
    : [
        [0.85, web],
        [0.85, pocketDepth],
        [pocket, pocketDepth],
        [pocket, 0],
      ]
  const inner = rimfire ? inside.slice() : [[0.85, web] as Point, ...inside.slice(1)]
  const caseOutline: Point[] = [...(rimfire ? bottomFace : bottomFace.slice(1)), ...outside, ...inner.reverse()]

  // ---- bullet, seated in the neck
  const flush = length - caseLength < 0.5 // the Nagant hides its bullet inside the case
  const seatDepth = Math.min(bulletD * 1.05, caseLength * 0.4)
  const bulletTop = flush ? caseLength - 0.6 : length
  const bulletMouth = flush ? caseLength - bulletD * 0.9 : caseLength
  const seat = bulletMouth - seatDepth
  const side = bulletSide(half * 0.995, seat, bulletMouth, bulletTop, spec.bullet, spec.bullet === 'pointed' && !rimfire)
  const jacket = Math.max(0.35, half * 0.13)
  const bulletParts: Turned[] = spec.lead
    ? [{ material: 'lead', outline: solid(side), cut: 0 }]
    : [
        { material: 'copper', outline: [...side, ...inset(side, jacket, seat + 0.05, bulletTop - jacket * 2.4).reverse()], cut: 1 },
        { material: 'lead', outline: solid(inset(side, jacket * 1.02, seat + 0.06, bulletTop - jacket * 2.5)), cut: 0.86 },
      ]

  const chamber = inside.filter(([, y]) => y >= web).sort((a, b) => a[1] - b[1])
  const pistol = spec.family !== 'rifle'
  const grain = pistol ? Math.min(0.9, base * 0.17) : Math.min(1, base * 0.16)
  const powderTop = Math.max(seat - 0.4, web + 2)
  const parts: Part[] = [
    { id: 'bullet', bottom: seat, top: bulletTop, radius: half, turned: bulletParts },
    {
      id: 'powder',
      bottom: web,
      top: powderTop,
      radius: base,
      turned: [],
      grains: {
        material: 'powder',
        shape: pistol ? 'flake' : 'stick',
        size: grain,
        positions: fill(pistol ? 420 : 760, web + 0.3, powderTop, (y) => radiusAt(chamber, y), grain, 7 + name.length),
      },
    },
    {
      id: 'case',
      bottom: 0,
      top: caseLength,
      radius: rim,
      turned: [{ material: 'brass', outline: caseOutline, cut: 1, stamp: true }],
    },
  ]
  if (rimfire) {
    const r = rim - wall * 1.1
    parts.push({
      id: 'priming',
      bottom: web,
      top: rimTop,
      radius: r,
      turned: [
        {
          material: 'priming',
          outline: [
            [r - 1.05, web],
            [r, web],
            [r, web + 0.42],
            [r - 0.55, web + 0.42],
          ],
          cut: 0,
        },
      ],
    })
  } else {
    const p = pocket * 0.985
    const t = 0.32
    parts.push({
      id: 'primer',
      bottom: 0,
      top: pocketDepth,
      radius: p,
      turned: [
        {
          material: 'nickel',
          outline: [[0, 0.02], [p - 0.35, 0.02], [p, 0.35], [p, pocketDepth - 0.1], [p - t, pocketDepth - 0.1], [p - t, t + 0.2], [0, t + 0.1]],
          cut: 1,
        },
        {
          material: 'priming',
          outline: [[0, t + 0.12], [p - t - 0.04, t + 0.22], [p - t - 0.04, t + 0.85], [0, t + 0.75]],
          cut: 0.9,
        },
        {
          material: 'brass',
          outline: [[0, pocketDepth * 0.5], [p * 0.5, pocketDepth * 0.72], [p - t - 0.04, pocketDepth * 0.78], [p - t - 0.04, pocketDepth - 0.12], [0, pocketDepth - 0.12]],
          cut: 0.8,
        },
      ],
    })
  }
  return { name, length, radius: Math.max(base, rim, shoulder), shoulder: shoulder ? caseLength - bulletD * 0.95 : 0, parts }
}

function shellParts(name: string, { mm, hull }: { mm: number[]; hull: string }): Round {
  const [hullR, baseR, rimR] = mm.slice(0, 3).map((d) => d / 2)
  const length = mm[3]
  const wall = 0.75
  const inner = hullR - wall
  const headTop = Math.min(16, hullR * 1.6)
  const pocket = 3.1
  const baseWad = 7
  const powderTop = baseWad + Math.min(9, length * 0.13)
  const cupBottom = powderTop + length * 0.17
  const cupTop = length - 5
  const cupR = inner - 0.15
  const cupWall = 0.7
  const pellet = Math.min(3.3, hullR * 0.36)
  const fold = length - 2.6

  const parts: Part[] = [
    {
      id: 'shot',
      bottom: cupBottom + 1.4,
      top: cupTop - 0.5,
      radius: cupR,
      turned: [],
      grains: {
        material: 'shot',
        shape: 'ball',
        size: pellet,
        positions: fill(210, cupBottom + 1.4 + pellet / 2, cupTop - 0.4, () => cupR - cupWall - pellet * 0.1, pellet * 0.62, 11, pellet * 0.86),
      },
    },
    {
      id: 'wad',
      bottom: powderTop,
      top: cupTop,
      radius: cupR,
      turned: [
        {
          material: 'wad',
          outline: [[0, cupBottom], [cupR, cupBottom], [cupR, cupTop], [cupR - cupWall, cupTop], [cupR - cupWall, cupBottom + 1.2], [0, cupBottom + 1.2]],
          slits: 4,
        },
        { material: 'wad', outline: solid([[cupR * 0.32, powderTop + 1.6], [cupR * 0.24, (powderTop + cupBottom) / 2], [cupR * 0.32, cupBottom]]) },
        {
          material: 'wad',
          outline: [[0, powderTop + 0.9], [cupR - 0.8, powderTop], [cupR, powderTop], [cupR, powderTop + 2], [cupR * 0.8, powderTop + 2.4], [0, powderTop + 2.4]],
        },
      ],
    },
    {
      id: 'powder',
      bottom: baseWad,
      top: powderTop,
      radius: inner,
      turned: [],
      grains: {
        material: 'powder',
        shape: 'flake',
        size: Math.min(1.5, hullR * 0.16),
        positions: fill(460, baseWad + 0.4, powderTop - 0.3, () => inner - 0.3, 1.2, 23),
      },
    },
    {
      id: 'hull',
      bottom: 1.8,
      top: length,
      radius: hullR,
      turned: [
        {
          material: 'hull',
          // the last six points are the crimp: folded in when loaded, a straight tube once opened
          outline: [[pocket + 0.3, 1.8], [hullR - 0.45, 1.8], [hullR, 2.4], [hullR, length - 1.4], [hullR - 0.7, length - 0.2], [hullR - 1.6, length], [hullR - 2.3, fold + 1.2], [0.5, fold + 0.6], [0.5, fold], [hullR - 2.6, fold], [inner, length - 4.4], [inner, baseWad + 1.5], [inner * 0.6, baseWad], [pocket + 0.3, baseWad]],
          opened: [[pocket + 0.3, 1.8], [hullR - 0.45, 1.8], [hullR, 2.4], [hullR, length - 1.4], [hullR, length + 1.5], [hullR, length + 4], [hullR, length + hullR * 0.72], [hullR - 0.1, length + hullR * 0.8], [inner + 0.1, length + hullR * 0.8], [inner, length + hullR * 0.72], [inner, length - 4.4], [inner, baseWad + 1.5], [inner * 0.6, baseWad], [pocket + 0.3, baseWad]],
          cut: 0.75,
        },
      ],
    },
    {
      id: 'head',
      bottom: 0,
      top: headTop,
      radius: rimR,
      turned: [
        {
          material: 'brass',
          outline: [[pocket, 0], [rimR - 0.25, 0], [rimR, 0.25], [rimR, 1.35], [rimR - 0.2, 1.6], [baseR, 1.7], [baseR, headTop - 0.2], [baseR - 0.1, headTop], [hullR + 0.02, headTop], [hullR + 0.02, 1.75], [pocket, 1.75]],
          cut: 1,
          stamp: true,
        },
      ],
    },
    {
      id: 'primer',
      bottom: 0,
      top: 7.4,
      radius: pocket + 0.7,
      turned: [
        {
          material: 'nickel',
          outline: [[0, 0.05], [pocket + 0.55, 0.05], [pocket + 0.7, 0.3], [pocket + 0.7, 0.9], [pocket - 0.04, 1], [pocket - 0.04, 6.6], [pocket - 0.6, 7.4], [0.8, 7.4], [0.8, 6.9], [pocket - 0.6, 6.3], [pocket - 0.6, 1.2], [0, 1.1]],
          cut: 1,
        },
      ],
    },
  ]
  return { name, length, radius: rimR, hull, parts }
}

export function buildRound(name: string): Round | null {
  if (cartridges[name]) {
    return cartridgeParts(name, cartridges[name])
  }
  return shells[name] ? shellParts(name, shells[name]) : null
}
