<template>
  <div>
    <div class="field band page-head type-head">
      <type-mark :type="itemType" />
      <div>
        <h1>{{ $t('itemTypes.title', { type: $t('default.' + itemType) }) }}</h1>
        <p class="lede">{{ $t(isAmmoType ? 'itemTypes.intro' : 'default.betaWarning') }}</p>
      </div>
      <div v-if="subtypes.length > 12" class="type-filter">
        <label for="calibre-filter">{{ $t('itemTypes.filter') }}</label>
        <input
          id="calibre-filter"
          v-model="filter"
          class="input"
          type="search"
          autocomplete="off"
          :placeholder="$t('itemTypes.filterPlaceholder')"
        />
      </div>
    </div>

    <div class="band"><sponsorship /></div>

    <section v-for="group in groups" :key="group.key" class="band board-group">
      <h2 v-if="groups.length > 1">{{ $t('itemTypes.' + group.key) }}</h2>
      <ul class="board" :class="{ few: subtypes.length <= 12 }">
        <li v-for="c in group.items" :key="c.name">
          <nuxt-link :to="path(c.name)">
            <cartridge v-if="isAmmoType" :name="c.name" />
            <type-mark v-else :type="c.name" />
            <span class="board-label">
              {{ c.label }}
              <small v-if="c.aka">{{ c.aka }}</small>
            </span>
          </nuxt-link>
        </li>
      </ul>
    </section>

    <p v-if="!groups.length" class="band board-empty" role="status">{{ $t('home.findNothing', { text: filter }) }}</p>

    <inside-round v-if="example" :names="example" :heading="$t('parts.' + itemType)" class="type-inside" />

    <p class="band board-foot">
      <nuxt-link :to="path('UNKNOWN')">{{ $t('itemTypes.unknown') }}</nuxt-link>
      {{ $t('itemTypes.unknownText') }}
    </p>
  </div>
</template>

<script lang="ts">
import Sponsorship from '~/components/sponsorship.vue'
import Cartridge from '~/components/cartridge.vue'
import TypeMark from '~/components/type-mark.vue'
import InsideRound from '~/components/inside-round.vue'

import { getUrl } from '~/helpers'
import { ITEM_TYPES, AMMO_TYPES } from '~/components/constants'
import { calibresByType, calibreLabel, searchCalibres } from '~/components/calibres'
import { cartridges, alsoKnownAs } from '~/components/cartridge-data'
//import '@nuxt/vue-app'
import { Component, Vue } from 'vue-property-decorator'
// import '~/types'

declare const DOMAIN: string

@Component({
  validate({ params }) {
    return ITEM_TYPES.includes(params.itemType)
  },
  head() {
    const that: any = this
    const link: any[] = []
    const url = `https://${DOMAIN}/${this.$i18n.locale}/${that.itemType}`
    if (that.page > 1) {
      link.push({
        rel: 'prev',
        href: getUrl(url, that.page - 1, that.subType),
      })
    }
    if (that.itemsListings && that.itemsListings.pages > that.page) {
      link.push({
        rel: 'next',
        href: getUrl(url, that.page + 1, that.subType),
      })
    }
    const type = this.$t('default.' + that.itemType)
    return {
      title: this.$t('itemTypes.title', { type }) as string,
      meta: [
        {
          hid: 'description',
          name: 'description',
          content: this.$t('itemTypes.description', { type, domain: DOMAIN }) as string,
        },
      ],
      link,
    }
  },
  mounted() {
    // redirect old subType routes to new page
    if (this.$route.query && this.$route.query.subType) {
      this.$router.push(this.$route.path + '/' + this.$route.query.subType)
    }
  },
  components: {
    Sponsorship,
    Cartridge,
    TypeMark,
    InsideRound,
  },
})
export default class ListingPage extends Vue {
  filter = ''

  /** rounds to take apart under the board */
  get example() {
    return {
      centerfire: ['6.5MM CREEDMOOR', '.45 ACP', '5.56 NATO'],
      rimfire: ['.22 LR', '.17 HMR'],
      shotgun: ['12 GA', '20 GA', '.410 GA'],
    }[this.itemType]
  }
  get isAmmoType() {
    return AMMO_TYPES.includes(this.itemType as string)
  }

  get itemType() {
    const itemType = this.$route.params.itemType || this.$route.query.itemType || null
    return itemType as string
  }
  path(subType) {
    return `/${this.$i18n.locale}/${this.itemType}/${subType}`
  }

  get subtypes(): string[] {
    return calibresByType[this.itemType] || ['powder', 'shot', 'case', 'primer']
  }

  get groups() {
    const wanted = this.filter.trim()
      ? searchCalibres(this.filter, 200)
          .filter((c) => c.itemType === this.itemType)
          .map((c) => c.name)
      : this.subtypes
    const items = this.subtypes
      .filter((name) => wanted.includes(name))
      .map((name) => ({
        name,
        label: this.isAmmoType ? calibreLabel(name) : this.$t('default.' + name),
        aka: alsoKnownAs[name],
      }))
    if (this.itemType !== 'centerfire') {
      return items.length ? [{ key: 'all', items }] : []
    }
    const isHandgun = ({ name }) => cartridges[name] && cartridges[name].family === 'handgun'
    return [
      { key: 'rifle', items: items.filter((i) => !isHandgun(i)) },
      { key: 'handgun', items: items.filter(isHandgun) },
    ].filter((group) => group.items.length)
  }
}
</script>

<style>
.type-head {
  --mark: clamp(64px, 9vw, 104px);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 18px 28px;
}
.type-head > div:nth-child(2) {
  flex: 1 1 320px;
}
.type-filter {
  flex: 0 1 320px;
}
.type-filter label {
  display: block;
  margin-bottom: 6px;
  font-weight: 600;
}
.type-filter .input {
  height: 52px;
  border: 0;
  background: #fff;
  color: #14211b;
  font-size: 1.1rem;
}
.type-filter .input::placeholder {
  color: #5d6d64;
}
.board-group {
  padding-top: 44px;
}
.board {
  --mm: 1.75px;
  --mark: 96px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(126px, 1fr));
  gap: 0 10px;
  margin-top: 26px;
}
/* short lists get bigger drawings */
.board.few {
  --mm: 2.9px;
  --mark: 132px;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
}
/* each item spans a drawing row and a label row, so all shelves in a line sit level */
.board li,
.board a {
  display: grid;
  grid-row: span 2;
  grid-template-rows: subgrid;
}
.board a {
  justify-items: center;
  align-items: end;
  color: inherit;
  text-align: center;
  text-decoration: none;
}
.board a:hover .nose {
  transform: translateY(-7px);
}
.board .type-mark {
  margin-bottom: 14px;
}
.board-label {
  align-self: start;
  width: 100%;
  padding: 11px 4px 34px;
  border-top: 2px solid var(--shelf);
  font-weight: 600;
  line-height: 1.22;
  overflow-wrap: anywhere;
  text-wrap: balance;
}
.board a:hover .board-label {
  border-color: var(--blaze);
  text-decoration: underline;
}
.board small {
  display: block;
  margin-top: 2px;
  color: var(--soft);
  font-size: 0.9rem;
  font-weight: 400;
}
.type-inside {
  margin-top: 30px;
}
.board-empty {
  padding-top: 44px;
}
.board-foot {
  padding-top: 40px;
  color: var(--soft);
}
@media (max-width: 560px) {
  .board {
    --mm: 1.5px;
    --mark: 84px;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0 8px;
  }
  .board.few {
    --mm: 2.1px;
    --mark: 92px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .board-label {
    font-size: 0.98rem;
  }
}
</style>
