import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { cartApi, hasBackend } from '@/lib/api';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cart, setCart] = useState({ items: [], subtotal: 0 });
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    try {
      const res = await cartApi.get();
      setCart(res.data);
    } catch (e) {
      // silent
    }
  }, []);

  useEffect(() => { if (hasBackend) refreshCart(); }, [refreshCart]);

  const addToCart = useCallback(async (product, quantity) => {
    setLoading(true);
    try {
      const existing = cart.items || [];
      const idx = existing.findIndex(i => i.product_id === product.id);
      let newItems;
      if (idx >= 0) {
        newItems = existing.map((item, i) =>
          i === idx ? { ...item, quantity: item.quantity + quantity } : item
        );
      } else {
        newItems = [...existing, { product_id: product.id, sku: product.sku, quantity }];
      }
      const res = await cartApi.update(newItems.map(i => ({
        product_id: i.product_id,
        sku: i.sku,
        quantity: i.quantity
      })));
      setCart(res.data);
    } finally {
      setLoading(false);
    }
  }, [cart.items]);

  const updateQuantity = useCallback(async (productId, quantity) => {
    setLoading(true);
    try {
      let newItems;
      if (quantity <= 0) {
        newItems = (cart.items || []).filter(i => i.product_id !== productId);
      } else {
        newItems = (cart.items || []).map(i =>
          i.product_id === productId ? { ...i, quantity } : i
        );
      }
      const res = await cartApi.update(newItems.map(i => ({
        product_id: i.product_id,
        sku: i.sku,
        quantity: i.quantity
      })));
      setCart(res.data);
    } finally {
      setLoading(false);
    }
  }, [cart.items]);

  const itemCount = (cart.items || []).reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, loading, addToCart, updateQuantity, refreshCart, itemCount }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
