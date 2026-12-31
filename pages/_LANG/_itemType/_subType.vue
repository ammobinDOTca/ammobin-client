<template>
  <div>
    <div class="field band page-head listing-head" :class="{ apart }">
      <div>
        <nuxt-link class="back" :to="`/${$i18n.locale}/${itemType}`">← {{ $t('default.' + itemType) }}</nuxt-link>
        <h1>{{ title }}</h1>
        <p class="lede">
          <template v-if="aka">{{ $t('subType.alsoSoldAs', { aka }) }} </template>
          <template v-if="lowest">
            {{ $t('subType.from') }} <strong>{{ lowest }}</strong> {{ $t('table.perRound') }}.
          </template>
          <template v-if="!isAmmoType">{{ $t('default.betaWarning') }}</template>
        </p>
      </div>
      <figure v-if="figure">
        <round-stage :name="subType" :explode="apart ? 1 : 0">
          <template #default="{ ready, failed }">
            <figcaption>{{ figure }}</figcaption>
            <div class="figure-tools">
              <!-- holds its place while the 3d view loads, so nothing below it jumps -->
              <button
                v-if="!failed"
                type="button"
                class="watch-button"
                :disabled="!ready"
                :aria-pressed="apart ? 'true' : 'false'"
                @click="apart = !apart"
              >
                {{ $t(apart ? 'parts.close' : 'parts.seeInside') }}
              </button>
              <watch-button :item-type="itemType" :name="subType" :cost="lowestCost" />
              <nuxt-link class="watch-button" :to="compareLink">{{ $t('compare.nav') }}</nuxt-link>
            </div>
          </template>
        </round-stage>
      </figure>
      <type-mark v-else :type="isAmmoType ? itemType : subType" />
    </div>
    <div class="band"><sponsorship /></div>
    <flat-list
      v-if="!error"
      class="band"
      :rows="rows"
      :pages="pages"
      :item-type="itemType"
      :subType="subType"
      :vendors="(vendors || []).map((i) => i.name)"
      :loading="!itemsFlatListings || loading"
      :page.sync="page"
      :province.sync="province"
      :vendor.sync="vendor"
      :query.sync="query"
      :sortField.sync="sortField"
      :sortOrder.sync="sortOrder"
      :brand.sync="brand"
      :rounds.sync="rounds"
      :view.sync="view"
      :calibre="label"
    />
    <div v-else class="band listing-error" role="alert">
      <h2>{{ $t('table.failed') }}</h2>
      <p>{{ $t('table.failedText') }}</p>
      <button class="button" @click="load()">{{ $t('table.retry') }}</button>
    </div>
  </div>
</template>

<script lang="ts">
import FlatList from '~/components/flat-list.vue'
import Sponsorship from '~/components/sponsorship.vue'
import TypeMark from '~/components/type-mark.vue'
import RoundStage from '~/components/round-stage.vue'
import WatchButton from '~/components/watch-button.vue'
import { getCountry, getUrl, formatUnitCost, flagDoubtful, cheapest } from '~/helpers'
import { listingsQuery, runWithAxios, runWithFetch, MAX_PAGE_SIZE, VENDORS_QUERY } from '~/listings'
import { ITEM_TYPES, AMMO_TYPES, PROVINCES } from '~/components/constants'
import { cartridges, shells, alsoKnownAs } from '~/components/cartridge-data'
import { calibreLabel } from '~/components/calibres'
// import '@nuxt/vue-app'
import { Component, Vue, Watch } from 'vue-property-decorator'
// import '~/types'

declare const DOMAIN: string
declare const BASE_URL: string
declare const NITRO_PRESET: string

@Component({
  validate({ params }) {
    return ITEM_TYPES.includes(params.itemType)
  },
  async asyncData({
    $axios,
    route: {
      params: { itemType, subType },
      // todo: figure out generate issues before respecting query params
      // query: { page, pageSize, province, vendor, query, sortField, sortOrder },
    },
    error,
    ...rest
  }) {
    try {
      const run = (params) => (NITRO_PRESET === 'cloudflare' ? runWithFetch(params) : runWithAxios($axios, params))
      const [{ itemsFlatListings }, { vendors }] = await Promise.all([
        run(listingsQuery({ itemType, subType })),
        run(VENDORS_QUERY), // lazy, this should be cached...
      ])
      return {
        vendors,
        itemsFlatListings,
      }
    } catch (e) {
      console.error('asyncData ERROR', e, e.config)

      if (e.response) {
        error({
          message: `message ${e.message}
          url:${e?.config.url}
          params:${JSON.stringify(e?.config.params || 'empty params')}
          body:${JSON.stringify(e?.response.data || 'empty body')}`,
          statusCode: e.response.status,
        })
      } else if (e.request) {
        error({
          message: `clientside network error message: ${e.message} `,
          statusCode: 0,
        })
      } else {
        error({
          message: `clientside error message: ${e.message} `,
          statusCode: 0,
        })
      }

      return {
        error: e,
      }
    }
  },
  components: {
    FlatList,
    Sponsorship,
    RoundStage,
    WatchButton,
    TypeMark,
  },
  head() {
    const that: any = this
    const link: any[] = []
    const url = `${BASE_URL}/${this.$i18n.locale}/${that.itemType}/${that.subType}`
    if (that.page > 1) {
      link.push({
        rel: 'prev',
        href: getUrl(url, that.page - 1, that.subType),
      })
    }
    if (that.itemsFlatListings && that.itemsFlatListings.pages > that.page) {
      link.push({
        rel: 'next',
        href: getUrl(url, that.page + 1, that.subType),
      })
    }
    const area = that.area
    const subType = that.subType
    return {
      title: `${that.title} | ${DOMAIN}`,
      meta: [
        {
          hid: 'description',
          name: 'description',
          content: this.$t('subType.description', { area, subType }),
        },
      ],
      link,
    }
  },
})
export default class ListingPage extends Vue {
  error = null
  itemsFlatListings = null
  firstListings = null
  loading = false
  page = 1
  province: string = null
  pageSize = 25
  vendor: string = null
  query: string = null
  sortOrder: string = 'ASC'
  sortField: string = 'unitCost'
  brand: string = null
  /** how many rounds someone wants to end up with; ranks by what that would cost */
  rounds: number = null
  view: 'list' | 'map' = 'list'
  apart = false

  get area() {
    return this.province ? this.$t('provinces.' + this.province) : getCountry()
  }
  get isAmmoType() {
    return AMMO_TYPES.includes(this.itemType as string)
  }
  get subType() {
    // query was old param, dont want to break links
    return this.$route.params.subType
  }
  get itemType() {
    return this.$route.params.itemType
  }

  get title() {
    if (this.subType === 'UNKNOWN') {
      return this.$t('itemTypes.unknown')
    }
    return this.$t(this.province ? 'subType.titleProvince' : 'subType.title', {
      area: this.area,
      subType: this.isAmmoType ? calibreLabel(this.subType) : this.$t('default.' + this.subType),
    })
  }
  get aka() {
    return alsoKnownAs[this.subType]
  }
  get label() {
    return this.isAmmoType ? calibreLabel(this.subType) : this.$t('default.' + this.subType)
  }
  /** cheapest believable cost per round in the first batch of listings */
  get lowestCost(): number | null {
    const { items } = this.firstListings || { items: [] }
    const best = cheapest(items as any[], this.isAmmoType)
    return best && this.isAmmoType && this.subType !== 'UNKNOWN' ? best.unitCost : null
  }
  get lowest() {
    return this.lowestCost ? formatUnitCost(this.lowestCost, this.$i18n.locale) : null
  }
  /** caption under the drawing, null when there is nothing to draw */
  get figure() {
    const mm = (value) => value.toLocaleString(`${this.$i18n.locale}-CA`) + '\u00a0mm'
    const cartridge = cartridges[this.subType]
    const shell = shells[this.subType]
    if (cartridge) {
      const [bullet, , , , , caseLength, length] = cartridge.mm
      return this.$t('subType.dimensions', { bullet: mm(bullet), case: mm(caseLength), length: mm(length) })
    }
    return shell ? this.$t('subType.shell', { length: shell.shell }) : null
  }
  get compareLink() {
    const others = ['9MM', '7.62 NATO', '12 GA'].filter((n) => n !== this.subType)
    return { path: `/${this.$i18n.locale}/compare`, query: { c: [this.subType, ...others].join(',') } }
  }

  created() {
    this.firstListings = this.itemsFlatListings
  }

  mounted() {
    this.readAddress()
  }

  /** the price map and the rounds calculator work on the 100 cheapest, not on one page */
  get wide() {
    return this.view === 'map' || !!this.rounds
  }
  get rows() {
    const items = (this.itemsFlatListings ? this.itemsFlatListings.items : []) as any[]
    if (!this.wide || !this.rounds || this.view === 'map') {
      return items
    }
    return this.ranked.slice((this.page - 1) * this.pageSize, this.page * this.pageSize)
  }
  /** what it costs to get at least that many rounds from each listing, cheapest first */
  get ranked() {
    const items = (this.itemsFlatListings ? this.itemsFlatListings.items : []) as any[]
    return flagDoubtful(items, this.isAmmoType)
      .filter((i) => i.count && i.price)
      .map((i) => {
        const packs = Math.ceil(this.rounds / i.count)
        // scraped prices can carry stray decimals, a till doesn't
        return { ...i, packs, total: packs * (Math.round(i.price * 100) / 100) }
      })
      .sort((a, b) => Number(!!a.doubt) - Number(!!b.doubt) || a.total - b.total)
  }
  get pages() {
    if (!this.itemsFlatListings) {
      return 0
    }
    if (this.view === 'map') {
      return 1
    }
    return this.rounds ? Math.ceil(this.ranked.length / this.pageSize) : this.itemsFlatListings.pages
  }

  /** everything the listing request depends on, so changing two at once is still one request */
  get request() {
    const { province, vendor, query, brand } = this
    const shared = { itemType: this.itemType, subType: this.subType, province, vendor, query, brand }
    return JSON.stringify(
      this.wide
        ? { ...shared, page: 1, pageSize: MAX_PAGE_SIZE }
        : { ...shared, page: this.page, pageSize: this.pageSize, sortField: this.sortField, sortOrder: this.sortOrder }
    )
  }
  // a new filter starts again from the first page
  get filters() {
    return JSON.stringify([this.province, this.vendor, this.query, this.brand, this.rounds, this.view])
  }
  @Watch('filters')
  onFiltersChange() {
    if (!this.reading) {
      this.page = 1
    }
  }

  /** filters live in the address, so a filtered list can be bookmarked or sent to a friend */
  get address() {
    const sort = `${this.sortField}-${this.sortOrder}`
    const all = {
      q: this.query,
      province: this.province,
      retailer: this.vendor,
      brand: this.brand,
      rounds: this.rounds,
      view: this.view === 'map' ? 'map' : null,
      sort: sort === 'unitCost-ASC' ? null : sort,
      page: this.page > 1 ? this.page : null,
    }
    return Object.keys(all).reduce((out, k) => (all[k] ? { ...out, [k]: String(all[k]) } : out), {})
  }
  @Watch('address')
  writeAddress(now, before) {
    if (JSON.stringify(now) !== JSON.stringify(before)) {
      // replaceState and not the router: this is not another page view
      const { href } = this.$router.resolve({ name: this.$route.name, params: this.$route.params, query: this.address })
      window.history.replaceState(window.history.state, '', href)
    }
  }
  readAddress() {
    const { q, province, retailer, brand, rounds, view, sort, page } = this.$route.query as { [k: string]: string }
    const [field, order] = (sort || '').split('-')
    this.reading = true
    this.query = q || null
    this.province = PROVINCES.includes(province) ? province : null
    this.vendor = retailer || null
    this.brand = brand || null
    this.rounds = parseInt(rounds, 10) || null
    this.view = view === 'map' ? 'map' : 'list'
    if (['name', 'link', 'price', 'unitCost'].includes(field) && ['ASC', 'DES'].includes(order)) {
      this.sortField = field
      this.sortOrder = order
    }
    this.page = parseInt(page, 10) || 1
    this.$nextTick(() => (this.reading = false))
  }
  reading = false

  @Watch('request')
  async load() {
    const { request } = this
    this.$nuxt.$loading.start()
    try {
      this.error = null
      this.loading = true
      const { itemsFlatListings } = await runWithAxios(this.$axios, listingsQuery(JSON.parse(request)))
      if (request !== this.request) {
        return // a newer request is already on its way
      }
      this.itemsFlatListings = itemsFlatListings
      this.firstListings = this.firstListings || itemsFlatListings
      if (this.page > this.pages) {
        this.page = this.pages || 1
      }
    } catch (e) {
      console.error('load listings ERROR', e)
      if (request !== this.request) {
        return
      }
      this.error = e
    }
    this.loading = false
    this.$nuxt.$loading.finish()
  }
}
</script>

<style>
.listing-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 26px 48px;
}
.listing-head > div {
  flex: 1 1 420px;
}
.listing-head .back {
  display: inline-block;
  margin-bottom: 12px;
  color: var(--on-field-soft);
  font-weight: 600;
  text-decoration: none;
}
.listing-head .back:hover {
  color: var(--on-field);
  text-decoration: underline;
}
.listing-head h1 {
  font-size: clamp(2rem, 4.2vw, 3rem);
}
.listing-head .lede strong {
  color: var(--on-field);
  font-size: 1.35em;
  font-weight: 800;
  letter-spacing: -0.02em;
}
.listing-head figure {
  --stage-height: 190px;
  flex: 0 1 520px;
  min-width: 0;
  margin: 0;
}
.listing-head figcaption {
  -webkit-user-select: none;
  user-select: none;
  color: var(--on-field-soft);
  font-size: 0.94rem;
  text-align: center;
}
.figure-tools {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 14px;
}
.figure-tools a {
  padding-left: 16px;
  text-decoration: none;
}
/* taken apart, the round gets the whole width */
.listing-head.apart figure {
  --stage-height: 430px;
  flex-basis: 100%;
}
.listing-head.apart figcaption {
  margin-top: 22px;
}
.listing-head:not(.apart) .stage-labels {
  display: none;
}
.listing-head .stage-box {
  transition: height 0.35s ease-out;
}
.listing-error {
  padding-top: 48px;
}
.listing-error p {
  margin: 10px 0 20px;
  color: var(--soft);
}
@media (max-width: 760px) {
  .listing-head figure {
    --stage-height: 150px;
    --still-mm: 4px;
    flex-basis: 100%;
  }
  .listing-head.apart figure {
    --stage-height: 600px;
  }
}
</style>
