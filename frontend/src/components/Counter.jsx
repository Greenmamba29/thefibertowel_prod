import { JOBS, LAUNDRY, clamp, total } from '@/lib/range';

function Choice({ legend, name, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-2.5 font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, label]) => (
          <label key={v} className="cursor-pointer">
            <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} className="peer sr-only" />
            <span className="flex min-h-11 items-center rounded-full border border-ink/30 bg-white px-4 text-[15px] font-medium transition-colors hover:border-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cobalt">{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function Counter({ need, onChange, rows }) {
  const set = (change) => onChange({ ...need, ...change });
  const setCars = (n) => set({ cars: clamp(n || 0, 0, 500) });
  const most = Math.max(1, ...rows.map((r) => r.count));
  const all = total(rows);
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
      <div className="space-y-8">
        <div>
          <label htmlFor="cars" className="font-semibold">Cars a day</label>
          <div className="mt-2.5 flex items-center gap-2">
            <button type="button" aria-label="One car fewer" onClick={() => setCars(Math.max(1, need.cars - 1))} className="step">−</button>
            <input id="cars" type="number" inputMode="numeric" min="1" max="500" value={need.cars || ''} onChange={(e) => setCars(parseInt(e.target.value, 10))} className="field w-24 text-center text-xl font-semibold" />
            <button type="button" aria-label="One car more" onClick={() => setCars(need.cars + 1)} className="step">+</button>
          </div>
        </div>
        <Choice legend="Your usual job" name="job" options={JOBS.map((j) => [j.id, j.label])} value={need.job} onChange={(job) => set({ job })} />
        <Choice legend="You wash your towels" name="days" options={LAUNDRY.map((l) => [l.days, l.label])} value={need.days} onChange={(days) => set({ days })} />
      </div>

      <div>
        <p className="display text-4xl sm:text-5xl" aria-live="polite">{all ? `${all.toLocaleString('en-US')} towels` : 'Enter your cars a day'}</p>
        <ul className="mt-7 space-y-1.5">
          {rows.map(({ towel: t, packs, count }) => {
            const off = need.skip.includes(t.id);
            return (
              <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 sm:grid-cols-[9.5rem_minmax(0,1fr)_auto]">
                <p className={`leading-tight ${off ? 'text-soft' : ''}`}><span className="font-semibold">{t.label}</span><span className="block text-sm text-soft">{off ? 'Left out' : `${packs} ${t.lot[packs === 1 ? 0 : 1]}`}</span></p>
                <div className="col-span-2 row-start-2 h-11 overflow-hidden rounded-[10px] bg-ink/[.06] sm:col-span-1 sm:row-start-auto" aria-hidden={!count}>
                  <div className="flex h-full min-w-[3.75rem] items-center justify-end rounded-[10px] px-3.5 font-bold transition-[width] duration-500" style={{ width: count ? `${Math.max(12, (count / most) * 100)}%` : 0, minWidth: count ? undefined : 0, padding: count ? undefined : 0, background: t.field, color: t.on }}>{count > 0 && count.toLocaleString('en-US')}</div>
                </div>
                <button type="button" onClick={() => set({ skip: off ? need.skip.filter((x) => x !== t.id) : [...need.skip, t.id] })} aria-label={`${off ? 'Add back' : 'Leave out'} the ${t.name.toLowerCase()}s`} className="min-h-11 w-[4.75rem] text-right text-sm font-medium underline underline-offset-4 hover:no-underline">{off ? 'Add back' : 'Leave out'}</button>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 max-w-xl leading-relaxed text-soft">
          That covers the {need.days === 1 ? 'day' : `${need.days} days`} between washes, plus one day’s towels in the wash and one day’s spare. We count {Object.values(JOBS.find((j) => j.id === need.job).per).reduce((a, b) => a + b, 0)} towels a car for this job, then round up to full packs.
        </p>
        <a href="#quote" className="btn mt-7">Ask for a price</a>
      </div>
    </div>
  );
}
