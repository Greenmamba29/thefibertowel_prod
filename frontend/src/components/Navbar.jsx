import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, ShoppingCart, X } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useCart } from '@/lib/cart';
import { hasBackend } from '@/lib/api';

const LINKS = [['/hotels', 'Hotels'], ['/universities', 'Gyms and campuses'], ['/auto-detailing', 'Car detailing'], ...(hasBackend ? [['/products', 'Shop']] : [])];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { customer, logout } = useAuth();
  const { itemCount } = useCart();
  useEffect(() => setOpen(false), [pathname]);

  const links = LINKS.map(([to, label]) => (
    <Link key={to} to={to} aria-current={pathname === to ? 'page' : undefined} className="flex min-h-11 items-center font-medium hover:underline aria-[current]:underline">{label}</Link>
  ));
  const account = hasBackend && (
    <>
      <Link to="/checkout" className="flex min-h-11 items-center gap-2 font-medium" aria-label={`Cart, ${itemCount} items`}><ShoppingCart className="h-5 w-5" />{itemCount > 0 && itemCount.toLocaleString('en-US')}</Link>
      {customer
        ? <><Link to="/dashboard" className="flex min-h-11 items-center font-medium">Orders</Link><button type="button" onClick={logout} className="min-h-11 text-left font-medium">Sign out</button></>
        : <Link to="/auth" className="flex min-h-11 items-center font-medium">Sign in</Link>}
    </>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-white text-ink">
      <div className="wrap flex h-16 items-center justify-between">
        <Link to="/" className="display flex min-h-11 items-center gap-2.5 text-xl">
          <svg viewBox="0 0 28 24" className="h-6 w-7" aria-hidden="true"><rect y="0" width="28" height="7" rx="3.5" fill="#1D3FBF" /><rect y="8.5" width="28" height="7" rx="3.5" fill="#1D3FBF" /><rect y="17" width="28" height="7" rx="3.5" fill="#1D3FBF" /><path d="M11 0h6v24h-6z" fill="#F2B632" /></svg>
          The Fiber Towel
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-[15px] lg:flex">{links}{account}<a href="#quote" className={`btn min-h-10 py-2 ${pathname in { '/': 1, '/hotels': 1, '/universities': 1, '/auto-detailing': 1 } ? '' : 'hidden'}`}>Get a price</a></nav>
        <button type="button" className="-mr-2 flex h-11 w-11 items-center justify-center lg:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && <nav id="menu" aria-label="Main" className="wrap grid gap-1 border-t border-ink/10 py-4 text-lg lg:hidden">{links}{account}</nav>}
    </header>
  );
}
