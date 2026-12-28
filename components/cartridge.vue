<template>
  <svg
    v-if="drawing"
    class="cartridge"
    :viewBox="viewBox"
    :style="size"
    aria-hidden="true"
    focusable="false"
  >
    <g :transform="transform">
      <path v-for="(part, i) in drawing.parts" :key="i" :d="part.d" :fill="part.fill" :class="part.kind" />
      <text
        v-if="drawing.print"
        y="24"
        text-anchor="middle"
        class="hull-print nose"
        :class="{ dark: drawing.darkPrint, small: drawing.print.length > 2 }"
      >
        {{ drawing.print }}
      </text>
    </g>
  </svg>
</template>

<script lang="ts">
import { Vue, Component, Prop } from 'vue-property-decorator'
import { cartridges, shells, Cartridge as Spec } from './cartridge-data'

interface Part {
  d: string
  fill: string
  /** which part moves when the drawing opens */
  kind?: string
}
interface Drawing {
  length: number
  width: number
  parts: Part[]
  /** lettering on a shotgun hull */
  print?: string
  darkPrint?: boolean
}

const paint = (name: string) => `url(#paint-${name})`
const n = (value: number) => +value.toFixed(2)

/** symmetrical slice of a turned part: half-width a at y1 to half-width b at y2 */
const slice = (a: number, y1: number, b: number, y2: number) =>
  `M${n(-a)} ${n(y1)}H${n(a)}L${n(b)} ${n(y2)}H${n(-b)}Z`

function bulletPath(half: number, y: number, shape: Spec['bullet']) {
  if (shape === 'pointed') {
    const tip = half * 0.1
    const seat = y * 0.86
    return `M${n(-half)} ${n(y)}V${n(seat)}C${n(-half * 0.96)} ${n(y * 0.5)} ${n(-half * 0.55)} ${n(y * 0.2)} ${n(-tip)} 0H${n(tip)}C${n(half * 0.55)} ${n(y * 0.2)} ${n(half * 0.96)} ${n(y * 0.5)} ${n(half)} ${n(seat)}V${n(y)}Z`
  }
  if (shape === 'flat') {
    const tip = half * 0.52
    return `M${n(-half)} ${n(y)}V${n(y * 0.75)}C${n(-half * 0.98)} ${n(y * 0.4)} ${n(-half * 0.75)} ${n(y * 0.12)} ${n(-tip)} 0H${n(tip)}C${n(half * 0.75)} ${n(y * 0.12)} ${n(half * 0.98)} ${n(y * 0.4)} ${n(half)} ${n(y * 0.75)}V${n(y)}Z`
  }
  return `M${n(-half)} ${n(y)}V${n(y * 0.78)}C${n(-half)} ${n(y * 0.3)} ${n(-half * 0.55)} 0 0 0S${n(half)} ${n(y * 0.3)} ${n(half)} ${n(y * 0.78)}V${n(y)}Z`
}

function drawCartridge(spec: Spec): Drawing {
  const [bullet, neck, shoulder, base, rim, caseLength, length] = spec.mm
  const [neckHalf, shoulderHalf, baseHalf, rimHalf] = [neck, shoulder, base, rim].map((d) => d / 2)
  const mouth = length - caseLength
  const rimTop = length - 1.3
  const bodyEnd = spec.rimmed ? rimTop : rimTop - 2
  const brass = paint('brass')
  const parts: Part[] = []

  if (mouth > 0) {
    parts.push({ d: bulletPath(bullet / 2, mouth, spec.bullet), fill: paint(spec.lead ? 'lead' : 'copper'), kind: 'nose' })
  }
  if (shoulder) {
    const neckEnd = mouth + bullet * 0.95
    const shoulderEnd = neckEnd + (shoulderHalf - neckHalf) / Math.tan(0.44)
    parts.push({ d: slice(neckHalf, mouth, neckHalf, neckEnd), fill: paint('brass-neck') })
    parts.push({ d: slice(neckHalf, neckEnd, shoulderHalf, shoulderEnd), fill: paint('brass-shade') })
    parts.push({ d: slice(shoulderHalf, shoulderEnd, baseHalf, bodyEnd), fill: brass })
  } else {
    parts.push({ d: slice(neckHalf, mouth, baseHalf, bodyEnd), fill: brass })
  }
  if (!spec.rimmed) {
    parts.push({ d: slice(baseHalf * 0.86, bodyEnd, baseHalf * 0.86, rimTop), fill: paint('brass-shade') })
  }
  if (spec.belted) {
    parts.push({ d: slice(rimHalf, bodyEnd - 3.4, rimHalf, bodyEnd), fill: paint('brass-shade') })
  }
  parts.push({ d: slice(rimHalf, rimTop, rimHalf, length), fill: brass })
  return { length, width: Math.max(base, rim, shoulder), parts }
}

function drawShell({ mm, hull }: { mm: number[]; hull: string }): Drawing {
  const [hullHalf, baseHalf, rimHalf] = mm.slice(0, 3).map((d) => d / 2)
  const length = mm[3]
  const brassTop = length - Math.min(16, mm[0])
  return {
    length,
    width: mm[2],
    parts: [
      {
        d: `M${n(-hullHalf)} ${n(brassTop)}V2.4Q${n(-hullHalf)} 0 ${n(-hullHalf + 2.4)} 0H${n(hullHalf - 2.4)}Q${n(hullHalf)} 0 ${n(hullHalf)} 2.4V${n(brassTop)}Z`,
        fill: paint(`hull-${hull}`),
        kind: 'nose',
      },
      { d: slice(hullHalf, 3.4, hullHalf, 4), fill: 'rgba(0,0,0,.22)', kind: 'nose' },
      { d: slice(baseHalf, brassTop, baseHalf, length - 1.6), fill: paint('brass') },
      { d: slice(baseHalf, brassTop + 1.4, baseHalf, brassTop + 2), fill: 'rgba(60,34,0,.35)' },
      { d: slice(rimHalf, length - 1.6, rimHalf, length), fill: paint('brass-shade') },
    ],
  }
}

/**
 * One loaded round, drawn to scale. Size it with the --mm custom property
 * (how many pixels one millimetre takes) on any ancestor.
 */
@Component({})
export default class Cartridge extends Vue {
  @Prop() name: string
  /** lay the round on its side, bullet to the right */
  @Prop({ type: Boolean }) side: boolean

  get drawing(): Drawing {
    if (cartridges[this.name]) {
      return drawCartridge(cartridges[this.name])
    }
    const shell = shells[this.name]
    if (!shell) {
      return null
    }
    return {
      ...drawShell(shell),
      print: this.name.replace(' GA', ''),
      darkPrint: ['yellow', 'paper'].includes(shell.hull),
    }
  }
  get viewBox() {
    const { length, width } = this.drawing
    return this.side ? `0 0 ${length} ${width}` : `${-width / 2} 0 ${width} ${length}`
  }
  get transform() {
    const { length, width } = this.drawing
    return this.side ? `matrix(0 1 -1 0 ${length} ${width / 2})` : null
  }
  get size() {
    const { length, width } = this.drawing
    const [w, h] = this.side ? [length, width] : [width, length]
    return { width: `calc(${w} * var(--mm))`, height: `calc(${h} * var(--mm))` }
  }
}
</script>

<style>
.cartridge {
  display: block;
  flex: none;
  overflow: visible;
}
.cartridge .nose {
  transition: transform 0.28s cubic-bezier(0.2, 0.9, 0.3, 1);
}
.hull-print {
  fill: #fff;
  fill-opacity: 0.92;
  font-size: 8px;
  font-weight: 800;
}
.hull-print.dark {
  fill: #2b2106;
}
.hull-print.small {
  font-size: 4.6px;
}
</style>
