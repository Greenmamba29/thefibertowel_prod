import { useState, useEffect } from 'react';
import { FileText, Download, Loader2, Shield } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = process.env.REACT_APP_BACKEND_URL;

export default function ContractPortal() {
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchContracts = async () => {
      try {
        const token = localStorage.getItem('ft_token');
        const res = await fetch(`${API_BASE}/api/contracts`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setContracts(data.contracts || []);
      } catch (err) {
        toast.error('Failed to load contracts');
      } finally {
        setLoading(false);
      }
    };

    fetchContracts();
  }, []);

  if (loading) {
    return (
      <div className="bg-[#18181B] border border-border/40 p-12 text-center animate-pulse">
        <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-4" />
        <p className="text-muted-foreground">Loading contracts...</p>
      </div>
    );
  }

  if (contracts.length === 0) {
    return (
      <div className="bg-[#18181B] border border-border/40 p-12 text-center">
        <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground mb-4">No enterprise contracts found.</p>
        <button 
          onClick={() => window.location.href = '/contact'}
          className="text-primary hover:underline text-sm font-bold uppercase tracking-wide"
        >
          Request Enterprise Upgrade
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      {contracts.map(contract => (
        <div key={contract.id} className="bg-[#18181B] border border-border/40 p-6 relative overflow-hidden group hover:border-primary/30 transition-colors">
          <div className="flex justify-between items-start mb-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <FileText className="w-5 h-5 text-primary" />
                <h3 className="font-heading text-lg font-bold">Enterprise Agreement</h3>
              </div>
              <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider">
                {contract.company_name} • {new Date(contract.start_date).toLocaleDateString()} - {new Date(contract.end_date).toLocaleDateString()}
              </p>
            </div>
            <span className={`px-3 py-1 text-xs font-bold uppercase tracking-wider rounded ${contract.status === 'active' ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'}`}>
              {contract.status}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-white/5 pt-6">
            <div>
              <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Annual Volume Target</p>
              <p className="font-mono text-xl font-bold">{contract.annual_volume_target.toLocaleString()} Units</p>
              
              {/* Progress Bar */}
              <div className="mt-2 relative h-1.5 bg-black/40 rounded-full overflow-hidden w-full max-w-[150px]">
                <div 
                  className="absolute top-0 left-0 h-full bg-primary" 
                  style={{ width: `${Math.min(contract.volume_progress_pct || 0, 100)}%` }}
                />
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">{contract.volume_progress_pct || 0}% Completed</p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Payment Terms</p>
              <p className="font-mono text-xl font-bold">{contract.payment_terms === 'net_30' ? 'Net-30' : 'Standard'}</p>
              {contract.payment_terms === 'net_30' && (
                <p className="text-[10px] text-green-500 flex items-center gap-1 mt-1">
                  <Shield className="w-3 h-3" /> Credit Approved
                </p>
              )}
            </div>

            <div className="flex items-center justify-end">
              <button 
                className="flex items-center gap-2 border border-border/40 hover:border-primary/50 text-foreground px-4 py-2 text-sm font-bold uppercase tracking-wide transition-colors group-hover:bg-primary/5"
                onClick={() => toast.info('Contract download feature coming soon')}
              >
                <Download className="w-4 h-4" /> Download PDF
              </button>
            </div>
          </div>

          {/* Pricing Overrides */}
          {contract.pricing_overrides && Object.keys(contract.pricing_overrides).length > 0 && (
            <div className="mt-6 pt-6 border-t border-white/5">
              <p className="text-xs text-muted-foreground mb-3 uppercase tracking-wider font-bold">Negotiated Rates</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {Object.entries(contract.pricing_overrides).map(([sku, price]) => (
                  <div key={sku} className="bg-black/20 px-3 py-2 rounded border border-white/5">
                    <p className="text-[10px] text-muted-foreground mb-0.5">{sku}</p>
                    <p className="font-mono text-sm font-bold text-primary">${price.toFixed(2)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
