import { Link } from 'react-router-dom';
import { ArrowRight, Droplets, Shield, Zap } from 'lucide-react';

export default function AutoDetailing() {
  return (
    <main className="pt-20 min-h-screen" data-testid="auto-detailing-page">
      <section className="relative min-h-[60vh] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img src="https://images.unsplash.com/photo-1761934657948-708146148588?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxODh8MHwxfHNlYXJjaHwyfHxhdXRvJTIwZGV0YWlsaW5nJTIwcG9saXNoaW5nJTIwY2FyJTIwc2hpbnl8ZW58MHx8fHwxNzcxMzgxNDA2fDA&ixlib=rb-4.1.0&q=85" alt="Auto detailing" className="w-full h-full object-cover opacity-25" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/80 to-transparent" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-32">
          <div className="max-w-2xl">
            <span className="font-mono text-xs text-primary uppercase tracking-wider mb-4 block">Auto Detailing</span>
            <h1 className="font-heading text-4xl md:text-6xl font-bold mb-6" data-testid="auto-hero-title">
              Professional Grade<br /><span className="text-primary">Detailing Supply</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
              Zero-scratch microfiber. Waffle-weave drying towels. Plush buffing cloths. 
              Engineered for professional detailing chains with 500+ wash cycle durability.
            </p>
            <Link to="/products?industry=auto_detailing" className="bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wide px-8 py-4 text-sm transition-colors inline-flex items-center gap-2" data-testid="auto-cta">
              View Detailing SKUs <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="font-heading text-3xl font-bold mb-12">Why Professionals Choose TheFiberTowel</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Shield, title: 'Zero-Scratch Guarantee', desc: 'Ultra-fine 80/20 polyester/polyamide split-weave. Paint-safe certified. No residue, no lint, no swirl marks.' },
              { icon: Droplets, title: '7x Water Absorption', desc: 'Waffle-weave construction absorbs 7x its weight in water. Dries vehicles faster, reduces water spotting.' },
              { icon: Zap, title: 'Predictable Reorder Pricing', desc: 'Lock in tier pricing at 100-25K+ units. 30/60/90 day subscription cycles. Never run out mid-job.' },
            ].map((f, i) => (
              <div key={i} className="bg-[#18181B] border border-border/40 p-8 hover:border-primary/30 transition-colors" data-testid={`auto-feature-${i}`}>
                <f.icon className="w-8 h-8 text-primary mb-4" strokeWidth={1.5} />
                <h3 className="font-heading text-lg font-bold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 px-6 bg-[#18181B]/30">
        <div className="max-w-7xl mx-auto">
          <h2 className="font-heading text-3xl font-bold mb-4">Recommended Detailing Kit</h2>
          <p className="text-muted-foreground mb-12">The professional's essential trio. Tier pricing applies to each SKU independently.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Link to="/products" className="bg-[#18181B] border border-border/40 hover:border-primary/40 p-6 transition-all group" data-testid="auto-product-waffle">
              <p className="font-mono text-xs text-primary mb-1">MF-WW-24x36</p>
              <h3 className="font-heading text-lg font-bold mb-2 group-hover:text-primary transition-colors">Waffle Weave Drying Towel</h3>
              <p className="text-sm text-muted-foreground">380 GSM. 24x36". Maximum absorption. From $1.65/unit at 25K+.</p>
            </Link>
            <Link to="/products" className="bg-[#18181B] border border-border/40 hover:border-primary/40 p-6 transition-all group" data-testid="auto-product-plush">
              <p className="font-mono text-xs text-primary mb-1">MF-400-16x24</p>
              <h3 className="font-heading text-lg font-bold mb-2 group-hover:text-primary transition-colors">Ultra Plush Buffing Towel</h3>
              <p className="text-sm text-muted-foreground">400 GSM dual-sided. 16x24". From $1.05/unit at 25K+.</p>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
