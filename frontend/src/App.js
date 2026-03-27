import "@/App.css";
import "@/index.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SeoHead from "@/components/SeoHead";
import Home from "@/pages/Home";
import Products from "@/pages/Products";
import ProductDetail from "@/pages/ProductDetail";
import Hotels from "@/pages/Hotels";
import AutoDetailing from "@/pages/AutoDetailing";
import Universities from "@/pages/Universities";
import Auth from "@/pages/Auth";
import Checkout from "@/pages/Checkout";
import Dashboard from "@/pages/Dashboard";
import Pricing from "@/pages/Pricing";
import Contact from "@/pages/Contact";
import AdminDashboard from "@/pages/AdminDashboard";
import SubscriptionCheckout from "@/pages/SubscriptionCheckout";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <div className="min-h-screen bg-[#09090B] text-[#F8FAFC] grain-overlay">
            <SeoHead />
            <Navbar />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/products" element={<Products />} />
              <Route path="/products/:id" element={<ProductDetail />} />
              <Route path="/hotels" element={<Hotels />} />
              <Route path="/auto-detailing" element={<AutoDetailing />} />
              <Route path="/universities" element={<Universities />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/checkout/success" element={<Checkout />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/subscription" element={<SubscriptionCheckout />} />
              <Route path="/admin" element={<AdminDashboard />} />
            </Routes>
            <Footer />
            <Toaster position="bottom-right" theme="dark" richColors />
          </div>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
