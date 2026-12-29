import { contactApi, hasBackend } from '@/lib/api';

// With the shop server connected, requests land in its database.
// Without it, Netlify collects them through the hidden "quote" form in public/index.html.
export async function sendQuote({ name, email, company, use, notes, spec, quantity }) {
  if (hasBackend) {
    await contactApi.submit({ name, email, company: company || name, industry: 'auto_detailing', message: [use, spec, notes].filter(Boolean).join('\n\n'), volume_estimate: String(quantity) });
    return;
  }
  const res = await fetch('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ 'form-name': 'quote', name, email, company, use, spec, notes }).toString(),
  });
  if (!res.ok) throw new Error(`Quote form answered ${res.status}`);
}
