import { createContext, useContext, useState, useEffect } from 'react';
import API from '../api/axios';
import { useAuth } from './AuthContext';

const CartContext = createContext();

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cartItems,  setCartItems]  = useState([]);
  const [cartCount,  setCartCount]  = useState(0);
  const [cartBounce, setCartBounce] = useState(false);

  const fetchCart = async () => {
    if (!user) { setCartItems([]); setCartCount(0); return; }
    try {
      const res = await API.get('/api/cart/');
      setCartItems(res.data.items || []);
      setCartCount(res.data.items?.length || 0);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { fetchCart(); }, [user]);

  const addToCart = async (jewellery_id) => {
    try {
      await API.post(`/api/cart/add/${jewellery_id}`);
      setCartBounce(true);
      setTimeout(() => setCartBounce(false), 600);
      await fetchCart();
      return { success: true };
    } catch (e) {
      return { success: false, message: e.response?.data?.detail || 'Failed' };
    }
  };

  const removeFromCart = async (jewellery_id) => {
    await API.delete(`/api/cart/remove/${jewellery_id}`);
    await fetchCart();
  };

  return (
    <CartContext.Provider value={{
      cartItems, cartCount, cartBounce,
      addToCart, removeFromCart, fetchCart
    }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);