/** Calibres someone is watching. Lives in their browser only, there is no account and no cookie. */
export interface Watched {
  itemType: string
  name: string
  /** cost per round when they started watching, null if nothing was listed */
  cost: number | null
  since: string
}
const KEY = 'ammobin-watching'

export function readWatched(): Watched[] {
  try {
    const list = JSON.parse(window.localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list.filter((w) => w && w.itemType && w.name) : []
  } catch (e) {
    return [] // storage can be blocked or hold something else
  }
}
export function writeWatched(list: Watched[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list))
  } catch (e) {
    console.warn('watch list was not saved', e)
  }
}
