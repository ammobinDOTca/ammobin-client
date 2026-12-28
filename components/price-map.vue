<template>
  <div class="price-map">
    <h2>{{ headline }}</h2>
    <p class="map-intro">{{ $t('map.intro') }}</p>
    <div ref="plot" class="plot" tabindex="0" role="group" :aria-label="$t('map.keys')" @keydown="onKey">
      <div v-for="g in groups" :key="g.key" class="strip">
        <div class="strip-label">
          <strong>{{ $t('map.groups.' + g.key) }}</strong>
          <span v-if="g.low">{{ $t('map.from', { cost: cost(g.low.unitCost) }) }}</span>
          <span v-else>{{ $t('table.noResult') }}</span>
        </div>
        <svg
          :viewBox="`0 0 ${width} ${g.height}`"
          :height="g.height"
          aria-hidden="true"
          @pointermove="hover($event, g)"
          @pointerdown="hover($event, g)"
        >
          <line v-for="t in ticks" :key="t.value" :x1="t.x" :x2="t.x" y1="0" :y2="g.height" class="grid" />
          <circle
            v-for="d in g.dots"
            :key="d.id"
            :cx="d.x"
            :cy="d.y"
            :r="d.row === chosen ? 8 : 5"
            :class="{ low: d.row === g.low, doubt: d.row.doubt, chosen: d.row === chosen }"
          />
        </svg>
      </div>
      <div class="strip axis">
        <span />
        <svg :viewBox="`0 0 ${width} 26`" height="26" aria-hidden="true">
          <text v-for="t in ticks" :key="t.value" :x="t.x" y="18" :text-anchor="t.anchor">{{ t.label }}</text>
        </svg>
      </div>
    </div>
    <p class="map-key">
      <span><i class="low" />{{ $t('map.keyLow') }}</span>
      <span><i />{{ $t('map.keyListing') }}</span>
      <span v-if="hasDoubts"><i class="doubt" />{{ $t('map.keyDoubt') }}</span>
      <span v-if="beyond">{{ $tc('map.beyond', beyond, { count: beyond }) }}</span>
    </p>
    <div v-if="chosen" class="map-pick" aria-live="polite">
      <div>
        <strong>{{ chosen.name }}</strong>
        <span>{{ chosen.vendor }}, {{ price(chosen.price) }}, {{ $tc('table.rounds', chosen.count, { count: chosen.count.toLocaleString(`${$i18n.locale}-CA`) }) }}</span>
        <span v-if="chosen.doubt" class="listing-warning">{{ $t('table.doubt.' + chosen.doubt) }}</span>
      </div>
      <b>{{ cost(chosen.unitCost) }}</b>
      <a class="button" :href="chosen.link" target="_blank" rel="nofollow noopener" @click="$emit('open', chosen)">{{
        $t('table.view')
      }}</a>
    </div>
  </div>
</template>

<script lang="ts">
import { Vue, Component, Prop, Watch } from 'vue-property-decorator'
import { flagDoubtful, formatPrice, formatUnitCost } from '~/helpers'

const RADIUS = 5
const STEP = RADIUS * 2 + 2 // dots never touch: 2px of page shows between them

/**
 * Every listing as one dot on a shared cost-per-round axis, one strip per pack size,
 * so "is it worth buying a case?" can be answered by looking.
 */
@Component({})
export default class PriceMap extends Vue {
  @Prop() rows: any[]
  @Prop() calibre: string
  @Prop() isAmmo: boolean
  $refs!: { plot: HTMLElement }
  width = 760
  chosen: any = null
  private observer: any

  mounted() {
    const fit = () => {
      const svg = this.$refs.plot && this.$refs.plot.querySelector('svg')
      if (svg) {
        this.width = Math.max(Math.round(svg.getBoundingClientRect().width), 200)
      }
    }
    this.observer = new (window as any).ResizeObserver(fit)
    this.observer.observe(this.$refs.plot)
    fit()
    this.reset()
  }
  beforeDestroy() {
    this.observer && this.observer.disconnect()
  }
  @Watch('rows')
  reset() {
    this.chosen = this.sorted.find((r) => !r.doubt) || null
  }

  get sorted() {
    return flagDoubtful((this.rows || []) as any[], this.isAmmo)
      .filter((r) => r.unitCost && r.count)
      .sort((a, b) => a.unitCost - b.unitCost)
  }
  /** the axis stops where 95% of listings are covered, so one oddity can't flatten the rest. Doubtful prices don't stretch it. */
  get domain() {
    const costs = this.sorted.filter((r) => !r.doubt).map((r) => r.unitCost)
    if (!costs.length) {
      return [0, 1]
    }
    const high = costs[Math.min(Math.floor(costs.length * 0.95), costs.length - 1)]
    const low = costs[0]
    const pad = Math.max((high - low) * 0.04, high * 0.01)
    return [Math.max(low - pad, 0), high + pad]
  }
  inside(row) {
    return row.unitCost >= this.domain[0] && row.unitCost <= this.domain[1]
  }
  get beyond() {
    return this.sorted.filter((r) => !this.inside(r)).length
  }
  get hasDoubts() {
    return this.sorted.some((r) => r.doubt)
  }
  x(value: number) {
    const [low, high] = this.domain
    return 10 + ((value - low) / (high - low)) * (this.width - 20)
  }
  get ticks() {
    const [low, high] = this.domain
    const raw = (high - low) / Math.max(Math.floor(this.width / 110), 3)
    const base = Math.pow(10, Math.floor(Math.log10(raw)))
    const step = [1, 2, 2.5, 5, 10].map((m) => m * base).find((s) => s >= raw)
    const out = []
    for (let v = Math.ceil(low / step) * step; v <= high; v += step) {
      const x = this.x(v)
      out.push({ value: v, x, label: this.cost(v), anchor: x < 30 ? 'start' : x > this.width - 30 ? 'end' : 'middle' })
    }
    return out
  }
  get groups() {
    return [
      { key: 'box', test: (n) => n <= 50 },
      { key: 'bulk', test: (n) => n > 50 && n < 500 },
      { key: 'case', test: (n) => n >= 500 },
    ].map(({ key, test }) => {
      const rows = this.sorted.filter((r) => test(r.count))
      // stack dots that would overlap, working outwards from the middle line
      const placed: { x: number; lane: number }[] = []
      const dots = rows
        .filter(this.inside)
        .map((row, id) => {
          const x = this.x(row.unitCost)
          let lane = 0
          while (placed.some((p) => p.lane === lane && Math.abs(p.x - x) < STEP)) {
            lane = lane > 0 ? -lane : -lane + 1
          }
          placed.push({ x, lane })
          return { id, x, lane, row }
        })
      const lanes = Math.max(1, ...dots.map((d) => Math.abs(d.lane)))
      const height = Math.max((lanes * 2 + 1) * STEP + 14, 56)
      return {
        key,
        height,
        low: rows.find((r) => !r.doubt),
        dots: dots.map((d) => ({ ...d, y: height / 2 + d.lane * STEP })),
      }
    })
  }
  get headline() {
    const [box, bulk, big] = this.groups.map((g) => g.low && g.low.unitCost)
    const calibre = this.calibre
    const bigger = [big, bulk].filter(Boolean).sort((a, b) => a - b)[0]
    if (box && bigger) {
      const percent = Math.round((1 - bigger / box) * 100)
      if (percent >= 1) {
        return this.$t('map.bulkWins', { percent, calibre })
      }
      return this.$t('map.boxWins', { calibre })
    }
    return this.$t('map.plain', { calibre })
  }

  hover(e: PointerEvent, group) {
    const box = (e.currentTarget as SVGElement).getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * this.width
    const y = e.clientY - box.top
    let best = null
    let near = 26
    group.dots.forEach((d) => {
      const away = Math.hypot(d.x - x, d.y - y)
      if (away < near) {
        near = away
        best = d.row
      }
    })
    if (best) {
      this.chosen = best
    }
  }
  onKey(e: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
    if (!step) {
      return
    }
    e.preventDefault()
    const shown = this.sorted.filter(this.inside)
    this.chosen = shown[Math.min(Math.max(shown.indexOf(this.chosen) + step, 0), shown.length - 1)]
  }
  cost(value: number) {
    return formatUnitCost(value, this.$i18n.locale)
  }
  price(value: number) {
    return formatPrice(value, this.$i18n.locale)
  }
}
</script>

<style>
.price-map {
  padding-top: 30px;
}
.map-intro {
  margin-top: 6px;
  color: var(--soft);
}
.plot {
  margin-top: 18px;
}
.strip {
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr);
  align-items: center;
  gap: 20px;
  border-top: 1px solid var(--rule);
}
.strip.axis {
  color: var(--soft);
}
.strip svg {
  display: block;
  width: 100%;
  touch-action: pan-y;
}
.strip-label {
  display: flex;
  flex-direction: column;
  padding: 10px 0 6px;
  line-height: 1.3;
}
.strip-label span {
  color: var(--soft);
}
.plot .grid {
  stroke: var(--rule);
}
.plot text {
  fill: var(--soft);
  font-size: 14px;
}
.plot circle,
.map-key i {
  fill: var(--dot);
  background: var(--dot);
}
.plot circle {
  transition: r 0.1s;
}
.plot circle.low,
.map-key i.low {
  fill: var(--blaze);
  background: var(--blaze);
}
.plot circle.doubt {
  fill: var(--bg);
  stroke: var(--dot);
  stroke-width: 1.5;
}
.map-key i.doubt {
  border: 1.5px solid var(--dot);
  background: none;
}
.plot circle.chosen {
  stroke: var(--ink);
  stroke-width: 2.5;
}
.map-key {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 22px;
  margin-top: 6px;
  color: var(--soft);
  font-size: 0.94rem;
}
.map-key span {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}
.map-key i {
  width: 11px;
  height: 11px;
  margin-top: -4px;
  border-radius: 50%;
}
.map-pick {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 8px 24px;
  min-height: 92px;
  margin-top: 18px;
  padding: 14px 18px 11px;
  border-radius: 10px;
  background: var(--panel);
}
.map-pick div {
  display: flex;
  flex-direction: column;
}
.map-pick div span {
  color: var(--soft);
}
.map-pick b {
  font-size: 1.6rem;
  font-weight: 800;
  letter-spacing: -0.02em;
}
@media (max-width: 760px) {
  .strip {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
    padding-bottom: 8px;
  }
  .strip-label {
    flex-direction: row;
    gap: 10px;
    padding-bottom: 0;
  }
  .map-pick {
    grid-template-columns: 1fr auto;
  }
  .map-pick div {
    grid-column: 1 / -1;
  }
}
</style>
