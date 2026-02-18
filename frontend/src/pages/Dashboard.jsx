import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { dashboardApi, orderApi, subscriptionApi } from '@/lib/api';
import { Package, Repeat, DollarSign, TrendingUp, ArrowRight, Pause, Play, Clock } from 'lucide-react';

export default function Dashboard() {
  const { customer, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [subs, setSubs] = useState([]);
  const [tab, setTab] = useState('overview');

  useEffect(() => {
    if (!authLoading && !customer) navigate('/auth');
  }, [authLoading, customer, navigate]);

  useEffect(() => {
    if (customer) {
      dashboardApi.stats().then(r => setStats(r.data)).catch(() => {});
      orderApi.list().then(r => setOrders(r.data.orders || [])).catch(() => {});
      subscriptionApi.list().then(r => setSubs(r.data.subscriptions || [])).catch(() => {});
    }
  }, [customer]);

  const handleSubAction = async (subId, action) => {
    try {
      await subscriptionApi.update(subId, { status: action });
      const res = await subscriptionApi.list();
      setSubs(res.data.subscriptions || []);
    } catch (e) { /* silent */ }
  };

  if (authLoading || !customer) return null;

  const TABS = [
    { key: 'overview', label: 'Overview' },
    { key: 'orders', label: 'Orders' },
    { key: 'subscriptions', label: 'Subscriptions' },
  ];

  return (
    <main className="pt-20 min-h-screen" data-testid="dashboard-page">
      {/* Header */}
      <div className="border-b border-border/40 px-6">
        <div className="max-w-7xl mx-auto py-8">
          <p className="font-mono text-xs text-primary mb-2">{customer.company_name} &middot; {customer.industry?.replace('_', ' ')}</p>
          <h1 className="font-heading text-3xl md:text-4xl font-bold" data-testid="dashboard-title">Supply Dashboard</h1>
        </div>
      </div>

      {/* Tab Nav */}
      <div className="border-b border-border/40 px-6">
        <div className="max-w-7xl mx-auto flex gap-0">
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`py-3 px-6 text-sm font-mono uppercase tracking-wider border-b-2 transition-colors ${tab === t.key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
              data-testid={`tab-${t.key}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Overview Tab */}
        {tab === 'overview' && (
          <div className="space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4" data-testid="stats-grid">
              {[
                { icon: Package, label: 'Total Orders', value: stats?.total_orders || 0, color: 'text-primary' },
                { icon: Repeat, label: 'Active Subscriptions', value: stats?.active_subscriptions || 0, color: 'text-green-500' },
                { icon: DollarSign, label: 'Total Spent', value: `$${(stats?.total_spent || 0).toFixed(2)}`, color: 'text-primary' },
                { icon: TrendingUp, label: 'Account Tier', value: (stats?.tier || 'standard').toUpperCase(), color: 'text-yellow-500' },
              ].map((s, i) => (
                <div key={i} className="bg-[#18181B] border border-border/40 p-6" data-testid={`stat-${i}`}>
                  <s.icon className={`w-5 h-5 ${s.color} mb-3`} strokeWidth={1.5} />
                  <p className="font-mono text-xs text-muted-foreground">{s.label}</p>
                  <p className={`font-mono text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
                </div>
              ))}
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Link to="/products" className="bg-[#18181B] border border-border/40 hover:border-primary/40 p-6 flex items-center justify-between group transition-all" data-testid="quick-new-order">
                <div>
                  <h3 className="font-heading text-lg font-bold group-hover:text-primary transition-colors">Place New Order</h3>
                  <p className="text-sm text-muted-foreground">Browse catalog with tier pricing</p>
                </div>
                <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
              </Link>
              <Link to="/contact" className="bg-[#18181B] border border-border/40 hover:border-primary/40 p-6 flex items-center justify-between group transition-all" data-testid="quick-enterprise">
                <div>
                  <h3 className="font-heading text-lg font-bold group-hover:text-primary transition-colors">Enterprise Upgrade</h3>
                  <p className="text-sm text-muted-foreground">Custom pricing & Net-30 terms</p>
                </div>
                <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
              </Link>
            </div>

            {/* Recent Orders Preview */}
            {orders.length > 0 && (
              <div className="bg-[#18181B] border border-border/40 overflow-hidden">
                <div className="px-6 py-4 border-b border-border/40 flex items-center justify-between">
                  <h3 className="font-heading text-sm uppercase tracking-wider">Recent Orders</h3>
                  <button onClick={() => setTab('orders')} className="font-mono text-xs text-primary hover:underline">View all</button>
                </div>
                <div className="divide-y divide-border/10">
                  {orders.slice(0, 3).map(order => (
                    <div key={order.id} className="px-6 py-4 flex items-center justify-between">
                      <div>
                        <p className="font-mono text-sm">{order.id.slice(0, 8)}...</p>
                        <p className="font-mono text-xs text-muted-foreground">{new Date(order.created_at).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-sm font-bold text-primary">${order.total?.toFixed(2)}</p>
                        <p className={`font-mono text-xs ${order.status === 'confirmed' ? 'text-green-500' : 'text-yellow-500'}`}>{order.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Orders Tab */}
        {tab === 'orders' && (
          <div data-testid="orders-list">
            {orders.length === 0 ? (
              <div className="bg-[#18181B] border border-border/40 p-12 text-center">
                <p className="text-muted-foreground mb-4">No orders yet</p>
                <Link to="/products" className="text-primary font-mono text-sm hover:underline">Place your first order</Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map(order => (
                  <div key={order.id} className="bg-[#18181B] border border-border/40 p-6" data-testid={`order-${order.id.slice(0,8)}`}>
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="font-mono text-sm font-bold">Order #{order.id.slice(0, 8)}</p>
                        <p className="font-mono text-xs text-muted-foreground">{new Date(order.created_at).toLocaleString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-lg font-bold text-primary">${order.total?.toFixed(2)}</p>
                        <span className={`font-mono text-xs px-2 py-0.5 ${order.status === 'confirmed' ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'}`}>
                          {order.status}
                        </span>
                      </div>
                    </div>
                    {order.items && (
                      <div className="space-y-2">
                        {order.items.map((item, i) => (
                          <div key={i} className="flex items-center justify-between text-sm border-t border-border/10 pt-2">
                            <span className="text-muted-foreground">{item.title || item.sku}</span>
                            <span className="font-mono">{item.quantity}x ${item.unit_price?.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Subscriptions Tab */}
        {tab === 'subscriptions' && (
          <div data-testid="subscriptions-list">
            {subs.length === 0 ? (
              <div className="bg-[#18181B] border border-border/40 p-12 text-center">
                <p className="text-muted-foreground mb-4">No active subscriptions</p>
                <Link to="/products" className="text-primary font-mono text-sm hover:underline">Set up auto-reorder</Link>
              </div>
            ) : (
              <div className="space-y-4">
                {subs.map(sub => (
                  <div key={sub.id} className="bg-[#18181B] border border-border/40 p-6" data-testid={`sub-${sub.id.slice(0,8)}`}>
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-primary" />
                          <p className="font-mono text-sm font-bold">Every {sub.frequency_days} days</p>
                        </div>
                        <p className="font-mono text-xs text-muted-foreground mt-1">Next: {new Date(sub.next_order_date).toLocaleDateString()}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <p className="font-mono text-lg font-bold text-primary">${sub.total_per_cycle?.toFixed(2)}/cycle</p>
                        <span className={`font-mono text-xs px-2 py-0.5 ${sub.status === 'active' ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'}`}>
                          {sub.status}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-4">
                      {sub.status === 'active' ? (
                        <button onClick={() => handleSubAction(sub.id, 'paused')} className="font-mono text-xs border border-border/40 hover:border-yellow-500/50 text-muted-foreground px-3 py-1.5 flex items-center gap-1 transition-colors">
                          <Pause className="w-3 h-3" /> Pause
                        </button>
                      ) : (
                        <button onClick={() => handleSubAction(sub.id, 'active')} className="font-mono text-xs border border-border/40 hover:border-green-500/50 text-muted-foreground px-3 py-1.5 flex items-center gap-1 transition-colors">
                          <Play className="w-3 h-3" /> Resume
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
