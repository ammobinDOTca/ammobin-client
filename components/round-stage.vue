<template>
  <div class="round-stage" :class="{ ready, flat: failed, labelled: showLabels, upright }">
    <div ref="box" class="stage-box">
      <cartridge v-if="!ready" class="stage-still" :name="name" side />
      <canvas
        v-show="!failed"
        ref="canvas"
        aria-hidden="true"
        @pointerdown="grab"
        @pointermove="drag"
        @pointerup="drop"
        @pointercancel="drop"
      />
      <ol v-if="labels" ref="labels" class="stage-labels">
        <li
          v-for="(id, i) in ids"
          :key="name + id"
          :class="{ low: i % 2 === 1, active: focus === id }"
          @mouseenter="look(id)"
          @mouseleave="look(null)"
        >
          <div>
            <strong>{{ $t(`parts.${id}.name`) }}</strong>
            <span>{{ $t(`parts.${id}.text`) }}</span>
          </div>
        </li>
      </ol>
    </div>
    <slot :explode="value" :set="setByHand" :ready="ready" :failed="failed" />
  </div>
</template>

<script lang="ts">
import { Vue, Component, Prop, Watch } from 'vue-property-decorator'
import Cartridge from './cartridge.vue'
import { calibreLabel } from './calibres'
import { partIds } from './part-ids'

/**
 * A round in 3D that can be spun and pulled apart. The 2D drawing shows first and stays
 * if WebGL 2 is missing, so nothing depends on the 3D part loading.
 */
@Component({ components: { Cartridge } })
export default class RoundStage extends Vue {
  @Prop() name: string
  @Prop({ default: 0 }) explode: number
  @Prop({ type: Boolean, default: true }) labels: boolean
  /** come apart as the section scrolls into view, until someone uses the slider */
  @Prop({ type: Boolean }) scroll: boolean

  $refs!: { box: HTMLElement; canvas: HTMLCanvasElement; labels: HTMLElement }
  ready = false
  failed = false
  upright = false
  value = 0
  focus: string = null
  showLabels = false
  // not reactive on purpose
  private stage: any
  private observers: any[]
  private held: { x: number; y: number }
  private byHand: boolean

  get ids() {
    return partIds(this.name)
  }

  async mounted() {
    this.value = this.explode
    this.byHand = false
    await this.needed()
    if (!this.$refs.canvas) {
      return // left the page before it was needed
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    try {
      const { Stage } = await import('./round3d/stage')
      if (!this.$refs.canvas) {
        return // left the page while it loaded
      }
      this.stage = new Stage(this.$refs.canvas, {
        still,
        onFrame: this.placeLabels,
        onLost: () => {
          this.ready = false
          this.failed = true
        },
      })
      this.measure()
      this.stage.load(this.name, calibreLabel(this.name))
      this.stage.setExplode(this.value, true)
      this.ready = true
    } catch (e) {
      console.warn('no 3d view:', e.message)
      this.failed = true
      return
    }

    const resize = new (window as any).ResizeObserver(() => {
      this.measure()
      this.stage.wake()
    })
    resize.observe(this.$refs.box)
    const seen = new IntersectionObserver(([entry]) => this.stage.setVisible(entry.isIntersecting), { rootMargin: '80px' })
    seen.observe(this.$refs.box)
    this.observers.push(resize, seen)
    if (this.scroll) {
      if (still) {
        this.set(1)
      } else {
        window.addEventListener('scroll', this.onScroll, { passive: true })
        this.onScroll()
      }
    }
  }
  beforeDestroy() {
    window.removeEventListener('scroll', this.onScroll)
    ;(this.observers || []).forEach((o) => o.disconnect())
    if (this.stage) {
      this.stage.destroy()
    }
  }

  /** resolves when the round is about to be seen and the browser has nothing better to do */
  needed() {
    return new Promise<void>((resolve) => {
      const idle = (window as any).requestIdleCallback || ((run) => setTimeout(run, 200))
      const near = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            near.disconnect()
            const start = () => idle(() => resolve(), { timeout: 2000 })
            document.readyState === 'complete' ? start() : window.addEventListener('load', start, { once: true })
          }
        },
        { rootMargin: '500px' }
      )
      near.observe(this.$refs.box)
      this.observers = [near]
    })
  }
  measure() {
    const { width, height } = this.$refs.box.getBoundingClientRect()
    const upright = width / height < 1.05
    const roomy = this.labels && (this.scroll || this.value > 0.02)
    // leave room for the labels: above and below when lying down, beside it when upright
    this.stage.options.margin = roomy
      ? upright
        ? { along: 0.03, across: 0.3 }
        : { along: 0.04, across: 0.27 }
      : { along: 0.03, across: 0.08 }
    this.stage.options.shift = roomy && upright ? 0.6 : 0
    if (upright !== this.upright || !this.ready) {
      this.stage.face(upright ? 0.55 : -0.3, upright ? 0.24 : 0.4, true)
    }
    this.upright = upright
  }

  set(value: number) {
    this.value = value
    if (this.stage) {
      this.measure()
      this.stage.setExplode(value)
    }
  }
  setByHand(value: number) {
    this.byHand = true
    this.set(value)
  }
  onScroll() {
    if (this.byHand || !this.$refs.box) {
      return
    }
    const { top, height } = this.$refs.box.getBoundingClientRect()
    const screen = window.innerHeight
    const progress = (screen * 0.78 - top) / (screen * 0.28 + height * 0.42)
    this.set(Math.min(Math.max(progress, 0), 1))
  }

  @Watch('name')
  onNameChange() {
    if (this.stage) {
      this.look(null)
      this.stage.load(this.name, calibreLabel(this.name))
    }
  }
  @Watch('explode')
  onExplodeChange() {
    this.set(this.explode)
  }

  look(id: string) {
    this.focus = id
    if (this.stage) {
      this.stage.setFocus(id)
    }
  }
  grab(e: PointerEvent) {
    e.preventDefault() // or the drag selects the text around it
    this.held = { x: e.clientX, y: e.clientY }
    this.$refs.canvas.setPointerCapture(e.pointerId)
  }
  drag(e: PointerEvent) {
    if (!this.held) {
      return
    }
    this.stage.turn((e.clientX - this.held.x) * 0.008, e.pointerType === 'touch' ? 0 : (e.clientY - this.held.y) * 0.008)
    this.held = { x: e.clientX, y: e.clientY }
  }
  drop() {
    this.held = null
  }

  /** runs every frame, so it writes styles directly instead of going through Vue */
  placeLabels(anchors, explode: number, upright: boolean) {
    const list = this.$refs.labels
    if (!list) {
      return
    }
    // turned end-on the parts bunch up: hide the labels until there is room for them again
    let crowded = false
    const taken: { low: boolean; from: number; to: number }[] = []
    const width = this.$refs.box.clientWidth
    const height = this.$refs.box.clientHeight
    let floor = 0 // upright labels push the next one down instead of overlapping
    anchors.forEach((a, i) => {
      const li = list.children[i] as HTMLElement
      if (!li) {
        return
      }
      const text = li.firstElementChild as HTMLElement
      if (upright) {
        const left = width * 0.42
        li.style.transform = `translate(${left}px, ${a.y}px)`
        li.style.setProperty('--reach', `${Math.max(left - a.far - 6, 8)}px`)
        const tall = text.offsetHeight
        const top = Math.max(a.y - tall / 2, floor)
        floor = top + tall + 8
        crowded = crowded || top - (a.y - tall / 2) > tall
        text.style.transform = `translateY(${top - a.y}px)`
      } else {
        const low = i % 2 === 1
        const reach = low ? height - a.far - text.offsetHeight - 14 : a.near - text.offsetHeight - 14
        const half = text.offsetWidth / 2
        const inside = Math.min(Math.max(a.x, half), width - half) - a.x
        const [from, to] = [a.x + inside - half, a.x + inside + half]
        crowded = crowded || taken.some((t) => t.low === low && from < t.to - 6 && t.from < to - 6)
        taken.push({ low, from, to })
        li.style.transform = `translate(${a.x}px, ${low ? a.far + 6 : a.near - 6}px)`
        li.style.setProperty('--reach', `${Math.max(reach, 10)}px`)
        text.style.transform = `translateX(${inside}px)`
      }
    })
    this.showLabels = explode > 0.55 && !crowded
  }
}
</script>

<style>
.stage-box {
  position: relative;
  -webkit-user-select: none;
  user-select: none;
  height: var(--stage-height, 440px);
}
.stage-box canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: pan-y;
  opacity: 0;
  transition: opacity 0.4s;
}
.stage-box canvas:active {
  cursor: grabbing;
}
.round-stage.ready canvas {
  opacity: 1;
}
.stage-still {
  --mm: var(--still-mm, 6px);
  position: absolute;
  inset: 0;
  margin: auto;
}

.stage-labels {
  margin: 0;
  padding: 0;
  list-style: none;
  opacity: 0;
  transition: opacity 0.35s;
}
.round-stage.labelled .stage-labels {
  opacity: 1;
}
.stage-labels li {
  position: absolute;
  top: 0;
  left: 0;
  width: 0;
  pointer-events: none;
}
.round-stage.labelled .stage-labels li > div {
  pointer-events: auto;
}
/* leader line */
.stage-labels li::before {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 1px;
  height: var(--reach);
  background: var(--brass);
}
.stage-labels li > div {
  position: absolute;
  bottom: calc(var(--reach) + 6px);
  left: -110px;
  width: 220px;
  text-align: center;
}
.stage-labels li.low::before {
  top: 0;
  bottom: auto;
}
.stage-labels li.low > div {
  top: calc(var(--reach) + 6px);
  bottom: auto;
}
.stage-labels strong {
  display: block;
  font-size: 1.12rem;
  font-weight: 700;
  line-height: 1.3;
}
.stage-labels span {
  display: block;
  color: var(--on-field-soft);
  font-size: 0.94rem;
  line-height: 1.35;
}
.stage-labels li.active strong {
  color: var(--brass);
}

.round-stage.upright .stage-labels li::before {
  top: 0;
  bottom: auto;
  left: auto;
  right: 8px;
  width: var(--reach);
  height: 1px;
}
.round-stage.upright .stage-labels li > div {
  top: 0;
  bottom: auto;
  left: 0;
  width: min(54vw, 300px);
  text-align: left;
}

/* no webgl: the drawing, and the same text as a plain list */
.round-stage.flat .stage-box {
  height: auto;
  padding: 40px 0 0;
}
.round-stage.flat .stage-still {
  position: static;
}
.round-stage.flat .stage-labels {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 18px 24px;
  margin-top: 32px;
  opacity: 1;
}
.round-stage.flat .stage-labels li {
  position: static;
  width: auto;
  transform: none !important;
}
.round-stage.flat .stage-labels li::before {
  display: none;
}
.round-stage.flat .stage-labels li > div {
  position: static;
  width: auto;
  text-align: left;
  transform: none !important;
}
</style>
