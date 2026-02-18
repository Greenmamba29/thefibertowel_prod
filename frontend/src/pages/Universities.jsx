import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Repeat, Shield } from 'lucide-react';

export default function Universities() {
  return (
    <main className="pt-20 min-h-screen" data-testid="universities-page">
      <section className="relative min-h-[60vh] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&q=80" alt="University campus" className="w-full h-full object-cover opacity-25" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/80 to-transparent" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-32">
          <div className="max-w-2xl">
            <span className="font-mono text-xs text-primary uppercase tracking-wider mb-4 block">Universities & Facilities</span>
            <h1 className="font-heading text-4xl md:text-6xl font-bold mb-6" data-testid="uni-hero-title">
              Campus Facility<br /><span className="text-primary">Supply System</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
              Quick-dry gym towels for fitness centers. Cleaning cloths for dormitories. Facility maintenance microfiber. 
              600+ wash cycle durability at volume pricing from 200+ units.
            </p>
            <Link to="/products?industry=university" className="bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wide px-8 py-4 text-sm transition-colors inline-flex items-center gap-2" data-testid="uni-cta">
              View University SKUs <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="font-heading text-3xl font-bold mb-12">Built for Campus Operations</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Clock, title: '30-Min Dry Time', desc: 'Suede microfiber gym towels dry in 30 minutes. Perfect for high-turnover fitness center environments.' },
              { icon: Repeat, title: 'Auto-Reorder Cycles', desc: 'Set 30/60/90 day subscription reorders. Facility managers never need to remember to restock.' },
              { icon: Shield, title: '600+ Wash Cycles', desc: 'Industrial laundering tested. Color-coded options for cleaning zones. Cost-per-use optimized.' },
            ].map((f, i) => (
              <div key={i} className="bg-[#18181B] border border-border/40 p-8 hover:border-primary/30 transition-colors" data-testid={`uni-feature-${i}`}>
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
          <h2 className="font-heading text-3xl font-bold mb-4">University Best Sellers</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
            <Link to="/products" className="bg-[#18181B] border border-border/40 hover:border-primary/40 p-6 group transition-all" data-testid="uni-product-gym">
              <p className="font-mono text-xs text-primary mb-1">MF-QD-16x28</p>
              <h3 className="font-heading text-lg font-bold mb-2 group-hover:text-primary transition-colors">Quick-Dry Gym Towel</h3>
              <p className="text-sm text-muted-foreground">250 GSM suede microfiber. 30-min dry. From $0.72/unit at 25K+.</p>
            </Link>
            <Link to="/products" className="bg-[#18181B] border border-border/40 hover:border-primary/40 p-6 group transition-all" data-testid="uni-product-cloth">
              <p className="font-mono text-xs text-primary mb-1">MF-300-16x16</p>
              <h3 className="font-heading text-lg font-bold mb-2 group-hover:text-primary transition-colors">Premium Microfiber Cleaning Cloth</h3>
              <p className="text-sm text-muted-foreground">300 GSM split-weave. Color-coded. From $0.68/unit at 25K+.</p>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
