import '@/index.css';
import { Suspense, lazy } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/lib/auth';
import { CartProvider } from '@/lib/cart';
import { hasBackend } from '@/lib/api';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SeoHead from '@/components/SeoHead';
import Home from '@/pages/Home';
import Washing from '@/pages/Washing';

// These need the shop server, so they only exist when REACT_APP_BACKEND_URL is set.
const SHOP = [
  ['/products', lazy(() => import('@/pages/Products'))],
  ['/products/:id', lazy(() => import('@/pages/ProductDetail'))],
  ['/auth', lazy(() => import('@/pages/Auth'))],
  ['/checkout', lazy(() => import('@/pages/Checkout'))],
  ['/checkout/success', lazy(() => import('@/pages/Checkout'))],
  ['/dashboard', lazy(() => import('@/pages/Dashboard'))],
  ['/admin', lazy(() => import('@/pages/AdminDashboard'))],
];

function NotFound() {
  return (
    <main className="wrap min-h-[60vh] py-24">
      <h1 className="display text-5xl">This page doesn’t exist</h1>
      <Link to="/" className="btn mt-8">See the towels</Link>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <SeoHead />
          <Navbar />
          <Suspense fallback={<div className="min-h-screen" />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/washing" element={<Washing />} />
              {['/auto-detailing', '/hotels', '/universities'].map((path) => <Route key={path} path={path} element={<Navigate to="/" replace />} />)}
              {hasBackend && SHOP.map(([path, Page]) => <Route key={path} path={path} element={<Page />} />)}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
          <Footer />
          <Toaster position="bottom-right" richColors />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
