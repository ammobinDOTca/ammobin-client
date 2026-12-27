<template>
  <div>
    <div class="field band page-head">
      <h1>{{ $t('about.heading', { domain: DOMAIN }) }}</h1>
      <p class="lede">{{ DOMAIN }} {{ $t('about.main1', { nationality }) }} {{ $t('about.main2') }}</p>
    </div>

    <div class="band about">
      <section>
        <h2>{{ $t('about.contactInfo') }}</h2>
        <div>
          <ul>
            <li>{{ $t('about.contactQuestions1') }}</li>
            <li>{{ $t('about.contactQuestion2') }}</li>
            <li>{{ $t('about.contactQuestion3') }}</li>
            <li>{{ $t('about.contactQuestion4') }}</li>
          </ul>
          <p>
            {{ $t('about.submitIssue') }}
            <a href="https://github.com/ammobinDOTca" target="_blank" rel="noopener">github.com/ammobindotca</a>
            {{ $t('about.sendEmail') }} <a :href="mail">{{ email }}</a> (<a href="/pub_key.asc">{{ $t('about.pgp') }}</a
            >).
          </p>
        </div>
      </section>

      <section>
        <h2>{{ $t('about.disclaimerTitle') }}</h2>
        <p>{{ $t('about.disclaimer', { domain: DOMAIN }) }}</p>
      </section>

      <section id="unit-costs">
        <h2>{{ $t('about.incorrectCountTitle') }}</h2>
        <div>
          <p>{{ $t('about.incorrectCountText') }}</p>
          <p>{{ $t('about.incorrectCountFlag') }}</p>
        </div>
      </section>

      <section>
        <h2>{{ $t('about.adsTitle', { domain: DOMAIN }) }}</h2>
        <p>
          <nuxt-link :to="`/${$i18n.locale}/sponsorship`">{{ $t('about.adsLink') }}</nuxt-link>
        </p>
      </section>
    </div>

    <section id="supportedRetailers" class="band retailers">
      <h2>{{ $t('about.supportedRetailers') }}</h2>
      <div v-for="region in regions" :key="region.code">
        <h3>{{ $t('provinces.' + region.code) }}</h3>
        <ul>
          <li v-for="row in region.vendors" :key="row.link">
            <a :href="`https://${row.link}?utm_source=${DOMAIN}`" target="_blank" rel="noopener">
              <span class="logo" :class="{ dark: row.background }">
                <img :src="row.logo" alt="" loading="lazy" decoding="async" />
              </span>
              {{ row.name }}
            </a>
          </li>
        </ul>
      </div>
      <p class="more">{{ $t('about.moreRetailers') }}</p>
    </section>
  </div>
</template>

<script lang="ts">
import { Component, Vue } from 'vue-property-decorator'
import { getNationality, groupByProvince } from '~/helpers'
import { CONTACT_EMAIL } from '~/components/constants'
import '~/types'
// declare const DOMAIN: string
// declare const REGION: string
// declare const BASE_API_URL: string

@Component({
  head() {
    return {
      title: `${this.$t('about.title')} | ${DOMAIN}`,
      meta: [
        {
          hid: 'description',
          name: 'description',
          content: this.$t('about.description') as string,
        },
      ],
    }
  },
  async asyncData({ $axios, store }) {
    try {
      const f = await $axios.get(BASE_API_URL + 'graphql', {
        params: {
          query: `{vendors{ name logo link background provinces }}`,
          opName: 'vendors',
        },
      })
      const { vendors } = f.data.data
      // store.commit('setVendors', vendors)
      return {
        vendors,
      }
    } catch (e) {
      console.error(e)
      return {
        vendors: [],
      }
    }
  },
})
export default class AboutPage extends Vue {
  vendors!: { name: string; logo: string; link: string; background: boolean; provinces: string[] }[]
  DOMAIN = DOMAIN

  nationality = getNationality()
  email = CONTACT_EMAIL
  mail = 'mailto:' + CONTACT_EMAIL // this probably will do nothing to stop bots...
  get regions() {
    return groupByProvince(this.vendors || [])
  }
}
</script>

<style>
.about section {
  display: grid;
  grid-template-columns: minmax(200px, 1fr) 2fr;
  gap: 12px 48px;
  padding: 40px 0 36px;
  border-bottom: 1px solid var(--rule);
}
.about h2 {
  font-size: 1.5rem;
}
.about p,
.about ul {
  max-width: 68ch;
}
.about ul + p,
.about p + p {
  margin-top: 14px;
}
.retailers {
  padding-top: 44px;
}
.retailers h3 {
  margin-top: 34px;
}
.retailers ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
  gap: 22px 18px;
  margin-top: 14px;
}
.retailers li a {
  display: block;
  color: inherit;
  line-height: 1.3;
  text-decoration: none;
}
.retailers li a:hover {
  text-decoration: underline;
}
.retailers .logo {
  display: grid;
  place-items: center;
  height: 92px;
  margin-bottom: 9px;
  padding: 12px;
  border: 1px solid var(--rule);
  border-radius: 8px;
  background: #fff;
}
.retailers .logo.dark {
  background: #4a5550;
}
.retailers li a:hover .logo {
  border-color: var(--link);
}
.retailers .logo img {
  max-height: 66px;
  object-fit: contain;
}
.retailers .more {
  margin-top: 28px;
  color: var(--soft);
}
@media (max-width: 760px) {
  .about section {
    grid-template-columns: 1fr;
    padding: 30px 0 26px;
  }
  .retailers ul {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
