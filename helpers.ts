export function getUrl(base, page, calibre) {
  let res = base
  if (page >= 1) {
    res += `?page=${page}`
  }
  if (calibre) {
    if (page >= 1) {
      res += '&'
    } else {
      res += '?'
    }
    res += `calibre=${calibre}`
  }
  return res
}

export function updateUrl(title, page, calibre) {
  history.pushState({}, title, getUrl(window.location.pathname, page, calibre))
}

export function isCrawler(req) {
  // let userAgent = 'No user agent (generated)'
  // if (req && req.headers['user-agent']) {
  //   userAgent = req.headers['user-agent']
  // } else if (typeof navigator !== 'undefined' && navigator.userAgent) {
  //   userAgent = navigator.userAgent
  // }

  // return [
  //   'Googlebot',
  //   'Bingbot',
  //   'Slurp',
  //   'DuckDuckBot',
  //   'Yandex',
  //   'w3m', // let elite haxors see all content b/c they are too cool for JS
  // ].some(bot => userAgent.indexOf(bot) >= 0)
  return false
}

export function provinceCodeToName(code) {
  // todo implement
  return code
}

declare const REGION: string

export function getCountry() {
  switch (REGION) {
    case 'CA':
      return 'Canada'
    case 'US':
      return 'USA'
    default:
      throw new Error('unknown region: ' + REGION)
  }
}

export function getNationality() {
  switch (REGION) {
    case 'CA':
      return 'Canadian'
    case 'US':
      return 'American'
    default:
      throw new Error('unknown region: ' + REGION)
  }
}

const money = (locale: string, digits: number) =>
  new Intl.NumberFormat(`${locale}-CA`, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })

/** $14.99 in English, 14,99 $ in French */
export function formatPrice(value: number, locale: string) {
  const text = money(locale, 2).format(value)
  return locale === 'fr' ? `${text}\u00a0$` : `$${text}`
}

/** cost of one round. Under a dollar reads better in cents: 28.5¢ (28,5 ¢ in French) */
export function formatUnitCost(value: number, locale: string) {
  if (value >= 0.9995) {
    return formatPrice(value, locale)
  }
  const text = money(locale, 1).format(value * 100)
  return locale === 'fr' ? `${text}\u00a0¢` : `${text}¢`
}

/** retailers by province, biggest group first. Chains with several provinces are listed in each. */
export function groupByProvince<T extends { name: string; provinces: string[] }>(vendors: T[]) {
  const groups: { [code: string]: T[] } = {}
  vendors.forEach((v) => (v.provinces || []).forEach((code) => (groups[code] = groups[code] || []).push(v)))
  return Object.keys(groups)
    .map((code) => ({ code, vendors: groups[code] }))
    .sort((a, b) => b.vendors.length - a.vendors.length || a.code.localeCompare(b.code))
}

/** "25 rds", "1,000 Rounds", but not the 4 in "2 3/4" or the 8 in "#8" */
const STATED_ROUNDS = /(?:^|[^\d.,/#-])(\d{1,2},\d{3}|\d{2,4})[ -]?(?:rds?|rnds?|rounds?)\b/gi

/**
 * The scraper sometimes takes the shot size or the bullet weight for the pack size: "#8 25rds"
 * arrives as 8 rounds. When the title states exactly one round count, the title wins.
 */
export function repairCount<T extends { name: string; price?: number; count?: number; unitCost?: number }>(item: T): T {
  if (!item.count || !item.unitCost || !item.price) {
    return item
  }
  const stated: number[] = []
  ;(item.name || '').replace(STATED_ROUNDS, (match, digits) => {
    const count = Number(digits.replace(',', ''))
    if (!stated.includes(count)) {
      stated.push(count)
    }
    return match
  })
  if (stated.length !== 1 || stated[0] === item.count) {
    return item
  }
  return { ...item, count: stated[0], unitCost: item.price / stated[0] }
}

/** titles that say outright they are not loaded ammo */
const NOT_LIVE_AMMO = /\b(projectiles?|bullets?|brass|reloading|components?)\s+only\b|\bblanks?\b|\bunprimed\b/i

export type Doubt = 'parts' | 'cheap' | null

/**
 * Unit costs come from scraped titles, so some are wrong or misleading: a case count read
 * off a single box, or reloading parts and blanks filed under live ammo. Those get flagged,
 * not hidden, and are never presented as the lowest cost.
 *  - parts: the title itself says so (only checked for ammo)
 *  - cheap: under 45% of the typical cost on the page
 */
export function flagDoubtful<T extends { name: string; price?: number; count?: number; unitCost?: number }>(
  listings: T[],
  isAmmo: boolean
): (T & { doubt: Doubt })[] {
  const items = isAmmo ? listings.map(repairCount) : listings
  const costs = items
    .map((i) => i.unitCost)
    .filter(Boolean)
    .sort((a, b) => a - b)
  const typical = costs[Math.floor(costs.length / 2)]
  return items.map((i) => {
    const cheap = costs.length >= 8 && !!i.unitCost && i.unitCost < typical * 0.45
    return { ...i, doubt: isAmmo && NOT_LIVE_AMMO.test(i.name) ? 'parts' : cheap ? 'cheap' : null }
  })
}

/** cheapest believable listing per round, or null */
export function cheapest<T extends { name: string; price?: number; count?: number; unitCost?: number }>(items: T[], isAmmo: boolean) {
  return flagDoubtful(items, isAmmo)
    .filter((i) => i.unitCost && !i.doubt)
    .reduce((best, i) => (!best || i.unitCost < best.unitCost ? i : best), null as (T & { doubt: Doubt }) | null)
}
