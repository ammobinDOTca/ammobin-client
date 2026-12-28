import { centerFireCalibres } from 'ammobin-classifier/build/centerfire-calibres.js'
import { rimfireCalibres } from 'ammobin-classifier/build/rimfire-calibres.js'
import { shotgunGauges } from 'ammobin-classifier/build/shotgun-gauges.js'
import { alsoKnownAs } from './cartridge-data'

const names = (list: string[][]) => list.map((l) => l[0].toUpperCase()).sort()

export const calibresByType: { [itemType: string]: string[] } = {
  centerfire: names(centerFireCalibres),
  rimfire: names(rimfireCalibres),
  shotgun: names(shotgunGauges),
}

/** which page a calibre lives under */
export function typeOf(name: string) {
  return Object.keys(calibresByType).find((type) => calibresByType[type].includes(name))
}

const KEEP_CAPS = /^(NATO|ACP|AAC|AE|BMG|GAP|PRC|SIG|HMR|WSM|LR|WMR|FN|S&W)$/

/** "7.92X57MMMAUSER" -> "7.92×57mm Mauser". Display only: urls and queries keep the classifier's name. */
export function calibreLabel(name: string) {
  return name
    .replace(/^338 /, '.338 ')
    .replace(/(\d)X(\d)/g, '$1×$2')
    .replace(/(\d)MM(R?)(?=[A-Z])(?!R\b)/g, '$1mm$2 ')
    .replace(/(\d)MM/g, '$1mm')
    .split(' ')
    .map((word) => {
      if (word === 'GA') return 'ga'
      return KEEP_CAPS.test(word) || !/^[A-Z]{2,}$/.test(word) ? word : word[0] + word.slice(1).toLowerCase()
    })
    .join(' ')
}

/** ".300 Win. Mag" -> "300winmag", so punctuation and long/short names don't matter */
function normalise(text: string) {
  return text
    .toLowerCase()
    .replace(/×/g, 'x')
    .replace(/winchester/g, 'win')
    .replace(/remington/g, 'rem')
    .replace(/weatherby/g, 'wby')
    .replace(/magnum/g, 'mag')
    .replace(/springfield/g, 'sprg')
    .replace(/special/g, 'spl')
    .replace(/long rifle/g, 'lr')
    .replace(/gauge|\bbore\b/g, 'ga')
    .replace(/[^a-z0-9]/g, '')
}

export interface CalibreMatch {
  itemType: string
  name: string
  label: string
  aka?: string
}

const index = [
  { itemType: 'centerfire', list: centerFireCalibres },
  { itemType: 'rimfire', list: rimfireCalibres },
  { itemType: 'shotgun', list: shotgunGauges },
].reduce((all, { itemType, list }) => {
  list.forEach((aliases) => {
    const name = aliases[0].toUpperCase()
    const aka = alsoKnownAs[name]
    all.push({ itemType, name, label: calibreLabel(name), aka, keys: [...aliases, ...(aka ? [aka] : [])].map(normalise) })
  })
  return all
}, [] as (CalibreMatch & { keys: string[] })[])

/** Find calibres by any name the classifier knows: "308" finds 7.62 NATO, "223" finds 5.56 NATO. */
export function searchCalibres(text: string, limit = 7): CalibreMatch[] {
  const query = normalise(text)
  if (!query) {
    return []
  }
  // as typed, "300" is a better match for ".300 Win Mag" than for ".30-06"
  const typed = text.trim().toLowerCase().replace(/^\./, '')
  const rank = (keys: string[], name: string) => {
    if (keys.includes(query)) return 0
    if (name.toLowerCase().replace(/^\./, '').startsWith(typed)) return 1
    if (keys[0].startsWith(query)) return 2
    if (keys.some((k) => k.startsWith(query))) return 3
    if (keys.some((k) => k.includes(query))) return 4
    return -1
  }
  return index
    .map((c) => ({ c, r: rank(c.keys, c.name) }))
    .filter(({ r }) => r >= 0)
    .sort((a, b) => a.r - b.r)
    .slice(0, limit)
    .map(({ c }) => ({ itemType: c.itemType, name: c.name, label: c.label, aka: c.aka }))
}
