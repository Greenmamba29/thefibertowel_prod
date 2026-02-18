import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { Building2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

export default function Auth() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [company, setCompany] = useState('');
  const [industry, setIndustry] = useState('hotel');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        toast.success('Welcome back');
      } else {
        await register({ email, password, company_name: company, industry });
        toast.success('Account created');
      }
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="pt-20 min-h-screen flex items-center justify-center px-6" data-testid="auth-page">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-primary flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-6 h-6 text-white" />
          </div>
          <h1 className="font-heading text-3xl font-bold mb-2" data-testid="auth-title">
            {mode === 'login' ? 'Sign In' : 'Create B2B Account'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {mode === 'login' ? 'Access your supply dashboard' : 'Start ordering with tier pricing'}
          </p>
        </div>

        <div className="bg-[#18181B] border border-border/40 p-8">
          {/* Mode Toggle */}
          <div className="flex mb-8 border border-border/40">
            <button
              onClick={() => setMode('login')}
              className={`flex-1 py-2.5 text-sm font-mono uppercase tracking-wider transition-colors ${mode === 'login' ? 'bg-primary text-white' : 'text-muted-foreground hover:text-foreground'}`}
              data-testid="login-tab"
            >
              Sign In
            </button>
            <button
              onClick={() => setMode('register')}
              className={`flex-1 py-2.5 text-sm font-mono uppercase tracking-wider transition-colors ${mode === 'register' ? 'bg-primary text-white' : 'text-muted-foreground hover:text-foreground'}`}
              data-testid="register-tab"
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="font-mono text-xs text-muted-foreground block mb-1.5">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-[#09090B] border border-border/40 px-4 py-3 text-sm font-mono text-foreground focus:border-primary/50 focus:outline-none"
                placeholder="procurement@company.com"
                data-testid="email-input"
              />
            </div>
            <div>
              <label className="font-mono text-xs text-muted-foreground block mb-1.5">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-[#09090B] border border-border/40 px-4 py-3 text-sm font-mono text-foreground focus:border-primary/50 focus:outline-none"
                placeholder="Min 6 characters"
                data-testid="password-input"
              />
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <label className="font-mono text-xs text-muted-foreground block mb-1.5">Company Name</label>
                  <input
                    type="text"
                    required
                    value={company}
                    onChange={e => setCompany(e.target.value)}
                    className="w-full bg-[#09090B] border border-border/40 px-4 py-3 text-sm font-mono text-foreground focus:border-primary/50 focus:outline-none"
                    placeholder="Your organization"
                    data-testid="company-input"
                  />
                </div>
                <div>
                  <label className="font-mono text-xs text-muted-foreground block mb-1.5">Industry</label>
                  <select
                    value={industry}
                    onChange={e => setIndustry(e.target.value)}
                    className="w-full bg-[#09090B] border border-border/40 px-4 py-3 text-sm font-mono text-foreground focus:border-primary/50 focus:outline-none appearance-none cursor-pointer"
                    data-testid="industry-select"
                  >
                    <option value="hotel">Hotels & Hospitality</option>
                    <option value="auto_detailing">Auto Detailing</option>
                    <option value="university">Universities & Facilities</option>
                    <option value="property_management">Property Management</option>
                    <option value="general">Other</option>
                  </select>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-bold uppercase tracking-wide px-6 py-4 transition-colors text-sm flex items-center justify-center gap-2"
              data-testid="auth-submit-btn"
            >
              {loading ? 'Processing...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Enterprise accounts with custom pricing?{' '}
          <Link to="/contact" className="text-primary hover:underline">Contact sales</Link>
        </p>
      </div>
    </main>
  );
}
