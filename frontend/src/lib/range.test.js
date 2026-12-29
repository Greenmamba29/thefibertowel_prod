import { JOBS, TOWELS, describe as spell, plan, total } from './range';

const count = (rows, id) => rows.find((r) => r.towel.id === id).count;

test('one set in use, one in the wash and one spare when towels are washed daily', () => {
  // 4 cars x 3 paint towels x 3 sets = 36, exactly three dozen
  const rows = plan({ cars: 4, job: 'detail', days: 1 });
  expect(count(rows, 'paint')).toBe(36);
  // 4 x 1 x 3 = 12 drying towels, two packs of six
  expect(count(rows, 'dry')).toBe(12);
  // 4 x 2 x 3 = 24
  expect(count(rows, 'glass')).toBe(24);
});

test('counts round up to whole packs, never down', () => {
  const rows = plan({ cars: 1, job: 'wash', days: 1 });
  expect(count(rows, 'paint')).toBe(12);
  expect(count(rows, 'dry')).toBe(6);
});

test('washing less often needs more towels', () => {
  const daily = total(plan({ cars: 6, job: 'detail', days: 1 }));
  const weekly = total(plan({ cars: 6, job: 'detail', days: 7 }));
  expect(weekly).toBeGreaterThan(daily * 2);
});

test('a towel left out is not counted or described', () => {
  const rows = plan({ cars: 4, job: 'detail', days: 1, skip: ['wheel', 'interior'] });
  expect(count(rows, 'wheel')).toBe(0);
  expect(spell(rows)).toBe('36 paint towels, 12 drying towels, 24 glass towels');
});

test('every job names every towel', () => {
  JOBS.forEach((j) => expect(Object.keys(j.per).sort()).toEqual(TOWELS.map((t) => t.id).sort()));
});
