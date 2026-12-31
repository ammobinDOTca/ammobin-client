<template>
  <section v-if="items.length" class="watching band">
    <div class="watching-head">
      <h2>{{ $t('watch.title') }}</h2>
      <p>{{ $t('watch.private') }}</p>
    </div>
    <ul>
      <li v-for="w in items" :key="w.name">
        <nuxt-link :to="`/${$i18n.locale}/${w.itemType}/${w.name}`">
          <cartridge :name="w.name" />
          <span>
            <strong>{{ calibreLabel(w.name) }}</strong>
            <b v-if="w.now">{{ cost(w.now) }}</b>
            <em :class="w.trend">{{ note(w) }}</em>
          </span>
        </nuxt-link>
        <button type="button" :aria-label="$t('watch.remove', { calibre: calibreLabel(w.name) })" @click="remove(w)">×</button>
      </li>
    </ul>
  </section>
</template>

<script lang="ts">
import { Vue, Component } from 'vue-property-decorator'
import Cartridge from './cartridge.vue'
import { calibreLabel } from './calibres'
import { readWatched, writeWatched, Watched } from './watchlist'
import { lowestListing } from '~/listings'
import { formatUnitCost } from '~/helpers'

type Item = Watched & { now: number | null; trend: 'loading' | 'down' | 'up' | 'same' | 'none' }

@Component({ components: { Cartridge } })
export default class WatchList extends Vue {
  $axios: any
  items: Item[] = []
  calibreLabel = calibreLabel

  async mounted() {
    this.items = readWatched().map((w) => ({ ...w, now: null, trend: 'loading' as const }))
    for (const item of this.items) {
      try {
        const best = await lowestListing(this.$axios, item.itemType, item.name)
        item.now = best ? best.unitCost : null
        const change = item.now && item.cost ? item.now - item.cost : 0
        item.trend = !item.now ? 'none' : Math.abs(change) < 0.0005 ? 'same' : change < 0 ? 'down' : 'up'
      } catch (e) {
        item.trend = 'none'
      }
    }
  }
  cost(value: number) {
    return formatUnitCost(value, this.$i18n.locale)
  }
  note({ trend, now, cost, since }: Item) {
    const date = new Date(since).toLocaleDateString(`${this.$i18n.locale}-CA`, { month: 'short', day: 'numeric' })
    if (trend === 'loading') return this.$t('watch.checking')
    if (trend === 'none') return this.$t('watch.nothing')
    if (trend === 'same' || !cost) return this.$t('watch.same', { date })
    return this.$t('watch.' + trend, { change: this.cost(Math.abs(now - cost)), date })
  }
  remove({ name }: Item) {
    this.items = this.items.filter((w) => w.name !== name)
    writeWatched(readWatched().filter((w) => w.name !== name))
  }
}
</script>

<style>
.watching {
  padding-top: 40px;
}
.watching-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 20px;
}
.watching-head p {
  color: var(--soft);
}
.watching ul {
  --mm: 0.95px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 270px), 1fr));
  gap: 12px;
  margin-top: 18px;
}
.watching li {
  position: relative;
}
.watching li a {
  display: grid;
  grid-template-columns: 34px 1fr;
  align-items: center;
  gap: 14px;
  min-height: 112px;
  padding: 14px 44px 10px 16px;
  border-radius: 8px;
  background: var(--panel);
  color: inherit;
  text-decoration: none;
}
.watching li a:hover strong {
  text-decoration: underline;
}
.watching .cartridge {
  margin: 0 auto;
}
.watching span {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}
.watching b {
  font-size: 1.6rem;
  font-weight: 800;
  letter-spacing: -0.02em;
}
.watching em {
  color: var(--soft);
  font-size: 0.94rem;
  font-style: normal;
}
.watching em.down {
  color: var(--link);
  font-weight: 600;
}
.watching em.up {
  color: var(--warn);
}
.watching li button {
  position: absolute;
  top: 0;
  right: 0;
  width: 44px;
  height: 44px;
  border: 0;
  background: none;
  color: var(--soft);
  font-size: 1.4rem;
  cursor: pointer;
}
.watching li button:hover {
  color: var(--ink);
}
</style>
