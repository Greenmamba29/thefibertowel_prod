import { Suspense, lazy, useCallback, useState } from 'react';
import { TOWELS, byId } from '@/lib/range';

const CarScene = lazy(() => import('./CarScene'));

export default function CarPicker() {
  const [id, setId] = useState('paint');
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const onFail = useCallback(() => setFailed(true), []);
  const onReady = useCallback(() => setReady(true), []);
  const t = byId(TOWELS, id);

  return (
    <section aria-labelledby="top" className="relative overflow-hidden transition-colors duration-500" style={{ background: t.field, color: t.on }}>
      <div className="wrap relative grid lg:min-h-[calc(100svh-4rem)] lg:grid-rows-[1fr_auto]">
        <div className="pointer-events-none relative z-10 pt-8 sm:pt-12 lg:max-w-[23rem] lg:self-center lg:pb-10 lg:pt-10 xl:max-w-[31rem]">
          <h1 id="top" className="display text-[2.5rem] sm:text-6xl xl:text-7xl">A towel for each part of the car</h1>
          <div className="mt-7 hidden lg:block"><Detail t={t} /></div>
        </div>
        <div className="relative -mx-5 h-[250px] sm:-mx-8 sm:h-[400px] lg:absolute lg:inset-y-0 lg:-right-[5vw] lg:left-[36%] lg:mx-0 lg:h-auto lg:pb-20" role="img"
          aria-label={`A car with its ${{ paint: 'paintwork', dry: 'wet paintwork', glass: 'windows', interior: 'seats and dash', wheel: 'wheels' }[id]} picked out in white`}>
          {failed
            ? <img src={`${process.env.PUBLIC_URL}/towels/${id}.webp`} alt="" className="h-full w-full object-cover lg:object-contain" />
            : <div className={`h-full transition-opacity duration-500 ${ready ? '' : 'opacity-0'}`}><Suspense fallback={null}><CarScene towel={id} onPick={setId} onFail={onFail} onReady={onReady} /></Suspense></div>}
        </div>
        <fieldset className="relative z-10 pb-5 lg:pb-8">
          <legend className="sr-only">Part of the car</legend>
          <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
            {TOWELS.map((x) => (
              <label key={x.id} className="cursor-pointer">
                <input type="radio" name="part" value={x.id} checked={id === x.id} onChange={() => setId(x.id)} className="peer sr-only" />
                <span className="flex min-h-14 flex-col justify-end rounded-t-[10px] rounded-b-[4px] bg-current/0 px-0.5 pb-2 text-center text-[13px] font-semibold leading-tight peer-checked:underline peer-checked:decoration-2 peer-checked:underline-offset-4 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-current sm:text-base">
                  <span aria-hidden="true" className={`mb-2 block w-full rounded-full border-2 border-current transition-[height] duration-300 ${id === x.id ? 'h-7' : 'h-4'}`} style={{ background: id === x.id ? t.on : x.field }} />
                  {x.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="relative z-10 pb-10 lg:hidden"><Detail t={t} /></div>
      </div>
    </section>
  );
}

function Detail({ t }) {
  return (
    <div aria-live="polite">
      <p className="text-2xl font-bold">{t.color} is for {{ paint: 'paint', dry: 'drying', glass: 'glass', interior: 'the interior', wheel: 'wheels' }[t.id]}</p>
      <p className="mt-2 min-h-[5.25rem] max-w-md text-lg leading-relaxed">{t.hero}</p>
      <a href="#count" className="pointer-events-auto mt-5 inline-flex min-h-12 items-center rounded-full px-7 py-3 font-semibold transition-opacity hover:opacity-85" style={{ background: t.on, color: t.id === 'dry' || t.id === 'interior' ? '#fff' : t.deep }}>Work out how many</a>
    </div>
  );
}
