import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { productApi, subscriptionApi } from '@/lib/api';

/**
 * SubscriptionCheckout Component
 * Route: /subscription
 * Design: Industrial Luxury B2B / Dark Mode
 */
const SubscriptionCheckout = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [selectedSku, setSelectedSku] = useState(null);
  const [quantity, setQuantity] = useState(100);
  const [interval, setInterval] = useState('monthly'); // 'monthly' | 'quarterly'
  const [poNumber, setPoNumber] = useState('');
  const [address, setAddress] = useState({
    company: '',
    street: '',
    city: '',
    state: '',
    zip: '',
    country: 'USA'
  });

  // Industrial Luxury Palette
  const theme = {
    bg: 'bg-[#09090B]',
    card: 'bg-[#121214]',
    border: 'border-[#27272A]',
    primary: 'text-[#F97316]',
    primaryBg: 'bg-[#F97316]',
    textMuted: 'text-zinc-400',
    heading: 'font-["Barlow_Condensed"] uppercase tracking-wider',
    mono: 'font-["JetBrains_Mono"]'
  };

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await productApi.getProducts();
        setProducts(data);
        if (data.length > 0) setSelectedSku(data[0].sku);
      } catch (err) {
        console.error("Failed to fetch products", err);
      }
    };
    fetchProducts();
  }, []);

  const activeProduct = useMemo(() => 
    products.find(p => p.sku === selectedSku), 
    [products, selectedSku]
  );

  const calculatePrice = () => {
    if (!activeProduct) return 0;
    // Assuming a simplified tier logic for this component
    let basePrice = activeProduct.price || 12.50;
    if (quantity >= 500) basePrice *= 0.90;
    if (quantity >= 1000) basePrice *= 0.85;
    
    // 5% Subscription Discount
    return basePrice * 0.95;
  };

  const unitPrice = calculatePrice();
  const cycleTotal = unitPrice * quantity;
  const annualOneTimeEst = (activeProduct?.price || 12.50) * quantity * (interval === 'monthly' ? 12 : 4);
  const annualSubEst = cycleTotal * (interval === 'monthly' ? 12 : 4);
  const annualSavings = annualOneTimeEst - annualSubEst;

  const handleStartSubscription = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        sku: selectedSku,
        quantity,
        interval,
        poNumber,
        shippingAddress: address,
        // Payment method would be handled by Stripe Elements
      };
      const response = await subscriptionApi.createSubscription(payload);
      if (response.success) {
        navigate('/account/subscriptions');
      }
    } catch (err) {
      console.error("Subscription failed", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`min-h-screen ${theme.bg} text-white p-6 md:p-12 lg:p-24`}>
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12">
        
        {/* Left Column: Configuration */}
        <div className="space-y-10">
          <header>
            <h1 className={`${theme.heading} text-5xl mb-2`} data-testid="page-title">
              Subscription <span className={theme.primary}>Infrastructure</span>
            </h1>
            <p className={theme.textMuted}>Configure your enterprise-grade supply chain automation.</p>
          </header>

          {/* 1. Plan Selector */}
          <section className="space-y-4">
            <h3 className={`${theme.heading} text-xl`}>Select Delivery Frequency</h3>
            <div className="flex gap-4">
              <button 
                data-testid="plan-monthly"
                onClick={() => setInterval('monthly')}
                className={`flex-1 p-4 border transition-all ${interval === 'monthly' ? `border-[#F97316] ${theme.bg}` : `border-zinc-800 opacity-50`}`}
              >
                <div className="text-lg font-bold">Monthly</div>
                <div className={`${theme.primary} text-sm`}>Save 5% Included</div>
              </button>
              <button 
                data-testid="plan-quarterly"
                onClick={() => setInterval('quarterly')}
                className={`flex-1 p-4 border transition-all ${interval === 'quarterly' ? `border-[#F97316] ${theme.bg}` : `border-zinc-800 opacity-50`}`}
              >
                <div className="text-lg font-bold">Quarterly</div>
                <div className={`${theme.primary} text-sm`}>Save 5% Included</div>
              </button>
            </div>
          </section>

          {/* 2. SKU & Quantity */}
          <section className="space-y-4">
            <h3 className={`${theme.heading} text-xl`}>Product Selection</h3>
            <div className="grid grid-cols-1 gap-4">
              <select 
                data-testid="sku-selector"
                value={selectedSku || ''} 
                onChange={(e) => setSelectedSku(e.target.value)}
                className={`w-full p-4 ${theme.card} border border-zinc-800 focus:border-[#F97316] outline-none`}
              >
                {products.map(p => (
                  <option key={p.sku} value={p.sku}>{p.name} ({p.sku})</option>
                ))}
              </select>
              
              <div className="flex flex-col space-y-2">
                <label className="text-xs uppercase tracking-widest text-zinc-500">Volume (Min 100 units)</label>
                <input 
                  data-testid="quantity-input"
                  type="number" 
                  min="100"
                  step="50"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(100, parseInt(e.target.value) || 100))}
                  className={`w-full p-4 ${theme.card} border border-zinc-800 focus:border-[#F97316] outline-none ${theme.mono}`}
                />
              </div>
            </div>
          </section>

          {/* 5. Delivery Address */}
          <section className="space-y-4">
            <h3 className={`${theme.heading} text-xl`}>Delivery Address</h3>
            <div className="grid grid-cols-2 gap-4">
              <input 
                data-testid="address-company"
                placeholder="Company Name" 
                className={`col-span-2 p-4 ${theme.card} border border-zinc-800 outline-none`}
                onChange={(e) => setAddress({...address, company: e.target.value})}
              />
              <input 
                data-testid="address-street"
                placeholder="Street Address" 
                className={`col-span-2 p-4 ${theme.card} border border-zinc-800 outline-none`}
                onChange={(e) => setAddress({...address, street: e.target.value})}
              />
              <input 
                data-testid="address-city"
                placeholder="City" 
                className={`p-4 ${theme.card} border border-zinc-800 outline-none`}
                onChange={(e) => setAddress({...address, city: e.target.value})}
              />
              <input 
                data-testid="address-state"
                placeholder="State/Province" 
                className={`p-4 ${theme.card} border border-zinc-800 outline-none`}
                onChange={(e) => setAddress({...address, state: e.target.value})}
              />
            </div>
          </section>

          {/* 6. Purchase Order */}
          <section className="space-y-4">
            <h3 className={`${theme.heading} text-xl`}>B2B References</h3>
            <input 
              data-testid="po-field"
              placeholder="Purchase Order / Reference Number" 
              className={`w-full p-4 ${theme.card} border border-zinc-800 outline-none ${theme.mono}`}
              value={poNumber}
              onChange={(e) => setPoNumber(e.target.value)}
            />
          </section>
        </div>

        {/* Right Column: Summary & Payment */}
        <div className="space-y-8">
          <div className={`${theme.card} border border-zinc-800 p-8 sticky top-12`}>
            <h3 className={`${theme.heading} text-2xl mb-6`}>Subscription Summary</h3>
            
            <div className="space-y-6">
              <div className="flex justify-between border-b border-zinc-800 pb-4">
                <span className={theme.textMuted}>Unit Price (Sub Discount)</span>
                <span className={theme.mono} data-testid="summary-unit-price">${unitPrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-b border-zinc-800 pb-4">
                <span className={theme.textMuted}>Frequency</span>
                <span className="capitalize" data-testid="summary-frequency">{interval}</span>
              </div>
              <div className="flex justify-between border-b border-zinc-800 pb-4">
                <span className={theme.textMuted}>Quantity</span>
                <span className={theme.mono} data-testid="summary-quantity">{quantity} units</span>
              </div>
              <div className="flex justify-between text-xl font-bold pt-4">
                <span>Total Per Cycle</span>
                <span className={theme.primary} data-testid="summary-total">${cycleTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>

              <div className={`p-4 bg-zinc-900/50 border-l-2 border-[#F97316] ${theme.mono} text-sm`}>
                <div className="text-zinc-500 uppercase text-[10px] mb-1">Projected Fiscal Impact</div>
                <div className="text-green-500" data-testid="summary-savings">
                  Estimated Annual Savings: ${annualSavings.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </div>
              </div>
            </div>

            {/* 7. Stripe Element Placeholder */}
            <div className="mt-10 space-y-4">
              <h3 className={`${theme.heading} text-lg`}>Payment Secure Terminal</h3>
              <div className="h-12 border border-zinc-800 flex items-center px-4 text-zinc-600 italic text-sm">
                // Stripe Elements mounts here
              </div>
            </div>

            {/* 8. CTA */}
            <button 
              data-testid="submit-button"
              disabled={loading}
              onClick={handleStartSubscription}
              className={`w-full mt-8 py-4 ${theme.primaryBg} text-black font-bold uppercase tracking-widest hover:bg-orange-600 transition-colors disabled:opacity-50`}
            >
              {loading ? 'Authorizing...' : 'Start Subscription'}
            </button>

            {/* 9. Meta */}
            <div className="mt-6 space-y-3 text-center">
              <p className="text-xs text-zinc-500" data-testid="cancel-disclaimer">
                Cancel anytime. No lock-in. Manage via enterprise dashboard.
              </p>
              <div className="p-3 bg-zinc-900 text-[11px] text-zinc-400 leading-relaxed uppercase tracking-tighter">
                Dedicated account manager contacts you within 24 hours of first order to finalize logistics.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SubscriptionCheckout;
