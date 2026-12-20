import { api } from './http';
import { demoAdminApi, demoShopApi, demoUser, enterDemo, exitDemo, getDemoRole, isDemoMode } from './demoStore';

export type Role = 'customer' | 'admin';
export interface User { id: number; name: string; role: Role; isDemo: boolean }
export interface Product { id: number; name: string; format: string; kind: string; price: number; inStock: boolean; imageUrl: string | null }
export interface TopProduct extends Product { sold: number }
export interface ShopDiscount { id: number; code: string; description: string; percentOff: number | null; amountOff: number | null }
export interface Store { storeName: string; domain: string; contactEmail: string; isOnline: boolean; accentColor: string }
export type Channel = 'online_store' | 'instagram' | 'other';
export interface Stats {
  range: '7d' | '30d';
  revenue: number; revenueChange: number | null;
  orders: number; ordersChange: number | null;
  averageOrderValue: number; toFulfill: number;
  daily: { day: string; revenue: number; previous: number }[];
  channels: { channel: Channel; revenue: number }[];
  bestSellers: { name: string; format: string; sold: number; revenue: number }[];
}
export interface AdminOrder {
  id: number; number: string; customer: string; email: string; channel: Channel;
  payment: 'paid' | 'pending' | 'refunded'; fulfillment: 'fulfilled' | 'unfulfilled';
  total: number; date: string; items: { name: string; format: string; qty: number }[];
}
export interface AdminProduct {
  id: number; name: string; format: string; kind: string; price: number;
  stock: number | null; imageUrl: string | null; lowStock: boolean; soldThisWeek: number;
}
export interface Customer { id: number; name: string; email: string; orders: number; spent: number; lastOrder: string | null }
export interface Discount {
  id: number; code: string; description: string; percentOff: number | null;
  amountOff: number | null; active: boolean; uses: number;
}
export interface MyOrder { id: number; number: string; payment: string; fulfillment: string; total: number; date: string }
export type OrderFilter = 'all' | 'to_fulfill' | 'pending' | 'fulfilled';

export const authApi = {
  me: async () => {
    const demoRole = getDemoRole();
    if (demoRole) return { user: demoUser(demoRole) };
    return api<{ user: User | null }>('/auth/me');
  },
  register: async (name: string, email: string, password: string) => {
    exitDemo();
    return api<{ user: User }>('/auth/register', { method: 'POST', body: { name, email, password } });
  },
  login: async (email: string, password: string) => {
    exitDemo();
    return api<{ user: User }>('/auth/login', { method: 'POST', body: { email, password } });
  },
  adminLogin: async (email: string, password: string) => {
    exitDemo();
    return api<{ user: User }>('/auth/admin/login', { method: 'POST', body: { email, password } });
  },
  demo: async (role: Role) => ({ user: enterDemo(role) }),
  logout: async () => {
    if (isDemoMode()) {
      exitDemo();
      return { ok: true as const };
    }
    return api<{ ok: true }>('/auth/logout', { method: 'POST' });
  },
};

export const shopApi = {
  store: () => (isDemoMode() ? demoShopApi.store() : api<Store>('/store')),
  products: () => (isDemoMode() ? demoShopApi.products() : api<Product[]>('/products')),
  topProducts: () => (isDemoMode() ? demoShopApi.topProducts() : api<TopProduct[]>('/products/top')),
  discounts: () => (isDemoMode() ? demoShopApi.discounts() : api<ShopDiscount[]>('/discounts')),
  checkout: (body: {
    items: { productId: number; qty: number }[];
    discountCode?: string;
    guest?: { name: string; email: string };
  }) =>
    isDemoMode()
      ? demoShopApi.checkout(body)
      : api<{ number: string; subtotal: number; discount: number; total: number }>('/orders', { method: 'POST', body }),
  myOrders: () => (isDemoMode() ? demoShopApi.myOrders() : api<MyOrder[]>('/orders/mine')),
};

export const adminApi = {
  stats: (range: '7d' | '30d') => (isDemoMode() ? demoAdminApi.stats(range) : api<Stats>(`/admin/stats?range=${range}`)),
  orders: (status: OrderFilter = 'all') => (isDemoMode() ? demoAdminApi.orders(status) : api<AdminOrder[]>(`/admin/orders?status=${status}`)),
  fulfill: (id: number) => (isDemoMode() ? demoAdminApi.fulfill(id) : api<unknown>(`/admin/orders/${id}/fulfill`, { method: 'PATCH' })),
  products: () => (isDemoMode() ? demoAdminApi.products() : api<AdminProduct[]>('/admin/products')),
  // Product forms are sent as FormData so a photo can be attached.
  createProduct: (form: FormData) =>
    isDemoMode() ? demoAdminApi.createProduct(form) : api<{ id: number }>('/admin/products', { method: 'POST', body: form }),
  updateProduct: (id: number, form: FormData) =>
    isDemoMode() ? demoAdminApi.updateProduct(id, form) : api<{ id: number }>(`/admin/products/${id}`, { method: 'PATCH', body: form }),
  removeProduct: (id: number) =>
    isDemoMode() ? demoAdminApi.removeProduct(id) : api<{ id: number }>(`/admin/products/${id}`, { method: 'DELETE' }),
  restock: (id: number, amount: number) =>
    isDemoMode() ? demoAdminApi.restock(id, amount) : api<unknown>(`/admin/products/${id}/restock`, { method: 'PATCH', body: { amount } }),
  customers: (q: string) =>
    isDemoMode() ? demoAdminApi.customers(q) : api<Customer[]>(`/admin/customers?q=${encodeURIComponent(q)}`),
  discounts: () => (isDemoMode() ? demoAdminApi.discounts() : api<Discount[]>('/admin/discounts')),
  createDiscount: (d: { code: string; description: string; percentOff?: number; amountOffCents?: number }) =>
    isDemoMode() ? demoAdminApi.createDiscount(d) : api<{ id: number }>('/admin/discounts', { method: 'POST', body: d }),
  updateDiscount: (id: number, d: { code: string; description: string; percentOff?: number; amountOffCents?: number }) =>
    isDemoMode() ? demoAdminApi.updateDiscount(id, d) : api<{ id: number }>(`/admin/discounts/${id}`, { method: 'PATCH', body: d }),
  removeDiscount: (id: number) =>
    isDemoMode() ? demoAdminApi.removeDiscount(id) : api<{ id: number }>(`/admin/discounts/${id}`, { method: 'DELETE' }),
  setDiscount: (id: number, active: boolean) =>
    isDemoMode() ? demoAdminApi.setDiscount(id, active) : api<unknown>(`/admin/discounts/${id}`, { method: 'PATCH', body: { active } }),
  store: () => (isDemoMode() ? demoAdminApi.store() : api<Store>('/admin/store')),
  updateStore: (changes: Partial<Store>) =>
    isDemoMode() ? demoAdminApi.updateStore(changes) : api<Store>('/admin/store', { method: 'PATCH', body: changes }),
};

// ---------- formatting helpers ----------
export const money = (n: number) => n.toLocaleString('en-PH', { style: 'currency', currency: 'PHP' });
export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export const CHANNEL_LABEL: Record<Channel, string> = { online_store: 'Online store', instagram: 'Instagram', other: 'Other' };
export const changeLabel = (n: number | null) => (n === null ? 'No earlier data' : `${n > 0 ? '+' : ''}${n}%`);
export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.');
