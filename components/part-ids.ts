import { cartridges, shells } from './cartridge-data'

/** order of the labels along the axis, top to bottom */
export function partIds(name: string): string[] {
  if (shells[name]) {
    return ['shot', 'wad', 'powder', 'hull', 'head', 'primer']
  }
  if (!cartridges[name]) {
    return []
  }
  return ['bullet', 'powder', 'case', cartridges[name].family === 'rimfire' ? 'priming' : 'primer']
}
