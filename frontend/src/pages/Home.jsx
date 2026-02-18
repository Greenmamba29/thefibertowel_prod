import { Link } from 'react-router-dom';
import { ArrowRight, Truck, Shield, Repeat, Building2, Car, GraduationCap, TrendingDown, Zap, Clock } from 'lucide-react';

const INDUSTRIES = [
  { title: 'Hotels & Hospitality', desc: 'Guest-grade towels with 200+ wash cycle durability. Net-30 available.', icon: Building2, link: '/hotels', tag: '22% of hospitality switching to bamboo' },
  { title: 'Auto Detailing', desc: 'Waffle-weave & plush microfiber. Zero-scratch guarantee. Professional grade.', icon: Car, link: '/auto-detailing', tag: 'Scratch-safe certified' },
  { title: 'Universities & Facilities', desc: 'Quick-dry gym towels, facility cleaning cloths. Volume pricing from 200+.', icon: GraduationCap, link: '/universities', tag: '600+ wash cycles' },
];

const STATS = [
  { value: '$0.68', label: 'Per unit at 25K+', sub: '16x16 300 GSM Microfiber' },
  { value: '61%', label: 'Avg margin at 100 units', sub: 'Server-side calculated' },
  { value: '500+', label: 'Wash cycle guarantee', sub: 'All microfiber SKUs' },
  { value: '14 day', label: 'Standard lead time', sub: 'Dock to door' },
];

const TIERS_PREVIEW = [
  { qty: '100+', price: '$1.10', savings: '—' },
  { qty: '500+', price: '$0.95', savings: '14%' },
  { qty: '1,000+', price: '$0.85', savings: '23%' },
  { qty: '5,000+', price: '$0.75', savings: '32%' },
  { qty: '25,000+', price: '$0.68', savings: '38%' },
];

export default function Home() {
  return (
    <main className="grain-overlay" data-testid="home-page">
      {/* Hero */}
      <section className="relative min-h-[90vh] flex items-center overflow-hidden" data-testid="hero-section">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1740914994657-f1cdffdc418e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzZ8MHwxfHNlYXJjaHwxfHxpbmR1c3RyaWFsJTIwd2FyZWhvdXNlJTIwbG9naXN0aWNzJTIwc2hlbHZlc3xlbnwwfHx8fDE3NzEzODE0MDJ8MA&ixlib=rb-4.1.0&q=85"
            alt="Industrial warehouse logistics"
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/80 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#09090B] to-transparent" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-32">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 px-4 py-1.5 mb-8 animate-fade-in">
              <Zap className="w-3.5 h-3.5 text-primary" />
              <span className="font-mono text-xs text-primary uppercase tracking-wider">Supply Infrastructure Platform</span>
            </div>
            <h1 className="font-heading text-5xl md:text-7xl font-extrabold leading-[0.95] mb-6 animate-fade-in stagger-1" data-testid="hero-title">
              Commercial Microfiber<br />
              <span className="text-primary">Supply System</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-xl mb-10 leading-relaxed animate-fade-in stagger-2">
              Predictable pricing. Tier discounts from 100 to 25,000+ units. 
              One-click reorders. Enterprise contract support. Not a store — infrastructure.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 animate-fade-in stagger-3">
              <Link to="/products" className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wide px-8 py-4 transition-colors text-sm" data-testid="hero-cta-products">
                View Catalog <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/contact" className="inline-flex items-center justify-center gap-2 border border-border hover:border-primary/50 text-foreground font-mono text-sm px-8 py-4 transition-colors" data-testid="hero-cta-enterprise">
                Enterprise Inquiry
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="border-y border-border/40 bg-[#18181B]/50" data-testid="stats-section">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {STATS.map((stat, i) => (
              <div key={i} className="text-center md:text-left">
                <p className="font-mono text-2xl md:text-3xl font-bold text-primary">{stat.value}</p>
                <p className="text-sm text-foreground mt-1">{stat.label}</p>
                <p className="font-mono text-xs text-muted-foreground mt-0.5">{stat.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Industry Segments */}
      <section className="py-24 px-6" data-testid="industries-section">
        <div className="max-w-7xl mx-auto">
          <div className="mb-16">
            <h2 className="font-heading text-3xl md:text-5xl font-bold mb-4">Built For Your Industry</h2>
            <p className="text-muted-foreground max-w-lg">Segment-specific SKUs, pricing tiers, and reorder frequencies tuned to operational requirements.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {INDUSTRIES.map((ind, i) => (
              <Link
                to={ind.link}
                key={i}
                className="group relative bg-[#18181B] border border-border/40 hover:border-primary/50 p-8 transition-all duration-300 overflow-hidden"
                data-testid={`industry-card-${i}`}
              >
                <div className="absolute top-0 left-0 w-full h-0.5 bg-primary scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
                <ind.icon className="w-8 h-8 text-primary mb-6" strokeWidth={1.5} />
                <h3 className="font-heading text-xl font-bold mb-3">{ind.title}</h3>
                <p className="text-sm text-muted-foreground mb-6 leading-relaxed">{ind.desc}</p>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-primary/80">{ind.tag}</span>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all duration-200" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Tier Pricing Preview */}
      <section className="py-24 px-6 bg-[#18181B]/30" data-testid="pricing-preview-section">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="font-heading text-3xl md:text-5xl font-bold mb-4">Tier Pricing Engine</h2>
              <p className="text-muted-foreground mb-8 leading-relaxed">
                Server-side calculated. No price manipulation. Volume breaks at 100, 500, 1K, 5K, and 25K+ units.
                Enterprise contracts allow custom margin compression for volume dominance.
              </p>
              <div className="space-y-4 mb-8">
                <div className="flex items-start gap-3">
                  <TrendingDown className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Predictable Cost Structure</p>
                    <p className="text-xs text-muted-foreground">Lock in pricing across reorder cycles. No hidden fees.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Repeat className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Subscription Reorders</p>
                    <p className="text-xs text-muted-foreground">30, 60, or 90-day automatic reorder cycles.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Enterprise Contracts</p>
                    <p className="text-xs text-muted-foreground">Custom pricing, Net-30, dedicated account management.</p>
                  </div>
                </div>
              </div>
              <Link to="/products" className="inline-flex items-center gap-2 text-primary hover:text-primary/80 font-mono text-sm transition-colors" data-testid="view-all-pricing-link">
                View all product pricing <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="bg-[#18181B] border border-border/40 overflow-hidden">
              <div className="px-6 py-4 border-b border-border/40">
                <h3 className="font-heading text-sm uppercase tracking-wider">Example: MF-300-16x16</h3>
                <p className="font-mono text-xs text-muted-foreground">16x16 300 GSM Premium Microfiber — Landed: $0.42</p>
              </div>
              <table className="w-full" data-testid="pricing-table-preview">
                <thead>
                  <tr className="border-b border-border/40">
                    <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Quantity</th>
                    <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Unit Price</th>
                    <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Savings</th>
                  </tr>
                </thead>
                <tbody>
                  {TIERS_PREVIEW.map((tier, i) => (
                    <tr key={i} className="border-b border-border/10 hover:bg-primary/5 transition-colors">
                      <td className="font-mono text-sm px-6 py-3.5">{tier.qty}</td>
                      <td className="font-mono text-sm px-6 py-3.5 text-primary font-bold">{tier.price}</td>
                      <td className="font-mono text-sm px-6 py-3.5 text-muted-foreground">{tier.savings}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Value Props */}
      <section className="py-24 px-6" data-testid="value-props-section">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Truck, title: 'Dock to Door in 14 Days', desc: 'Standard lead time for all microfiber SKUs. Express available for enterprise accounts.' },
              { icon: Shield, title: '500+ Wash Cycle Guarantee', desc: 'All microfiber products guaranteed for 500+ industrial wash cycles. Cost-per-use optimized.' },
              { icon: Clock, title: 'One-Click Reorder', desc: 'Save order templates. Set subscription frequencies. Never run out of supply.' },
            ].map((prop, i) => (
              <div key={i} className="bg-[#18181B] border border-border/40 p-8 group hover:border-primary/30 transition-colors duration-300" data-testid={`value-prop-${i}`}>
                <prop.icon className="w-6 h-6 text-primary mb-4" strokeWidth={1.5} />
                <h3 className="font-heading text-lg font-bold mb-2">{prop.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{prop.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 bg-[#18181B]/30" data-testid="cta-section">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-heading text-3xl md:text-5xl font-bold mb-6">Ready to Systematize Your Supply?</h2>
          <p className="text-muted-foreground mb-10 max-w-lg mx-auto">
            Join procurement managers from leading hotels, detailing chains, and universities who've moved from ad-hoc purchasing to infrastructure.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/auth" className="bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wide px-10 py-4 text-sm transition-colors" data-testid="cta-create-account">
              Create B2B Account
            </Link>
            <Link to="/contact" className="border border-border hover:border-primary/50 text-foreground font-mono text-sm px-10 py-4 transition-colors" data-testid="cta-enterprise">
              Request Enterprise Demo
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
