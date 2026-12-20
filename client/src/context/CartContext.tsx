import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

type Cart = Record<number, number>; // productId -> qty

interface CartState {
  cart: Cart;
  count: number;
  add: (id: number) => void;
  decrease: (id: number) => void;
  remove: (id: number) => void;
  clear: () => void;
}

const CartContext = createContext<CartState | null>(null);
const KEY = 'coda-cart';

function loadCart(): Cart {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Cart;
  } catch {
    return {};
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart>(loadCart);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(cart));
    } catch {
      /* storage full or blocked: the cart still works for this visit */
    }
  }, [cart]);

  const value: CartState = {
    cart,
    count: (Object.values(cart) as number[]).reduce((a, b) => a + b, 0),
    add: (id) => setCart((c) => ({ ...c, [id]: (c[id] ?? 0) + 1 })),
    decrease: (id) =>
      setCart((c) => {
        const next = { ...c };
        if ((next[id] ?? 0) <= 1) delete next[id];
        else next[id] -= 1;
        return next;
      }),
    remove: (id) =>
      setCart((c) => {
        const next = { ...c };
        delete next[id];
        return next;
      }),
    clear: () => setCart({}),
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
