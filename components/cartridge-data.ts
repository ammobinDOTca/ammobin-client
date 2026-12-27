/**
 * Cartridge dimensions in millimetres, used to draw every calibre to the same scale.
 * [bullet, neck, shoulder (0 = straight case), base, rim, case length, overall length]
 * Source: published SAAMI / CIP figures as listed on each cartridge's Wikipedia page.
 * Lengths and diameters are to scale; the exact shoulder position is estimated.
 *
 * Keys match the calibre names from ammobin-classifier. A calibre missing from this
 * table still works everywhere, it just shows without a drawing.
 */
export type Bullet = 'pointed' | 'round' | 'flat'
export type Family = 'handgun' | 'rifle' | 'rimfire'
export interface Cartridge {
  mm: [number, number, number, number, number, number, number]
  family: Family
  bullet: Bullet
  lead?: boolean
  rimmed?: boolean
  belted?: boolean
}

export const cartridges: { [calibre: string]: Cartridge } = {
  '.17 HORNET': { mm: [4.4, 4.9, 7.3, 7.6, 8.9, 34.3, 43.8], family: 'rifle', bullet: 'pointed', rimmed: true },
  '.204 RUGER': { mm: [5.2, 5.9, 9.1, 9.6, 9.6, 47, 57.4], family: 'rifle', bullet: 'pointed' },
  '.22-250 REMINGTON': { mm: [5.7, 6.5, 10.5, 11.9, 12, 48.6, 59.7], family: 'rifle', bullet: 'pointed' },
  '.222 REMINGTON': { mm: [5.7, 6.4, 9.1, 9.6, 9.6, 43.2, 54.1], family: 'rifle', bullet: 'pointed' },
  '.224 VALKYRIE': { mm: [5.7, 6.5, 10.2, 10.7, 10.7, 40.6, 57.4], family: 'rifle', bullet: 'pointed' },
  '.240 WEATHERBY MAGNUM': { mm: [6.2, 6.9, 10.9, 11.5, 12, 63.4, 78.7], family: 'rifle', bullet: 'pointed', belted: true },
  '.243 WINCHESTER': { mm: [6.2, 7, 11.5, 12, 12, 51.9, 68.8], family: 'rifle', bullet: 'pointed' },
  '.25 AUTO': { mm: [6.4, 7, 0, 7.1, 7.7, 15.6, 23.1], family: 'handgun', bullet: 'round' },
  '.25-06 REMINGTON': { mm: [6.5, 7.4, 11.2, 11.9, 12, 63.4, 82.5], family: 'rifle', bullet: 'pointed' },
  '.270 WEATHERBY MAGNUM': { mm: [7, 7.7, 12.5, 13, 13.5, 64.8, 82.5], family: 'rifle', bullet: 'pointed', belted: true },
  '.270 WIN': { mm: [7, 7.8, 11.2, 11.9, 12, 64.5, 84.8], family: 'rifle', bullet: 'pointed' },
  '.270 WINCHESTER SHORT MAGNUM': { mm: [7, 8, 13.7, 14.1, 13.6, 53.3, 72.6], family: 'rifle', bullet: 'pointed' },
  '.30 CARBINE': { mm: [7.8, 8.5, 0, 9.1, 9.1, 32.8, 42.7], family: 'rifle', bullet: 'round' },
  '.30-06 SPRINGFIELD': { mm: [7.8, 8.7, 11.2, 12, 12, 63.4, 84.8], family: 'rifle', bullet: 'pointed' },
  '.30-30 WINCHESTER': { mm: [7.8, 8.4, 10.2, 10.7, 12.8, 51.8, 64.8], family: 'rifle', bullet: 'flat', rimmed: true },
  '.30-378 WEATHERBY MAGNUM': { mm: [7.8, 8.6, 14.2, 14.8, 14.7, 74, 93.7], family: 'rifle', bullet: 'pointed', belted: true },
  '.300 AAC BLACKOUT': { mm: [7.8, 8.4, 9.2, 9.6, 9.6, 34.8, 57.4], family: 'rifle', bullet: 'pointed' },
  '.300 WEATHERBY MAGNUM': { mm: [7.8, 8.5, 12.5, 13, 13.5, 71.8, 90.5], family: 'rifle', bullet: 'pointed', belted: true },
  '.300 WINCHESTER MAGNUM': { mm: [7.8, 8.6, 12.4, 13, 13.5, 66.5, 84.8], family: 'rifle', bullet: 'pointed', belted: true },
  '.300 WINCHESTER SHORT MAGNUM': { mm: [7.8, 8.7, 13.7, 14.1, 13.6, 53.3, 72.6], family: 'rifle', bullet: 'pointed' },
  '.303 BRITISH': { mm: [7.9, 8.6, 10.2, 11.7, 13.7, 56.4, 78.1], family: 'rifle', bullet: 'pointed', rimmed: true },
  '.32 AUTO': { mm: [7.9, 8.6, 0, 8.6, 9.1, 17.3, 25], family: 'handgun', bullet: 'round' },
  '.32 S&W LONG': { mm: [7.9, 8.6, 0, 8.6, 9.5, 23.4, 32.5], family: 'handgun', bullet: 'round', lead: true, rimmed: true },
  '.32 S&W SHORT': { mm: [7.9, 8.5, 0, 8.5, 9.5, 15.5, 23.4], family: 'handgun', bullet: 'round', lead: true, rimmed: true },
  '.32 WINCHESTER SPECIAL': { mm: [8.2, 8.7, 10.2, 10.7, 12.8, 51.8, 65.2], family: 'rifle', bullet: 'flat', rimmed: true },
  '.32-20 WINCHESTER': { mm: [7.9, 8.3, 0, 9, 10.4, 33.4, 40.4], family: 'rifle', bullet: 'flat', lead: true, rimmed: true },
  '.338 WINCHESTER MAGNUM': { mm: [8.6, 9.4, 12.5, 13, 13.5, 63.5, 84.8], family: 'rifle', bullet: 'pointed', belted: true },
  '.338-378 WEATHERBY MAGNUM': { mm: [8.6, 9.2, 14.2, 14.8, 14.7, 73.8, 92.7], family: 'rifle', bullet: 'pointed', belted: true },
  '.340 WEATHERBY MAGNUM': { mm: [8.6, 9.3, 12.6, 13, 13.5, 71.6, 91.4], family: 'rifle', bullet: 'pointed', belted: true },
  '.350 LEGEND': { mm: [9.1, 9.6, 0, 9.9, 9.6, 43.4, 57.1], family: 'rifle', bullet: 'pointed' },
  '.357 MAG': { mm: [9.1, 9.6, 0, 9.6, 11.2, 32.8, 40.4], family: 'handgun', bullet: 'flat', rimmed: true },
  '.357 SIG': { mm: [9, 9.7, 10.8, 10.8, 10.8, 22, 29], family: 'handgun', bullet: 'flat' },
  '.375 RUGER': { mm: [9.5, 10.3, 13.1, 13.5, 13.5, 65.5, 84.8], family: 'rifle', bullet: 'pointed' },
  '.38 LONG COLT': { mm: [9.1, 9.7, 0, 9.7, 11.3, 26.2, 34.5], family: 'handgun', bullet: 'round', lead: true, rimmed: true },
  '.38 S&W': { mm: [9.2, 9.8, 0, 9.8, 11.2, 19.7, 31.5], family: 'handgun', bullet: 'round', lead: true, rimmed: true },
  '.38 SHORT COLT': { mm: [9.5, 9.6, 0, 9.6, 11.3, 19.4, 30.5], family: 'handgun', bullet: 'round', lead: true, rimmed: true },
  '.38 SPECIAL': { mm: [9.1, 9.6, 0, 9.6, 11.2, 29.3, 39.4], family: 'handgun', bullet: 'round', lead: true, rimmed: true },
  '.38-40 WINCHESTER': { mm: [10.2, 10.6, 11.5, 11.9, 13.3, 33.1, 40.4], family: 'rifle', bullet: 'flat', lead: true, rimmed: true },
  '.38-55 WINCHESTER': { mm: [9.6, 10, 10.7, 10.7, 12.8, 53, 64.8], family: 'rifle', bullet: 'flat', lead: true, rimmed: true },
  '.380 ACP': { mm: [9, 9.5, 0, 9.5, 9.5, 17.3, 25], family: 'handgun', bullet: 'round' },
  '.40 S&W': { mm: [10.2, 10.7, 0, 10.8, 10.8, 21.6, 28.8], family: 'handgun', bullet: 'flat' },
  '.41 LONG COLT': { mm: [9.8, 10.2, 0, 10.3, 11, 28.6, 35.5], family: 'handgun', bullet: 'round', lead: true, rimmed: true },
  '.41 SHORT COLT': { mm: [10.2, 10.3, 0, 10.3, 11.5, 16.2, 25.4], family: 'handgun', bullet: 'round', lead: true, rimmed: true },
  '.416 RIGBY': { mm: [10.6, 11.3, 13.7, 15, 15, 73.7, 95.2], family: 'rifle', bullet: 'round' },
  '.44 COLT': { mm: [11.5, 11.6, 0, 11.6, 12.3, 27.9, 38.1], family: 'handgun', bullet: 'round', lead: true, rimmed: true },
  '.44 MAGNUM': { mm: [10.9, 11.6, 0, 11.6, 13.1, 32.6, 40.9], family: 'handgun', bullet: 'flat', rimmed: true },
  '.44 RUSSIAN': { mm: [10.9, 11.6, 0, 11.6, 13.1, 24.6, 36.3], family: 'handgun', bullet: 'round', lead: true, rimmed: true },
  '.44 S&W SPECIAL': { mm: [10.9, 11.6, 0, 11.6, 13.1, 29.5, 41], family: 'handgun', bullet: 'flat', lead: true, rimmed: true },
  '.44-40 WINCHESTER': { mm: [10.9, 11.2, 0, 12, 13.3, 33.1, 40.4], family: 'rifle', bullet: 'flat', lead: true, rimmed: true },
  '.444 MARLIN': { mm: [10.9, 11.5, 0, 11.9, 13.1, 56.5, 64.8], family: 'rifle', bullet: 'flat', rimmed: true },
  '.45 ACP': { mm: [11.5, 12, 0, 12.1, 12.2, 22.8, 32.4], family: 'handgun', bullet: 'round' },
  '.45 COLT': { mm: [11.5, 12.2, 0, 12.2, 13, 32.6, 40.6], family: 'handgun', bullet: 'flat', lead: true, rimmed: true },
  '.45 GAP': { mm: [11.5, 12, 0, 12.1, 11.9, 19.2, 27.2], family: 'handgun', bullet: 'round' },
  '.45-70': { mm: [11.6, 12.2, 0, 12.8, 15.4, 53.5, 64.8], family: 'rifle', bullet: 'flat', lead: true, rimmed: true },
  '.454 CASULL': { mm: [11.5, 12.2, 0, 12.2, 13, 35.1, 45], family: 'handgun', bullet: 'flat', rimmed: true },
  '.455 WEBLEY': { mm: [11.5, 12, 0, 12.1, 13.5, 22.5, 37.1], family: 'handgun', bullet: 'round', lead: true, rimmed: true },
  '.460 S&W MAGNUM': { mm: [11.5, 12.1, 0, 12.1, 13.2, 45.7, 58.4], family: 'handgun', bullet: 'pointed', rimmed: true },
  '.50 AE': { mm: [12.7, 13.5, 0, 13.8, 13.1, 32.6, 40.9], family: 'handgun', bullet: 'flat' },
  '.50 BMG': { mm: [13, 14.2, 18.1, 20.4, 20.4, 99.3, 138.4], family: 'rifle', bullet: 'pointed' },
  '.500 S&W MAGNUM': { mm: [12.7, 13.4, 0, 13.4, 14.1, 41.3, 58.4], family: 'handgun', bullet: 'flat', rimmed: true },
  '10MM AUTO': { mm: [10.2, 10.7, 0, 10.8, 10.8, 25.2, 32], family: 'handgun', bullet: 'flat' },
  '338 LAPUA MAGNUM': { mm: [8.6, 9.5, 13.8, 14.9, 14.9, 69.2, 93.5], family: 'rifle', bullet: 'pointed' },
  '5.45X39': { mm: [5.6, 6.3, 9.2, 10, 10, 39.8, 57], family: 'rifle', bullet: 'pointed' },
  '5.56 NATO': { mm: [5.7, 6.4, 9, 9.6, 9.6, 44.7, 57.4], family: 'rifle', bullet: 'pointed' },
  '5.6X52MMR': { mm: [5.8, 6.4, 9.2, 10.7, 12.7, 52, 64], family: 'rifle', bullet: 'pointed', rimmed: true },
  '6.5 PRC': { mm: [6.7, 7.5, 13.1, 13.5, 13.5, 51.6, 75.1], family: 'rifle', bullet: 'pointed' },
  '6.5MM CREEDMOOR': { mm: [6.7, 7.5, 11.7, 11.9, 12, 48.8, 71.8], family: 'rifle', bullet: 'pointed' },
  '6.5X52MM CARCANO': { mm: [6.8, 7.5, 10.9, 11.4, 11.4, 52.5, 76.5], family: 'rifle', bullet: 'round' },
  '6.5X55MM': { mm: [6.7, 7.6, 11, 12.2, 12.2, 55, 80], family: 'rifle', bullet: 'pointed' },
  '6MM CREEDMOOR': { mm: [6.2, 7, 11.7, 11.9, 12, 48.8, 71.1], family: 'rifle', bullet: 'pointed' },
  '7.5X55MM SWISS': { mm: [7.8, 8.6, 11.6, 12.6, 12.7, 55.6, 77.7], family: 'rifle', bullet: 'pointed' },
  '7.62 NATO': { mm: [7.8, 8.8, 11.5, 11.9, 12, 51.2, 71.1], family: 'rifle', bullet: 'pointed' },
  '7.62X25 TOKAREV': { mm: [7.8, 8.5, 9.5, 9.8, 9.9, 25, 35.2], family: 'handgun', bullet: 'round' },
  '7.62X38MMR': { mm: [7.8, 7.3, 0, 8.9, 9.9, 38.9, 38.9], family: 'handgun', bullet: 'flat', rimmed: true },
  '7.62X39MM': { mm: [7.9, 8.6, 10.1, 11.3, 11.3, 38.7, 56], family: 'rifle', bullet: 'pointed' },
  '7.62X54MMR': { mm: [7.9, 8.5, 11.6, 12.4, 14.5, 53.7, 77.2], family: 'rifle', bullet: 'pointed', rimmed: true },
  '7.65X21MM': { mm: [7.8, 8.4, 9.6, 9.9, 10, 21.6, 29.9], family: 'handgun', bullet: 'round' },
  '7.92X57MMMAUSER': { mm: [8.2, 9.1, 10.9, 11.9, 11.9, 57, 82], family: 'rifle', bullet: 'pointed' },
  '7MM REMINGTON MAGNUM': { mm: [7.2, 8, 12.5, 13, 13.5, 63.5, 83.6], family: 'rifle', bullet: 'pointed', belted: true },
  '7MM-08 REMINGTON': { mm: [7.2, 8, 11.5, 11.9, 12, 51.7, 71.1], family: 'rifle', bullet: 'pointed' },
  '7X57MM MAUSER': { mm: [7.2, 8.2, 10.9, 12, 12.1, 57, 78], family: 'rifle', bullet: 'round' },
  '8X50MMR LEBEL': { mm: [8.3, 8.8, 11.4, 13.8, 16, 50.5, 75], family: 'rifle', bullet: 'pointed', rimmed: true },
  '9.3X62MM': { mm: [9.3, 9.9, 11.4, 12.1, 11.9, 62, 83.6], family: 'rifle', bullet: 'round' },
  '9MM': { mm: [9, 9.7, 0, 9.9, 10, 19.1, 29.7], family: 'handgun', bullet: 'round' },
  'FN 5.7X28MM': { mm: [5.7, 6.4, 8, 8, 7.8, 28.9, 40.5], family: 'handgun', bullet: 'pointed' },
  '.17 HMR': { mm: [4.4, 4.8, 6, 6, 7.3, 26.9, 34.3], family: 'rimfire', bullet: 'pointed', rimmed: true },
  '.17 WSM': { mm: [4.4, 5, 6.8, 6.8, 8.5, 30.5, 36.6], family: 'rimfire', bullet: 'pointed', rimmed: true },
  '.22 LR': { mm: [5.7, 5.7, 0, 5.7, 7.1, 15.6, 25.4], family: 'rimfire', bullet: 'round', lead: true, rimmed: true },
  '.22 WMR': { mm: [5.7, 6.2, 0, 6.2, 7.6, 26.8, 34.3], family: 'rimfire', bullet: 'flat', rimmed: true },
}

/** Loaded shells: [hull diameter, base, rim, loaded length] in mm, plus the usual hull colour. */
export const shells: { [gauge: string]: { mm: [number, number, number, number]; hull: string; shell: string } } = {
  '.410 GA': { mm: [11.9, 12.1, 13.6, 64], hull: 'red', shell: '3"' },
  '10 GA': { mm: [21.3, 21.6, 23.6, 77], hull: 'green', shell: '3½"' },
  '12 GA': { mm: [20.2, 20.6, 22.4, 58], hull: 'red', shell: '2¾"' },
  '14 GA': { mm: [18.9, 19.3, 21.2, 53], hull: 'paper', shell: '2½"' },
  '16 GA': { mm: [18.5, 18.9, 20.6, 58], hull: 'violet', shell: '2¾"' },
  '20 GA': { mm: [17.4, 17.7, 19.5, 58], hull: 'yellow', shell: '2¾"' },
  '28 GA': { mm: [15.6, 15.9, 17.4, 58], hull: 'green', shell: '2¾"' },
}

/** Commercial names people actually search for, where the listing name differs. */
export const alsoKnownAs: { [calibre: string]: string } = {
  '5.56 NATO': '.223 Remington',
  '7.62 NATO': '.308 Winchester',
  '9MM': '9×19 Luger',
  '7.92X57MMMAUSER': '8mm Mauser',
  '7.65X21MM': '.30 Luger',
  '7.62X38MMR': '7.62 Nagant',
  '5.6X52MMR': '.22 Savage High-Power',
  '.45 COLT': '.45 Long Colt',
  '.22 LR': '.22 Long Rifle',
  '.22 WMR': '.22 Magnum',
}
