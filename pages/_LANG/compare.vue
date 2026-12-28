<template>
  <div>
    <div class="compare-top field">
    <section class="band page-head compare-head">
      <div>
        <h1>{{ $t('compare.title') }}</h1>
        <p class="lede">{{ $t('compare.intro') }}</p>
      </div>
      <calibre-search v-if="names.length < max" pick @go="add" />
      <p v-else class="lede">{{ $t('compare.full', { max }) }}</p>
    </section>

    <section class="bench band">
      <div class="bench-scroll">
        <div class="bench-stage" :style="{ '--mm': `${scale}px`, height: `${stageHeight}px` }">
          <i v-for="mm in lines" :key="mm" :style="{ bottom: `${mm * scale}px` }">
            <span v-if="mm % 20 === 0">{{ mm }}<template v-if="mm === topLabel"> mm</template></span>
          </i>
          <transition-group tag="ul" name="bench">
            <li v-for="n in names" :key="n"><cartridge :name="n" /></li>
            <li key="coin" class="coin">
              <svg viewBox="0 0 28 28" :width="28 * scale" :height="28 * scale" aria-hidden="true">
                <circle cx="14" cy="14" r="14" fill="url(#paint-primer)" />
                <circle cx="14" cy="14" r="8.4" fill="url(#paint-head)" />
                <text x="14" y="17" text-anchor="middle">$2</text>
              </svg>
            </li>
          </transition-group>
        </div>
        <ul class="bench-names">
          <li v-for="n in names" :key="n">
            <nuxt-link :to="`/${$i18n.locale}/${typeOf(n)}/${n}`">{{ label(n) }}</nuxt-link>
            <button type="button" :aria-label="$t('compare.remove', { calibre: label(n) })" @click="remove(n)">×</button>
          </li>
          <li><span>{{ $t('compare.coin') }}</span></li>
        </ul>
      </div>
    </section>
    </div>

    <section v-if="names.length" class="band section">
      <h2>{{ $t('compare.numbers') }}</h2>
      <div class="table-scroll">
        <table class="figures">
          <thead>
            <tr>
              <th scope="col">{{ $t('table.calibre') }}</th>
              <th scope="col">{{ $t('compare.price') }}</th>
              <th scope="col">{{ $t('compare.diameter') }}</th>
              <th scope="col">{{ $t('compare.case') }}</th>
              <th scope="col">{{ $t('compare.length') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="n in names" :key="n">
              <th scope="row">
                <nuxt-link :to="`/${$i18n.locale}/${typeOf(n)}/${n}`">{{ label(n) }}</nuxt-link>
              </th>
              <td>
                <strong v-if="prices[n]">{{ cost(prices[n].unitCost) }}</strong>
                <template v-else>{{ prices[n] === null ? $t('watch.nothing') : '…' }}</template>
              </td>
              <td>{{ mm(size(n).bullet) }}</td>
              <td>{{ mm(size(n).case) }}</td>
              <td>{{ mm(size(n).length) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="figures-note">{{ $t('compare.note') }}</p>
    </section>
  </div>
</template>

<script lang="ts">
import { Vue, Component, Watch } from 'vue-property-decorator'
import Cartridge from '~/components/cartridge.vue'
import CalibreSearch from '~/components/calibre-search.vue'
import { cartridges, shells } from '~/components/cartridge-data'
import { calibreLabel, typeOf } from '~/components/calibres'
import { lowestListing } from '~/listings'
import { formatUnitCost } from '~/helpers'

declare const DOMAIN: string
const START = ['9MM', '5.56 NATO', '7.62 NATO', '.300 WINCHESTER MAGNUM', '12 GA']
const known = (n: string) => !!(cartridges[n] || shells[n])

@Component({
  components: { Cartridge, CalibreSearch },
  head() {
    return {
      title: `${this.$t('compare.title')} | ${DOMAIN}`,
      meta: [{ hid: 'description', name: 'description', content: this.$t('compare.intro') as string }],
    }
  },
})
export default class ComparePage extends Vue {
  $axios: any
  max = 7
  names: string[] = START
  prices: { [name: string]: any } = {}
  wide = 1100
  typeOf = typeOf
  label = calibreLabel

  mounted() {
    const asked = String(this.$route.query.c || '')
      .split(',')
      .filter((n, i, all) => known(n) && all.indexOf(n) === i)
    if (asked.length) {
      this.names = asked.slice(0, this.max)
    }
    const fit = () => (this.wide = Math.min(document.documentElement.clientWidth * 0.9, 1200))
    fit()
    window.addEventListener('resize', fit)
    this.$once('hook:beforeDestroy', () => window.removeEventListener('resize', fit))
    this.loadPrices()
  }

  size(n: string) {
    const c = cartridges[n]
    if (c) {
      return { bullet: c.mm[0], case: c.mm[5], length: c.mm[6], width: Math.max(c.mm[3], c.mm[4]) }
    }
    const s = shells[n]
    return { bullet: s.mm[0], case: null, length: s.mm[3], width: s.mm[2] }
  }
  get tallest() {
    return Math.max(60, ...this.names.map((n) => this.size(n).length))
  }
  /** pixels per millimetre: as big as the height allows, and on small screens as the width allows */
  get scale() {
    const across = this.names.reduce((sum, n) => sum + this.size(n).width + 9, 28 + 14)
    return +Math.max(Math.min(400 / this.tallest, this.wide / across, 5), 2.2).toFixed(2)
  }
  get topLabel() {
    return Math.floor((this.tallest + 8) / 20) * 20
  }
  get lines() {
    return Array.from({ length: Math.floor((this.tallest + 8) / 10) + 1 }, (_, i) => i * 10)
  }
  get stageHeight() {
    return Math.round((this.tallest + 10) * this.scale)
  }

  add(name: string) {
    if (known(name) && !this.names.includes(name)) {
      this.names = [...this.names, name].slice(-this.max)
    }
  }
  remove(name: string) {
    this.names = this.names.filter((n) => n !== name)
  }
  @Watch('names')
  onNames() {
    // keep the address shareable without counting as another page view
    const { href } = this.$router.resolve({ path: this.$route.path, query: { c: this.names.join(',') } })
    window.history.replaceState(window.history.state, '', href)
    this.loadPrices()
  }
  async loadPrices() {
    for (const n of this.names.filter((name) => this.prices[name] === undefined)) {
      try {
        const best = await lowestListing(this.$axios, typeOf(n), n)
        this.$set(this.prices, n, best)
      } catch (e) {
        this.$set(this.prices, n, null)
      }
    }
  }
  mm(value: number) {
    return value ? `${value.toLocaleString(`${this.$i18n.locale}-CA`)}\u00a0mm` : '–'
  }
  cost(value: number) {
    return formatUnitCost(value, this.$i18n.locale)
  }
}
</script>

<style>
.compare-head {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  align-items: end;
  gap: 24px 64px;
}
.compare-top {
  background: radial-gradient(ellipse 70% 62% at 50% 66%, var(--field-light), transparent) var(--field);
}
.bench {
  padding-bottom: 26px;
}
.bench-scroll {
  overflow-x: auto;
  padding-top: 6px;
}
.bench-stage {
  position: relative;
  min-width: max-content;
  border-bottom: 3px solid var(--brass);
}
/* millimetre lines behind the rounds */
.bench-stage > i {
  position: absolute;
  left: 0;
  right: 0;
  height: 1px;
  background: var(--field-line);
  opacity: 0.75;
}
.bench-stage > i span {
  position: absolute;
  bottom: 1px;
  left: 0;
  color: var(--on-field-soft);
  font-size: 0.82rem;
  font-style: normal;
}
.bench-stage ul,
.bench-names {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(74px, 1fr);
  padding-left: 40px;
}
.bench-stage ul {
  position: absolute;
  inset: 0;
  align-items: end;
}
.bench-stage li {
  display: grid;
  place-items: end center;
}
.coin text {
  fill: #5f3f0e;
  font-size: 8px;
  font-weight: 800;
}
.bench-names {
  padding-top: 12px;
}
.bench-names li {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 3px;
  font-weight: 600;
  line-height: 1.25;
  text-align: center;
}
.bench-names span {
  color: var(--on-field-soft);
  font-weight: 400;
}
.bench-names button {
  width: 44px;
  height: 40px;
  border: 0;
  background: none;
  color: var(--on-field-soft);
  font-size: 1.3rem;
  cursor: pointer;
}
.bench-names button:hover {
  color: var(--on-field);
}
.bench-move {
  transition: transform 0.35s ease-out;
}
.bench-enter-active {
  transition: transform 0.4s ease-out, opacity 0.25s;
}
.bench-enter {
  opacity: 0;
  transform: translateY(-30px);
}
.table-scroll {
  margin-top: 18px;
  overflow-x: auto;
}
.figures {
  width: 100%;
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;
}
.figures th,
.figures td {
  padding: 13px 14px 9px 0;
  border-top: 1px solid var(--rule);
  text-align: right;
  white-space: nowrap;
}
.figures th {
  white-space: normal;
}
.figures th:first-child {
  text-align: left;
}
.figures thead th {
  border: 0;
  color: var(--soft);
  font-size: 0.94rem;
  font-weight: 400;
}
.figures tbody th {
  font-weight: 700;
}
.figures td strong {
  font-size: 1.2rem;
  font-weight: 800;
}
.figures-note {
  margin-top: 14px;
  color: var(--soft);
  font-size: 0.94rem;
}
@media (max-width: 560px) {
  .figures {
    font-size: 0.94rem;
  }
  .figures th,
  .figures td {
    padding-right: 8px;
  }
}
@media (max-width: 860px) {
  .compare-head {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
