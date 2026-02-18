import { useState, useEffect } from 'react';
import { Shield, AlertTriangle, TrendingUp, TrendingDown, Truck, ChevronRight, Activity, RefreshCw } from 'lucide-react';

const API_BASE = process.env.REACT_APP_BACKEND_URL;

export default function SupplyRiskScore() {
  const [risk, setRisk] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedSupplier, setExpandedSupplier] = useState(null);

  const fetchRisk = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('ft_token');
      const res = await fetch(`${API_BASE}/api/intelligence/supply-risk`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) setRisk(await res.json());
    } catch (e) { /* silent */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchRisk(); }, []);

  if (loading) {
    return (
      <div className="bg-[#18181B] border border-border/40 p-8">
        <div className="flex items-center gap-3 mb-4">
          <Shield className="w-5 h-5 text-primary animate-pulse" />
          <h3 className="font-heading text-sm uppercase tracking-wider">Assessing Supply Chain...</h3>
        </div>
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-12 bg-[#27272A] animate-pulse" />)}</div>
      </div>
    );
  }

  if (!risk) return null;

  const { supply_chain_health: health, risk_assessments, airtable_fields_needed } = risk;

  const healthColor = health.status === 'excellent' ? 'text-green-500' : health.status === 'good' ? 'text-blue-500' : health.status === 'at_risk' ? 'text-yellow-500' : 'text-red-500';
  const healthBg = health.status === 'excellent' ? 'bg-green-500/10 border-green-500/30' : health.status === 'good' ? 'bg-blue-500/10 border-blue-500/30' : health.status === 'at_risk' ? 'bg-yellow-500/10 border-yellow-500/30' : 'bg-red-500/10 border-red-500/30';

  return (
    <div className="space-y-6" data-testid="supply-risk-score">
      {/* Health Summary */}
      <div className="bg-[#18181B] border border-border/40 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 border flex items-center justify-center ${healthBg}`}>
              <Shield className={`w-5 h-5 ${healthColor}`} />
            </div>
            <div>
              <h3 className="font-heading text-lg font-bold" data-testid="risk-title">Supply Chain Health</h3>
              <p className="font-mono text-[10px] text-muted-foreground">{health.total_suppliers} suppliers monitored • Airtable-sourced</p>
            </div>
          </div>
          <button onClick={fetchRisk} className="p-2 border border-border/40 hover:border-primary/50 transition-colors" data-testid="risk-refresh">
            <RefreshCw className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className={`border p-4 ${healthBg}`}>
            <p className="font-mono text-[10px] text-muted-foreground uppercase">Health Score</p>
            <p className={`font-mono text-3xl font-bold mt-1 ${healthColor}`} data-testid="health-score">{health.score}</p>
            <p className={`font-mono text-xs ${healthColor} mt-0.5 uppercase`}>{health.status}</p>
          </div>
          <div className="border border-border/40 p-4">
            <p className="font-mono text-[10px] text-muted-foreground uppercase">Suppliers</p>
            <p className="font-mono text-3xl font-bold mt-1">{health.total_suppliers}</p>
            <p className="font-mono text-xs text-muted-foreground mt-0.5">monitored</p>
          </div>
          <div className={`border p-4 ${health.at_risk_suppliers > 0 ? 'border-red-500/30 bg-red-500/5' : 'border-border/40'}`}>
            <p className="font-mono text-[10px] text-muted-foreground uppercase">At Risk</p>
            <p className={`font-mono text-3xl font-bold mt-1 ${health.at_risk_suppliers > 0 ? 'text-red-500' : 'text-green-500'}`}>{health.at_risk_suppliers}</p>
            <p className="font-mono text-xs text-muted-foreground mt-0.5">suppliers</p>
          </div>
          <div className={`border p-4 ${health.critical_alerts > 0 ? 'border-red-500/30 bg-red-500/5' : 'border-border/40'}`}>
            <p className="font-mono text-[10px] text-muted-foreground uppercase">Alerts</p>
            <p className={`font-mono text-3xl font-bold mt-1 ${health.critical_alerts > 0 ? 'text-red-500' : 'text-foreground'}`}>{health.critical_alerts + health.high_alerts}</p>
            <p className="font-mono text-xs text-muted-foreground mt-0.5">{health.critical_alerts} critical</p>
          </div>
        </div>
      </div>

      {/* Risk Assessments */}
      <div className="bg-[#18181B] border border-border/40 overflow-hidden" data-testid="risk-assessments">
        <div className="px-6 py-4 border-b border-border/40">
          <h4 className="font-heading text-sm uppercase tracking-wider">Supplier Risk Assessment</h4>
        </div>
        <div className="divide-y divide-border/10">
          {risk_assessments.map((assessment, i) => {
            const isExpanded = expandedSupplier === i;
            const riskColor = assessment.risk_level === 'critical' ? 'text-red-500' : assessment.risk_level === 'high' ? 'text-orange-500' : assessment.risk_level === 'medium' ? 'text-yellow-500' : 'text-green-500';
            const riskBg = assessment.risk_level === 'critical' ? 'bg-red-500/10' : assessment.risk_level === 'high' ? 'bg-orange-500/10' : assessment.risk_level === 'medium' ? 'bg-yellow-500/10' : 'bg-green-500/10';

            return (
              <div key={i} data-testid={`risk-supplier-${i}`}>
                <button
                  onClick={() => setExpandedSupplier(isExpanded ? null : i)}
                  className="w-full px-6 py-4 flex items-center gap-4 text-left hover:bg-[#27272A]/30 transition-colors"
                >
                  <div className="w-10 h-10 bg-[#27272A] flex items-center justify-center flex-shrink-0">
                    <Truck className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{assessment.supplier_name}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="font-mono text-xs text-muted-foreground">Score: {assessment.performance_score}/100</span>
                      <span className="font-mono text-xs text-muted-foreground flex items-center gap-1">
                        {assessment.volume_trend === 'growing' ? <TrendingUp className="w-3 h-3 text-green-500" /> :
                         assessment.volume_trend === 'declining' ? <TrendingDown className="w-3 h-3 text-red-500" /> :
                         <Activity className="w-3 h-3 text-muted-foreground" />}
                        {assessment.volume_trend}
                        {assessment.volume_change_pct !== 0 && ` (${assessment.volume_change_pct > 0 ? '+' : ''}${assessment.volume_change_pct}%)`}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">{assessment.associated_skus.length} SKUs</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className={`px-3 py-1 ${riskBg} ${riskColor}`}>
                      <p className="font-mono text-xs uppercase font-bold">{assessment.risk_level}</p>
                      <p className="font-mono text-[10px]">Risk: {assessment.risk_score}</p>
                    </div>
                    {assessment.alerts.length > 0 && (
                      <AlertTriangle className="w-4 h-4 text-yellow-500" />
                    )}
                    <ChevronRight className={`w-4 h-4 text-muted-foreground transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-6 pb-6 pl-[72px] space-y-4">
                    {/* Intelligence */}
                    {assessment.intelligence && (
                      <div>
                        <p className="font-mono text-[10px] text-muted-foreground uppercase mb-1">Intelligence Notes</p>
                        <p className="text-sm text-muted-foreground">{assessment.intelligence}</p>
                      </div>
                    )}

                    {/* SKUs */}
                    {assessment.associated_skus.length > 0 && (
                      <div>
                        <p className="font-mono text-[10px] text-muted-foreground uppercase mb-1">Associated SKUs</p>
                        <div className="flex flex-wrap gap-2">
                          {assessment.associated_skus.map(sku => (
                            <span key={sku} className="font-mono text-xs border border-border/40 px-2 py-1">{sku}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Alerts */}
                    {assessment.alerts.length > 0 && (
                      <div>
                        <p className="font-mono text-[10px] text-muted-foreground uppercase mb-2">Active Alerts</p>
                        {assessment.alerts.map((alert, ai) => (
                          <div key={ai} className={`flex items-start gap-2 mb-2 p-2 ${alert.severity === 'critical' ? 'bg-red-500/5 border-l-2 border-red-500' : alert.severity === 'high' ? 'bg-orange-500/5 border-l-2 border-orange-500' : 'bg-yellow-500/5 border-l-2 border-yellow-500'}`}>
                            <AlertTriangle className={`w-3.5 h-3.5 flex-shrink-0 mt-0.5 ${alert.severity === 'critical' ? 'text-red-500' : 'text-yellow-500'}`} />
                            <p className="text-xs">{alert.message}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Mitigations */}
                    {assessment.mitigations.length > 0 && (
                      <div>
                        <p className="font-mono text-[10px] text-muted-foreground uppercase mb-2">Recommended Actions</p>
                        {assessment.mitigations.map((m, mi) => (
                          <div key={mi} className="flex items-start gap-2 mb-1">
                            <div className="w-1.5 h-1.5 bg-primary rounded-full mt-1.5 flex-shrink-0" />
                            <p className="text-xs text-muted-foreground">{m}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Alternatives */}
                    {assessment.alternatives.length > 0 && (
                      <div>
                        <p className="font-mono text-[10px] text-muted-foreground uppercase mb-2">Alternative Suppliers</p>
                        <div className="space-y-2">
                          {assessment.alternatives.map((alt, ai) => (
                            <div key={ai} className="flex items-center justify-between border border-border/20 p-2">
                              <div>
                                <p className="text-xs font-medium">{alt.name}</p>
                                <p className="font-mono text-[10px] text-muted-foreground">{alt.coverage_pct}% SKU coverage</p>
                              </div>
                              <div className="flex items-center gap-1">
                                <div className={`w-2 h-2 rounded-full ${alt.score >= 90 ? 'bg-green-500' : 'bg-yellow-500'}`} />
                                <span className="font-mono text-xs font-bold">{alt.score}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Airtable Fields Guide */}
      {airtable_fields_needed && (
        <div className="bg-[#18181B] border border-border/40 p-6" data-testid="airtable-guide">
          <h4 className="font-heading text-sm uppercase tracking-wider mb-4">Airtable Data Quality Guide</h4>
          <p className="text-xs text-muted-foreground mb-4">Keep these fields updated in Airtable for optimal risk scoring:</p>
          {Object.entries(airtable_fields_needed).map(([table, fields]) => (
            <div key={table} className="mb-4">
              <p className="font-mono text-xs text-primary mb-1">{table.replace('_', ' ')}</p>
              <div className="space-y-1">
                {fields.map((f, i) => (
                  <p key={i} className="text-xs text-muted-foreground pl-3 border-l border-border/40">{f}</p>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
