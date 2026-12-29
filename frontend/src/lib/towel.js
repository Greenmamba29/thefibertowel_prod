// Towel sizes, weights and the plain arithmetic behind the configurator.
export const KINDS = [
  { id: 'bath', label: 'Bath', w: 27, l: 54, across: 2, along: 4, stack: 3, material: 'cotton', gsm: 550 },
  { id: 'sheet', label: 'Bath sheet', w: 35, l: 70, across: 2, along: 4, stack: 3, material: 'cotton', gsm: 600 },
  { id: 'hand', label: 'Hand', w: 16, l: 28, across: 2, along: 2, stack: 4, material: 'cotton', gsm: 500 },
  { id: 'face', label: 'Face', w: 13, l: 13, across: 1, along: 2, stack: 6, material: 'cotton', gsm: 450 },
  { id: 'gym', label: 'Gym', w: 16, l: 27, across: 1, along: 4, stack: 4, material: 'microfiber', gsm: 300 },
  { id: 'cloth', label: 'Cleaning cloth', w: 16, l: 16, across: 1, along: 2, stack: 6, material: 'microfiber', gsm: 300 },
];

export const MATERIALS = [
  { id: 'cotton', label: 'Cotton terry', min: 350, max: 800 },
  { id: 'blend', label: 'Bamboo viscose and cotton', min: 350, max: 700 },
  { id: 'microfiber', label: 'Microfiber', min: 200, max: 450 },
];

export const COLORS = [
  { id: 'white', label: 'White', hex: '#f4f3ee' },
  { id: 'grey', label: 'Grey', hex: '#a9adb0' },
  { id: 'charcoal', label: 'Charcoal', hex: '#3b3e44' },
  { id: 'sand', label: 'Sand', hex: '#cdb594' },
];

export const STRIPES = [
  { id: 'none', label: 'No stripe', hex: null },
  { id: 'blue', label: 'Blue', hex: '#4d97e6' },
  { id: 'green', label: 'Green', hex: '#1c7a4c' },
  { id: 'gold', label: 'Gold', hex: '#e0a21b' },
  { id: 'red', label: 'Red', hex: '#c02f2a' },
];

export const USES = {
  '/': { kind: 'bath', stripe: 'gold', quantity: 200, headline: 'Bulk towels, built to your spec', intro: 'Choose the size, weight and stripe, and see the stack change as you go. Then send it to us for a price.' },
  '/hotels': { kind: 'bath', stripe: 'none', quantity: 500, headline: 'Hotel towels, made for your rooms', intro: 'Set the bath, hand and face towels your rooms need, and send us the list for a price.' },
  '/auto-detailing': { kind: 'cloth', stripe: 'none', color: 'charcoal', quantity: 1000, headline: 'Detailing cloths, by the thousand', intro: 'Choose the cloth size and weight your bays go through, and send it to us for a price.' },
  '/universities': { kind: 'gym', stripe: 'green', color: 'white', quantity: 1000, headline: 'Gym towels that find their way back', intro: 'A stripe in your color makes your towels easy to spot. Set the size and weight, and send it to us for a price.' },
};

export const byId = (list, id) => list.find((x) => x.id === id);
export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

const SQ_IN_TO_SQ_M = 0.00064516;
export const gramsEach = ({ w, l }, gsm) => w * l * SQ_IN_TO_SQ_M * gsm;
export const poundsTotal = (kind, gsm, quantity) => (gramsEach(kind, gsm) * quantity) / 453.592;

export function feel(gsm) {
  if (gsm < 400) return 'Light. Dries fast and folds small.';
  if (gsm < 600) return 'Medium. The everyday middle ground.';
  return 'Heavy. Plush, slower to dry and costs more to wash.';
}

export function describe({ kind, material, gsm, color, stripe, quantity }) {
  const k = byId(KINDS, kind);
  const s = byId(STRIPES, stripe);
  return `${quantity.toLocaleString('en-US')} ${k.label.toLowerCase()} towels, ${k.w} × ${k.l} in, ${gsm} gsm ${byId(MATERIALS, material).label.toLowerCase()}, ${byId(COLORS, color).label.toLowerCase()}, ${s.hex ? `${s.label.toLowerCase()} stripe` : 'no stripe'}`.replace('cloth towels', 'cloths');
}
