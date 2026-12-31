<template>
  <section class="inside band">
    <div class="inside-head">
      <h2>{{ heading || $t('parts.heading') }}</h2>
      <div v-if="names.length > 1" class="inside-picks" role="group" :aria-label="$t('parts.pick')">
        <button
          v-for="n in names"
          :key="n"
          type="button"
          :aria-pressed="n === current ? 'true' : 'false'"
          @click="current = n"
        >
          {{ calibreLabel(n) }}
        </button>
      </div>
    </div>
    <round-stage :name="current" scroll>
      <template #default="{ explode, set, ready }">
        <div v-show="ready" class="inside-control">
          <span aria-hidden="true">{{ $t('parts.loaded') }}</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.005"
            :value="explode"
            :aria-label="$t('parts.slider')"
            @input="set(+$event.target.value)"
          />
          <span aria-hidden="true">{{ $t('parts.apart') }}</span>
        </div>
      </template>
    </round-stage>
    <p class="inside-foot">
      {{ $t('parts.hint') }}
      <nuxt-link :to="`/${$i18n.locale}/${typeOf(current)}/${current}`">{{
        $t('parts.prices', { calibre: calibreLabel(current) })
      }}</nuxt-link>
    </p>
  </section>
</template>

<script lang="ts">
import { Vue, Component, Prop } from 'vue-property-decorator'
import RoundStage from './round-stage.vue'
import { calibreLabel, typeOf } from './calibres'

@Component({ components: { RoundStage } })
export default class InsideRound extends Vue {
  @Prop() names: string[]
  @Prop() heading: string
  current = this.$props.names[0]
  calibreLabel = calibreLabel
  typeOf = typeOf
}
</script>

<style>
.inside {
  padding-top: clamp(40px, 5vw, 68px);
  padding-bottom: clamp(36px, 4vw, 52px);
  background: radial-gradient(ellipse 60% 55% at 50% 52%, var(--field-light), transparent) var(--field-deep);
  color: var(--on-field);
}
.inside a {
  color: inherit;
}
.inside .stage-box {
  margin-top: 20px;
}
.inside-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px 32px;
}
.inside-picks {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.inside-picks button {
  min-height: 44px;
  padding: 4px 16px 1px;
  border: 1px solid var(--field-line);
  border-radius: 6px;
  background: none;
  color: var(--on-field-soft);
  font-weight: 600;
  cursor: pointer;
}
.inside-picks button:hover {
  border-color: var(--on-field-soft);
}
.inside-picks button[aria-pressed='true'] {
  border-color: var(--brass);
  background: var(--brass);
  color: #241602;
}
.inside-control {
  display: flex;
  align-items: center;
  gap: 16px;
  max-width: 460px;
  margin: 10px auto 0;
  color: var(--on-field-soft);
  font-size: 0.94rem;
}
.inside-control input {
  flex: 1;
  min-width: 0;
  height: 44px;
  accent-color: var(--blaze);
}
.inside-foot {
  margin-top: 14px;
  color: var(--on-field-soft);
  font-size: 0.94rem;
  text-align: center;
}
@media (max-width: 760px) {
  .inside {
    --stage-height: 620px;
    --still-mm: 4px;
  }
  .stage-labels strong {
    font-size: 1.05rem;
  }
}
</style>
