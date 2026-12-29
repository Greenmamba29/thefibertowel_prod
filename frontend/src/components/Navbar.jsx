import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, ShoppingCart, X } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useCart } from '@/lib/cart';
import { hasBackend } from '@/lib/api';

const LINKS = [['/#towels', 'Towels'], ['/#count', 'How many'], ['/washing', 'Washing'], ...(hasBackend ? [['/products', 'Shop']] : [])];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();
  const { customer, logout } = useAuth();
  const { itemCount } = useCart();
  useEffect(() => setOpen(false), [pathname, hash]);

  const links = LINKS.map(([to, label]) => (
    <Link key={to} to={to} onClick={() => setOpen(false)} aria-current={pathname === to ? 'page' : undefined} className="flex min-h-11 items-center font-medium hover:underline aria-[current]:underline">{label}</Link>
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
          <svg viewBox="0 0 28 24" className="h-7 w-8" aria-hidden="true"><rect y="0" width="28" height="4.2" rx="2.1" fill="#1A44D6" /><rect y="4.9" width="28" height="4.2" rx="2.1" fill="#F26A12" /><rect y="9.8" width="28" height="4.2" rx="2.1" fill="#0A7A55" /><rect y="14.7" width="28" height="4.2" rx="2.1" fill="#F5B70A" /><rect y="19.6" width="28" height="4.2" rx="2.1" fill="#474D59" /></svg>
          The Fiber Towel
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-[15px] lg:flex">{links}{account}<Link to="/#quote" className="btn min-h-10 py-2">Get a price</Link></nav>
        <button type="button" className="-mr-2 flex h-11 w-11 items-center justify-center lg:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && <nav id="menu" aria-label="Main" className="wrap grid gap-1 border-t border-ink/10 py-4 text-lg lg:hidden">{links}<Link to="/#quote" onClick={() => setOpen(false)} className="flex min-h-11 items-center font-medium">Get a price</Link>{account}</nav>}
    </header>
  );
}
