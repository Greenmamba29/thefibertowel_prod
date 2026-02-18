import { Link } from 'react-router-dom';
import { useState } from 'react';
import { Menu, X, ShoppingCart, User, ChevronDown } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useCart } from '@/lib/cart';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [industryOpen, setIndustryOpen] = useState(false);
  const { customer, logout } = useAuth();
  const { itemCount } = useCart();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#09090B]/95 backdrop-blur-md border-b border-border/40" data-testid="navbar">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group" data-testid="logo-link">
            <div className="w-8 h-8 bg-primary flex items-center justify-center">
              <span className="font-heading font-bold text-sm text-white">FT</span>
            </div>
            <span className="font-heading text-lg font-bold tracking-tight text-foreground">
              THE<span className="text-primary">FIBER</span>TOWEL
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-8">
            <div className="relative" onMouseEnter={() => setIndustryOpen(true)} onMouseLeave={() => setIndustryOpen(false)}>
              <button className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors duration-200" data-testid="industries-dropdown">
                Industries <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {industryOpen && (
                <div className="absolute top-full left-0 mt-2 w-56 bg-[#18181B] border border-border/40 shadow-2xl py-2">
                  <Link to="/hotels" className="block px-4 py-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-primary/5 transition-colors" data-testid="nav-hotels">Hotels & Hospitality</Link>
                  <Link to="/auto-detailing" className="block px-4 py-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-primary/5 transition-colors" data-testid="nav-auto">Auto Detailing</Link>
                  <Link to="/universities" className="block px-4 py-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-primary/5 transition-colors" data-testid="nav-universities">Universities</Link>
                </div>
              )}
            </div>
            <Link to="/products" className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200" data-testid="nav-products">Products</Link>
            <Link to="/pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200" data-testid="nav-pricing">Pricing</Link>
            <Link to="/contact" className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200" data-testid="nav-contact">Enterprise</Link>
          </div>

          {/* Right Side */}
          <div className="hidden lg:flex items-center gap-4">
            <Link to="/checkout" className="relative p-2 text-muted-foreground hover:text-foreground transition-colors" data-testid="cart-icon">
              <ShoppingCart className="w-5 h-5" />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-[10px] font-bold flex items-center justify-center text-white" data-testid="cart-count">{itemCount}</span>
              )}
            </Link>
            {customer ? (
              <div className="flex items-center gap-3">
                <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="nav-dashboard">Dashboard</Link>
                <button onClick={logout} className="text-sm text-muted-foreground hover:text-destructive transition-colors" data-testid="logout-btn">Logout</button>
              </div>
            ) : (
              <Link to="/auth" className="bg-primary hover:bg-primary/90 text-white text-sm font-bold uppercase tracking-wide px-6 py-2 transition-colors" data-testid="nav-signin">
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile Toggle */}
          <button className="lg:hidden p-2 text-foreground" onClick={() => setOpen(!open)} data-testid="mobile-menu-toggle">
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {open && (
        <div className="lg:hidden bg-[#18181B] border-t border-border/40 py-4 px-6 space-y-3">
          <Link to="/hotels" className="block text-sm py-2 text-muted-foreground" onClick={() => setOpen(false)}>Hotels</Link>
          <Link to="/auto-detailing" className="block text-sm py-2 text-muted-foreground" onClick={() => setOpen(false)}>Auto Detailing</Link>
          <Link to="/universities" className="block text-sm py-2 text-muted-foreground" onClick={() => setOpen(false)}>Universities</Link>
          <Link to="/products" className="block text-sm py-2 text-muted-foreground" onClick={() => setOpen(false)}>Products</Link>
          <Link to="/pricing" className="block text-sm py-2 text-muted-foreground" onClick={() => setOpen(false)}>Pricing</Link>
          <Link to="/contact" className="block text-sm py-2 text-muted-foreground" onClick={() => setOpen(false)}>Enterprise</Link>
          <Link to="/checkout" className="block text-sm py-2 text-muted-foreground" onClick={() => setOpen(false)}>Cart ({itemCount})</Link>
          {customer ? (
            <>
              <Link to="/dashboard" className="block text-sm py-2 text-primary" onClick={() => setOpen(false)}>Dashboard</Link>
              <button onClick={() => { logout(); setOpen(false); }} className="block text-sm py-2 text-destructive">Logout</button>
            </>
          ) : (
            <Link to="/auth" className="block text-sm py-2 text-primary font-bold" onClick={() => setOpen(false)}>Sign In</Link>
          )}
        </div>
      )}
    </nav>
  );
}
