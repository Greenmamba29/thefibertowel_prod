import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TowelControls, TowelPreview } from '@/components/TowelBuilder';
import QuoteForm from '@/components/QuoteForm';
import { KINDS, USES, byId } from '@/lib/towel';

const WEIGHTS = [
  ['200 to 400', 'Light', 'Gyms, pools and cleaning. Dries fast, stores small and costs the least to wash.'],
  ['400 to 600', 'Medium', 'Most bathrooms. Soft enough for guests without filling the dryer.'],
  ['600 to 800', 'Heavy', 'Spas and suites. Feels thick, holds more water and takes longer to dry.'],
];
const FORM_USE = { '/hotels': 'hotel', '/auto-detailing': 'auto_detailing', '/universities': 'university' };

function startSpec(use) {
  const k = byId(KINDS, use.kind);
  return { kind: k.id, material: k.material, gsm: k.gsm, color: use.color || 'white', stripe: use.stripe, quantity: use.quantity };
}

export default function Home() {
  const { pathname } = useLocation();
  const use = USES[pathname] || USES['/'];
  const [spec, setSpec] = useState(() => startSpec(use));

  return (
    <main>
      <section className="bg-cobalt text-white">
        <div className="wrap grid lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-10">
          <div className="pb-8 pt-12 lg:py-16">
            <h1 className="display text-[2.75rem] sm:text-6xl xl:text-7xl">{use.headline}</h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-white/85">{use.intro}</p>
            <a href="#build" className="btn-gold mt-8">Build a towel</a>
          </div>
          <div className="hidden h-[min(680px,calc(100svh-6rem))] lg:block"><TowelPreview spec={spec} /></div>
        </div>
      </section>

      <section id="build" className="scroll-mt-16 bg-white">
        <div className="wrap grid gap-10 pb-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16 lg:py-24">
          <div className="sticky top-16 z-10 -mx-5 h-[240px] bg-cobalt sm:-mx-8 lg:top-24 lg:mx-0 lg:h-[560px] lg:rounded-xl"><TowelPreview spec={spec} /></div>
          <div>
            <h2 className="display text-4xl sm:text-5xl">Your towel</h2>
            <div className="mt-8"><TowelControls spec={spec} onChange={setSpec} /></div>
            <a href="#quote" className="btn mt-10">Ask for a price</a>
          </div>
        </div>
      </section>

      <section className="bg-mist">
        <div className="wrap py-16 lg:py-24">
          <h2 className="display max-w-2xl text-4xl sm:text-5xl">Which weight do you need?</h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-soft">Towel weight is measured in gsm: how many grams one square meter of the cloth weighs.</p>
          <dl className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {WEIGHTS.map(([range, name, text], i) => (
              <div key={name}>
                <div className="flex h-16 items-end" aria-hidden="true"><div className="w-full rounded-full bg-white shadow-[inset_0_-6px_10px_rgba(20,40,110,.12)]" style={{ height: 14 + i * 18 }} /></div>
                <dt className="mt-5 text-xl font-bold">{name}, {range} gsm</dt>
                <dd className="mt-2 leading-relaxed text-soft">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="quote" className="scroll-mt-16 bg-cobalt text-white">
        <div className="wrap grid gap-10 py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16 lg:py-24">
          <div>
            <h2 className="display text-4xl sm:text-5xl">Get a price</h2>
            <ol className="mt-8 max-w-md space-y-6 text-lg leading-relaxed text-white/85">
              <li>Send us your towel and how many you need.</li>
              <li>We reply by email with a price, a delivery time and the maker’s specifications.</li>
              <li>You decide. Nothing is ordered or charged until you say yes.</li>
            </ol>
          </div>
          <QuoteForm spec={spec} use={FORM_USE[pathname] || 'hotel'} />
        </div>
      </section>
    </main>
  );
}
