<template>
  <span class="listing-image" :class="{ drawn: !photo }">
    <img
      v-if="photo"
      :src="photo"
      :alt="alt"
      width="84"
      height="84"
      loading="lazy"
      decoding="async"
      referrerpolicy="origin"
      @error="failed = true"
    />
    <cartridge v-else-if="length" :name="subType" :style="{ '--mm': `${scale}px` }" />
    <type-mark v-else :type="markType" />
  </span>
</template>

<script lang="ts">
import { Vue, Component, Prop, Watch } from 'vue-property-decorator'
import Cartridge from './cartridge.vue'
import TypeMark from './type-mark.vue'
import { cartridges, shells } from './cartridge-data'

/** scraped urls that are a retailer's lazy-load placeholder instead of the product photo */
const PLACEHOLDER = /\/data:image|loading\.(svg|gif)|default-image|\/x160\/[^/.]*$/

@Component({ components: { Cartridge, TypeMark } })
export default class ListingImage extends Vue {
  @Prop() src: string
  @Prop() alt: string
  @Prop() itemType: string
  @Prop() subType: string
  failed = false

  get photo() {
    return this.src && !this.failed && !PLACEHOLDER.test(this.src) ? this.src : null
  }
  /** overall length in mm, 0 when there is no drawing for this calibre */
  get length() {
    if (cartridges[this.subType]) return cartridges[this.subType].mm[6]
    return shells[this.subType] ? shells[this.subType].mm[3] : 0
  }
  get scale() {
    return Math.min(2, 66 / this.length).toFixed(2)
  }
  get markType() {
    return this.itemType === 'reloading' ? this.subType : this.itemType
  }
  @Watch('src')
  onSrcChange() {
    this.failed = false
  }
}
</script>

<style>
.listing-image {
  --mark: 52px;
  display: grid;
  place-items: center;
  width: 84px;
  height: 84px;
  overflow: hidden;
  border-radius: 6px;
  background: #fff;
}
.listing-image.drawn {
  background: var(--panel);
}
.listing-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>
