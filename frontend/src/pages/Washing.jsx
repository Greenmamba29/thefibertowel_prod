import { Link } from 'react-router-dom';

const STEPS = [
  ['Wash new towels before you use them', 'The first wash rinses out loose fiber and spare dye. Keep dark and light colors apart.'],
  ['Sort by job', 'Wheel towels never share a load with paint or glass towels. The five colors make that quick.'],
  ['Keep cotton out', 'Cotton sheds, and microfiber holds on to what it sheds.'],
  ['Use a plain liquid detergent', 'Leave out fabric softener and bleach. Softener coats the fibers, and the towel stops picking up water.'],
  ['Wash warm if the care label allows it, and rinse twice', 'Leftover soap streaks on glass.'],
  ['Air dry, or tumble dry on low', 'High heat damages the fibers. Skip dryer sheets for the same reason as softener.'],
];

export default function Washing() {
  return (
    <main>
      <div className="wrap max-w-5xl py-14 lg:py-24">
        <h1 className="display max-w-3xl text-[2.5rem] sm:text-6xl">How to wash microfiber towels</h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-soft">Most lint and streaks start in the laundry. This is the routine detailers and towel makers agree on.</p>
        <ol className="mt-12 grid gap-x-16 gap-y-10 md:grid-cols-2">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-5">
              <span aria-hidden="true" className="display w-8 shrink-0 text-4xl text-cobalt">{i + 1}</span>
              <div><h2 className="text-xl font-bold leading-snug">{title}</h2><p className="mt-2 leading-relaxed text-soft">{text}</p></div>
            </li>
          ))}
        </ol>
        <div className="mt-14 max-w-xl rounded-xl bg-mist p-6 sm:p-8">
          <h2 className="text-2xl font-bold">When a towel is finished</h2>
          <p className="mt-2 text-lg leading-relaxed">If it pushes water around instead of soaking it up, or you drop it on the ground, move it down to wheels and door jambs. It never goes back to paint.</p>
        </div>
        <Link to="/#count" className="btn mt-10">Work out how many you need</Link>
      </div>
    </main>
  );
}
