<template>
  <div class="listings">
    <form class="filters" @submit.prevent>
      <div class="filter-query">
        <label for="query">{{ $t('table.search') }}</label>
        <input
          id="query"
          :value="query"
          class="input"
          type="search"
          :placeholder="$t('table.searchPlaceholder')"
          @change="updateQuery($event.target.value)"
        />
      </div>
      <button
        type="button"
        class="button filter-toggle"
        :aria-expanded="showFilters ? 'true' : 'false'"
        aria-controls="more-filters"
        @click="toggleFilters()"
      >
        {{ $t(showFilters ? 'table.hideFilters' : 'table.showFilters') }}
      </button>
      <div id="more-filters" class="filter-selects" :class="{ open: showFilters }">
        <div>
          <label for="province">{{ $t('table.province') }}</label>
          <select id="province" :value="province || ''" class="input" @change="updateProvince($event.target.value)">
            <option value="">{{ $t('table.any') }}</option>
            <option v-for="c in provinces" :key="c" :value="c">{{ $t('provinces.' + c) }}</option>
          </select>
        </div>
        <div>
          <label for="vendor">{{ $t('table.vendor') }}</label>
          <select id="vendor" :value="vendor || ''" class="input" @change="updateVendor($event.target.value)">
            <option value="">{{ $t('table.any') }}</option>
            <option v-for="c in vendors" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
        <div>
          <label for="brand">{{ $t('table.brand') }}</label>
          <select
            id="brand"
            :value="brand || ''"
            class="input capitalize"
            @change="updateBrand($event.target.value)"
          >
            <option value="">{{ $t('table.any') }}</option>
            <option v-for="c in brands" :key="c" :value="c">{{ c.toLowerCase() }}</option>
          </select>
        </div>
        <div v-if="isAmmoType" class="filter-rounds">
          <!-- keydown as well as change: safari sends no change event when enter is pressed in a number field -->
          <label for="rounds">{{ $t('table.roundsNeeded') }}</label>
          <input
            id="rounds"
            :value="rounds"
            class="input"
            type="number"
            inputmode="numeric"
            min="1"
            max="100000"
            step="1"
            list="rounds-ideas"
            :placeholder="$t('table.roundsPlaceholder')"
            @change="updateRounds($event.target.value)"
            @keydown.enter="updateRounds($event.target.value)"
          />
          <datalist id="rounds-ideas">
            <option v-for="n in [50, 100, 250, 500, 1000]" :key="n" :value="n" />
          </datalist>
        </div>
        <div v-if="!rounds && view === 'list'" class="filter-sort">
          <label for="sort">{{ $t('table.sort') }}</label>
          <select
            id="sort"
            :value="`${sortField} ${sortOrder}`"
            class="input"
            @change="updateSort($event.target.value)"
          >
            <option v-for="o in sortOptions" :key="o.value" :value="o.value">{{ $t('table.sortBy.' + o.key) }}</option>
          </select>
        </div>
      </div>
    </form>

    <div class="view-bar">
      <div v-if="isAmmoType" class="views" role="group" :aria-label="$t('map.view')">
        <button
          v-for="v in ['list', 'map']"
          :key="v"
          type="button"
          :aria-pressed="view === v ? 'true' : 'false'"
          @click="$emit('update:view', v)"
        >
          {{ $t('map.views.' + v) }}
        </button>
      </div>
      <p v-if="rounds && view === 'list'">{{ $t('table.rankedFor', { count: number(rounds) }) }}</p>
      <button v-if="filtered" type="button" class="link" @click="clearFilters()">{{ $t('table.clear') }}</button>
    </div>

    <div class="results" :class="{ busy: loading }" :aria-busy="loading ? 'true' : 'false'">
      <price-map
        v-if="view === 'map' && listings.length"
        :rows="rows"
        :calibre="calibre"
        :is-ammo="isAmmoType"
        @open="itemClicked($event.link, rows.findIndex((r) => r.link === $event.link))"
      />
      <div v-if="view === 'list' && !rounds" class="results-head">
        <button
          v-for="column in columns"
          :key="column.field"
          type="button"
          :class="['col-' + column.field, { active: sortField === column.field }]"
          :aria-pressed="sortField === column.field ? 'true' : 'false'"
          @click="sortBy(column.field)"
        >
          {{ $t(column.label) }}
          <span v-if="sortField === column.field" aria-hidden="true">{{ sortOrder === 'ASC' ? '↑' : '↓' }}</span>
        </button>
      </div>

      <p v-if="loading && !listings.length" class="empty" role="status">{{ $t('default.loading') }}…</p>
      <div v-else-if="!listings.length" class="empty" role="status">
        <h2>{{ $t('table.noResult') }}</h2>
        <p>{{ $t(filtered ? 'table.noResultFiltered' : 'table.noResultText') }}</p>
        <button v-if="filtered" type="button" class="button" @click="clearFilters()">{{ $t('table.clear') }}</button>
      </div>

      <h2 v-if="view === 'list' && listings.length" class="visually-hidden">{{ $t('map.views.list') }}</h2>
      <ul v-if="view === 'list' && listings.length" :class="{ ranked: rounds }">
        <li v-for="(row, index) in listings" :key="row.link + index" class="listing" :class="{ best: index === bestIndex }">
          <listing-image :src="row.img" :alt="''" :item-type="itemType" :sub-type="subType" />
          <div class="listing-name">
            <h3>{{ row.name }}</h3>
            <p>{{ row.vendor }}<template v-if="row.place">, {{ row.place }}</template></p>
          </div>
          <div class="listing-price">
            <template v-if="row.packs">
              <strong>{{ price(row.total) }}</strong>
              <em v-if="index === bestIndex">{{ $t('table.lowestTotal') }}</em>
              <span>{{ row.packs > 1 ? `${number(row.packs)} × ${price(row.price)}` : $t('table.onePack') }}</span>
              <span>{{ $tc('table.rounds', row.packs * row.count, { count: number(row.packs * row.count) }) }}</span>
            </template>
            <template v-else>
              <strong>{{ price(row.price) }}</strong>
              <span v-if="row.count">{{ $tc('table.rounds', row.count, { count: number(row.count) }) }}</span>
            </template>
          </div>
          <div class="listing-unit">
            <template v-if="row.unitCost">
              <strong>{{ unitCost(row.unitCost) }}</strong>
              <span>{{ $t(isAmmoType ? 'table.perRound' : 'table.each') }}</span>
              <em v-if="index === bestIndex && !rounds">{{ $t('table.lowest') }}</em>
            </template>
            <span v-else>{{ $t('table.noCount') }}</span>
          </div>
          <a
            class="button"
            :href="row.link"
            target="_blank"
            rel="nofollow noopener"
            :aria-label="`${$t('table.buyFrom')} ${row.vendor}: ${row.name}`"
            @click="itemClicked(row.link, index)"
          >
            {{ $t('table.view') }}
            <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
              <path d="M3 1h8v8M11 1 1 11" fill="none" stroke="currentColor" stroke-width="1.8" />
            </svg>
          </a>
          <p v-if="row.doubt" class="listing-warning">{{ $t('table.doubt.' + row.doubt) }}</p>
        </li>
      </ul>
    </div>

    <nav v-if="pages > 1" class="pager" :aria-label="$t('table.page')">
      <button type="button" class="button" :disabled="page <= 1 || loading" @click="updatePage(page - 1)">
        ← {{ $t('table.previous') }}
      </button>
      <span aria-live="polite">{{ $t('table.page') }} {{ page }} {{ $t('table.of') }} {{ pages }}</span>
      <button type="button" class="button" :disabled="page >= pages || loading" @click="updatePage(page + 1)">
        {{ $t('table.next') }} →
      </button>
    </nav>
    <p v-if="listings.length" class="unit-note">
      {{ $t('table.unitNote') }} {{ rounds ? $t('table.totalNote') : '' }}
      <nuxt-link :to="`/${$i18n.locale}/about#unit-costs`">{{ $t('about.incorrectCountTitle') }}</nuxt-link>
    </p>
  </div>
</template>

<script lang="ts">
import { Vue, Component, Prop } from 'vue-property-decorator'
import { AMMO_TYPES, PROVINCES } from './constants'
import ListingImage from './listing-image.vue'
import { brands } from 'ammobin-classifier'
import { formatPrice, formatUnitCost, flagDoubtful } from '~/helpers'
declare const BASE_API_URL: string

@Component({ components: { ListingImage, PriceMap: () => import('./price-map.vue') as any } })
export default class FlatList extends Vue {
  $route: any
  $axios: any

  // small screens only, wide ones always show the filters
  showFilters: boolean = false

  @Prop() rows
  provinces = PROVINCES

  brands = [...brands.map(l => l[0]).sort(), 'UNKNOWN']

  columns = [
    { field: 'name', label: 'table.name' },
    { field: 'link', label: 'table.vendor' },
    { field: 'price', label: 'table.price' },
    { field: 'unitCost', label: 'table.unitCost' },
  ]
  sortOptions = [
    { value: 'unitCost ASC', key: 'unitCost' },
    { value: 'unitCost DES', key: 'unitCostDown' },
    { value: 'price ASC', key: 'price' },
    { value: 'price DES', key: 'priceDown' },
    { value: 'name ASC', key: 'name' },
    { value: 'name DES', key: 'nameDown' },
    { value: 'link ASC', key: 'vendor' },
    { value: 'link DES', key: 'vendorDown' },
  ]

  @Prop() pages
  @Prop() itemType
  @Prop() vendors
  @Prop() loading
  @Prop() page // = 1
  @Prop() subType
  @Prop() province
  @Prop() vendor
  @Prop() query
  @Prop() sortField //= 'minPrice'
  @Prop() sortOrder // = 'ASC'
  @Prop() brand
  @Prop() rounds: number
  @Prop({ default: 'list' }) view: string
  /** readable name for headings */
  @Prop() calibre: string
  // is the current item type ammo ? (as opposed to reloading)
  get isAmmoType() {
    return AMMO_TYPES.includes(this.itemType)
  }
  get listings() {
    // rows ranked by total were already checked against the whole set
    const rows = this.rounds ? this.rows : flagDoubtful((this.rows || []) as any[], this.isAmmoType)
    if (!this.rounds && this.sortField === 'unitCost') {
      // a repaired pack size can move a listing, keep the page in order
      const turn = this.sortOrder === 'DES' ? -1 : 1
      rows.sort((a, b) => Number(!a.unitCost) - Number(!b.unitCost) || (a.unitCost - b.unitCost) * turn || 0)
    }
    return rows.map((row) => ({
      ...row,
      place: (row.provinces || []).length === 1 ? this.$t('provinces.' + row.provinces[0]) : null,
    }))
  }
  /** the cheapest believable listing, marked only when the list actually starts with it */
  get bestIndex() {
    if (this.rounds) {
      return this.page > 1 ? -1 : this.listings.findIndex((row) => !row.doubt)
    }
    if (this.page > 1 || this.sortField !== 'unitCost' || this.sortOrder !== 'ASC') {
      return -1
    }
    return this.listings.findIndex((row) => row.unitCost && !row.doubt)
  }
  get filtered() {
    return !!(this.query || this.province || this.vendor || this.brand || this.rounds)
  }
  price(value) {
    return formatPrice(value, this.$i18n.locale)
  }
  unitCost(value) {
    return formatUnitCost(value, this.$i18n.locale)
  }
  number(value) {
    return value.toLocaleString(`${this.$i18n.locale}-CA`)
  }

  /**
   * track outbound link click
   * link = url
   * index = position in page
   */
  itemClicked(link, index) {
    if (window.navigator.doNotTrack) {
      return
    }
    const click = JSON.stringify({
      link,
      index,
      href: window.location.href,
      query: {
        itemType: this.itemType,
        subType: this.subType,
        page: this.page,
        province: this.province,
        vendor: this.vendor,
        query: this.query,
        sortField: this.sortField,
        sortOrder: this.sortOrder,
        brand: this.brand,
      },
      itemType: this.itemType,
      subType: this.subType,
      page: this.page,
      record: {
        subType: this.subType,
        itemType: this.itemType,
        ...this.rows.find((row) => row.link === link),
      },
    })
    if (!navigator.sendBeacon) {
      this.$axios.post(BASE_API_URL + 'track-click', click)
    } else {
      navigator.sendBeacon(BASE_API_URL + 'track-click', click)
    }
  }
  sortBy(field) {
    // first click sorts up (cheapest, A to Z), the next one flips it
    const flip = field === this.sortField && this.sortOrder === 'ASC'
    this.updateSort(`${field} ${flip ? 'DES' : 'ASC'}`)
  }
  updateSort(value) {
    const [sortField, sortOrder] = value.split(' ')
    this.$emit('update:sortOrder', sortOrder)
    this.$emit('update:sortField', sortField)
  }
  clearFilters() {
    this.updateQuery(null)
    this.updateProvince(null)
    this.updateVendor(null)
    this.updateBrand(null)
    this.updateRounds(null)
  }
  updateRounds(rounds) {
    const count = Math.round(Number(rounds))
    this.$emit('update:rounds', count > 0 ? Math.min(count, 100000) : null)
  }
  updateBrand(brand) {
    this.$emit('update:brand', brand || null)
  }
  updatePage(page) {
    this.$emit('update:page', page)
    setImmediate(() => window.scroll(0, 0)) // scroll to top of page
  }
  updateProvince(province) {
    this.$emit('update:province', province ? province : null)
  }
  updateVendor(vendor) {
    this.$emit('update:vendor', vendor || null)
  }
  updateQuery(query) {
    this.$emit('update:query', query || null)
  }
  toggleFilters() {
    this.showFilters = !this.showFilters
  }
}
</script>

<style>
.listings {
  padding-top: 28px;
}
.listings label {
  display: block;
  margin-bottom: 5px;
  font-size: 0.94rem;
  font-weight: 600;
}
.filters {
  display: grid;
  grid-template-columns: minmax(200px, 1.3fr) 4fr;
  gap: 14px;
  align-items: end;
}
.filter-toggle {
  display: none;
}
.filter-selects {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 14px;
}
.filter-sort {
  display: none;
}
.view-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 22px;
  min-height: 44px;
  margin-top: 20px;
}
.view-bar p {
  color: var(--soft);
}
.views {
  display: inline-flex;
  padding: 3px;
  border-radius: 8px;
  background: var(--panel);
}
.views button {
  min-height: 40px;
  padding: 4px 18px 1px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--soft);
  font-weight: 600;
  cursor: pointer;
}
.views button:hover {
  color: var(--ink);
}
.views button[aria-pressed='true'] {
  background: var(--bg);
  box-shadow: 0 1px 3px rgba(8, 30, 20, 0.2);
  color: var(--ink);
}
.listings .link {
  padding: 8px 0;
  border: 0;
  background: none;
  color: var(--link);
  text-decoration: underline;
  text-underline-offset: 0.18em;
  cursor: pointer;
}

.results {
  margin-top: 12px;
  transition: opacity 0.15s;
}
.results.busy {
  opacity: 0.45;
  pointer-events: none;
}
.results-head,
.listing {
  display: grid;
  grid-template-columns: 84px minmax(0, 1fr) 130px 138px 136px;
  gap: 4px 24px;
  align-items: center;
}
.results-head {
  grid-template-columns: 84px auto minmax(0, 1fr) 130px 138px 136px;
  padding-bottom: 6px;
}
.results-head button {
  display: inline-flex;
  gap: 5px;
  padding: 8px 0 4px;
  border: 0;
  background: none;
  color: var(--soft);
  font-size: 0.94rem;
  text-align: left;
  cursor: pointer;
}
.results-head button:hover {
  color: var(--ink);
  text-decoration: underline;
}
.results-head .active {
  color: var(--ink);
  font-weight: 700;
}
.results-head .col-name {
  grid-column: 2;
}
.results-head .col-price {
  grid-column: 4;
  justify-self: end;
}
.results-head .col-unitCost {
  justify-self: end;
}
.listing {
  padding: 14px 0;
  border-top: 1px solid var(--rule);
}
.listing.best {
  margin: 0 -16px;
  padding: 18px 16px;
  border-top-color: transparent;
  border-radius: 10px;
  background: var(--best);
}
.listing.best + .listing {
  border-top-color: transparent;
}
.listing-name h3 {
  font-size: 1.06rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.listing-name p {
  margin-top: 3px;
  color: var(--soft);
}
.listing-price,
.listing-unit {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  line-height: 1.25;
  text-align: right;
}
.listing-price strong {
  font-size: 1.06rem;
  font-weight: 600;
}
.listing-price span,
.listing-unit span {
  color: var(--soft);
  font-size: 0.94rem;
}
.listing-unit strong {
  font-size: 1.6rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.1;
}
.listing-unit em,
.listing-price em {
  margin: 4px 0;
  padding: 3px 8px 0;
  border-radius: 4px;
  background: var(--blaze);
  color: var(--on-blaze);
  font-size: 0.86rem;
  font-style: normal;
  font-weight: 700;
}
.ranked .listing-price strong {
  font-size: 1.6rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.1;
}
.ranked .listing-unit strong {
  font-size: 1.06rem;
  font-weight: 600;
  letter-spacing: 0;
}
.listing .button {
  white-space: nowrap;
}
.listing-warning {
  grid-column: 2 / -1;
  color: var(--warn);
  font-size: 0.94rem;
}
.empty {
  padding: 48px 0;
  border-top: 1px solid var(--rule);
  color: var(--soft);
}
.empty h2 {
  color: var(--ink);
}
.empty p {
  margin: 8px 0 18px;
}
.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin-top: 32px;
}
.unit-note {
  margin-top: 28px;
  color: var(--soft);
  font-size: 0.94rem;
}

@media (max-width: 860px) {
  .filters {
    grid-template-columns: 1fr auto;
  }
  .filter-toggle {
    display: inline-flex;
    min-height: 46px;
  }
  .filter-selects {
    display: none;
    grid-auto-flow: row;
    grid-column: 1 / -1;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .filter-selects.open {
    display: grid;
  }
  .filter-sort {
    display: block;
  }
  .results-head {
    display: none;
  }
  .listing {
    grid-template-columns: 64px minmax(0, 1fr) auto;
    gap: 10px 14px;
    align-items: start;
    padding: 18px 0;
  }
  .listing .listing-image {
    width: 64px;
    height: 64px;
  }
  .listing-name {
    grid-column: 2 / -1;
  }
  .listing-unit {
    grid-row: 2;
    grid-column: 1 / 3;
    flex-flow: row wrap;
    align-items: baseline;
    justify-content: flex-start;
    gap: 0 7px;
    text-align: left;
  }
  .listing-unit em,
  .listing-price em {
    margin: 0;
  }
  .listing-price {
    grid-row: 3;
    grid-column: 1 / 3;
    flex-flow: row wrap;
    align-items: baseline;
    justify-content: flex-start;
    gap: 0 7px;
  }
  .listing .button {
    grid-row: 2 / 4;
    grid-column: 3;
    align-self: center;
  }
  .listing-warning {
    grid-column: 1 / -1;
  }
}
</style>
