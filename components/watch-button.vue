<template>
  <button type="button" class="watch-button" :aria-pressed="on ? 'true' : 'false'" @click="toggle">
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z"
        :fill="on ? 'currentColor' : 'none'"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linejoin="round"
      />
    </svg>
    {{ $t(on ? 'watch.on' : 'watch.add') }}
  </button>
</template>

<script lang="ts">
import { Vue, Component, Prop, Watch } from 'vue-property-decorator'
import { readWatched, writeWatched } from './watchlist'

@Component({})
export default class WatchButton extends Vue {
  @Prop() itemType: string
  @Prop() name: string
  @Prop() cost: number
  on = false

  mounted() {
    this.check()
  }
  @Watch('name')
  check() {
    this.on = readWatched().some((w) => w.name === this.name)
  }
  toggle() {
    const others = readWatched().filter((w) => w.name !== this.name)
    this.on = !this.on
    writeWatched(
      this.on
        ? [...others, { itemType: this.itemType, name: this.name, cost: this.cost || null, since: new Date().toISOString() }]
        : others
    )
  }
}
</script>

<style>
.watch-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 4px 16px 1px 13px;
  border: 1px solid var(--field-line);
  border-radius: 6px;
  background: none;
  color: var(--on-field);
  font-weight: 600;
  cursor: pointer;
}
.watch-button:disabled {
  opacity: 0.55;
  cursor: default;
}
.watch-button:hover {
  border-color: var(--on-field-soft);
}
.watch-button svg {
  margin-top: -4px;
  color: var(--brass);
}
</style>
