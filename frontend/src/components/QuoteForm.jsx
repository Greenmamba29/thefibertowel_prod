import { useRef, useState } from 'react';
import { sendQuote } from '@/lib/quote';
import { describe, total } from '@/lib/range';

const USE_OPTIONS = ['Mobile detailing', 'Detail shop', 'Car wash', 'Dealership or fleet', 'My own cars', 'Something else'];

export default function QuoteForm({ rows }) {
  const [state, setState] = useState('idle');
  const status = useRef(null);
  const line = describe(rows);
  const quantity = total(rows);
  const ready = quantity > 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!ready || state === 'sending') return;
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setState('sending');
    try {
      await sendQuote({ name: f.name.trim(), email: f.email.trim(), company: f.company.trim(), use: f.use, notes: [f.samples && 'Wants samples first.', f.notes.trim()].filter(Boolean).join(' '), spec: line, quantity });
      setState('sent');
    } catch (error) {
      console.error('Quote request failed', error);
      setState('failed');
    }
    requestAnimationFrame(() => status.current?.focus());
  };

  if (state === 'sent') {
    return (
      <div ref={status} tabIndex={-1} role="status" className="rounded-xl bg-white p-8 text-ink outline-none">
        <h3 className="text-2xl font-bold">Your request is in</h3>
        <p className="mt-3 text-soft">We’ll reply by email with a price for {line.replace(/, ([^,]*)$/, ' and $1')}.</p>
        <button type="button" onClick={() => setState('idle')} className="btn-line mt-6">Send another</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-xl bg-white p-6 text-ink sm:p-8">
      <p className="text-sm font-semibold">Your list</p>
      <p className="mt-1 text-lg leading-snug">{ready ? line : 'Enter your cars a day above.'}</p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <label className="label">Name<input name="name" required autoComplete="name" className="field" /></label>
        <label className="label">Email<input name="email" type="email" required autoComplete="email" className="field" /></label>
        <label className="label">Business (optional)<input name="company" autoComplete="organization" className="field" /></label>
        <label className="label">You run
          <select name="use" className="field">{USE_OPTIONS.map((o) => <option key={o}>{o}</option>)}</select>
        </label>
        <label className="label sm:col-span-2">Anything else (optional)
          <textarea name="notes" rows={3} placeholder="Other sizes, your logo, or a date you need them by" className="field py-3" />
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold sm:col-span-2"><input type="checkbox" name="samples" value="yes" className="h-5 w-5 accent-cobalt" />I’d like samples first</label>
      </div>
      {state === 'failed' && <p ref={status} tabIndex={-1} role="alert" className="mt-5 rounded-lg bg-[#fbe9e7] p-3 text-sm text-[#8f1f16] outline-none">Your request didn’t send. Check your connection and try again. What you typed is still here.</p>}
      <button type="submit" disabled={!ready || state === 'sending'} className="btn mt-6 w-full sm:w-auto">{state === 'sending' ? 'Sending' : 'Ask for a price'}</button>
    </form>
  );
}
