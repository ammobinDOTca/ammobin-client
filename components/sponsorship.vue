<template>
  <a v-if="img" :href="href" class="sponsor" rel="sponsored" target="_blank" @click="trackClick">
    <img :src="img" crossorigin="anonymous" alt="sponsored ad" decoding="async" width="468" height="60" />
  </a>

  <!-- nobody has booked this spot: say so quietly instead of showing a grey box -->
  <p v-else class="sponsor-open">
    {{ $t('sponsorship.open') }} <nuxt-link :to="href">{{ $t('sponsorship.openLink') }}</nuxt-link>
  </p>
</template>

<script lang="ts">
import { Vue, Component, Prop } from 'vue-property-decorator'
import { getConfig } from '~/ads'
import axios from 'axios'

declare const BASE_API_URL: string

@Component({})
export default class ItemsTable extends Vue {
  @Prop() mobile: boolean

  config = getConfig(this.$route.name, this.$route.params, this.$props.mobile)

  get href() {
    return this.config.href
  }

  get img() {
    return this.config.img
  }

  trackClick() {
    if (window.navigator.doNotTrack) {
      return
    }
    const endpoint = BASE_API_URL + 'track-sponsor-click'

    const data = {
      href: window.location.href,
      target: this.href,
      ua: navigator.userAgent,
    }
    if (!navigator.sendBeacon) {
      axios.post(endpoint, data)
    } else {
      navigator.sendBeacon(endpoint, JSON.stringify(data))
    }
  }
}
</script>

<style>
.sponsor {
  display: block;
  width: fit-content;
  max-width: 100%;
  margin: 24px auto 0;
}
.sponsor img {
  display: block;
  height: auto;
  border-radius: 6px;
}
.sponsor-open {
  margin-top: 22px;
  color: var(--soft);
  font-size: 0.94rem;
}
</style>
