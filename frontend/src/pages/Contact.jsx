import { useState } from 'react';
import { contactApi } from '@/lib/api';
import { Building2, ArrowRight, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', company: '', industry: 'hotel', message: '', volume_estimate: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await contactApi.submit(form);
      setSubmitted(true);
      toast.success('Enterprise inquiry submitted');
    } catch {
      toast.error('Failed to submit. Try again.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <main className="pt-20 min-h-screen flex items-center justify-center px-6" data-testid="contact-success">
        <div className="text-center max-w-md">
          <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
          <h1 className="font-heading text-3xl font-bold mb-3">Inquiry Received</h1>
          <p className="text-muted-foreground">Our enterprise team will contact you within 24 hours to discuss custom pricing and contract terms.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="pt-20 min-h-screen" data-testid="contact-page">
      <div className="max-w-5xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* Left info */}
          <div>
            <span className="font-mono text-xs text-primary uppercase tracking-wider mb-4 block">Enterprise</span>
            <h1 className="font-heading text-4xl md:text-5xl font-bold mb-6" data-testid="contact-title">
              Custom Pricing &<br /><span className="text-primary">Contract Terms</span>
            </h1>
            <p className="text-muted-foreground mb-8 leading-relaxed">
              For volume above 10,000 units/quarter, we offer enterprise contracts with custom pricing, 
              Net-30 payment terms, dedicated account management, and locked-in pricing for 12-month commitments.
            </p>
            <div className="space-y-4">
              {[
                'Custom price lists — margin compression for volume',
                'Net-30 invoicing with ACH/wire',
                'Dedicated account manager',
                'Annual volume targets with locked pricing',
                'Priority fulfillment & custom branding',
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-primary mt-2 flex-shrink-0" />
                  <p className="text-sm text-muted-foreground">{item}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Form */}
          <div className="bg-[#18181B] border border-border/40 p-8">
            <h2 className="font-heading text-xl font-bold mb-6">Enterprise Inquiry</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="font-mono text-xs text-muted-foreground block mb-1.5">Full Name</label>
                <input type="text" required value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                  className="w-full bg-[#09090B] border border-border/40 px-4 py-3 text-sm font-mono text-foreground focus:border-primary/50 focus:outline-none" data-testid="contact-name" />
              </div>
              <div>
                <label className="font-mono text-xs text-muted-foreground block mb-1.5">Business Email</label>
                <input type="email" required value={form.email} onChange={e => setForm({...form, email: e.target.value})}
                  className="w-full bg-[#09090B] border border-border/40 px-4 py-3 text-sm font-mono text-foreground focus:border-primary/50 focus:outline-none" data-testid="contact-email" />
              </div>
              <div>
                <label className="font-mono text-xs text-muted-foreground block mb-1.5">Company</label>
                <input type="text" required value={form.company} onChange={e => setForm({...form, company: e.target.value})}
                  className="w-full bg-[#09090B] border border-border/40 px-4 py-3 text-sm font-mono text-foreground focus:border-primary/50 focus:outline-none" data-testid="contact-company" />
              </div>
              <div>
                <label className="font-mono text-xs text-muted-foreground block mb-1.5">Industry</label>
                <select value={form.industry} onChange={e => setForm({...form, industry: e.target.value})}
                  className="w-full bg-[#09090B] border border-border/40 px-4 py-3 text-sm font-mono text-foreground focus:border-primary/50 focus:outline-none appearance-none cursor-pointer" data-testid="contact-industry">
                  <option value="hotel">Hotels & Hospitality</option>
                  <option value="auto_detailing">Auto Detailing</option>
                  <option value="university">Universities & Facilities</option>
                  <option value="property_management">Property Management</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="font-mono text-xs text-muted-foreground block mb-1.5">Est. Quarterly Volume</label>
                <select value={form.volume_estimate} onChange={e => setForm({...form, volume_estimate: e.target.value})}
                  className="w-full bg-[#09090B] border border-border/40 px-4 py-3 text-sm font-mono text-foreground focus:border-primary/50 focus:outline-none appearance-none cursor-pointer" data-testid="contact-volume">
                  <option value="">Select range</option>
                  <option value="5k-10k">5,000 - 10,000 units</option>
                  <option value="10k-25k">10,000 - 25,000 units</option>
                  <option value="25k-100k">25,000 - 100,000 units</option>
                  <option value="100k+">100,000+ units</option>
                </select>
              </div>
              <div>
                <label className="font-mono text-xs text-muted-foreground block mb-1.5">Message</label>
                <textarea rows={4} value={form.message} onChange={e => setForm({...form, message: e.target.value})}
                  className="w-full bg-[#09090B] border border-border/40 px-4 py-3 text-sm font-mono text-foreground focus:border-primary/50 focus:outline-none resize-none" data-testid="contact-message" />
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-bold uppercase tracking-wide px-6 py-4 transition-colors text-sm flex items-center justify-center gap-2" data-testid="contact-submit">
                {loading ? 'Submitting...' : 'Submit Enterprise Inquiry'} <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
