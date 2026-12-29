import { Suspense, lazy, useCallback, useState } from 'react';
import { COLORS, KINDS, MATERIALS, STRIPES, byId, clamp, feel, gramsEach, poundsTotal } from '@/lib/towel';

const TowelScene = lazy(() => import('./TowelScene'));

function Choice({ legend, name, options, value, onChange, swatch }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.id} className="cursor-pointer">
            <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} className="peer sr-only" />
            <span className="flex min-h-11 items-center gap-2 rounded-full border border-ink/25 bg-white px-4 text-sm font-medium transition-colors hover:border-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cobalt">
              {swatch && o.hex && <span className="h-4 w-4 rounded-full border border-ink/20" style={{ background: o.hex }} />}
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function TowelPreview({ spec }) {
  const [failed, setFailed] = useState(false);
  const onFail = useCallback(() => setFailed(true), []);
  const kind = byId(KINDS, spec.kind);
  const color = byId(COLORS, spec.color).hex;
  const stripe = byId(STRIPES, spec.stripe).hex;
  const label = `A stack of folded ${byId(COLORS, spec.color).label.toLowerCase()} ${kind.label.toLowerCase()} towels${stripe ? ` with a ${byId(STRIPES, spec.stripe).label.toLowerCase()} stripe` : ''}`;
  return (
    <div role="img" aria-label={label} className="h-full w-full">
      {failed ? (
        <div className="flex h-full flex-col items-center justify-center gap-1.5">
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} className="h-7 w-3/5 rounded-full" style={{ background: stripe ? `linear-gradient(90deg, ${color} 43%, ${stripe} 43% 57%, ${color} 57%)` : color }} />
          ))}
        </div>
      ) : (
        <Suspense fallback={null}><TowelScene kind={kind} gsm={spec.gsm} color={color} stripe={stripe} onFail={onFail} /></Suspense>
      )}
    </div>
  );
}

export function TowelControls({ spec, onChange }) {
  const kind = byId(KINDS, spec.kind);
  const material = byId(MATERIALS, spec.material);
  const set = (change) => onChange({ ...spec, ...change });
  const setQuantity = (text) => set({ quantity: clamp(parseInt(text, 10) || 0, 0, 1000000) });
  const pounds = poundsTotal(kind, spec.gsm, spec.quantity);

  return (
    <div className="space-y-7">
      <Choice legend={`Size: ${kind.w} × ${kind.l} in`} name="kind" options={KINDS} value={spec.kind}
        onChange={(id) => { const k = byId(KINDS, id); set({ kind: id, material: k.material, gsm: k.gsm }); }} />
      <Choice legend="Material" name="material" options={MATERIALS} value={spec.material}
        onChange={(id) => { const m = byId(MATERIALS, id); set({ material: id, gsm: clamp(spec.gsm, m.min, m.max) }); }} />
      <div>
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor="gsm" className="text-sm font-semibold">Weight: {spec.gsm} gsm</label>
          <span className="text-sm text-soft">{Math.round(gramsEach(kind, spec.gsm))} g each</span>
        </div>
        <input id="gsm" type="range" min={material.min} max={material.max} step="25" value={spec.gsm} onChange={(e) => set({ gsm: Number(e.target.value) })}
          className="mt-2 h-11 w-full cursor-pointer accent-cobalt" />
        <p className="text-sm text-soft">{feel(spec.gsm)}</p>
      </div>
      <Choice legend="Color" name="color" options={COLORS} value={spec.color} onChange={(id) => set({ color: id })} swatch />
      <Choice legend="Stripe" name="stripe" options={STRIPES} value={spec.stripe} onChange={(id) => set({ stripe: id })} swatch />
      <div>
        <label htmlFor="quantity" className="text-sm font-semibold">How many</label>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <input id="quantity" type="number" inputMode="numeric" min="1" value={spec.quantity || ''} onChange={(e) => setQuantity(e.target.value)}
            className="field w-36" />
          {spec.quantity > 0 && <p className="text-sm text-soft">About {Math.max(1, Math.round(pounds)).toLocaleString('en-US')} lb of towels</p>}
        </div>
      </div>
    </div>
  );
}
