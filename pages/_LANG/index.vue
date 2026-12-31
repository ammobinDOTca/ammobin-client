<template>
  <div>
    <section class="hero field band">
      <div class="hero-top">
        <div>
          <h1>{{ $t('home.headline', { country: getCountry() }) }}</h1>
          <p class="lede">
            {{ vendorCount ? $t('home.intro', { count: vendorCount }) : $t('home.introNoCount') }}
          </p>
        </div>
        <calibre-search />
      </div>

      <h2 class="visually-hidden">{{ $t('home.currentlyPopular') }}</h2>
      <ul class="lineup">
        <li v-for="(v, i) in topCalibres" :key="v.subType" :style="{ '--i': i }">
          <nuxt-link :to="`/${locale}/${v.itemType}/${v.subType}`">
            <cartridge :name="v.subType" />
            <span class="lineup-label">
              <strong>{{ v.label }}</strong>
              <span>{{ v.note }}</span>
            </span>
          </nuxt-link>
        </li>
      </ul>
    </section>
    <p class="lineup-foot band">{{ $t('home.toScale') }}</p>

    <div class="band"><sponsorship :mobile="true" /></div>

    <watch-list />

    <inside-round :names="['7.62 NATO', '9MM', '.22 LR', '12 GA', '.50 BMG']" class="home-inside" />

    <section class="types-band band">
      <h2>{{ $t('home.browse') }}</h2>
      <ul class="types">
        <li v-for="t in types" :key="t.type">
          <nuxt-link :to="`/${locale}/${t.type}`">
            <type-mark :type="t.type" />
            <span>
              <strong>{{ $t('default.' + t.type) }}</strong>
              <span>{{ $t('home.types.' + t.type, { count: t.count }) }}</span>
            </span>
          </nuxt-link>
        </li>
      </ul>
    </section>

    <section class="section band">
      <h2>{{ $t('home.trustTitle') }}</h2>
      <dl class="facts">
        <div v-for="k in ['store', 'kickbacks', 'cookies']" :key="k">
          <dt>{{ $t(`home.trust.${k}.title`) }}</dt>
          <dd>{{ $t(`home.trust.${k}.text`) }}</dd>
        </div>
      </dl>
    </section>

    <section v-if="regions.length" class="section band">
      <div class="retailers-head">
        <h2>{{ $tc('home.retailersTitle', regions.length, { count: vendorCount, provinces: regions.length }) }}</h2>
        <nuxt-link :to="`/${locale}/about#supportedRetailers`">{{ $t('home.retailersLink') }}</nuxt-link>
      </div>
      <div v-if="isCA" ref="map" class="map-box">
        <retailer-map v-if="mapNear" :vendors="vendors" :active="province" @province="province = $event" />
      </div>
      <dl class="regions">
        <div
          v-for="r in regions"
          :key="r.code"
          :class="{ on: province === r.code }"
          @mouseenter="province = r.code"
          @mouseleave="province = null"
        >
          <dt>{{ $te('provinces.' + r.code, 'en') ? $t('provinces.' + r.code) : r.code }}</dt>
          <dd>{{ r.names.join(', ') }}</dd>
        </div>
      </dl>
      <a
        class="tfb"
        href="https://www.thefirearmblog.com/blog/2017/08/13/%e2%9c%89tfbtv-mailbag-episode-4-new-hope?utm_src=ammobin.ca"
        target="_blank"
        rel="noopener"
        title="TFBTV Mailbag Episode 4: A New Hope"
      >
        <img src="~/assets/aso-tfbtv2.svg" width="72" height="72" alt="As seen on TFBTV" />
      </a>
    </section>
  </div>
</template>

<script lang="ts">
import { Component, Vue } from 'vue-property-decorator'
import '~/types'
import { MetaInfo } from 'vue-meta'
import { getCountry, groupByProvince } from '~/helpers'
import { calibresByType } from '~/components/calibres'
import { alsoKnownAs } from '~/components/cartridge-data'
import Sponsorship from '~/components/sponsorship.vue'
import Cartridge from '~/components/cartridge.vue'
import CalibreSearch from '~/components/calibre-search.vue'
import TypeMark from '~/components/type-mark.vue'
import InsideRound from '~/components/inside-round.vue'
import WatchList from '~/components/watch-list.vue'

declare const BASE_API_URL: string
declare const DOMAIN: string
declare const REGION: string
@Component({
  head() {
    return {
      title: this.$t('home.tagline', { country: getCountry() }) + ` | ${DOMAIN}`,
      meta: [
        {
          hid: 'description',
          name: 'description',
          content: this.$t('home.tagline', { country: getCountry() }),
        },
      ],
    } as MetaInfo
  },
  async asyncData({ $axios }) {
    try {
      const f = await $axios.get(BASE_API_URL + 'graphql', {
        params: { query: `{vendors{name provinces location link}}`, opName: 'vendors' },
      })
      return {
        vendors: f.data.data.vendors,
      }
    } catch (e) {
      console.error('landing error', e)
    }
  },
  components: { Sponsorship, Cartridge, CalibreSearch, TypeMark, InsideRound, WatchList, RetailerMap: () => import('~/components/retailer-map.vue') as any },
})
export default class HomePage extends Vue {
  vendors: { name: string; provinces: string[]; location: string; link: string }[] = []
  $refs!: { map: HTMLElement }
  isCA = REGION === 'CA'
  mapNear = false
  /** province lit up on the map */
  province: string = null
  $t: any
  private getCountry = getCountry

  // shortest to longest, so the drawings climb across the page
  private topCalibres = [
    { itemType: 'rimfire', subType: '.22 LR', label: '.22 LR' },
    { itemType: 'centerfire', subType: '9MM', label: '9mm' },
    { itemType: 'centerfire', subType: '7.62X39MM', label: '7.62×39' },
    { itemType: 'centerfire', subType: '5.56 NATO', label: '5.56 NATO' },
    { itemType: 'shotgun', subType: '12 GA', label: '12 ga' },
    { itemType: 'centerfire', subType: '7.62 NATO', label: '7.62 NATO' },
    { itemType: 'centerfire', subType: '7MM-08 REMINGTON', label: '7mm-08', note: 'Remington' },
    { itemType: 'centerfire', subType: '6.5MM CREEDMOOR', label: '6.5 mm', note: 'Creedmoor' },
    { itemType: 'centerfire', subType: '.300 WEATHERBY MAGNUM', label: '.300', note: 'Weatherby Mag' },
  ].map((c) => ({ note: alsoKnownAs[c.subType] || '', ...c }))

  private types = ['centerfire', 'shotgun', 'rimfire', ...(REGION === 'CA' ? ['reloading'] : [])].map((type) => ({
    type,
    count: (calibresByType[type] || []).length,
  }))

  locale = this.$i18n.locale || 'en'

  mounted() {
    if (this.$refs.map) {
      const near = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            near.disconnect()
            this.mapNear = true
          }
        },
        { rootMargin: '600px' }
      )
      near.observe(this.$refs.map)
      this.$once('hook:beforeDestroy', () => near.disconnect())
    }
  }

  get vendorCount() {
    return (this.vendors || []).length
  }
  get regions() {
    return groupByProvince(this.vendors || []).map(({ code, vendors }) => ({ code, names: vendors.map((v) => v.name) }))
  }
}
</script>

<style>
.hero {
  padding-top: clamp(32px, 5vw, 68px);
  background: radial-gradient(ellipse 75% 62% at 50% 72%, var(--field-light), transparent) var(--field);
}
.hero-top {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  align-items: end;
  gap: 28px 64px;
}
.hero-top .lede {
  max-width: 46ch;
}

/* the cartridge board */
.lineup {
  --mm: clamp(2px, 0.26vw, 3.5px);
  display: grid;
  grid-template-columns: repeat(9, minmax(0, 1fr));
  align-items: end;
  margin-top: clamp(28px, 4vw, 52px);
  /* the shelf the rounds stand on; labels sit below it */
  background: linear-gradient(var(--brass), var(--brass)) 0 calc(100% - 82px) / 100% 3px no-repeat;
}
.lineup a {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-decoration: none;
}
/* the bullets seat themselves when the page opens, and lift out again on hover */
@keyframes seat {
  from {
    transform: translateY(-16px);
  }
}
.lineup .nose {
  animation: seat 0.55s cubic-bezier(0.5, 0, 0.3, 1.2) backwards;
  animation-delay: calc(0.25s + var(--i) * 0.09s);
}
.lineup a:hover .nose {
  transform: translateY(-6px);
}
.lineup-label {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  height: 85px;
  padding: 20px 2px 0;
  line-height: 1.25;
  text-align: center;
}
.lineup-label strong {
  font-size: 1.12rem;
  font-weight: 700;
  white-space: nowrap;
}
.lineup-label span {
  color: var(--on-field-soft);
  font-size: 0.9rem;
}
.lineup a:hover strong {
  text-decoration: underline;
}
.lineup-foot {
  padding-top: 10px;
  color: var(--soft);
  font-size: 0.94rem;
}

.home-inside {
  margin-top: 34px;
}
.types-band {
  padding-top: clamp(38px, 5vw, 60px);
  padding-bottom: clamp(38px, 5vw, 60px);
  background: var(--panel);
}
.types {
  --mark: clamp(76px, 9.5vw, 128px);
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 26px;
  margin-top: 28px;
}
.types a {
  display: flex;
  align-items: center;
  gap: 18px;
  color: inherit;
  text-decoration: none;
}
.types a > span {
  display: flex;
  flex-direction: column;
}
.types strong {
  font-size: 1.3rem;
  font-weight: 800;
  letter-spacing: -0.01em;
}
.types a:hover strong {
  text-decoration: underline;
}
.types span span {
  color: var(--soft);
  line-height: 1.35;
}
.types .type-mark {
  transition: transform 0.35s ease-out;
}
.types a:hover .type-mark {
  transform: rotate(28deg);
}

.facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 26px 48px;
  margin-top: 26px;
}
.facts dt {
  font-size: 1.15rem;
  font-weight: 700;
}
.facts dd {
  margin-top: 4px;
  color: var(--soft);
}

.retailers-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 32px;
}
.regions {
  margin-top: 20px;
  border-bottom: 1px solid var(--rule);
}
.regions > div {
  display: grid;
  grid-template-columns: minmax(150px, 220px) 1fr;
  gap: 2px 24px;
  padding: 14px 0 10px;
  border-top: 1px solid var(--rule);
}
.regions > div.on dt {
  text-decoration: underline;
  text-decoration-color: var(--blaze);
  text-decoration-thickness: 3px;
}
.map-box {
  aspect-ratio: 1000 / 484;
  margin-top: 26px;
}
.regions dt {
  font-weight: 700;
}
.regions dd {
  color: var(--soft);
}
.tfb {
  display: inline-block;
  margin-top: 28px;
}

@media (prefers-reduced-motion: reduce) {
  .lineup .nose {
    animation: none;
  }
}
@media (max-width: 860px) {
  .hero-top {
    grid-template-columns: minmax(0, 1fr);
  }
  .lineup {
    --mm: clamp(1.5px, 0.46vw, 2.6px);
    grid-template-columns: repeat(3, minmax(0, 1fr));
    row-gap: 22px;
    background: none;
  }
  .lineup a {
    height: 100%;
    justify-content: flex-end;
  }
  .lineup-label {
    height: 64px;
    padding-top: 13px;
    border-top: 3px solid var(--brass);
  }
}
@media (max-width: 560px) {
  .regions > div {
    grid-template-columns: 1fr;
  }
}
</style>
