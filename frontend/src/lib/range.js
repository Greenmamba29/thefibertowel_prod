// The five towels, and the arithmetic behind "How many do you need?".
// Sizes, weights and blends are what we ask makers for. They are not a confirmed supplier's figures.
export const TOWELS = [
  {
    id: 'paint', label: 'Paint', name: 'Paint towel', color: 'Blue', field: '#1A44D6', deep: '#0C2488', on: '#ffffff',
    size: '16 × 16 in', gsm: 400, blend: '70/30', weave: 'long, soft pile', edge: 'No sewn edge, no tag',
    hero: 'Soft pile lifts dust and polish off the clear coat. There’s no sewn edge or tag to drag across it.',
    use: 'Buffing off polish, wax and coatings, and quick wipe-downs.', pack: 12, lot: ['dozen', 'dozen'],
  },
  {
    id: 'dry', label: 'Drying', name: 'Drying towel', color: 'Orange', field: '#F26A12', deep: '#A83C00', on: '#1B0F05',
    size: '24 × 36 in', gsm: 1200, blend: '70/30', weave: 'twisted loops', edge: 'Soft bound edge, no tag',
    hero: 'Thick twisted loops drink up the water, so you lay the towel down and pull it off instead of rubbing.',
    use: 'Drying the whole car after a wash.', pack: 6, lot: ['pack of 6', 'packs of 6'],
  },
  {
    id: 'glass', label: 'Glass', name: 'Glass towel', color: 'Green', field: '#0A7A55', deep: '#034330', on: '#ffffff',
    size: '16 × 16 in', gsm: 380, blend: '80/20', weave: 'waffle weave', edge: 'Flat hem, no tag',
    hero: 'A waffle weave has almost no loose pile, so it leaves the least behind on a windshield.',
    use: 'Windows, mirrors and screens.', pack: 12, lot: ['dozen', 'dozen'],
  },
  {
    id: 'interior', label: 'Interior', name: 'Interior towel', color: 'Yellow', field: '#F5B70A', deep: '#A66F00', on: '#1B1405',
    size: '16 × 16 in', gsm: 320, blend: '80/20', weave: 'short pile', edge: 'No sewn edge, no tag',
    hero: 'Short pile holds on to its fibers, which is what you want on a black dash or piano-black trim.',
    use: 'Dash, seats, door cards and trim.', pack: 12, lot: ['dozen', 'dozen'],
  },
  {
    id: 'wheel', label: 'Wheels', name: 'Wheel towel', color: 'Charcoal', field: '#474D59', deep: '#1F232B', on: '#ffffff',
    size: '16 × 16 in', gsm: 300, blend: '80/20', weave: 'open loops', edge: 'Sewn edge',
    hero: 'A sewn edge outlasts a cut one, and charcoal hides brake dust. Keep it off the paint for good.',
    use: 'Wheels, tires, door jambs and the engine bay.', pack: 12, lot: ['dozen', 'dozen'],
  },
];

// Towels used on one car. The totals (5, 10 and 15) sit inside the ranges detailing shops report:
// 4 to 6 for a wash and vacuum, 8 to 15 for a detail.
export const JOBS = [
  { id: 'wash', label: 'Wash and vacuum', per: { paint: 1, dry: 1, glass: 1, interior: 1, wheel: 1 } },
  { id: 'detail', label: 'Full detail', per: { paint: 3, dry: 1, glass: 2, interior: 3, wheel: 1 } },
  { id: 'coat', label: 'Polish or coating', per: { paint: 8, dry: 1, glass: 2, interior: 3, wheel: 1 } },
];

export const LAUNDRY = [
  { days: 1, label: 'Every day' },
  { days: 2, label: 'Every 2 days' },
  { days: 7, label: 'Once a week' },
];

export const byId = (list, id) => list.find((x) => x.id === id);
export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

// Enough for the days between washes, plus one day's towels in the wash and one day's spare.
export function plan({ cars, job, days, skip = [] }) {
  const { per } = byId(JOBS, job);
  return TOWELS.map((t) => {
    const need = skip.includes(t.id) ? 0 : per[t.id] * cars * (days + 2);
    const packs = Math.ceil(need / t.pack);
    return { towel: t, packs, count: packs * t.pack };
  });
}
export const total = (rows) => rows.reduce((n, r) => n + r.count, 0);

export function describe(rows) {
  return rows.filter((r) => r.count).map((r) => `${r.count.toLocaleString('en-US')} ${r.towel.name.toLowerCase()}s`).join(', ');
}
