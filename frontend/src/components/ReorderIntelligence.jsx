import { useState, useEffect } from 'react';
import { productApi } from '@/lib/api';
import { Brain, TrendingUp, TrendingDown, Clock, Zap, AlertTriangle, Info, ChevronRight, RefreshCw, Truck } from 'lucide-react';

const API_BASE = process.env.REACT_APP_BACKEND_URL;

export default function ReorderIntelligence() {
  const [intel, setIntel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  const fetchIntel = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('ft_token');
      const res = await fetch(`${API_BASE}/api/intelligence/customer`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) setIntel(await res.json());
    } catch (e) { /* silent */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchIntel(); }, []);

  if (loading) {
    return (
      <div className="bg-[#18181B] border border-border/40 p-8">
        <div className="flex items-center gap-3 mb-4">
          <Brain className="w-5 h-5 text-primary animate-pulse" />
          <h3 className="font-heading text-sm uppercase tracking-wider">Analyzing Order Patterns...</h3>
        </div>
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-12 bg-[#27272A] animate-pulse" />)}
        </div>
      </div>
    );
  }

  if (!intel || intel.summary?.total_orders === 0) {
    return (
      <div className="bg-[#18181B] border border-border/40 p-8" data-testid="intelligence-empty">
        <div className="flex items-center gap-3 mb-4">
          <Brain className="w-5 h-5 text-primary" />
          <h3 className="font-heading text-sm uppercase tracking-wider">Reorder Intelligence</h3>
        </div>
        <p className="text-sm text-muted-foreground">Place your first order to unlock AI-powered reorder predictions, tier optimization, and savings analysis.</p>
      </div>
    );
  }

  const { summary, timing, recommendations, supplier_intelligence, consumption, cost_optimization, quantity_optimization } = intel;

  const priorityConfig = {
    critical: { color: 'text-red-500', bg: 'bg-red-500/10', border: 'border-red-500/30', icon: AlertTriangle },
    high: { color: 'text-orange-500', bg: 'bg-orange-500/10', border: 'border-orange-500/30', icon: AlertTriangle },
    medium: { color: 'text-yellow-500', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', icon: Zap },
    low: { color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/30', icon: Info },
    info: { color: 'text-green-500', bg: 'bg-green-500/10', border: 'border-green-500/30', icon: TrendingUp },
  };

  const trendIcon = consumption?.trend === 'growing'
    ? <TrendingUp className="w-4 h-4 text-green-500" />
    : consumption?.trend === 'declining'
    ? <TrendingDown className="w-4 h-4 text-red-500" />
    : <div className="w-4 h-4 rounded-full bg-muted-foreground/30" />;

  return (
    <div className="space-y-6" data-testid="reorder-intelligence">
      {/* Header */}
      <div className="bg-[#18181B] border border-border/40 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Brain className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-heading text-lg font-bold" data-testid="intel-title">Reorder Intelligence</h3>
              <p className="font-mono text-[10px] text-muted-foreground">Multi-layer analysis • {summary.total_orders} orders analyzed</p>
            </div>
          </div>
          <button onClick={fetchIntel} className="p-2 border border-border/40 hover:border-primary/50 transition-colors" data-testid="intel-refresh">
            <RefreshCw className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard label="Avg Order Value" value={`$${summary.avg_order_value?.toFixed(0)}`} sub="per order" />
          <MetricCard label="Order Cycle" value={`${timing?.avg_frequency_days || '—'}d`} sub={timing?.confidence === 'high' ? 'high confidence' : timing?.confidence || ''} />
          <MetricCard
            label="Next Reorder"
            value={timing?.days_until_next > 0 ? `${timing.days_until_next}d` : 'Now'}
            sub={timing?.urgency || ''}
            urgent={timing?.urgency === 'overdue' || timing?.urgency === 'urgent'}
          />
          <MetricCard
            label="Potential Savings"
            value={`$${summary.potential_savings?.toFixed(0)}`}
            sub="via tier optimization"
            highlight
          />
        </div>
      </div>

      {/* Recommendations */}
      {recommendations?.length > 0 && (
        <div className="bg-[#18181B] border border-border/40 overflow-hidden" data-testid="intel-recommendations">
          <div className="px-6 py-4 border-b border-border/40">
            <h4 className="font-heading text-sm uppercase tracking-wider">Actionable Recommendations</h4>
          </div>
          <div className="divide-y divide-border/10">
            {recommendations.map((rec, i) => {
              const config = priorityConfig[rec.priority] || priorityConfig.info;
              const IconComp = config.icon;
              const isExpanded = expanded === i;

              return (
                <div key={i} className="group" data-testid={`rec-${i}`}>
                  <button
                    onClick={() => setExpanded(isExpanded ? null : i)}
                    className="w-full px-6 py-4 flex items-start gap-4 text-left hover:bg-[#27272A]/30 transition-colors"
                  >
                    <div className={`w-8 h-8 ${config.bg} border ${config.border} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                      <IconComp className={`w-4 h-4 ${config.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`font-mono text-[10px] uppercase ${config.color}`}>{rec.priority}</span>
                        <span className="font-mono text-[10px] text-muted-foreground">{rec.type?.replace('_', ' ')}</span>
                      </div>
                      <p className="text-sm font-medium">{rec.title}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {rec.impact && <span className="font-mono text-xs text-primary hidden md:block">{rec.impact}</span>}
                      <ChevronRight className={`w-4 h-4 text-muted-foreground transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                    </div>
                  </button>
                  {isExpanded && (
                    <div className="px-6 pb-4 pl-[72px]">
                      <p className="text-sm text-muted-foreground mb-3">{rec.description}</p>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-primary bg-primary/5 border border-primary/20 px-3 py-1">{rec.action}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quantity Optimization */}
      {quantity_optimization?.recommendations?.length > 0 && (
        <div className="bg-[#18181B] border border-border/40 overflow-hidden" data-testid="intel-qty-opt">
          <div className="px-6 py-4 border-b border-border/40">
            <h4 className="font-heading text-sm uppercase tracking-wider">Tier Upgrade Opportunities</h4>
          </div>
          <div className="divide-y divide-border/10">
            {quantity_optimization.recommendations.map((opt, i) => (
              <div key={i} className="px-6 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-primary">{opt.sku}</p>
                  <p className="text-sm font-medium truncate">{opt.product_title}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    Current: {opt.current_avg_quantity} units @ ${opt.current_unit_price?.toFixed(2)}
                  </p>
                </div>
                <div className="flex items-center gap-4 flex-shrink-0">
                  <div className="text-center">
                    <p className="font-mono text-xs text-muted-foreground">Suggested</p>
                    <p className="font-mono text-sm font-bold">{opt.suggested_quantity}+</p>
                  </div>
                  <div className="w-px h-8 bg-border/40" />
                  <div className="text-center">
                    <p className="font-mono text-xs text-muted-foreground">New Price</p>
                    <p className="font-mono text-sm font-bold text-primary">${opt.suggested_unit_price?.toFixed(2)}</p>
                  </div>
                  <div className="w-px h-8 bg-border/40" />
                  <div className="text-center">
                    <p className="font-mono text-xs text-muted-foreground">Save</p>
                    <p className="font-mono text-sm font-bold text-green-500">{opt.price_reduction_pct}%</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Supplier Intelligence */}
      {supplier_intelligence?.total_suppliers > 0 && (
        <div className="bg-[#18181B] border border-border/40 overflow-hidden" data-testid="intel-suppliers">
          <div className="px-6 py-4 border-b border-border/40 flex items-center justify-between">
            <h4 className="font-heading text-sm uppercase tracking-wider">Supplier Intelligence</h4>
            <span className="font-mono text-xs text-muted-foreground">Avg Score: {supplier_intelligence.avg_performance}/100</span>
          </div>
          <div className="divide-y divide-border/10">
            {supplier_intelligence.suppliers?.map((s, i) => (
              <div key={i} className="px-6 py-4 flex items-center gap-4">
                <div className="w-10 h-10 bg-[#27272A] flex items-center justify-center flex-shrink-0">
                  <Truck className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{s.name}</p>
                  <p className="font-mono text-xs text-muted-foreground truncate">{s.intelligence?.slice(0, 80)}...</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <div className={`w-2 h-2 rounded-full ${s.performance_score >= 90 ? 'bg-green-500' : s.performance_score >= 70 ? 'bg-yellow-500' : 'bg-red-500'}`} />
                  <span className="font-mono text-sm font-bold">{s.performance_score}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Consumption Trend */}
      <div className="bg-[#18181B] border border-border/40 p-6" data-testid="intel-consumption">
        <div className="flex items-center gap-3 mb-4">
          {trendIcon}
          <h4 className="font-heading text-sm uppercase tracking-wider">Consumption Pattern</h4>
          <span className={`font-mono text-xs px-2 py-0.5 ${consumption?.trend === 'growing' ? 'bg-green-500/10 text-green-500' : consumption?.trend === 'declining' ? 'bg-red-500/10 text-red-500' : 'bg-muted text-muted-foreground'}`}>
            {consumption?.trend}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <p className="font-mono text-xs text-muted-foreground">Total Units</p>
            <p className="font-mono text-xl font-bold">{consumption?.total_units?.toLocaleString()}</p>
          </div>
          <div>
            <p className="font-mono text-xs text-muted-foreground">Total Spend</p>
            <p className="font-mono text-xl font-bold text-primary">${consumption?.total_spend?.toFixed(0)}</p>
          </div>
          <div>
            <p className="font-mono text-xs text-muted-foreground">Unique SKUs</p>
            <p className="font-mono text-xl font-bold">{summary?.unique_skus}</p>
          </div>
        </div>

        {/* SKU Breakdown */}
        {consumption?.sku_breakdown && Object.keys(consumption.sku_breakdown).length > 0 && (
          <div className="mt-6 space-y-2">
            <p className="font-mono text-xs text-muted-foreground mb-2">SKU Volume Distribution</p>
            {Object.entries(consumption.sku_breakdown).map(([sku, data]) => {
              const pct = consumption.total_units > 0 ? (data.total_quantity / consumption.total_units * 100) : 0;
              return (
                <div key={sku} className="flex items-center gap-3">
                  <span className="font-mono text-xs text-primary w-28 flex-shrink-0">{sku}</span>
                  <div className="flex-1 h-2 bg-[#27272A] overflow-hidden">
                    <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="font-mono text-xs text-muted-foreground w-20 text-right">{data.total_quantity?.toLocaleString()} units</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function MetricCard({ label, value, sub, urgent, highlight }) {
  return (
    <div className={`border p-4 ${urgent ? 'border-red-500/30 bg-red-500/5' : highlight ? 'border-primary/30 bg-primary/5' : 'border-border/40'}`}>
      <p className="font-mono text-[10px] text-muted-foreground uppercase">{label}</p>
      <p className={`font-mono text-2xl font-bold mt-1 ${urgent ? 'text-red-500' : highlight ? 'text-primary' : 'text-foreground'}`}>{value}</p>
      {sub && <p className="font-mono text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  );
}
