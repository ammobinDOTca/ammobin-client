<template>
  <svg
    class="retailer-map"
    :viewBox="`0 0 ${width} ${height}`"
    aria-hidden="true"
    focusable="false"
  >
    <path
      v-for="p in shapes"
      :key="p.code"
      :d="p.d"
      :class="{ has: counts[p.code], on: active === p.code }"
      @mouseenter="$emit('province', counts[p.code] ? p.code : null)"
      @mouseleave="$emit('province', null)"
    />
    <a
      v-for="d in dots"
      :key="d.name"
      :href="`https://${d.link}?utm_source=ammobin.ca`"
      target="_blank"
      rel="noopener"
      tabindex="-1"
      @mouseenter="hover(d)"
      @mouseleave="hover(null)"
    >
      <circle :cx="d.x" :cy="d.y" r="11" class="target" />
      <circle :cx="d.x" :cy="d.y" :r="tip === d ? 7.5 : 5" :class="{ on: active === d.code }" />
    </a>
    <g v-if="tip" class="tip" :transform="`translate(${tipX} ${tip.y - 16})`">
      <rect :x="-tipWidth / 2" y="-30" :width="tipWidth" height="32" rx="5" />
      <text y="-8" text-anchor="middle">{{ tip.name }}</text>
    </g>
  </svg>
</template>

<script lang="ts">
import { Vue, Component, Prop } from 'vue-property-decorator'
import { provinceShapes, cityPoints, MAP_WIDTH, MAP_HEIGHT } from './canada-map-data'

/** Retailers on a map of Canada. For the eyes and the mouse: the list under it has the same names for everyone else. */
@Component({})
export default class RetailerMap extends Vue {
  @Prop() vendors: { name: string; location: string; link: string; provinces: string[] }[]
  /** province to light up */
  @Prop() active: string
  width = MAP_WIDTH
  height = MAP_HEIGHT
  shapes = provinceShapes
  tip: any = null

  get counts() {
    const counts: { [code: string]: number } = {}
    this.vendors.forEach((v) => (v.provinces || []).forEach((code) => (counts[code] = (counts[code] || 0) + 1)))
    return counts
  }
  /** one dot per retailer, nudged apart where a city has several */
  get dots() {
    const dots = this.vendors
      .filter((v) => cityPoints[v.location])
      .map((v, i) => {
        const [x, y] = cityPoints[v.location]
        return { name: v.name, link: v.link, code: v.provinces[0], x: x + Math.cos(i) * 0.5, y: y + Math.sin(i) * 0.5, x0: x, y0: y }
      })
    const apart = 11.5
    for (let round = 0; round < 60; round++) {
      dots.forEach((a, i) =>
        dots.slice(i + 1).forEach((b) => {
          const [dx, dy] = [b.x - a.x, b.y - a.y]
          const away = Math.hypot(dx, dy) || 0.01
          if (away < apart) {
            const push = (apart - away) / 2 / away
            a.x -= dx * push
            a.y -= dy * push
            b.x += dx * push
            b.y += dy * push
          }
        })
      )
      dots.forEach((d) => {
        d.x += (d.x0 - d.x) * 0.04
        d.y += (d.y0 - d.y) * 0.04
      })
    }
    return dots.map((d) => ({ ...d, x: +d.x.toFixed(1), y: +d.y.toFixed(1) }))
  }
  get tipWidth() {
    return this.tip ? this.tip.name.length * 8.4 + 24 : 0
  }
  get tipX() {
    const half = this.tipWidth / 2 + 2
    return Math.min(Math.max(this.tip.x, half), this.width - half)
  }
  hover(dot) {
    this.tip = dot
    this.$emit('province', dot ? dot.code : null)
  }
}
</script>

<style>
.retailer-map {
  display: block;
  width: 100%;
  overflow: visible;
}
.retailer-map path {
  fill: var(--panel);
  stroke: var(--bg);
  stroke-width: 1.5;
  transition: fill 0.15s;
}
.retailer-map path.has {
  fill: var(--land);
}
.retailer-map path.on {
  fill: var(--land-on);
}
.retailer-map circle {
  fill: var(--blaze);
  stroke: var(--bg);
  stroke-width: 1.5;
  transition: r 0.12s;
}
.retailer-map .target {
  fill: transparent;
  stroke: none;
}
.retailer-map .tip {
  pointer-events: none;
}
.retailer-map .tip rect {
  fill: var(--ink);
}
.retailer-map .tip text {
  fill: var(--bg);
  font-size: 15px;
  font-weight: 600;
}
</style>
