<template>
  <svg class="type-mark" viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">
    <!-- rifle and pistol: headstamp with the primer in the centre -->
    <template v-if="type === 'centerfire' || type === 'primer'">
      <circle r="48" fill="url(#paint-head)" />
      <circle r="44.5" fill="none" stroke="#7a5113" stroke-opacity=".55" stroke-width="1.5" />
      <text v-for="l in letters" :key="l.turn" class="stamp" text-anchor="middle" :transform="`rotate(${l.turn})`" y="-29">
        {{ l.letter }}
      </text>
      <circle r="17" fill="#6d4a12" fill-opacity=".45" />
      <circle r="15.5" fill="url(#paint-primer)" />
    </template>

    <!-- rimfire: the priming sits in the rim, so the head is plain -->
    <template v-else-if="type === 'rimfire'">
      <circle r="40" fill="url(#paint-head)" />
      <circle r="31" fill="none" stroke="#7a5113" stroke-opacity=".55" stroke-width="1.5" />
      <text class="stamp stamp-big" y="8" text-anchor="middle">22</text>
    </template>

    <!-- shotgun: the star crimp on the end of a shell -->
    <template v-else-if="type === 'shotgun'">
      <circle r="48" fill="url(#paint-hull-end)" />
      <circle r="41" fill="#000" fill-opacity=".14" />
      <path
        d="M0 0V-40M0 0V40M0 0H-40M0 0H40M0 0L28.3 28.3M0 0L-28.3 28.3M0 0L28.3 -28.3M0 0L-28.3 -28.3"
        stroke="#5d100c"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <circle r="4.5" fill="#5d100c" />
    </template>

    <template v-else-if="type === 'shot'">
      <circle v-for="([x, y], i) in pellets" :key="i" :cx="x" :cy="y" r="13" fill="url(#paint-pellet)" />
    </template>

    <template v-else-if="type === 'powder'">
      <path d="M-24 -30H24V-36Q24 -40 20 -40H-20Q-24 -40 -24 -36Z" fill="url(#paint-primer)" />
      <rect x="-31" y="-30" width="62" height="74" rx="6" fill="url(#paint-hull-green)" />
      <rect x="-31" y="-12" width="62" height="36" fill="#f1ead6" />
      <path d="M-20 -1H20M-20 7H12M-20 15H16" stroke="#26463a" stroke-width="3" />
    </template>

    <!-- reloading and cases: looking down into an empty case -->
    <template v-else>
      <circle r="48" fill="url(#paint-head)" />
      <circle r="38" fill="#7a5113" />
      <circle r="36" fill="#1d150a" />
      <path d="M-34 10A36 36 0 0 0 34 10A40 40 0 0 1 -34 10Z" fill="#d9a441" fill-opacity=".45" />
    </template>
  </svg>
</template>

<script lang="ts">
import { Vue, Component, Prop } from 'vue-property-decorator'
import { getCountry } from '~/helpers'

/** The end-on view of a round, which is also how the ammo types differ from each other. */
@Component({})
export default class TypeMark extends Vue {
  @Prop() type: string
  /** the headstamp, one letter at a time round the primer */
  get letters() {
    const text = `AMMOBIN ★ ${getCountry().toUpperCase()} ★ `
    return text
      .split('')
      .map((letter, i) => ({ letter, turn: +((i * 360) / text.length - 150).toFixed(1) }))
      .filter((l) => l.letter !== ' ')
  }
  pellets = [
    [-14, 22],
    [14, 22],
    [-27, -1],
    [0, -1],
    [27, -1],
    [-14, -24],
    [14, -24],
  ]
}
</script>

<style>
.type-mark {
  display: block;
  flex: none;
  width: var(--mark, 96px);
  height: var(--mark, 96px);
}
.stamp {
  fill: #5f3f0e;
  font-size: 12px;
  font-weight: 800;
}
.stamp-big {
  font-size: 24px;
}
</style>
