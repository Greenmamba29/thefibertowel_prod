import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { productApi } from '@/lib/api';
import { useCart } from '@/lib/cart';
import { ShoppingCart, Repeat, ArrowLeft, Check, Minus, Plus } from 'lucide-react';
import { toast } from 'sonner';

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(100);
  const [pricing, setPricing] = useState(null);
  const { addToCart } = useCart();

  useEffect(() => {
    setLoading(true);
    productApi.get(id)
      .then(r => { setProduct(r.data); setQuantity(r.data.moq || 100); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (product?.sku) {
      productApi.pricing(product.sku, quantity)
        .then(r => setPricing(r.data))
        .catch(() => {});
    }
  }, [product?.sku, quantity]);

  const handleAddToCart = async () => {
    if (product) {
      await addToCart(product, quantity);
      toast.success(`Added ${quantity}x ${product.sku} to cart`);
    }
  };

  if (loading) {
    return (
      <main className="pt-20 min-h-screen px-6">
        <div className="max-w-7xl mx-auto py-24">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-[#18181B] w-64" />
            <div className="h-64 bg-[#18181B]" />
          </div>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="pt-20 min-h-screen px-6">
        <div className="max-w-7xl mx-auto py-24 text-center">
          <p className="text-muted-foreground">Product not found.</p>
          <Link to="/products" className="text-primary mt-4 inline-block">Back to catalog</Link>
        </div>
      </main>
    );
  }

  const specs = product.specifications || {};

  return (
    <main className="pt-20 min-h-screen" data-testid="product-detail-page">
      {/* Breadcrumb */}
      <div className="border-b border-border/40 px-6">
        <div className="max-w-7xl mx-auto py-4 flex items-center gap-2 text-sm">
          <Link to="/products" className="text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" /> Catalog
          </Link>
          <span className="text-muted-foreground">/</span>
          <span className="font-mono text-xs text-primary">{product.sku}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
          {/* Left: Product Info */}
          <div className="lg:col-span-3 space-y-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <span className="font-mono text-[10px] uppercase tracking-wider bg-primary/90 text-white px-2 py-1">{product.category}</span>
                <span className="font-mono text-xs text-muted-foreground">{product.sku}</span>
              </div>
              <h1 className="font-heading text-3xl md:text-5xl font-bold mb-4" data-testid="product-title">{product.title}</h1>
              <p className="text-muted-foreground leading-relaxed">{product.description}</p>
            </div>

            {/* Specs */}
            <div className="bg-[#18181B] border border-border/40 p-6" data-testid="product-specs">
              <h3 className="font-heading text-sm uppercase tracking-wider mb-4">Specifications</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {specs.gsm && <SpecItem label="GSM" value={specs.gsm} />}
                {specs.size_inches && <SpecItem label="Size" value={specs.size_inches} />}
                {specs.material && <SpecItem label="Material" value={specs.material} />}
                {specs.weave_type && <SpecItem label="Weave" value={specs.weave_type} />}
                {specs.wash_cycles && <SpecItem label="Wash Cycles" value={specs.wash_cycles} />}
                {specs.dry_time && <SpecItem label="Dry Time" value={specs.dry_time} />}
                {product.lead_time_days && <SpecItem label="Lead Time" value={`${product.lead_time_days} days`} />}
                {product.moq && <SpecItem label="MOQ" value={product.moq} />}
              </div>
              {specs.colors && (
                <div className="mt-4 pt-4 border-t border-border/40">
                  <p className="font-mono text-xs text-muted-foreground mb-2">Available Colors</p>
                  <div className="flex flex-wrap gap-2">
                    {specs.colors.map(c => (
                      <span key={c} className="font-mono text-xs border border-border/40 px-3 py-1 text-foreground">{c}</span>
                    ))}
                  </div>
                </div>
              )}
              {specs.certifications && (
                <div className="mt-4 pt-4 border-t border-border/40">
                  <p className="font-mono text-xs text-muted-foreground mb-2">Certifications</p>
                  <div className="flex flex-wrap gap-2">
                    {specs.certifications.map(c => (
                      <span key={c} className="font-mono text-xs border border-primary/30 text-primary px-3 py-1 flex items-center gap-1">
                        <Check className="w-3 h-3" /> {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Full Tier Table */}
            <div className="bg-[#18181B] border border-border/40 overflow-hidden" data-testid="full-tier-pricing">
              <div className="px-6 py-4 border-b border-border/40">
                <h3 className="font-heading text-sm uppercase tracking-wider">Tier Pricing Schedule</h3>
                <p className="font-mono text-xs text-muted-foreground">Landed cost: ${product.base_landed_cost?.toFixed(2)}</p>
              </div>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/40">
                    <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Quantity</th>
                    <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Unit Price</th>
                    <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Margin</th>
                    <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Total (est.)</th>
                  </tr>
                </thead>
                <tbody>
                  {(product.tier_pricing || []).map((tier, i) => {
                    const isActive = pricing?.pricing?.tier_name === tier.label;
                    return (
                      <tr key={i} className={`border-b border-border/10 transition-colors cursor-pointer hover:bg-primary/5 ${isActive ? 'bg-primary/10' : ''}`} onClick={() => setQuantity(tier.min_quantity)}>
                        <td className="font-mono text-sm px-6 py-3.5">{tier.label}</td>
                        <td className={`font-mono text-sm px-6 py-3.5 font-bold ${isActive ? 'text-primary' : ''}`}>${tier.price.toFixed(2)}</td>
                        <td className="font-mono text-sm px-6 py-3.5 text-muted-foreground">{tier.margin_pct}%</td>
                        <td className="font-mono text-sm px-6 py-3.5 text-muted-foreground">${(tier.price * tier.min_quantity).toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Calculator & Actions */}
          <div className="lg:col-span-2">
            <div className="sticky top-24 space-y-6">
              {/* Bulk Calculator */}
              <div className="bg-[#18181B] border border-border/40 p-6" data-testid="bulk-calculator">
                <h3 className="font-heading text-sm uppercase tracking-wider mb-6">Bulk Calculator</h3>
                
                <div className="mb-6">
                  <label className="font-mono text-xs text-muted-foreground block mb-2">Quantity</label>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - (quantity >= 1000 ? 500 : quantity >= 100 ? 100 : 10)))}
                      className="w-10 h-10 border border-border/40 flex items-center justify-center hover:border-primary/50 transition-colors"
                      data-testid="qty-decrease"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      type="number"
                      value={quantity}
                      onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                      className="flex-1 bg-[#09090B] border border-border/40 text-center font-mono text-lg py-2 text-foreground focus:border-primary/50 focus:outline-none"
                      data-testid="qty-input"
                    />
                    <button
                      onClick={() => setQuantity(quantity + (quantity >= 1000 ? 500 : quantity >= 100 ? 100 : 10))}
                      className="w-10 h-10 border border-border/40 flex items-center justify-center hover:border-primary/50 transition-colors"
                      data-testid="qty-increase"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Quick quantity buttons */}
                <div className="flex flex-wrap gap-2 mb-6">
                  {[100, 500, 1000, 5000, 25000].map(q => (
                    <button
                      key={q}
                      onClick={() => setQuantity(q)}
                      className={`font-mono text-xs px-3 py-1.5 border transition-colors ${quantity === q ? 'border-primary bg-primary/10 text-primary' : 'border-border/40 text-muted-foreground hover:border-primary/30'}`}
                      data-testid={`quick-qty-${q}`}
                    >
                      {q >= 1000 ? `${q/1000}K` : q}
                    </button>
                  ))}
                </div>

                {pricing && (
                  <div className="space-y-3 mb-6">
                    <div className="flex justify-between items-center">
                      <span className="font-mono text-xs text-muted-foreground">Tier</span>
                      <span className="font-mono text-sm text-primary" data-testid="calc-tier">{pricing.pricing.tier_name}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-mono text-xs text-muted-foreground">Unit Price</span>
                      <span className="font-mono text-sm" data-testid="calc-unit-price">${pricing.pricing.unit_price.toFixed(2)}</span>
                    </div>
                    {pricing.pricing.savings_pct > 0 && (
                      <div className="flex justify-between items-center">
                        <span className="font-mono text-xs text-muted-foreground">Savings</span>
                        <span className="font-mono text-sm text-green-500" data-testid="calc-savings">{pricing.pricing.savings_pct}%</span>
                      </div>
                    )}
                    <div className="border-t border-border/40 pt-3 flex justify-between items-center">
                      <span className="font-mono text-xs text-muted-foreground">Estimated Total</span>
                      <span className="font-mono text-2xl font-bold text-primary" data-testid="calc-total">${pricing.pricing.total.toFixed(2)}</span>
                    </div>
                  </div>
                )}

                <button
                  onClick={handleAddToCart}
                  className="w-full bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wide px-6 py-4 transition-colors flex items-center justify-center gap-2 text-sm"
                  data-testid="add-to-cart-btn"
                >
                  <ShoppingCart className="w-4 h-4" /> Add to Cart
                </button>

                <Link
                  to="/auth"
                  className="w-full mt-3 border border-border/40 hover:border-primary/30 text-foreground font-mono text-sm px-6 py-3 transition-colors flex items-center justify-center gap-2"
                  data-testid="subscribe-link"
                >
                  <Repeat className="w-4 h-4" /> Set Up Subscription
                </Link>
              </div>

              {/* Industry Tags */}
              {product.industry_tags?.length > 0 && (
                <div className="bg-[#18181B] border border-border/40 p-6">
                  <h3 className="font-heading text-sm uppercase tracking-wider mb-3">Recommended For</h3>
                  <div className="flex flex-wrap gap-2">
                    {product.industry_tags.map(tag => (
                      <span key={tag} className="font-mono text-xs border border-border/40 px-3 py-1 text-muted-foreground capitalize">
                        {tag.replace('_', ' ')}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function SpecItem({ label, value }) {
  return (
    <div>
      <p className="font-mono text-[10px] text-muted-foreground uppercase">{label}</p>
      <p className="font-mono text-sm text-foreground">{value}</p>
    </div>
  );
}
