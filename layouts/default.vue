<template>
  <div class="main" :class="{ ca: isCA, us: isUS }">
    <paint-defs />
    <a class="skip" href="#content">{{ $t('default.skip') }}</a>

    <header class="site-head field band">
      <nuxt-link class="brand" :to="path('/')">
        <leaf v-if="isCA" />
        <img v-else :src="require(`~/assets/logo-medium-${REGION}.png`)" alt="" width="30" height="30" />
        {{ DOMAIN }}
      </nuxt-link>
      <nav :aria-label="$t('default.menu')">
        <nuxt-link v-for="link in menu" :key="link.to" :to="path(link.to)">
          {{ link.label }}<small v-if="link.beta">beta</small>
        </nuxt-link>
      </nav>
      <quick-search />
      <nuxt-link v-if="isCA" class="lang" :to="otherLanguage" :lang="isFrench ? 'en' : 'fr'" active-class="none" exact>
        {{ isFrench ? 'English' : 'Français' }}
      </nuxt-link>
    </header>

    <main id="content">
      <nuxt />
    </main>

    <footer class="site-foot band">
      <div>
        <p class="foot-brand">{{ DOMAIN }}</p>
        <p>{{ $t('about.main3') }}</p>
        <p>© {{ new Date().getFullYear() }}</p>
      </div>
      <ul>
        <li v-for="link in menu" :key="link.to">
          <nuxt-link :to="path(link.to)">{{ link.label }}</nuxt-link>
        </li>
      </ul>
      <ul>
        <li>
          <a :href="mail">{{ $t('default.contact') }}</a>
        </li>
        <li>
          <nuxt-link :to="path('/sponsorship')">{{ $t('sponsorship.title') }}</nuxt-link>
        </li>
        <li>
          <a href="https://github.com/ammobindotca" target="_blank" rel="noopener">{{ $t('default.source') }}</a>
        </li>
        <li>
          <a href="https://stats.uptimerobot.com/XQOLXC1p2" target="_blank" rel="noopener">{{
            $t('default.status')
          }}</a>
        </li>
      </ul>
    </footer>
  </div>
</template>

<script lang="ts">
import '@nuxtjs/axios'

import { Component, Vue } from 'vue-property-decorator'
import { getCountry } from '~/helpers'
import { CONTACT_EMAIL } from '~/components/constants'
import Leaf from '~/components/leaf.vue'
import PaintDefs from '~/components/paint-defs.vue'
import QuickSearch from '~/components/quick-search.vue'
// declare const BASE_URL: string
// declare const DOMAIN: string
// declare const REGION: string

@Component({
  components: { Leaf, PaintDefs, QuickSearch },
  head() {
    return {
      title: DOMAIN,
      meta: [
        {
          hid: 'description',
          name: 'description',
          content: this.$t('home.tagline', { country: getCountry() }),
        },
      ],
      htmlAttrs: {
        lang: this.$i18n.locale || 'en',
      },
      __dangerouslyDisableSanitizers: ['script'],
      script: [
        {
          innerHTML: JSON.stringify({
            '@context': 'http://schema.org',
            '@type': 'Person',
            name: DOMAIN,
            url: BASE_URL,
            sameAs: ['https://github.com/ammobindotca'],
          }),
          type: 'application/ld+json',
        },
      ],
    } as any
  },
})
export default class Layout extends Vue {
  // todo: attach correct types
  DOMAIN = DOMAIN
  REGION = REGION
  isCA = REGION === 'CA'
  isUS = REGION === 'US'
  mail = 'mailto:' + CONTACT_EMAIL // this probably will do nothing to stop bots...

  get menu() {
    return [
      { to: '/centerfire', label: this.$t('default.centerfire') },
      { to: '/shotgun', label: this.$t('default.shotgun') },
      { to: '/rimfire', label: this.$t('default.rimfire') },
      ...(this.isCA ? [{ to: '/reloading', label: this.$t('default.reloading'), beta: true }] : []),
      { to: '/compare', label: this.$t('compare.nav') },
      { to: '/about', label: this.$t('default.about') },
    ]
  }
  get isFrench() {
    return this.$i18n.locale === 'fr'
  }
  get otherLanguage() {
    const { fullPath } = this.$route
    if (this.isFrench) {
      return fullPath.replace('/fr', '/en')
    }
    return fullPath === '/' ? '/fr' : fullPath.replace('/en', '/fr')
  }

  path(url) {
    return '/' + this.$i18n.locale + url
  }
}
</script>

<style>
.main {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}
.main > main {
  flex: 1;
}
.skip {
  position: absolute;
  z-index: 10;
  top: -80px;
  left: 12px;
  padding: 12px 16px 8px;
  border-radius: 0 0 6px 6px;
  background: var(--blaze);
  color: var(--on-blaze);
}
.skip:focus {
  top: 0;
}

.site-head {
  display: flex;
  align-items: center;
  gap: 8px 26px;
  min-height: 68px;
  border-bottom: 1px solid var(--field-line);
}
.brand {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  gap: 9px;
  font-size: 1.35rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1;
  text-decoration: none;
}
.brand .leaf {
  width: 30px;
  height: 30px;
  margin-top: -5px;
  color: var(--leaf);
}
.site-head nav {
  display: flex;
  gap: 24px;
  margin-right: auto;
}
.site-head nav a,
.lang {
  display: inline-flex;
  align-items: center;
  height: 68px;
  padding-top: 4px;
  border-top: 3px solid transparent;
  border-bottom: 3px solid transparent;
  color: var(--on-field-soft);
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
}
.site-head nav a:hover,
.lang:hover {
  color: var(--on-field);
}
.site-head nav a.nuxt-link-active {
  border-bottom-color: var(--brass);
  color: var(--on-field);
}
.site-head nav small {
  margin-left: 6px;
  font-size: 0.8rem;
  font-weight: 400;
}
@media (max-width: 860px) {
  .site-head {
    flex-wrap: wrap;
    gap: 0 8px;
    padding-top: 8px;
  }
  .brand {
    margin-right: auto;
  }
  .lang {
    height: 44px;
  }
  .site-head nav {
    order: 3;
    width: calc(100% + 2 * var(--gutter));
    margin: 0 calc(-1 * var(--gutter));
    padding: 0 var(--gutter);
    gap: 20px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .site-head nav::-webkit-scrollbar {
    display: none;
  }
  .site-head nav a {
    height: 46px;
  }
}

.site-foot {
  display: grid;
  grid-template-columns: 1.6fr 1fr 1fr;
  gap: 28px 40px;
  margin-top: clamp(56px, 8vw, 100px);
  padding-top: 44px;
  padding-bottom: 48px;
  background: var(--field-deep);
  color: var(--on-field-soft);
}
.site-foot p {
  max-width: 40ch;
  margin-bottom: 10px;
}
.site-foot .foot-brand {
  color: var(--on-field);
  font-size: 1.2rem;
  font-weight: 800;
}
.site-foot a {
  display: inline-block;
  padding: 6px 0;
  color: var(--on-field);
  text-decoration: none;
}
.site-foot a:hover {
  text-decoration: underline;
}
@media (max-width: 640px) {
  .site-foot {
    grid-template-columns: 1fr 1fr;
  }
  .site-foot > div {
    grid-column: 1 / -1;
  }
}
</style>
