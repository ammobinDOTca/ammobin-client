<template>
  <div>
    <div class="field band page-head listing-head">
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
        <cartridge :name="subType" side :style="{ '--mm': figure.scale }" />
        <figcaption>{{ figure.caption }}</figcaption>
      </figure>
      <type-mark v-else :type="isAmmoType ? itemType : subType" />
    </div>
    <div class="band"><sponsorship /></div>
    <flat-list
      v-if="!error"
      class="band"
      :rows="itemsFlatListings ? itemsFlatListings.items : []"
      :pages="itemsFlatListings ? itemsFlatListings.pages : 0"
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
import Cartridge from '~/components/cartridge.vue'
import TypeMark from '~/components/type-mark.vue'
import { getCountry, getUrl, formatUnitCost, flagDoubtful } from '~/helpers'
import { ITEM_TYPES, AMMO_TYPES } from '~/components/constants'
import { cartridges, shells, alsoKnownAs } from '~/components/cartridge-data'
import { calibreLabel } from '~/components/calibres'
// import '@nuxt/vue-app'
import { Component, Vue, Watch } from 'vue-property-decorator'
// import '~/types'

declare const BASE_API_URL: string
declare const DOMAIN: string
declare const BASE_URL: string
declare const NITRO_PRESET: string

const LISTING_FIELDS = 'name brand img price link unitCost count vendor provinces'

function listingsQuery({
  itemType,
  subType,
  page = 1,
  pageSize = 25,
  brand = null,
  province = null,
  vendor = null,
  query = null,
  sortField = 'unitCost',
  sortOrder = 'ASC',
}: any) {
  // JSON strings are valid graphql strings, so quotes typed into the search box are safe
  const text = (s) => (s ? JSON.stringify(s) : 'null')
  return {
    query: `{
itemsFlatListings(
 page: ${page}
 itemType: ${itemType}
 subType: ${text(subType)}
 brand:${text(brand)}
 province:${text(province)}
 vendor:${text(vendor)}
 query:${text(query)}
 sortField:${sortField}
 sortOrder:${sortOrder}
) {
 pages
 items { ${LISTING_FIELDS} }
 }
}`,
    opName: 'getItemsFlatListings',
    variables: { itemType, subType, page, pageSize, brand, province, vendor, query, sortField, sortOrder },
  }
}

const VENDORS_QUERY = { query: '{vendors{name}}', opName: 'vendors', variables: {} }

function runWithAxios($axios, params) {
  return $axios.get(BASE_API_URL + 'graphql', { params }).then((f) => f.data.data)
}

// cloudflare workers have no axios adapter
function runWithFetch({ query, opName, variables }) {
  const url = new URL(BASE_API_URL + 'graphql')
  url.searchParams.set('query', query)
  url.searchParams.set('opName', opName)
  url.searchParams.set('variables', JSON.stringify(variables))
  return fetch(url.toString(), { method: 'GET' })
    .then((f) => f.json())
    .then((f) => f.data)
}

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
    Cartridge,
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
  /** cheapest believable cost per round in the first batch of listings */
  get lowest() {
    const { items } = this.firstListings || { items: [] }
    const cheapest = flagDoubtful(items, this.isAmmoType).find((i) => i.unitCost && !i.doubt)
    return cheapest && this.isAmmoType && this.subType !== 'UNKNOWN'
      ? formatUnitCost(cheapest.unitCost, this.$i18n.locale)
      : null
  }
  get figure() {
    const mm = (value) => value.toLocaleString(`${this.$i18n.locale}-CA`) + '\u00a0mm'
    const cartridge = cartridges[this.subType]
    const shell = shells[this.subType]
    if (!cartridge && !shell) {
      return null
    }
    const length = cartridge ? cartridge.mm[6] : shell.mm[3]
    return {
      scale: `min(6.4px, ${(82 / length).toFixed(3)}vw, ${(440 / length).toFixed(2)}px)`,
      caption: cartridge
        ? this.$t('subType.dimensions', {
            bullet: mm(cartridge.mm[0]),
            case: mm(cartridge.mm[5]),
            length: mm(length),
          })
        : this.$t('subType.shell', { length: shell.shell }),
    }
  }

  created() {
    this.firstListings = this.itemsFlatListings
  }

  /** everything the listing request depends on, so changing two at once is still one request */
  get request() {
    const { page, province, pageSize, vendor, query, sortOrder, sortField, brand } = this
    return JSON.stringify({ page, province, pageSize, vendor, query, sortOrder, sortField, brand })
  }
  // a new filter starts again from the first page
  get filters() {
    return JSON.stringify([this.province, this.vendor, this.query, this.brand])
  }
  @Watch('filters')
  onFiltersChange() {
    this.page = 1
  }

  @Watch('request')
  async load() {
    const { request } = this
    this.$nuxt.$loading.start()
    try {
      this.error = null
      this.loading = true
      const { itemsFlatListings } = await runWithAxios(this.$axios, listingsQuery(this))
      if (request !== this.request) {
        return // a newer request is already on its way
      }
      this.itemsFlatListings = itemsFlatListings
      this.firstListings = this.firstListings || itemsFlatListings
      if (this.page > itemsFlatListings.pages) {
        this.page = itemsFlatListings.pages || 1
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
  margin: 0;
}
.listing-head figcaption {
  margin-top: 14px;
  color: var(--on-field-soft);
  font-size: 0.94rem;
}
.listing-error {
  padding-top: 48px;
}
.listing-error p {
  margin: 10px 0 20px;
  color: var(--soft);
}
</style>
