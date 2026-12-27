<template>
  <div>
    <div class="field band page-head">
      <h1>{{ error.statusCode === 404 ? $t('error.notFound') : $t('error.title') }}</h1>
      <p class="lede">{{ error.statusCode === 404 ? $t('error.notFoundText') : $t('error.text') }}</p>
    </div>
    <div class="band error-body">
      <nuxt-link class="button" :to="`/${$i18n.locale}/`">{{ $t('error.home') }}</nuxt-link>
      <a class="button" :href="mailto">{{ $t('error.report') }}</a>
      <details v-if="error.message">
        <summary>{{ $t('error.details') }}</summary>
        <pre>{{ error.statusCode }} {{ error.message }}</pre>
      </details>
    </div>
  </div>
</template>

<script lang="ts">
import { Vue, Component, Prop, Watch } from 'vue-property-decorator'
import axios from 'axios'
import { CONTACT_EMAIL } from '~/components/constants'

declare const BASE_API_URL: string

@Component({
  mounted: function() {
    try {
      const message = JSON.stringify({
        msg: this.error ? this.error.message : 'error page view',
        url: window.location.href,
        error: JSON.stringify(this.error),
      })
      const endpoint = BASE_API_URL + 'errors'

      if (!navigator.sendBeacon) {
        axios.post(endpoint, message)
      } else {
        navigator.sendBeacon(endpoint, message)
      }
    } catch (e) {
      console.error('failed to report error', e)
    }
  },
})
export default class ErrorPage extends Vue {
  @Prop()
  error: { statusCode: number; message: string }

  get mailto() {
    const subject = encodeURI('Encountered Error Page')
    const body = encodeURI(
      `saw the error page

      today=${new Date().toDateString()} for

      browser=${process.server ? 'SERVER' : navigator.userAgent}

      error=${this.error.statusCode}
      ${this.error.message}`
    )
    return `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`
  }
}
</script>

<style>
.error-body {
  padding-top: 32px;
}
.error-body .button {
  margin: 0 8px 8px 0;
}
.error-body details {
  margin-top: 20px;
  color: var(--soft);
}
.error-body summary {
  cursor: pointer;
}
.error-body pre {
  overflow-x: auto;
  font-size: 0.85rem;
  white-space: pre-wrap;
}
</style>
