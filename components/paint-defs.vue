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
  // light comes from the upper left
  offsets = [0, 0.1, 0.25, 0.4, 0.6, 0.8, 0.92, 1]
  // tight key highlight, falling to shadow, then a second soft reflection near the far edge
  metals = [
    { id: 'brass', stops: ['#6f4c16', '#a4762a', '#fbe7a8', '#dcae4d', '#a87a2b', '#6d4a15', '#b98a38', '#7b551b'] },
    { id: 'brass-shade', stops: ['#5c3e11', '#8c6322', '#e9cd84', '#bd8f3a', '#8a6222', '#573a10', '#99702b', '#644415'] },
    { id: 'brass-neck', stops: ['#5b3b1c', '#8f6035', '#f0cfa0', '#c08a52', '#8d5d38', '#573822', '#9c6c46', '#64422a'] },
    { id: 'copper', stops: ['#6e3218', '#a65430', '#ffd9bd', '#d6834f', '#a04f2a', '#632a13', '#b2663f', '#733719'] },
    { id: 'lead', stops: ['#474f55', '#737c83', '#dde3e6', '#a5aeb4', '#747d84', '#464e54', '#89929a', '#525a60'] },
    { id: 'hull-red', stops: ['#8b150e', '#b92318', '#ee8074', '#d8392c', '#b8241a', '#86130d', '#b52b20', '#8f1a12'] },
    { id: 'hull-yellow', stops: ['#a87c05', '#dba80f', '#fff1a6', '#f3cb2b', '#dcab14', '#a27703', '#cf9f15', '#ab8009'] },
    { id: 'hull-green', stops: ['#1a5439', '#2b7d59', '#96d8b7', '#41a176', '#2b7f5a', '#184f35', '#317f5d', '#1e5b3f'] },
    { id: 'hull-violet', stops: ['#3c2c66', '#5d4694', '#bfacec', '#8169c0', '#5f4897', '#392a62', '#614c95', '#43326f'] },
    { id: 'hull-paper', stops: ['#85693d', '#ab8f60', '#f5e8cc', '#d5bd90', '#af9465', '#7f6439', '#a88d62', '#8a6f45'] },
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
