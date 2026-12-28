import { isCrawler } from '~/helpers'

// a new object every time: on the server this runs once per visitor, and a shared one
// hands the language of one visitor to another who arrives at the same moment
const defaultState = () => ({
  isCrawler: undefined as boolean,
  locales: ['en', 'fr'],
  locale: 'en' as string,
  graphql: {
    vendors: null as {}[],
    flatItems: new Map<string, any>()
  }
})
export const state = defaultState

declare type IState = ReturnType<typeof defaultState>

export const mutations = {
  setCrawler(state: IState, val: boolean) {
    return (state.isCrawler = val)
  },
  SET_LANG(state: IState, locale: string) {
    if (state.locales.includes(locale)) {
      state.locale = locale
    }
  },
  setVendors(state: IState, vendors: any[]) {
    state.graphql.vendors = vendors
  },
  setFlatItems(state: IState, query: string, flatItems: any) {
    state.graphql.flatItems.set(query, flatItems)
  }

}

export const actions = {
  nuxtServerInit({ commit }, { req }) {
    commit('setCrawler', isCrawler(req))
  }
}
