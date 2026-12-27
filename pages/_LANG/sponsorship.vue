<template>
  <div>
    <div class="field band page-head">
      <h1>{{ $t('sponsorship.title') }}</h1>
      <p class="lede">{{ $t('sponsorship.price') }}</p>
    </div>
    <div class="band sponsor-info">
      <div>
        <ul>
          <li>{{ $t('sponsorship.languages') }}</li>
          <li>{{ $t('sponsorship.relevant') }}</li>
          <li>{{ $t('sponsorship.hosting') }}</li>
          <li>{{ $t('sponsorship.link') }}</li>
          <li>{{ $t('sponsorship.tracking') }}</li>
        </ul>
        <p>
          {{ $t('sponsorship.interested') }} <a :href="`mailto:${email}`">{{ email }}</a> (<a href="/pub_key.asc">{{
            $t('about.pgp')
          }}</a
          >)
        </p>
      </div>
      <div class="sponsor-size">{{ $t('sponsorship.size') }}</div>
    </div>
  </div>
</template>

<script lang="ts">
import { Vue, Component } from 'vue-property-decorator'
import { CONTACT_EMAIL } from '~/components/constants'

declare const DOMAIN: string

@Component({
  head() {
    return { title: `${this.$t('sponsorship.title')} | ${DOMAIN}` }
  },
})
export default class SponsorshipPage extends Vue {
  email = CONTACT_EMAIL
}
</script>

<style>
.sponsor-info {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 468px);
  gap: 36px 64px;
  align-items: start;
  padding-top: 44px;
}
.sponsor-info li {
  padding: 13px 0 9px;
  border-bottom: 1px solid var(--rule);
}
.sponsor-info p {
  margin-top: 24px;
  font-size: 1.12rem;
}
.sponsor-size {
  display: grid;
  place-items: center;
  aspect-ratio: 468 / 60;
  border-radius: 6px;
  background: var(--panel);
  color: var(--soft);
}
@media (max-width: 860px) {
  .sponsor-info {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
