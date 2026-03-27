import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { productApi } from '@/lib/api';
import { ArrowRight, Calculator, Building2, User, RefreshCw, CheckCircle, Lock } from 'lucide-react';

const TIER_LABELS = [
  { level: 1, label: 'Tier 1', min: 100 },
  { level: 2, label: 'Tier 2', min: 500 },
  { level: 3, label: 'Tier 3', min: 1000 },
  { level: 4, label: 'Tier 4', min: 5000 },
  { level: 5, label: 'Tier 5', min: 10000 },
  { level: 6, label: 'Tier 6', min: 25000 },
];

const ACCOUNT_TYPES = {
  enterprise: {
    label: 'Enterprise',
    icon: Building2,
    badge: 'NET-30 · CUSTOM LOGO · DEDICATED MANAGER',
    color: 'text-primary',
    borderColor: 'border-primary',
    perks: [
      'Custom embroidery & private label',
      'Net-30 payment terms',
      'Dedicated account manager',
      'OEKO-TEX cert documentation',
      'Subscription auto-reorder (5% off)',
      'Multi-property consolidated invoicing',
    ],
  },
  standard: {
    label: 'Standard',
    icon: User,
    badge: 'CREDIT CARD · STOCK COLORS · SELF-SERVE',
    color: 'text-slate-400',
    borderColor: 'border-border/40',
    perks: [
      'Stock colorways',
      'Standard shipping',
      'Self-serve portal',
      'Credit card payment',
      'Subscription available',
      'Email support',
    ],
  },
};

export default function Pricing() {
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [quantity, setQuantity] = useState(1000);
  const [pricing, setPricing] = useState(null);
  const [accountType, setAccountType] = useState('enterprise');
  const [subscriptionMode, setSubscriptionMode] = useState(false);

  useEffect(() => {
    productApi.list({ limit: 50 }).then(r => {
      const prods = r.data.products || [];
      setProducts(prods);
      if (prods.length > 0) setSelected(prods[0]);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (selected?.sku) {
      productApi.pricing(selected.sku, quantity)
        .then(r => setPricing(r.data))
        .catch(() => {});
    }
  }, [selected?.sku, quantity]);

  const account = ACCOUNT_TYPES[accountType];
  const AccountIcon = account.icon;
  const subDiscount = subscriptionMode ? 0.95 : 1;

  const getActiveTierLevel = (qty) => {
    let level = 1;
    for (const tier of TIER_LABELS) {
      if (qty >= tier.min) level = tier.level;
    }
    return level;
  };
  const activeTier = getActiveTierLevel(quantity);

  return (
    <main className="pt-20 min-h-screen" data-testid="pricing-page">

      {/* Header */}
      <section className="py-16 px-6 border-b border-border/40">
        <div className="max-w-7xl mx-auto">
          <span className="font-mono text-xs text-primary uppercase tracking-widest mb-3 block">Volume Pricing Infrastructure</span>
          <h1 className="font-heading text-4xl md:text-6xl font-bold mb-4" data-testid="pricing-title">
            Tier 1–6 Pricing
          </h1>
          <p className="text-muted-foreground max-w-xl">
            Server-enforced volume breakpoints. No hidden fees. Choose Enterprise or Standard procurement below.
          </p>
        </div>
      </section>

      {/* Account Type Toggle */}
      <section className="px-6 py-8 border-b border-border/40 bg-[#18181B]/40">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex gap-3">
              {Object.entries(ACCOUNT_TYPES).map(([key, val]) => {
                const Icon = val.icon;
                const active = accountType === key;
                return (
                  <button
                    key={key}
                    onClick={() => setAccountType(key)}
                    data-testid={`account-type-${key}`}
                    className={`flex items-center gap-3 px-6 py-3 border font-mono text-sm uppercase tracking-wider transition-all duration-200 ${
                      active
                        ? `border-primary bg-primary/10 ${val.color}`
                        : 'border-border/40 text-muted-foreground hover:border-border'
                    }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.5} />
                    {val.label}
                    {active && (
                      <span className="font-mono text-[10px] text-primary/70 hidden sm:block">
                        {val.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setSubscriptionMode(s => !s)}
              data-testid="subscription-toggle"
              className={`flex items-center gap-2 px-5 py-3 border font-mono text-xs uppercase tracking-wider transition-all duration-200 ${
                subscriptionMode
                  ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10'
                  : 'border-border/40 text-muted-foreground hover:border-border'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {subscriptionMode ? 'Subscription -5% ON' : 'Enable Subscription'}
            </button>
          </div>

          {/* Perks Strip */}
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
            {account.perks.map((perk, i) => (
              <span key={i} className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                <CheckCircle className="w-3 h-3 text-primary flex-shrink-0" />
                {perk}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Tier 1–6 Progress Bar */}
      <section className="px-6 py-6 border-b border-border/20 bg-[#09090B]">
        <div className="max-w-7xl mx-auto">
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-3">Select Volume Tier</p>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {TIER_LABELS.map((tier) => {
              const isActive = activeTier === tier.level;
              const isPast = activeTier > tier.level;
              return (
                <button
                  key={tier.level}
                  onClick={() => setQuantity(tier.min)}
                  data-testid={`tier-btn-${tier.level}`}
                  className={`flex-shrink-0 flex flex-col items-center px-4 py-2 border font-mono text-xs transition-all duration-200 min-w-[80px] ${
                    isActive
                      ? 'border-primary bg-primary/10 text-primary'
                      : isPast
                      ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-400'
                      : 'border-border/20 text-muted-foreground hover:border-border/40'
                  }`}
                >
                  <span className="text-[10px] uppercase tracking-wider">{tier.label}</span>
                  <span className="font-bold text-sm">
                    {tier.min >= 1000 ? `${tier.min / 1000}K` : tier.min}+
                  </span>
                  {isActive && <span className="text-[9px] text-primary/70 mt-0.5">ACTIVE</span>}
                  {isPast && <span className="text-[9px] text-emerald-400/60 mt-0.5">UNLOCKED</span>}
                </button>
              );
            })}
            <div className="flex-shrink-0 flex flex-col items-center px-4 py-2 border border-dashed border-border/20 font-mono text-xs text-muted-foreground/30 min-w-[60px]">
              <Lock className="w-3 h-3 mb-1" />
              <span className="text-[9px]">CUSTOM</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Pricing Grid */}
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
                    className={`w-full text-left px-4 py-3 border transition-colors ${
                      selected?.id === p.id
                        ? 'border-primary bg-primary/5'
                        : 'border-border/20 hover:border-border/40'
                    }`}
                    data-testid={`sku-select-${p.sku}`}
                  >
                    <p className="font-mono text-xs text-primary">{p.sku}</p>
                    <p className="text-sm truncate">{p.title}</p>
                    <p className="font-mono text-[10px] text-muted-foreground mt-0.5">
                      {p.specifications?.gsm} GSM · {p.specifications?.size_inches}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Pricing Table */}
            <div className="lg:col-span-2 space-y-6">
              {selected && (
                <>
                  <div className="bg-[#18181B] border border-border/40 overflow-hidden" data-testid="selected-product-pricing">
                    <div className="px-6 py-4 border-b border-border/40 flex items-start justify-between gap-4">
                      <div>
                        <p className="font-mono text-xs text-primary">{selected.sku}</p>
                        <h3 className="font-heading text-xl font-bold">{selected.title}</h3>
                        <p className="font-mono text-xs text-muted-foreground">
                          Landed: ${selected.base_landed_cost?.toFixed(2)} · {selected.specifications?.gsm} GSM · {selected.specifications?.size_inches}
                        </p>
                      </div>
                      <span className={`font-mono text-[10px] uppercase tracking-wider px-3 py-1 border ${account.borderColor} ${account.color} flex-shrink-0`}>
                        {account.label}
                      </span>
                    </div>

                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border/40">
                          <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Tier</th>
                          <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Min Units</th>
                          <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Unit Price</th>
                          {subscriptionMode && (
                            <th className="font-mono text-xs uppercase text-emerald-400/70 text-left px-6 py-3">Sub Price</th>
                          )}
                          <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Margin</th>
                          <th className="font-mono text-xs uppercase text-muted-foreground text-left px-6 py-3">Total at Min</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(selected.tier_pricing || []).map((tier, i) => {
                          const tierLevel = i + 1;
                          const isActiveTier = activeTier === tierLevel;
                          return (
                            <tr
                              key={i}
                              onClick={() => setQuantity(tier.min_quantity)}
                              data-testid={`tier-row-${tierLevel}`}
                              className={`border-b border-border/10 cursor-pointer transition-colors ${
                                isActiveTier ? 'bg-primary/8 border-l-2 border-l-primary' : 'hover:bg-primary/5'
                              }`}
                            >
                              <td className="px-6 py-3.5">
                                <span className={`font-mono text-xs uppercase tracking-wider px-2 py-0.5 ${
                                  isActiveTier ? 'bg-primary text-white' : 'text-muted-foreground'
                                }`}>
                                  T{tierLevel}
                                </span>
                              </td>
                              <td className="font-mono text-sm px-6 py-3.5 text-muted-foreground">
                                {tier.min_quantity?.toLocaleString()}+
                              </td>
                              <td className="font-mono text-sm px-6 py-3.5 font-bold text-primary">
                                ${tier.price.toFixed(2)}
                              </td>
                              {subscriptionMode && (
                                <td className="font-mono text-sm px-6 py-3.5 text-emerald-400">
                                  ${(tier.price * 0.95).toFixed(2)}
                                </td>
                              )}
                              <td className="font-mono text-sm px-6 py-3.5 text-muted-foreground">
                                {tier.margin_pct}%
                              </td>
                              <td className="font-mono text-sm px-6 py-3.5 text-muted-foreground">
                                ${(tier.price * tier.min_quantity * subDiscount).toFixed(2)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Quick Calculator */}
                  <div className="bg-[#18181B] border border-border/40 p-6" data-testid="quick-calc">
                    <h4 className="font-heading text-sm uppercase tracking-wider mb-4">Quick Calculator</h4>
                    <div className="flex items-end gap-4 flex-wrap">
                      <div className="flex-1 min-w-[160px]">
                        <label className="font-mono text-xs text-muted-foreground mb-1 block">Quantity</label>
                        <input
                          type="number"
                          value={quantity}
                          onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-full bg-[#09090B] border border-border/40 px-4 py-3 font-mono text-foreground focus:border-primary/50 focus:outline-none"
                          data-testid="pricing-qty-input"
                        />
                      </div>
                      {pricing && (
                        <div className="text-right">
                          <p className="font-mono text-xs text-muted-foreground">
                            Total {subscriptionMode ? '(sub -5%)' : ''}
                          </p>
                          <p className="font-mono text-2xl font-bold text-primary" data-testid="pricing-calc-total">
                            ${(pricing.pricing?.total * subDiscount).toFixed(2)}
                          </p>
                          <p className="font-mono text-xs text-muted-foreground">
                            ${(pricing.pricing?.unit_price * subDiscount).toFixed(2)}/ea · {pricing.pricing?.tier_name}
                          </p>
                        </div>
                      )}
                      <Link
                        to="/contact"
                        className="bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wide px-6 py-3 text-xs transition-colors flex items-center gap-2 flex-shrink-0"
                        data-testid="request-quote-btn"
                      >
                        Request Quote <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise CTA */}
      <section className="py-16 px-6 bg-[#18181B]/30 mt-4 border-t border-border/40">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <span className="font-mono text-xs text-primary uppercase tracking-widest mb-2 block">Enterprise Track</span>
            <h2 className="font-heading text-3xl font-bold mb-2">Ready to lock in Tier 6 pricing?</h2>
            <p className="text-muted-foreground max-w-lg">
              Net-30 terms. Custom logo embroidery. Dedicated account manager. Subscription replenishment at 5% off.
              Close this week — lock your rate for 90 days.
            </p>
          </div>
          <div className="flex flex-col gap-3 flex-shrink-0">
            <Link
              to="/contact"
              className="bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wide px-8 py-4 text-sm transition-colors flex items-center gap-2"
              data-testid="enterprise-cta"
            >
              Enterprise Inquiry <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/hotels"
              className="border border-border hover:border-primary/50 text-foreground font-mono text-sm px-8 py-4 transition-colors text-center"
            >
              View Hotel SKUs
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
