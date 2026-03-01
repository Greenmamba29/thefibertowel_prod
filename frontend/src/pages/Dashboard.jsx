import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { dashboardApi, orderApi, subscriptionApi } from '@/lib/api';
import { Package, Repeat, DollarSign, TrendingUp, ArrowRight, Pause, Play, Clock, FileText, Brain, RefreshCw, Loader2, Upload, Shield } from 'lucide-react';
import ReorderIntelligence from '@/components/ReorderIntelligence';
import BulkUpload from '@/components/dashboard/BulkUpload';
import SupplyRiskWidget from '@/components/dashboard/SupplyRiskWidget';
import ContractPortal from '@/components/dashboard/ContractPortal';
import InvoiceView from '@/components/dashboard/InvoiceView';
import { toast } from 'sonner';

const API_BASE = process.env.REACT_APP_BACKEND_URL;

export default function Dashboard() {
  const { customer, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [subs, setSubs] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [tab, setTab] = useState('intelligence');
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);

  useEffect(() => {
    if (!authLoading && !customer) navigate('/auth');
  }, [authLoading, customer, navigate]);

  useEffect(() => {
    if (customer) {
      const token = localStorage.getItem('ft_token');
      const headers = { Authorization: `Bearer ${token}` };
      
      dashboardApi.stats().then(r => setStats(r.data)).catch(() => {});
      orderApi.list().then(r => setOrders(r.data.orders || [])).catch(() => {});
      subscriptionApi.list().then(r => setSubs(r.data.subscriptions || [])).catch(() => {});
      
      fetch(`${API_BASE}/api/invoices`, { headers })
        .then(r => r.json())
        .then(d => setInvoices(d.invoices || []))
        .catch(() => {});

      fetch(`${API_BASE}/api/admin/sync/status`, { headers })
        .then(r => r.json())
        .then(d => setSyncStatus(d))
        .catch(() => {});
    }
  }, [customer]);

  const handleSubAction = async (subId, action) => {
    try {
      await subscriptionApi.update(subId, { status: action });
      const res = await subscriptionApi.list();
      setSubs(res.data.subscriptions || []);
      toast.success(`Subscription ${action}`);
    } catch { toast.error('Failed to update subscription'); }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const token = localStorage.getItem('ft_token');
      const res = await fetch(`${API_BASE}/api/admin/sync`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) {
        toast.success('Airtable sync complete');
        const token = localStorage.getItem('ft_token');
        const statusRes = await fetch(`${API_BASE}/api/admin/sync/status`, { headers: { Authorization: `Bearer ${token}` } });
        setSyncStatus(await statusRes.json());
      }
    } catch { toast.error('Sync failed'); }
    finally { setSyncing(false); }
  };

  if (authLoading || !customer) return null;

  const TABS = [
    { key: 'intelligence', label: 'Intelligence', icon: Brain },
    { key: 'overview', label: 'Overview', icon: TrendingUp },
    { key: 'orders', label: 'Orders', icon: Package },
    { key: 'subscriptions', label: 'Subscriptions', icon: Repeat },
    { key: 'invoices', label: 'Invoices', icon: FileText },
    { key: 'enterprise', label: 'Enterprise', icon: Shield },
  ];

  return (
    <main className="pt-20 min-h-screen" data-testid="dashboard-page">
      {/* Header */}
      <div className="border-b border-border/40 px-6">
        <div className="max-w-7xl mx-auto py-8 flex items-center justify-between">
          <div>
            <p className="font-mono text-xs text-primary mb-2">{customer.company_name} &middot; {customer.industry?.replace('_', ' ')}</p>
            <h1 className="font-heading text-3xl md:text-4xl font-bold" data-testid="dashboard-title">Supply Dashboard</h1>
          </div>
          <div className="flex items-center gap-3">
            {syncStatus?.last_sync && (
              <span className="font-mono text-[10px] text-muted-foreground hidden md:block">
                Last sync: {new Date(syncStatus.last_sync.created_at).toLocaleString()}
              </span>
            )}
            <button
              onClick={handleSync}
              disabled={syncing}
              className="flex items-center gap-2 border border-border/40 hover:border-primary/50 px-4 py-2 text-sm font-mono transition-colors disabled:opacity-50"
              data-testid="sync-btn"
            >
              {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              Sync Airtable
            </button>
          </div>
        </div>
      </div>

      {/* Tab Nav */}
      <div className="border-b border-border/40 px-6 overflow-x-auto">
        <div className="max-w-7xl mx-auto flex gap-0">
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`py-3 px-5 text-sm font-mono uppercase tracking-wider border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${tab === t.key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
              data-testid={`tab-${t.key}`}
            >
              <t.icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Intelligence Tab */}
        {tab === 'intelligence' && (
          <div className="space-y-8">
            <ReorderIntelligence />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <SupplyRiskWidget />
              {/* Additional intelligence widgets could go here */}
            </div>
          </div>
        )}

        {/* Overview Tab */}
        {tab === 'overview' && (
          <div className="space-y-8">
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Link to="/products" className="bg-[#18181B] border border-border/40 hover:border-primary/40 p-6 flex items-center justify-between group transition-all" data-testid="quick-new-order">
                <div>
                  <h3 className="font-heading text-lg font-bold group-hover:text-primary transition-colors">Place New Order</h3>
                  <p className="text-sm text-muted-foreground">Browse catalog with tier pricing</p>
                </div>
                <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
              </Link>
              <button 
                onClick={() => setTab('enterprise')}
                className="bg-[#18181B] border border-border/40 hover:border-primary/40 p-6 flex items-center justify-between group transition-all text-left w-full" 
                data-testid="quick-enterprise"
              >
                <div>
                  <h3 className="font-heading text-lg font-bold group-hover:text-primary transition-colors">Enterprise Portal</h3>
                  <p className="text-sm text-muted-foreground">Bulk Upload & Contracts</p>
                </div>
                <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
              </button>
            </div>

            {/* Sync Status */}
            {syncStatus && (
              <div className="bg-[#18181B] border border-border/40 p-6" data-testid="sync-status">
                <h3 className="font-heading text-sm uppercase tracking-wider mb-4">Airtable Integration</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <p className="font-mono text-xs text-muted-foreground">Suppliers Synced</p>
                    <p className="font-mono text-lg font-bold">{syncStatus.suppliers_synced}</p>
                  </div>
                  <div>
                    <p className="font-mono text-xs text-muted-foreground">Pricing Rules</p>
                    <p className="font-mono text-lg font-bold">{syncStatus.pricing_rules_synced}</p>
                  </div>
                  <div>
                    <p className="font-mono text-xs text-muted-foreground">Last Sync</p>
                    <p className="font-mono text-sm">
                      {syncStatus.last_sync ? new Date(syncStatus.last_sync.created_at).toLocaleString() : 'Never'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Orders Tab */}
        {tab === 'orders' && (
          <div data-testid="orders-list">
            <div className="mb-6 flex justify-end">
               <button 
                 onClick={() => setTab('enterprise')}
                 className="flex items-center gap-2 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 px-4 py-2 text-sm font-bold uppercase tracking-wide transition-colors"
               >
                 <Upload className="w-4 h-4" /> Bulk Upload CSV
               </button>
            </div>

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

        {/* Invoices Tab */}
        {tab === 'invoices' && (
          <div data-testid="invoices-list">
            {invoices.length === 0 ? (
              <div className="bg-[#18181B] border border-border/40 p-12 text-center">
                <p className="text-muted-foreground mb-4">No invoices yet</p>
                <p className="text-xs text-muted-foreground">Invoices are automatically generated for each completed order.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {invoices.map(inv => (
                  <InvoiceView key={inv.id} invoice={inv} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Enterprise Tab */}
        {tab === 'enterprise' && (
          <div className="space-y-8" data-testid="enterprise-section">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div>
                <h3 className="font-heading text-2xl font-bold mb-4">Bulk Order</h3>
                <BulkUpload onUploadComplete={() => {
                  toast.success('Orders refreshed');
                  orderApi.list().then(r => setOrders(r.data.orders || [])).catch(() => {});
                  setTab('orders');
                }} />
              </div>
              
              <div>
                <h3 className="font-heading text-2xl font-bold mb-4">Supply Intelligence</h3>
                <SupplyRiskWidget />
              </div>
            </div>

            <div>
              <h3 className="font-heading text-2xl font-bold mb-4">Contract Portal</h3>
              <ContractPortal />
            </div>
          </div>
        )}

      </div>
    </main>
  );
}
