import { Link } from 'react-router-dom';
import { ArrowRight, Shield, Repeat, TrendingDown, Sparkles } from 'lucide-react';

export default function Hotels() {
  return (
    <main className="pt-20 min-h-screen" data-testid="hotels-page">
      {/* Hero */}
      <section className="relative min-h-[60vh] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img src="https://images.unsplash.com/photo-1759264244764-2cb80f1a67bd?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMjV8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjBob3RlbCUyMHJvb20lMjBpbnRlcmlvciUyMGNsZWFufGVufDB8fHx8MTc3MTM4MTQwNHww&ixlib=rb-4.1.0&q=85" alt="Luxury hotel" className="w-full h-full object-cover opacity-25" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/80 to-transparent" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-32">
          <div className="max-w-2xl">
            <span className="font-mono text-xs text-primary uppercase tracking-wider mb-4 block">Hotels & Hospitality</span>
            <h1 className="font-heading text-4xl md:text-6xl font-bold mb-6" data-testid="hotels-hero-title">
              Guest-Grade Supply<br /><span className="text-primary">Infrastructure</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
              200+ industrial wash cycle towels. Bamboo, Egyptian cotton, and microfiber options. 
              22% of hospitality is switching to bamboo blends for guest experience and ESG reporting. Net-30 available for enterprise accounts.
            </p>
            <div className="flex gap-4">
              <Link to="/products?industry=hotel" className="bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wide px-8 py-4 text-sm transition-colors flex items-center gap-2" data-testid="hotels-cta">
                View Hotel SKUs <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/contact" className="border border-border hover:border-primary/50 text-foreground font-mono text-sm px-8 py-4 transition-colors">
                Enterprise Inquiry
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-border/40 bg-[#18181B]/50 py-8 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { val: '$17B', label: 'Global towel market 2024' },
            { val: '22%', label: 'Hospitality bamboo adoption' },
            { val: '$3.2B', label: 'Hospitality textiles by 2028' },
            { val: '200+', label: 'Industrial wash cycles' },
          ].map((s, i) => (
            <div key={i}>
              <p className="font-mono text-2xl font-bold text-primary">{s.val}</p>
              <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Recommended Products */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="font-heading text-3xl font-bold mb-4">Hotel-Optimized SKUs</h2>
          <p className="text-muted-foreground mb-12 max-w-lg">Curated for operational efficiency: fast-drying, stackable, color-coded, and industrial laundry compatible.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { sku: 'BB-600-30x60', name: 'Bamboo Bath Towel 600 GSM', desc: '70/30 bamboo-cotton blend. OEKO-TEX certified. Natural antimicrobial. From $4.60/unit at 10K+.', icon: Sparkles },
              { sku: 'EC-800-34x72', name: 'Egyptian Cotton Bath Sheet', desc: '800 GSM luxury weight. 5-star guest experience. 300+ wash cycles. From $7.95/unit at 5K+.', icon: Shield },
              { sku: 'TC-500-16x28', name: 'Turkish Cotton Hand Towel', desc: 'Ring-spun. Perfect absorbency-to-dry balance. Hospitality standard. From $2.20/unit at 10K+.', icon: TrendingDown },
              { sku: 'BB-350-13x13', name: 'Bamboo Face Cloth', desc: 'Welcome kit essential. OEKO-TEX Class 1. Ultra-soft. From $0.85/unit at 25K+.', icon: Repeat },
            ].map((p, i) => (
              <Link to={`/products`} key={i} className="bg-[#18181B] border border-border/40 hover:border-primary/40 p-6 flex gap-4 transition-all group" data-testid={`hotel-product-${i}`}>
                <p.icon className="w-6 h-6 text-primary flex-shrink-0 mt-1" strokeWidth={1.5} />
                <div>
                  <p className="font-mono text-xs text-primary mb-1">{p.sku}</p>
                  <h3 className="font-heading text-lg font-bold mb-2 group-hover:text-primary transition-colors">{p.name}</h3>
                  <p className="text-sm text-muted-foreground">{p.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
