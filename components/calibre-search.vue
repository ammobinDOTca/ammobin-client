<template>
  <form class="calibre-search" role="search" @submit.prevent="submit">
    <label :for="uid">{{ $t(pick ? 'compare.addLabel' : 'home.findCalibre') }}</label>
    <div class="calibre-box">
      <input
        :id="uid"
        v-model="text"
        type="text"
        role="combobox"
        aria-autocomplete="list"
        :aria-controls="`${uid}-options`"
        :aria-expanded="open ? 'true' : 'false'"
        :aria-activedescendant="open && active >= 0 ? `${uid}-option-${active}` : null"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        :placeholder="$t('home.findPlaceholder')"
        @input="onInput"
        @focus="focused = true"
        @blur="focused = false"
        @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)"
        @keydown.esc="focused = false"
      />
      <button type="submit">{{ $t(pick ? 'compare.add' : 'home.findButton') }}</button>
      <ul v-show="open" :id="`${uid}-options`" role="listbox" :aria-label="$t('home.findCalibre')">
        <li
          v-for="(m, i) in matches"
          :id="`${uid}-option-${i}`"
          :key="m.itemType + m.name"
          role="option"
          :aria-selected="i === active ? 'true' : 'false'"
          :class="{ active: i === active }"
          @mousedown.prevent="go(m)"
          @mousemove="active = i"
        >
          <i><cartridge :name="m.name" side /></i>
          <strong>{{ m.label }}</strong>
          <span v-if="m.aka">{{ m.aka }}</span>
          <em>{{ $t('default.' + m.itemType) }}</em>
        </li>
      </ul>
    </div>
    <p v-if="noMatch" class="no-match" role="status">{{ $t('home.findNothing', { text }) }}</p>
  </form>
</template>

<script lang="ts">
import { Vue, Component, Prop } from 'vue-property-decorator'
import Cartridge from './cartridge.vue'
import { searchCalibres, CalibreMatch } from './calibres'

@Component({ components: { Cartridge } })
export default class CalibreSearch extends Vue {
  @Prop({ default: 'calibre' }) uid: string
  /** hand the calibre to the parent instead of opening its page */
  @Prop({ type: Boolean }) pick: boolean
  text = ''
  active = -1
  focused = false

  get matches(): CalibreMatch[] {
    return searchCalibres(this.text)
  }
  get open() {
    return this.focused && this.matches.length > 0
  }
  get noMatch() {
    return this.text.trim().length > 1 && this.matches.length === 0
  }
  onInput() {
    this.focused = true
    this.active = -1
  }
  move(step: number) {
    const count = this.matches.length
    this.focused = true
    if (count) {
      this.active = (this.active + step + count) % count
    }
  }
  submit() {
    const match = this.matches[Math.max(this.active, 0)]
    if (match) {
      this.go(match)
    }
  }
  go({ itemType, name }: CalibreMatch) {
    this.focused = false
    this.$emit('go', name)
    if (this.pick) {
      this.text = ''
      return
    }
    this.$router.push(`/${this.$i18n.locale}/${itemType}/${name}`)
  }
}
</script>

<style>
.calibre-search label {
  display: block;
  margin-bottom: 8px;
  font-weight: 600;
}
.calibre-box {
  position: relative;
  display: flex;
}
.calibre-box input {
  flex: 1;
  min-width: 0;
  height: 60px;
  padding: 4px 18px 0;
  border: 0;
  border-radius: 8px 0 0 8px;
  background: #fff;
  color: #14211b;
  font-size: 1.25rem;
}
.calibre-box input::placeholder {
  color: #5d6d64;
  opacity: 1;
}
.calibre-box input:focus-visible {
  outline-offset: 0;
  border-radius: 8px 0 0 8px;
}
.calibre-box button {
  height: 60px;
  padding: 4px 24px 0;
  border: 0;
  border-radius: 0 8px 8px 0;
  background: var(--blaze);
  color: var(--on-blaze);
  font-weight: 700;
  cursor: pointer;
}
.calibre-box button:hover {
  background: #ff8a47;
}
.calibre-box button:focus-visible {
  outline-color: #fff;
}
.calibre-box ul {
  position: absolute;
  z-index: 5;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  padding: 6px;
  border-radius: 8px;
  background: #fff;
  color: #14211b;
  box-shadow: 0 14px 34px rgba(4, 18, 12, 0.35);
}
.calibre-box li {
  --mm: 0.62px;
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 11px 12px 7px;
  border-radius: 5px;
  cursor: pointer;
}
.calibre-box li i {
  flex: none;
  align-self: center;
  width: 88px;
  margin-top: -4px;
}
.calibre-box li strong {
  white-space: nowrap;
}
.calibre-box li.active {
  background: #e4ece6;
}
.calibre-box li span,
.calibre-box li em {
  color: #53645b;
  font-size: 0.94rem;
  font-style: normal;
}
.calibre-box li em {
  margin-left: auto;
}
.no-match {
  margin-top: 10px;
  color: var(--on-field-soft);
}
@media (max-width: 560px) {
  .calibre-box li {
    --mm: 0.42px;
    flex-wrap: wrap;
    gap: 0 10px;
  }
  .calibre-box li i {
    width: 58px;
  }
  .calibre-box li em {
    display: none;
  }
}
</style>
