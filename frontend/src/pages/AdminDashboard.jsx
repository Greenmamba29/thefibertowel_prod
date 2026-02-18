import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import { Users, DollarSign, Package, TrendingUp, Shield, Activity, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = process.env.REACT_APP_BACKEND_URL;

export default function AdminDashboard() {
  const { customer, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [contracts, setContracts] = useState([]);

  useEffect(() => {
    if (!authLoading && (!customer || customer.role !== 'admin')) {
      navigate('/auth'); // Or unauthorized page
    }
  }, [authLoading, customer, navigate]);

  useEffect(() => {
    if (customer?.role === 'admin') {
      const fetchData = async () => {
        try {
          const token = localStorage.getItem('ft_token');
          const headers = { Authorization: `Bearer ${token}` };

          const [analyticsRes, customersRes, contractsRes] = await Promise.all([
            fetch(`${API_BASE}/api/admin/analytics`, { headers }),
            fetch(`${API_BASE}/api/admin/customers`, { headers }),
            fetch(`${API_BASE}/api/admin/contracts/pending`, { headers })
          ]);

          const analyticsData = await analyticsRes.json();
          const customersData = await customersRes.json();
          const contractsData = await contractsRes.json();

          setStats(analyticsData);
          setCustomers(customersData.customers || []);
          setContracts(contractsData.contracts || []);
        } catch (err) {
          toast.error('Failed to load admin data');
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    }
  }, [customer]);

  const handleApproveContract = async (id) => {
    try {
      const token = localStorage.getItem('ft_token');
      const res = await fetch(`${API_BASE}/api/admin/contracts/${id}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('Contract approved');
        setContracts(prev => prev.filter(c => c.id !== id));
      } else {
        toast.error('Approval failed');
      }
    } catch (err) {
      toast.error('Error approving contract');
    }
  };

  if (loading || !stats) {
    return (
      <div className="min-h-screen bg-[#0F0F0F] flex items-center justify-center text-white">
        <Activity className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-white pt-24 px-8 pb-12">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-12">
          <h1 className="font-heading text-4xl font-bold">Admin Dashboard</h1>
          <span className="bg-primary/20 text-primary px-3 py-1 rounded text-xs font-mono uppercase tracking-wider">
            Full Access Mode
          </span>
        </div>

        {/* 1. KEY METRICS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
          {[
            { label: 'Total Revenue', value: `$${stats.total_revenue.toLocaleString()}`, icon: DollarSign, color: 'text-green-500' },
            { label: 'Monthly Recurring', value: `$${stats.mrr.toLocaleString()}`, icon: RefreshCw, color: 'text-blue-500' },
            { label: 'Active Customers', value: stats.total_customers, icon: Users, color: 'text-yellow-500' },
            { label: 'Pending Contracts', value: contracts.length, icon: Shield, color: 'text-red-500' },
          ].map((metric, i) => (
            <div key={i} className="bg-[#18181B] border border-white/10 p-6 rounded-lg">
              <div className="flex items-center justify-between mb-4">
                <metric.icon className={`w-6 h-6 ${metric.color}`} />
                <TrendingUp className="w-4 h-4 text-gray-500" />
              </div>
              <p className="text-sm text-gray-400 font-mono uppercase">{metric.label}</p>
              <p className="text-3xl font-bold font-mono mt-1">{metric.value}</p>
            </div>
          ))}
        </div>

        {/* 2. CHARTS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          <div className="bg-[#18181B] border border-white/10 p-6 rounded-lg">
            <h3 className="font-heading text-xl font-bold mb-6">Revenue Trend (30 Days)</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.revenue_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis dataKey="date" stroke="#666" fontSize={10} tickFormatter={(str) => str.slice(5)} />
                  <YAxis stroke="#666" fontSize={10} />
                  <Tooltip contentStyle={{ backgroundColor: '#18181B', borderColor: '#333' }} />
                  <Line type="monotone" dataKey="revenue" stroke="#1B4DFF" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#18181B] border border-white/10 p-6 rounded-lg">
            <h3 className="font-heading text-xl font-bold mb-6">Order Volume</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.revenue_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                  <XAxis dataKey="date" stroke="#666" fontSize={10} tickFormatter={(str) => str.slice(5)} />
                  <YAxis stroke="#666" fontSize={10} />
                  <Tooltip cursor={{fill: '#333'}} contentStyle={{ backgroundColor: '#18181B', borderColor: '#333' }} />
                  <Bar dataKey="orders" fill="#F97316" radius={[4, 4, 0, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* 3. PENDING ACTIONS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Pending Contracts */}
          <div className="lg:col-span-2 bg-[#18181B] border border-white/10 rounded-lg overflow-hidden">
            <div className="p-6 border-b border-white/10 flex justify-between items-center">
              <h3 className="font-heading text-xl font-bold">Pending Contracts</h3>
              <span className="bg-red-500/10 text-red-500 text-xs px-2 py-1 rounded font-mono">{contracts.length} Pending</span>
            </div>
            
            {contracts.length === 0 ? (
              <div className="p-12 text-center text-gray-500 text-sm">No pending contracts to review.</div>
            ) : (
              <div className="divide-y divide-white/5">
                {contracts.map(contract => (
                  <div key={contract.id} className="p-6 hover:bg-white/5 transition-colors flex justify-between items-center">
                    <div>
                      <p className="font-bold text-white">{contract.company_name}</p>
                      <p className="text-xs text-gray-400 font-mono mt-1">
                        Target: {contract.annual_volume_target.toLocaleString()} units • Terms: {contract.payment_terms}
                      </p>
                    </div>
                    <button 
                      onClick={() => handleApproveContract(contract.id)}
                      className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 text-xs font-bold uppercase tracking-wide rounded transition-colors"
                    >
                      Approve & Upgrade
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* User Management (Simplified) */}
          <div className="bg-[#18181B] border border-white/10 rounded-lg overflow-hidden flex flex-col">
            <div className="p-6 border-b border-white/10">
              <h3 className="font-heading text-xl font-bold">Active Customers</h3>
            </div>
            <div className="flex-1 overflow-y-auto max-h-[400px]">
              {customers.map(user => (
                <div key={user.id} className="p-4 border-b border-white/5 hover:bg-white/5 transition-colors">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-sm text-white">{user.company_name || 'Individual Buyer'}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-mono uppercase ${user.tier === 'enterprise' ? 'bg-purple-500/20 text-purple-400' : 'bg-gray-700 text-gray-300'}`}>
                      {user.tier}
                    </span>
                  </div>
                </div>
              ))}
            </div>
             <div className="p-4 bg-white/5 text-center">
                <button className="text-xs text-primary hover:underline uppercase tracking-wide font-bold">View All Customers</button>
             </div>
          </div>

        </div>
      </div>
    </div>
  );
}
