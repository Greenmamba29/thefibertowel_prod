import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { productApi } from '@/lib/api';
import { ArrowRight, Calculator } from 'lucide-react';

export default function Pricing() {
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [quantity, setQuantity] = useState(1000);
  const [pricing, setPricing] = useState(null);

  useEffect(() => {
    productApi.list({ limit: 50 }).then(r => {
      setProducts(r.data.products || []);
      if (r.data.products?.length > 0) setSelected(r.data.products[0]);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (selected?.sku) {
      productApi.pricing(selected.sku, quantity)
        .then(r => setPricing(r.data))
        .catch(() => {});
    }
  }, [selected?.sku, quantity]);

  return (
    <main className="pt-20 min-h-screen" data-testid="pricing-page">
      <section className="py-16 px-6 border-b border-border/40">
        <div className="max-w-7xl mx-auto">
          <h1 className="font-heading text-4xl md:text-6xl font-bold mb-4" data-testid="pricing-title">Tier Pricing</h1>
          <p className="text-muted-foreground max-w-lg">
            All prices server-side enforced. No frontend manipulation. Volume breakpoints at 100, 500, 1K, 5K, and 25K+ units.
          </p>
        </div>
      </section>

      {/* Interactive Calculator */}
      <section className="py-12 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* SKU Selector */}
            <div className="bg-[#18181B] border border-border/40 p-6 lg:col-span-1">
              <h3 className="font-heading text-sm uppercase tracking-wider mb-4 flex items-center gap-2">
                <Calculator className="w-4 h-4 text-primary" /> Select SKU
              </h3>
              <div className="space-y-2">
                {products.map(p => (
                  <button
                    key={p.id}
                    onClick={() => setSelected(p)}
                    className={`w-full text-left px-4 py-3 border transition-colors ${selected?.id === p.id ? 'border-primary bg-primary/5' : 'border-border/20 hover:border-border/40'}`}
                    data-testid={`sku-select-${p.sku}`}
                  >
                    <p className="font-mono text-xs text-primary">{p.sku}</p>
                    <p className="text-sm truncate">{p.title}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Pricing Table */}
            <div className="lg:col-span-2 space-y-6">
              {selected && (
                <>
                  <div className="bg-[#18181B] border border-border/40 overflow-hidden" data-testid="selected-product-pricing">
                    <div className="px-6 py-4 border-b border-border/40">
                      <p className="font-mono text-xs text-primary">{selected.sku}</p>
                      <h3 className="font-heading text-xl font-bold">{selected.title}</h3>
                      <p className="font-mono text-xs text-muted-foreground">Landed: ${selected.base_landed_cost?.toFixed(2)} | {selected.specifications?.gsm} GSM | {selected.specifications?.size_inches}</p>
                    </div>
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border/40">
                          <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Tier</th>
                          <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Unit Price</th>
                          <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Margin</th>
                          <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Total at Tier Min</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(selected.tier_pricing || []).map((tier, i) => (
                          <tr key={i} className="border-b border-border/10 hover:bg-primary/5 transition-colors cursor-pointer" onClick={() => setQuantity(tier.min_quantity)}>
                            <td className="font-mono text-sm px-6 py-3.5">{tier.label}</td>
                            <td className="font-mono text-sm px-6 py-3.5 font-bold text-primary">${tier.price.toFixed(2)}</td>
                            <td className="font-mono text-sm px-6 py-3.5 text-muted-foreground">{tier.margin_pct}%</td>
                            <td className="font-mono text-sm px-6 py-3.5 text-muted-foreground">${(tier.price * tier.min_quantity).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Quick Calc */}
                  <div className="bg-[#18181B] border border-border/40 p-6" data-testid="quick-calc">
                    <h4 className="font-heading text-sm uppercase tracking-wider mb-4">Quick Calculator</h4>
                    <div className="flex items-end gap-4">
                      <div className="flex-1">
                        <label className="font-mono text-xs text-muted-foreground mb-1 block">Quantity</label>
                        <input type="number" value={quantity} onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-full bg-[#09090B] border border-border/40 px-4 py-3 font-mono text-foreground focus:border-primary/50 focus:outline-none" data-testid="pricing-qty-input" />
                      </div>
                      {pricing && (
                        <div className="text-right">
                          <p className="font-mono text-xs text-muted-foreground">Total</p>
                          <p className="font-mono text-2xl font-bold text-primary" data-testid="pricing-calc-total">${pricing.pricing?.total?.toFixed(2)}</p>
                          <p className="font-mono text-xs text-muted-foreground">${pricing.pricing?.unit_price?.toFixed(2)}/ea at {pricing.pricing?.tier_name}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise CTA */}
      <section className="py-16 px-6 bg-[#18181B]/30 mt-12">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-heading text-3xl font-bold mb-4">Need Custom Pricing?</h2>
          <p className="text-muted-foreground mb-8">Enterprise contracts start at 10K+ units/quarter. Get locked-in pricing, Net-30 terms, and margin compression for volume dominance.</p>
          <Link to="/contact" className="bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wide px-10 py-4 text-sm transition-colors inline-flex items-center gap-2" data-testid="pricing-enterprise-cta">
            Request Enterprise Pricing <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
