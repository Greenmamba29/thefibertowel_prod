import { FileText, Download } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = process.env.REACT_APP_BACKEND_URL;

export default function InvoiceView({ invoice }) {
  const handleDownload = async () => {
    try {
      const token = localStorage.getItem('ft_token');
      const res = await fetch(`${API_BASE}/api/invoices/${invoice.id}/pdf`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!res.ok) throw new Error('Download failed');
      
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${invoice.invoice_number}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Invoice downloaded');
    } catch (err) {
      toast.error('Could not download invoice');
    }
  };

  return (
    <div className="bg-[#18181B] border border-border/40 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-3 mb-1">
          <FileText className="w-5 h-5 text-primary" />
          <h4 className="font-heading text-lg font-bold">{invoice.invoice_number}</h4>
        </div>
        <p className="text-sm text-muted-foreground font-mono">
          {new Date(invoice.created_at).toLocaleDateString()} • ${invoice.total.toFixed(2)}
        </p>
        <span className={`inline-block mt-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded ${invoice.status === 'paid' ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'}`}>
          {invoice.status.replace('_', ' ')}
        </span>
      </div>
      
      <button 
        onClick={handleDownload}
        className="flex items-center gap-2 border border-border/40 hover:border-primary/50 text-foreground px-4 py-2 text-sm font-bold uppercase tracking-wide transition-colors hover:bg-primary/5 whitespace-nowrap"
      >
        <Download className="w-4 h-4" /> Download PDF
      </button>
    </div>
  );
}
