import { useState } from 'react';
import { Link } from 'react-router-dom';
import CarPicker from '@/components/CarPicker';
import Counter from '@/components/Counter';
import QuoteForm from '@/components/QuoteForm';
import { TOWELS, plan } from '@/lib/range';

// What detailers complain about in reviews and forums, and the question it turns into for a maker.
const FAULTS = [
  ['Lint left on black trim and glass', 'Loose fiber from cutting, or a shaggy towel on the wrong surface.', 'How is loose fiber removed, and how much comes off in the first three washes?'],
  ['Scratches from the towel itself', 'A stiff sewn edge or a tag dragged over clear coat.', 'Is the edge cut without stitching, and is there any tag at all?'],
  ['Color that bleeds in the wash', 'Extra dye that was never rinsed out.', 'What color comes out in a warm first wash?'],
  ['Loops that snag', 'Twisted loops catch on badges and sharp trim.', 'How tightly is each loop twisted, and does one pull run?'],
];

export default function Home() {
  const [need, setNeed] = useState({ cars: 4, job: 'detail', days: 1, skip: [] });
  const rows = plan(need);

  return (
    <main>
      <CarPicker />

      <section id="towels" className="scroll-mt-16">
        <h2 className="sr-only">The five towels</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-6">
          {TOWELS.map((t, i) => (
            <article key={t.id} className={`flex flex-col ${i < 2 ? 'lg:col-span-3' : 'lg:col-span-2'} ${i === 4 ? 'sm:col-span-2 lg:col-span-2' : ''}`} style={{ background: t.field, color: t.on }}>
              <img src={`${process.env.PUBLIC_URL}/towels/${t.id}.webp`} width="1400" height="1050" loading="lazy" alt={`Folded ${t.color.toLowerCase()} towel with ${t.weave}`} className={`w-full object-cover ${i < 2 ? 'aspect-[4/3] lg:aspect-[16/10]' : 'aspect-[4/3]'} ${i === 4 ? 'sm:aspect-[2/1] lg:aspect-[4/3]' : ''}`} />
              <div className={`flex-1 px-5 py-8 sm:px-8 ${i < 2 ? 'lg:px-12 lg:py-10' : ''}`}>
                <h3 className={`display ${i < 2 ? 'text-3xl sm:text-4xl' : 'text-3xl'}`}>{t.name}</h3>
                <p className="mt-3 max-w-md text-lg leading-relaxed">{t.use}</p>
                <dl className="mt-5 grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-1.5">
                  {[['Size', t.size], ['Weight', `${t.gsm.toLocaleString('en-US')} gsm`], ['Weave', t.weave[0].toUpperCase() + t.weave.slice(1)], ['Blend', `${t.blend} polyester and nylon`], ['Edge', t.edge]].map(([k, v]) => (
                    <div key={k} className="contents"><dt className="font-semibold">{k}</dt><dd>{v}</dd></div>
                  ))}
                </dl>
              </div>
            </article>
          ))}
        </div>
        <p className="wrap py-6 text-soft">These are the specifications we ask makers for, shown as 3D illustrations. Your quote lists the exact figures from the maker.</p>
      </section>

      <section id="count" className="scroll-mt-16 bg-mist">
        <div className="wrap py-16 lg:py-24">
          <h2 className="display max-w-3xl text-4xl sm:text-6xl">How many do you need?</h2>
          <div className="mt-12"><Counter need={need} onChange={setNeed} rows={rows} /></div>
        </div>
      </section>

      <section id="faults" className="bg-white">
        <div className="wrap py-16 lg:py-24">
          <h2 className="display max-w-3xl text-4xl sm:text-6xl">What we ask before we quote</h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-soft">These four complaints come up again and again in detailers’ reviews and forums. We put each one to the maker, and their answers come with your price.</p>
          <dl className="mt-12 grid gap-x-16 gap-y-10 md:grid-cols-2">
            {FAULTS.map(([fault, cause, ask]) => (
              <div key={fault}>
                <dt className="text-2xl font-bold leading-snug">{fault}</dt>
                <dd className="mt-2 max-w-md leading-relaxed text-soft">{cause}</dd>
                <dd className="mt-3 max-w-md text-lg leading-relaxed">“{ask}”</dd>
              </div>
            ))}
          </dl>
          <p className="mt-12 max-w-xl text-lg leading-relaxed">Washing causes some of this too. <Link to="/washing" className="font-semibold underline underline-offset-4 hover:no-underline">See how to wash microfiber</Link></p>
        </div>
      </section>

      <section id="quote" className="scroll-mt-16 bg-cobalt text-white">
        <div className="wrap grid gap-10 py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16 lg:py-24">
          <div>
            <h2 className="display text-4xl sm:text-6xl">Get a price</h2>
            <ol className="mt-8 max-w-md space-y-6 text-lg leading-relaxed text-white/90">
              <li>Send us your list. Ask for samples first if you want to test for lint.</li>
              <li>We reply by email with a price, a delivery time and the maker’s specifications.</li>
              <li>You decide. Nothing is ordered or charged until you say yes.</li>
            </ol>
          </div>
          <QuoteForm rows={rows} />
        </div>
      </section>
    </main>
  );
}
