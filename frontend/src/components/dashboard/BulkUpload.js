import { useState, useCallback } from 'react';
import { Upload, FileText, Check, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = process.env.REACT_APP_BACKEND_URL;

export default function BulkUpload({ onUploadComplete }) {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (file) => {
    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      toast.error('Please upload a CSV file');
      return;
    }
    setFile(file);
    setUploadResult(null);
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = localStorage.getItem('ft_token');
      const res = await fetch(`${API_BASE}/api/orders/bulk-upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();
      
      if (res.ok && data.success) {
        setUploadResult({ success: true, ...data });
        toast.success(`Bulk order created: ${data.items_count} items`);
        if (onUploadComplete) onUploadComplete();
      } else {
        setUploadResult({ success: false, errors: data.errors || [data.detail || 'Upload failed'] });
        toast.error('Upload failed');
      }
    } catch (err) {
      toast.error('Network error during upload');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-[#18181B] border border-border/40 p-6">
      <h3 className="font-heading text-xl font-bold mb-4">Bulk Order Upload</h3>
      <p className="text-sm text-muted-foreground mb-6">
        Upload a CSV file with columns <code className="bg-black/30 px-1 rounded">sku</code> and <code className="bg-black/30 px-1 rounded">quantity</code>.
      </p>

      {!uploadResult ? (
        <div 
          className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${dragActive ? 'border-primary bg-primary/5' : 'border-border/40 hover:border-primary/40'}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input 
            type="file" 
            id="csv-upload" 
            className="hidden" 
            accept=".csv"
            onChange={handleChange}
          />
          
          <label htmlFor="csv-upload" className="cursor-pointer flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-border/20 flex items-center justify-center">
              {file ? <FileText className="w-6 h-6 text-primary" /> : <Upload className="w-6 h-6 text-muted-foreground" />}
            </div>
            
            <div>
              {file ? (
                <>
                  <p className="font-mono text-sm font-bold text-foreground">{file.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">{(file.size / 1024).toFixed(1)} KB</p>
                </>
              ) : (
                <>
                  <p className="font-bold text-sm">Click to upload or drag and drop</p>
                  <p className="text-xs text-muted-foreground mt-1">CSV files only</p>
                </>
              )}
            </div>
          </label>

          {file && (
            <div className="mt-6">
              <button 
                onClick={handleUpload}
                disabled={uploading}
                className="bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wide px-6 py-2 text-sm transition-colors disabled:opacity-50 flex items-center gap-2 mx-auto"
              >
                {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
                {uploading ? 'Processing...' : 'Process Order'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className={`p-6 border rounded-lg ${uploadResult.success ? 'bg-green-500/5 border-green-500/20' : 'bg-red-500/5 border-red-500/20'}`}>
          <div className="flex items-start gap-4">
            {uploadResult.success ? (
              <Check className="w-6 h-6 text-green-500 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-6 h-6 text-red-500 flex-shrink-0" />
            )}
            <div>
              <h4 className={`font-bold mb-2 ${uploadResult.success ? 'text-green-500' : 'text-red-500'}`}>
                {uploadResult.success ? 'Upload Successful' : 'Upload Failed'}
              </h4>
              
              {uploadResult.success ? (
                <div className="space-y-1 text-sm text-muted-foreground">
                  <p>Order ID: <span className="font-mono text-foreground">{uploadResult.order_id}</span></p>
                  <p>Invoice: <span className="font-mono text-foreground">{uploadResult.invoice_number}</span></p>
                  <p>Total Items: <span className="font-mono text-foreground">{uploadResult.items_count}</span></p>
                  <p>Total Value: <span className="font-mono text-foreground">${uploadResult.total.toFixed(2)}</span></p>
                  {uploadResult.errors?.length > 0 && (
                     <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded">
                        <p className="text-yellow-500 text-xs font-bold mb-1">Warnings:</p>
                        <ul className="list-disc list-inside text-xs text-yellow-500/80">
                          {uploadResult.errors.map((err, i) => <li key={i}>{err}</li>)}
                        </ul>
                     </div>
                  )}
                </div>
              ) : (
                <ul className="list-disc list-inside text-sm text-red-400 space-y-1">
                  {uploadResult.errors.map((err, i) => <li key={i}>{err}</li>)}
                </ul>
              )}
              
              <button 
                onClick={() => { setFile(null); setUploadResult(null); }}
                className="mt-6 text-xs uppercase tracking-wider font-bold text-muted-foreground hover:text-foreground underline"
              >
                Upload Another File
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
