import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useCart } from '@/lib/cart';
import { checkoutApi } from '@/lib/api';
import { Trash2, Minus, Plus, CreditCard, CheckCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function Checkout() {
  const { cart, updateQuantity, loading: cartLoading } = useCart();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState(null);

  const pollStatus = useCallback(async (sid, attempts = 0) => {
    if (attempts >= 5) {
      setPaymentStatus('timeout');
      return;
    }
    try {
      const res = await checkoutApi.getStatus(sid);
      if (res.data.payment_status === 'paid') {
        setPaymentStatus('paid');
        return;
      }
      if (res.data.status === 'expired') {
        setPaymentStatus('expired');
        return;
      }
      setTimeout(() => pollStatus(sid, attempts + 1), 2000);
    } catch {
      setTimeout(() => pollStatus(sid, attempts + 1), 2000);
    }
  }, []);

  useEffect(() => {
    if (sessionId) {
      setPaymentStatus('checking');
      pollStatus(sessionId);
    }
  }, [sessionId, pollStatus]);

  const handleCheckout = async () => {
    setCheckoutLoading(true);
    try {
      const origin = window.location.origin;
      const res = await checkoutApi.createSession(origin);
      if (res.data.url) {
        window.location.href = res.data.url;
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Checkout failed');
      setCheckoutLoading(false);
    }
  };

  // Success view
  if (paymentStatus === 'paid') {
    return (
      <main className="pt-20 min-h-screen flex items-center justify-center px-6" data-testid="checkout-success">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-green-500/20 border border-green-500/30 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8 text-green-500" />
          </div>
          <h1 className="font-heading text-3xl font-bold mb-3">Order Confirmed</h1>
          <p className="text-muted-foreground mb-8">Your order has been placed successfully. You'll receive a confirmation email shortly.</p>
          <div className="flex flex-col gap-3">
            <Link to="/dashboard" className="bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wide px-8 py-3 text-sm transition-colors" data-testid="goto-dashboard-btn">
              View Dashboard
            </Link>
            <Link to="/products" className="border border-border hover:border-primary/50 text-foreground font-mono text-sm px-8 py-3 transition-colors" data-testid="continue-shopping-btn">
              Continue Ordering
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (paymentStatus === 'checking') {
    return (
      <main className="pt-20 min-h-screen flex items-center justify-center px-6">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground font-mono text-sm">Verifying payment...</p>
        </div>
      </main>
    );
  }

  const items = cart.items || [];

  return (
    <main className="pt-20 min-h-screen" data-testid="checkout-page">
      <div className="max-w-5xl mx-auto px-6 py-12">
        <h1 className="font-heading text-3xl md:text-5xl font-bold mb-8" data-testid="checkout-title">Cart & Checkout</h1>

        {items.length === 0 ? (
          <div className="bg-[#18181B] border border-border/40 p-12 text-center">
            <p className="text-muted-foreground mb-4">Your cart is empty</p>
            <Link to="/products" className="text-primary font-mono text-sm hover:underline">Browse products</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              {items.map(item => (
                <div key={item.product_id} className="bg-[#18181B] border border-border/40 p-6 flex items-center gap-6" data-testid={`cart-item-${item.sku}`}>
                  <div className="w-16 h-16 bg-[#27272A] flex-shrink-0 overflow-hidden">
                    {item.image && <img src={item.image} alt="" className="w-full h-full object-cover opacity-60" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-heading text-sm font-bold truncate">{item.title}</h3>
                    <p className="font-mono text-xs text-muted-foreground">{item.sku} &middot; {item.tier_name}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQuantity(item.product_id, item.quantity - 100)} className="w-8 h-8 border border-border/40 flex items-center justify-center hover:border-primary/50 transition-colors" data-testid={`decrease-${item.sku}`}>
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="font-mono text-sm w-16 text-center">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product_id, item.quantity + 100)} className="w-8 h-8 border border-border/40 flex items-center justify-center hover:border-primary/50 transition-colors" data-testid={`increase-${item.sku}`}>
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm font-bold">${item.total?.toFixed(2)}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">${item.unit_price?.toFixed(2)}/ea</p>
                  </div>
                  <button onClick={() => updateQuantity(item.product_id, 0)} className="text-muted-foreground hover:text-destructive transition-colors" data-testid={`remove-${item.sku}`}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="space-y-4">
              <div className="bg-[#18181B] border border-border/40 p-6" data-testid="order-summary">
                <h3 className="font-heading text-sm uppercase tracking-wider mb-6">Order Summary</h3>
                <div className="space-y-3 mb-6">
                  <div className="flex justify-between">
                    <span className="font-mono text-xs text-muted-foreground">Items</span>
                    <span className="font-mono text-sm">{items.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-mono text-xs text-muted-foreground">Total Units</span>
                    <span className="font-mono text-sm">{items.reduce((s, i) => s + i.quantity, 0).toLocaleString()}</span>
                  </div>
                  <div className="border-t border-border/40 pt-3 flex justify-between">
                    <span className="font-mono text-xs text-muted-foreground">Subtotal</span>
                    <span className="font-mono text-xl font-bold text-primary" data-testid="subtotal">${cart.subtotal?.toFixed(2)}</span>
                  </div>
                </div>
                <button
                  onClick={handleCheckout}
                  disabled={checkoutLoading || cartLoading}
                  className="w-full bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-bold uppercase tracking-wide px-6 py-4 transition-colors text-sm flex items-center justify-center gap-2"
                  data-testid="checkout-btn"
                >
                  {checkoutLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                  {checkoutLoading ? 'Redirecting...' : 'Proceed to Payment'}
                </button>
                <p className="font-mono text-[10px] text-muted-foreground text-center mt-3">Powered by Stripe. Card + ACH accepted.</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
