<template>
  <!-- Gradients shared by every drawing on the page. Must stay rendered (not display:none) to be usable. -->
  <svg class="paint-defs" width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient v-for="g in metals" :id="'paint-' + g.id" :key="g.id">
        <stop v-for="(color, i) in g.stops" :key="i" :offset="offsets[i]" :stop-color="color" />
      </linearGradient>
      <radialGradient v-for="g in heads" :id="'paint-' + g.id" :key="g.id" cx=".36" cy=".3" r=".85">
        <stop v-for="(color, i) in g.stops" :key="i" :offset="i / (g.stops.length - 1)" :stop-color="color" />
      </radialGradient>
    </defs>
  </svg>
</template>

<script lang="ts">
import { Vue, Component } from 'vue-property-decorator'

@Component({})
export default class PaintDefs extends Vue {
  // light comes from the upper left: soft edge, highlight, base colour, shadow, reflected edge
  offsets = [0, 0.26, 0.5, 0.86, 1]
  metals = [
    { id: 'brass', stops: ['#c08a2f', '#ffe6a6', '#e0ad4e', '#8f5f1b', '#a9772b'] },
    { id: 'brass-shade', stops: ['#9c6d22', '#efcb7d', '#c08f38', '#734a12', '#8c5f1f'] },
    { id: 'copper', stops: ['#a85a35', '#ffc6a1', '#d17e50', '#7c3a1c', '#97502f'] },
    { id: 'lead', stops: ['#7c858b', '#dfe5e8', '#a9b2b7', '#565f65', '#727b81'] },
    { id: 'hull-red', stops: ['#a3221a', '#f0796b', '#cf352a', '#7d150f', '#9a2018'] },
    { id: 'hull-yellow', stops: ['#c99a0c', '#fff0a0', '#f2c928', '#a87c05', '#c3930a'] },
    { id: 'hull-green', stops: ['#2a7a56', '#93d8b5', '#3f9d72', '#1b5a3d', '#2a7552'] },
    { id: 'hull-violet', stops: ['#5d4690', '#bda9ea', '#7e63bd', '#41306b', '#584288'] },
    { id: 'hull-paper', stops: ['#a98f63', '#f4e6c8', '#d3ba8c', '#8a7046', '#a3895d'] },
  ]
  heads = [
    { id: 'head', stops: ['#ffe9b3', '#dfab4b', '#a9752a'] },
    { id: 'primer', stops: ['#f7f8f8', '#c3c9cc', '#848d92'] },
    { id: 'hull-end', stops: ['#f0796b', '#cf352a', '#8a1a12'] },
    { id: 'pellet', stops: ['#e9edef', '#9ea8ad', '#545d62'] },
  ]
}
</script>

<style>
.paint-defs {
  position: absolute;
}
</style>
