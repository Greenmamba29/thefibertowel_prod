import { Link } from 'react-router-dom';
import { ArrowRight, Shield, Repeat, TrendingDown, Sparkles, CheckCircle, RefreshCw, Building2 } from 'lucide-react';
import { useState } from 'react';

const TIERS = [
  { level: 1, label: 'Tier 1', min: 100 },
  { level: 2, label: 'Tier 2', min: 500 },
  { level: 3, label: 'Tier 3', min: 1000 },
  { level: 4, label: 'Tier 4', min: 5000 },
  { level: 5, label: 'Tier 5', min: 10000 },
  { level: 6, label: 'Tier 6', min: 25000 },
];

const ENTERPRISE_PERKS = [
  'Custom logo embroidery & private label',
  'Net-30 payment terms',
  'Dedicated account manager',
  'OEKO-TEX cert documentation',
  'Subscription auto-reorder (5% off)',
  'Multi-property consolidated invoicing',
  'GSM spec sheets for every SKU',
  '200+ industrial wash cycle guarantee',
];

const HOTEL_SKUS = [
  { sku: 'BB-600-30x60', name: 'Bamboo Bath Towel 600 GSM', desc: '70/30 bamboo-cotton blend. OEKO-TEX certified. Natural antimicrobial. From $4.60/unit at 10K+.', icon: Sparkles, tag: 'BEST SELLER' },
  { sku: 'EC-800-34x72', name: 'Egyptian Cotton Bath Sheet', desc: '800 GSM luxury weight. 5-star guest experience. 300+ wash cycles. From $7.95/unit at 5K+.', icon: Shield, tag: 'SIGNATURE' },
  { sku: 'TC-500-16x28', name: 'Turkish Cotton Hand Towel', desc: 'Ring-spun. Perfect absorbency-to-dry balance. Hospitality standard. From $2.20/unit at 10K+.', icon: TrendingDown, tag: 'HIGH VOLUME' },
  { sku: 'BB-350-13x13', name: 'Bamboo Face Cloth', desc: 'Welcome kit essential. OEKO-TEX Class 1. Ultra-soft. From $0.85/unit at 25K+.', icon: Repeat, tag: 'WELCOME KIT' },
  { sku: 'MF-300-27x54', name: 'Microfiber Bath Towel 300 GSM', desc: 'High-traffic gym/pool use. Fast-dry. Industrial laundry rated. From $1.60/unit at 20+.', icon: RefreshCw, tag: 'FAST DRY' },
];

export default function Hotels() {
  const [activeTier, setActiveTier] = useState(3);
  const [subscriptionMode, setSubscriptionMode] = useState(false);

  return (
    <main className="pt-20 min-h-screen" data-testid="hotels-page">
      <section className="relative min-h-[65vh] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img src="https://images.unsplash.com/photo-1759264244764-2cb80f1a67bd?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjV8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjBob3RlbCUyMHJvb20lMjBpbnRlcmlvciUyMGNsZWFufGVufDB8fHx8MTc3MTM4MTQwNHww&ixlib=rb-4.1.0&q=85" alt="Luxury hotel room interior" className="w-full h-full object-cover opacity-20" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/85 to-transparent" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-32">
          <div className="max-w-2xl">
            <span className="font-mono text-xs text-primary uppercase tracking-widest mb-4 block">Hotels & Hospitality — Enterprise B2B</span>
            <h1 className="font-heading text-4xl md:text-6xl font-bold mb-6" data-testid="hotels-hero-title">Guest-Grade Supply<br /><span className="text-primary">Infrastructure</span></h1>
            <p className="text-lg text-muted-foreground mb-8 leading-relaxed max-w-xl">200+ industrial wash cycles. Bamboo, Egyptian cotton, microfiber. OEKO-TEX certified. Custom logo embroidery. Net-30 for enterprise. Subscription replenishment at 5% off.</p>
            <div className="flex flex-wrap gap-4">
              <Link to="/pricing" className="bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wide px-8 py-4 text-sm transition-colors flex items-center gap-2" data-testid="hotels-pricing-cta">View Tier 1-6 Pricing <ArrowRight className="w-4 h-4" /></Link>
              <Link to="/contact" className="border border-border hover:border-primary/50 text-foreground font-mono text-sm px-8 py-4 transition-colors" data-testid="hotels-inquiry-cta">Enterprise Inquiry</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-border/40 bg-[#18181B]/50 py-8 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {[{ val: '$17B', label: 'Global towel market 2024' },{ val: '15-20%', label: 'Annual hotel towel loss rate' },{ val: '$3.2B', label: 'Hospitality textiles by 2028' },{ val: '200+', label: 'Industrial wash cycles guaranteed' }].map((s,i) => (
            <div key={i}><p className="font-mono text-2xl font-bold text-primary">{s.val}</p><p className="text-xs text-muted-foreground mt-1">{s.label}</p></div>
          ))}
        </div>
      </section>

      <section className="py-12 px-6 bg-[#09090B] border-b border-border/20">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6">
            <div><span className="font-mono text-xs text-primary uppercase tracking-widest mb-1 block">Procurement Volume</span><h2 className="font-heading text-2xl font-bold">Select Your Tier</h2></div>
            <button onClick={() => setSubscriptionMode(s => !s)} data-testid="hotels-subscription-toggle" className={`flex items-center gap-2 px-5 py-3 border font-mono text-xs uppercase tracking-wider transition-all ${subscriptionMode ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10' : 'border-border/40 text-muted-foreground hover:border-border'}`}>
              <RefreshCw className="w-3.5 h-3.5" />{subscriptionMode ? 'Subscription -5% ON' : 'Enable Subscription Discount'}
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {TIERS.map(tier => (
              <button key={tier.level} onClick={() => setActiveTier(tier.level)} data-testid={`hotels-tier-${tier.level}`} className={`flex-shrink-0 flex flex-col items-center px-5 py-3 border font-mono text-xs transition-all min-w-[90px] ${activeTier === tier.level ? 'border-primary bg-primary/10 text-primary' : 'border-border/20 text-muted-foreground hover:border-border/40'}`}>
                <span className="text-[10px] uppercase tracking-wider">{tier.label}</span>
                <span className="font-bold text-sm">{tier.min >= 1000 ? `${tier.min/1000}K` : tier.min}+</span>
                <span className="text-[9px] mt-0.5 opacity-60">units</span>
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
            {activeTier >= 4 && <span className="flex items-center gap-1.5 font-mono text-[11px] text-primary"><CheckCircle className="w-3 h-3" /> Net-30 terms unlocked</span>}
            {activeTier >= 3 && <span className="flex items-center gap-1.5 font-mono text-[11px] text-primary"><CheckCircle className="w-3 h-3" /> Dedicated account manager</span>}
            {activeTier >= 2 && <span className="flex items-center gap-1.5 font-mono text-[11px] text-primary"><CheckCircle className="w-3 h-3" /> Custom logo embroidery available</span>}
            {subscriptionMode && <span className="flex items-center gap-1.5 font-mono text-[11px] text-emerald-400"><RefreshCw className="w-3 h-3" /> 5% subscription discount applied</span>}
          </div>
        </div>
      </section>

      <section className="py-16 px-6">
        <div className="max-w-7xl mx-auto">
          <span className="font-mono text-xs text-primary uppercase tracking-widest mb-2 block">Hotel-Optimized SKUs</span>
          <h2 className="font-heading text-3xl font-bold mb-3">Curated for Operational Excellence</h2>
          <p className="text-muted-foreground mb-10 max-w-lg">Fast-drying, stackable, color-coded, industrial laundry compatible. Every SKU engineered for hospitality PAR requirements.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {HOTEL_SKUS.map((p,i) => (
              <Link to="/products" key={i} className="bg-[#18181B] border border-border/40 hover:border-primary/40 p-6 flex gap-4 transition-all group" data-testid={`hotel-product-${i}`}>
                <p.icon className="w-6 h-6 text-primary flex-shrink-0 mt-1" strokeWidth={1.5} />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1"><p className="font-mono text-xs text-primary">{p.sku}</p><span className="font-mono text-[9px] bg-primary/10 text-primary px-2 py-0.5 uppercase tracking-wider">{p.tag}</span></div>
                  <h3 className="font-heading text-lg font-bold mb-2 group-hover:text-primary transition-colors">{p.name}</h3>
                  <p className="text-sm text-muted-foreground">{p.desc}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0 mt-1" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 px-6 bg-[#18181B]/40 border-t border-border/40">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <span className="font-mono text-xs text-primary uppercase tracking-widest mb-3 block">Enterprise Track</span>
              <h2 className="font-heading text-3xl font-bold mb-4">Everything procurement needs. Nothing it doesn't.</h2>
              <p className="text-muted-foreground mb-8">From spec sheets to Net-30 terms and multi-property invoicing — we speak the language of hospitality operations.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ENTERPRISE_PERKS.map((perk,i) => (<span key={i} className="flex items-center gap-2 font-mono text-xs text-muted-foreground"><CheckCircle className="w-3.5 h-3.5 text-primary flex-shrink-0" /> {perk}</span>))}
              </div>
            </div>
            <div className="bg-[#09090B] border border-border/40 p-8">
              <Building2 className="w-8 h-8 text-primary mb-4" strokeWidth={1.5} />
              <h3 className="font-heading text-xl font-bold mb-2">Close this week.</h3>
              <p className="text-muted-foreground text-sm mb-6">Lock in your rate for 90 days. Supplier capacity allocated now for Q2 hotel season. Enterprise accounts onboarding this week get priority fulfillment.</p>
              <div className="space-y-3">
                <Link to="/contact" className="w-full bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wide px-6 py-4 text-xs transition-colors flex items-center justify-center gap-2" data-testid="hotels-enterprise-cta">Start Enterprise Inquiry <ArrowRight className="w-3.5 h-3.5" /></Link>
                <Link to="/pricing" className="w-full border border-border hover:border-primary/50 text-foreground font-mono text-xs px-6 py-4 transition-colors flex items-center justify-center gap-2">View Full Tier Pricing</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 px-6 border-t border-border/20">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <span className="font-mono text-xs text-primary uppercase tracking-widest mb-1 block">Never Run Low Again</span>
            <h3 className="font-heading text-2xl font-bold">Subscription Replenishment</h3>
            <p className="text-muted-foreground text-sm mt-1 max-w-md">Monthly or quarterly auto-reorder. 5% off every cycle. Consistent PAR levels across all properties without manual ordering.</p>
          </div>
          <Link to="/subscription" className="flex-shrink-0 border border-primary text-primary hover:bg-primary/10 font-mono text-xs uppercase tracking-wider px-8 py-4 transition-colors flex items-center gap-2" data-testid="hotels-subscription-cta">
            <RefreshCw className="w-3.5 h-3.5" /> Set Up Subscription
          </Link>
        </div>
      </section>
    </main>
  );
}
