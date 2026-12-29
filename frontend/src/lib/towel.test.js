import { KINDS, MATERIALS, USES, byId, describe as spell, gramsEach, poundsTotal } from './towel';

test('a towel weighs its area times its gsm', () => {
  // 27 x 54 in is 0.9406 square metres
  expect(gramsEach({ w: 27, l: 54 }, 600)).toBeCloseTo(564.4, 0);
  expect(poundsTotal({ w: 27, l: 54 }, 600, 100)).toBeCloseTo(124.4, 0);
});

test('every starting weight is allowed for its material', () => {
  KINDS.forEach((k) => {
    const m = byId(MATERIALS, k.material);
    expect(k.gsm).toBeGreaterThanOrEqual(m.min);
    expect(k.gsm).toBeLessThanOrEqual(m.max);
  });
  Object.values(USES).forEach((u) => expect(byId(KINDS, u.kind)).toBeTruthy());
});

test('the spec reads as one plain line', () => {
  expect(spell({ kind: 'bath', material: 'cotton', gsm: 550, color: 'white', stripe: 'gold', quantity: 1200 }))
    .toBe('1,200 bath towels, 27 × 54 in, 550 gsm cotton terry, white, gold stripe');
  expect(spell({ kind: 'cloth', material: 'microfiber', gsm: 300, color: 'grey', stripe: 'none', quantity: 50 }))
    .toBe('50 cleaning cloths, 16 × 16 in, 300 gsm microfiber, grey, no stripe');
});
