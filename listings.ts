import { cheapest } from '~/helpers'

declare const BASE_API_URL: string

export interface Listing {
  name: string
  brand: string
  img: string
  price: number
  link: string
  unitCost: number
  count: number
  vendor: string
  provinces: string[]
}

const LISTING_FIELDS = 'name brand img price link unitCost count vendor provinces'
/** the most the api hands out at once */
export const MAX_PAGE_SIZE = 100

export function listingsQuery({
  itemType,
  subType,
  page = 1,
  pageSize = 25,
  brand = null,
  province = null,
  vendor = null,
  query = null,
  sortField = 'unitCost',
  sortOrder = 'ASC',
}: any) {
  // JSON strings are valid graphql strings, so quotes typed into the search box are safe
  const text = (s) => (s ? JSON.stringify(s) : 'null')
  return {
    query: `{
itemsFlatListings(
 page: ${page}
 pageSize: ${pageSize}
 itemType: ${itemType}
 subType: ${text(subType)}
 brand:${text(brand)}
 province:${text(province)}
 vendor:${text(vendor)}
 query:${text(query)}
 sortField:${sortField}
 sortOrder:${sortOrder}
) {
 pages
 items { ${LISTING_FIELDS} }
 }
}`,
    opName: 'getItemsFlatListings',
    variables: { itemType, subType, page, pageSize, brand, province, vendor, query, sortField, sortOrder },
  }
}

export const VENDORS_QUERY = { query: '{vendors{name}}', opName: 'vendors', variables: {} }

export function runWithAxios($axios, params) {
  return $axios.get(BASE_API_URL + 'graphql', { params }).then((f) => f.data.data)
}

// cloudflare workers have no axios adapter
export function runWithFetch({ query, opName, variables }) {
  const url = new URL(BASE_API_URL + 'graphql')
  url.searchParams.set('query', query)
  url.searchParams.set('opName', opName)
  url.searchParams.set('variables', JSON.stringify(variables))
  return fetch(url.toString(), { method: 'GET' })
    .then((f) => f.json())
    .then((f) => f.data)
}

/** cheapest believable listing for a calibre right now, or null */
export async function lowestListing($axios, itemType: string, subType: string): Promise<Listing | null> {
  const { itemsFlatListings } = await runWithAxios($axios, listingsQuery({ itemType, subType }))
  return cheapest(itemsFlatListings.items as Listing[], true)
}
