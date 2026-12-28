<template>
  <div class="quick">
    <button type="button" class="quick-open" :aria-label="$t('home.findCalibre')" :title="$t('home.quickHint')" @click="open">
      <svg viewBox="0 0 20 20" width="19" height="19" aria-hidden="true">
        <path d="M8.5 2.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM13 13l5 5" fill="none" stroke="currentColor" stroke-width="2" />
      </svg>
    </button>
    <dialog ref="dialog" class="quick-dialog" @click="onBackdrop">
      <calibre-search v-if="shown" uid="quick" @go="close" />
    </dialog>
  </div>
</template>

<script lang="ts">
import { Vue, Component, Watch } from 'vue-property-decorator'

/** Calibre search from any page: the button in the header, or the / key. */
@Component({ components: { CalibreSearch: () => import('./calibre-search.vue') as any } })
export default class QuickSearch extends Vue {
  $refs!: { dialog: any }
  shown = false

  mounted() {
    window.addEventListener('keydown', this.onKey)
    this.$refs.dialog.addEventListener('close', this.onClose)
  }
  beforeDestroy() {
    window.removeEventListener('keydown', this.onKey)
  }
  onKey(e: KeyboardEvent) {
    const typing = /^(INPUT|SELECT|TEXTAREA)$/.test((e.target as HTMLElement).tagName)
    if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault()
      this.open()
    }
  }
  async open() {
    if (!this.$refs.dialog.showModal || this.$refs.dialog.open) {
      return
    }
    this.shown = true
    this.$refs.dialog.showModal()
    await import('./calibre-search.vue')
    await new Promise((resolve) => setTimeout(resolve))
    const input = this.$refs.dialog.querySelector('input')
    if (input) {
      input.focus()
    }
  }
  close() {
    this.$refs.dialog.close()
  }
  onClose() {
    this.shown = false
  }
  onBackdrop(e: MouseEvent) {
    if (e.target === this.$refs.dialog) {
      this.close()
    }
  }
  @Watch('$route')
  onRoute() {
    if (this.$refs.dialog.open) {
      this.close()
    }
  }
}
</script>

<style>
.quick-open {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--on-field-soft);
  cursor: pointer;
}
.quick-open:hover {
  color: var(--on-field);
}
.quick-dialog {
  width: min(92vw, 640px);
  height: 520px;
  max-width: none;
  margin: 12vh auto 0;
  padding: 0;
  border: 0;
  background: none;
  color: var(--on-field);
  overflow: visible;
}
.quick-dialog::backdrop {
  background: rgba(7, 24, 17, 0.82);
}
</style>
