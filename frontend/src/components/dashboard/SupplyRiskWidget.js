import { useState, useEffect } from 'react';
import { Shield, TrendingUp, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = process.env.REACT_APP_BACKEND_URL;

export default function SupplyRiskWidget() {
  const [riskData, setRiskData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRisk = async () => {
      try {
        const token = localStorage.getItem('ft_token');
        const res = await fetch(`${API_BASE}/api/intelligence/supply-risk`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setRiskData(data);
      } catch (err) {
        console.error("Risk fetch failed", err);
      } finally {
        setLoading(false);
      }
    };

    fetchRisk();
  }, []);

  if (loading) {
    return (
      <div className="bg-[#18181B] border border-border/40 p-6 animate-pulse">
        <div className="h-6 w-1/3 bg-gray-700/50 mb-4 rounded"></div>
        <div className="h-24 w-full bg-gray-700/50 rounded"></div>
      </div>
    );
  }

  if (!riskData) return null;

  const getScoreColor = (score) => {
    if (score < 30) return 'text-green-500';
    if (score < 70) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getProgressColor = (score) => {
    if (score < 30) return 'bg-green-500';
    if (score < 70) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="bg-[#18181B] border border-border/40 p-6 relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
        <Shield className="w-24 h-24 text-primary" />
      </div>

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-heading text-lg font-bold flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Supply Chain Risk
          </h3>
          <span className={`font-mono text-xs px-2 py-1 rounded bg-black/40 border border-white/10 ${getScoreColor(riskData.risk_score)}`}>
            {riskData.risk_score < 30 ? 'Low Risk' : riskData.risk_score < 70 ? 'Moderate Risk' : 'High Risk'}
          </span>
        </div>

        <div className="flex items-end gap-2 mb-2">
           <span className={`text-5xl font-mono font-bold ${getScoreColor(riskData.risk_score)}`}>
             {riskData.risk_score}
           </span>
           <span className="text-sm text-muted-foreground mb-1">/ 100</span>
        </div>

        <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden mb-6">
          <div 
            className={`h-full ${getProgressColor(riskData.risk_score)} transition-all duration-1000 ease-out`}
            style={{ width: `${riskData.risk_score}%` }}
          />
        </div>

        <div className="space-y-3">
           <div className="flex items-center justify-between text-sm border-b border-white/5 pb-2">
             <span className="text-muted-foreground flex items-center gap-2">
               <TrendingUp className="w-3.5 h-3.5" /> Supplier Volatility
             </span>
             <span className="font-mono">{riskData.supplier_volatility || 'Low'}</span>
           </div>
           
           <div className="flex items-center justify-between text-sm border-b border-white/5 pb-2">
             <span className="text-muted-foreground flex items-center gap-2">
               <AlertTriangle className="w-3.5 h-3.5" /> Disruptions
             </span>
             <span className="font-mono">{riskData.active_disruptions || 0}</span>
           </div>

           {riskData.risk_factors && riskData.risk_factors.length > 0 && (
             <div className="mt-4 pt-2">
               <p className="text-xs font-bold text-muted-foreground mb-2 uppercase tracking-wider">Risk Factors</p>
               <ul className="space-y-1">
                 {riskData.risk_factors.map((factor, i) => (
                   <li key={i} className="text-xs text-yellow-500/80 flex items-start gap-1.5">
                     <span className="mt-0.5">•</span> {factor}
                   </li>
                 ))}
               </ul>
             </div>
           )}
        </div>
      </div>
    </div>
  );
}
