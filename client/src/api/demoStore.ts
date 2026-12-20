import type {
  AdminOrder,
  AdminProduct,
  Channel,
  Customer,
  Discount,
  MyOrder,
  OrderFilter,
  Product,
  Role,
  ShopDiscount,
  Stats,
  Store,
  TopProduct,
  User,
} from './coda';

const DEMO_ROLE_KEY = 'coda-demo-role';

function shoeSvg(bg: string, sole: string, upper: string, accent: string, style: 'runner' | 'low' | 'high' | 'loafer' | 'boot' | 'slide') {
  const shapes: Record<typeof style, string> = {
    runner: `<path d="M44 138c14-18 32-44 50-44 18 0 30 22 52 26 24 4 46-2 56 12 6 8 4 20-8 24H42c-6-5-4-12 2-18Z" fill="${upper}"/><path d="M36 154h164c6 0 10 5 8 11-2 6-8 9-16 9H44c-8 0-12-5-11-12 0-4 1-6 3-8Z" fill="${sole}"/><path d="M88 116l34 18M98 106l28 15" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>`,
    low: `<path d="M46 136l28-36c6-7 16-6 23 1 12 12 24 18 45 18 22 0 42 5 54 17 5 5 5 15-3 19H46c-5-5-5-13 0-19Z" fill="${upper}"/><path d="M40 154h158c4 0 7 4 7 9v6c0 5-4 8-9 8H45c-6 0-10-4-10-10v-5c0-5 2-8 5-8Z" fill="${sole}"/><path d="M78 134h48" stroke="${accent}" stroke-width="6" stroke-linecap="round"/>`,
    high: `<path d="M54 152V78c0-7 6-12 13-10l25 7c8 2 14 9 16 18 4 14 14 23 35 25 24 2 45 8 53 20 4 6 2 14-6 17H54Z" fill="${upper}"/><path d="M44 153h154c5 0 8 4 8 9v6c0 5-4 8-9 8H48c-6 0-9-4-9-10v-5c0-5 2-8 5-8Z" fill="${sole}"/><circle cx="80" cy="108" r="10" fill="${accent}"/>`,
    loafer: `<path d="M42 140c6-20 18-36 32-36 16 0 24 12 46 16 28 5 56 4 72 18 6 5 5 14-3 17H46c-6-3-7-9-4-15Z" fill="${upper}"/><path d="M38 155h158v10c0 5-4 9-10 9H48c-6 0-10-4-10-9v-10Z" fill="${sole}"/><rect x="86" y="114" width="38" height="10" rx="4" fill="${accent}"/>`,
    boot: `<path d="M52 152V66c0-6 5-11 11-11h34c6 0 11 5 11 11v34c0 12 10 20 28 22 25 3 48 9 56 22 3 5 1 11-6 12H52Z" fill="${upper}"/><path d="M42 154h156v13c0 5-4 9-9 9H51c-6 0-9-4-9-9v-13Zm12 22h18m18 0h18m18 0h18m18 0h18" stroke="${accent}" stroke-width="5" stroke-linecap="round" fill="${sole}"/>`,
    slide: `<path d="M46 144c18-34 56-48 96-30 22 10 42 20 50 34H46Z" fill="${upper}"/><path d="M36 144h164c6 0 10 5 8 12-2 8-9 14-18 14H46c-9 0-15-6-14-15 0-6 2-11 4-11Z" fill="${sole}"/><path d="M76 118h54" stroke="${accent}" stroke-width="6" stroke-linecap="round"/>`,
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><rect width="240" height="240" fill="${bg}"/>${shapes[style]}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

interface DemoProductRecord extends AdminProduct {
  kind: string;
  archived: boolean;
  totalSold: number;
}

interface DemoOrderRecord extends AdminOrder {
  isMine?: boolean;
}

interface DemoState {
  store: Store;
  products: DemoProductRecord[];
  orders: DemoOrderRecord[];
  customers: Customer[];
  discounts: Discount[];
  nextProductId: number;
  nextOrderId: number;
  nextDiscountId: number;
}

function daysAgoIso(daysAgo: number, hour = 14) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 20, 0, 0);
  return d.toISOString();
}

function createInitialState(): DemoState {
  const products: DemoProductRecord[] = [
    {
      id: 1,
      name: 'AeroStride Runner',
      format: 'Mesh running shoe · Obsidian / Amber',
      kind: 'running',
      price: 3490,
      stock: 14,
      imageUrl: shoeSvg('#241d15', '#f2ede4', '#3b332b', '#e8a33d', 'runner'),
      lowStock: false,
      soldThisWeek: 12,
      totalSold: 38,
      archived: false,
    },
    {
      id: 2,
      name: 'Court Classic Low',
      format: 'Full-grain leather sneaker · Chalk',
      kind: 'sneakers',
      price: 2890,
      stock: 9,
      imageUrl: shoeSvg('#2b2318', '#cfc6ba', '#f2ede4', '#e8a33d', 'low'),
      lowStock: false,
      soldThisWeek: 9,
      totalSold: 29,
      archived: false,
    },
    {
      id: 3,
      name: 'Apex High-Top',
      format: 'Canvas & suede basketball shoe',
      kind: 'basketball',
      price: 4150,
      stock: 4,
      imageUrl: shoeSvg('#1e1914', '#e8a33d', '#493c2e', '#f2ede4', 'high'),
      lowStock: true,
      soldThisWeek: 7,
      totalSold: 22,
      archived: false,
    },
    {
      id: 4,
      name: 'CloudSlip Recovery',
      format: 'EVA slip-on mule · Charcoal',
      kind: 'slides',
      price: 1450,
      stock: 25,
      imageUrl: shoeSvg('#262019', '#9a7a55', '#3a342b', '#e8a33d', 'slide'),
      lowStock: false,
      soldThisWeek: 8,
      totalSold: 19,
      archived: false,
    },
    {
      id: 5,
      name: 'Metro Penny Loafer',
      format: 'Hand-stitched suede · Espresso',
      kind: 'loafers',
      price: 3750,
      stock: 7,
      imageUrl: shoeSvg('#211b14', '#17140f', '#7a5837', '#e8a33d', 'loafer'),
      lowStock: false,
      soldThisWeek: 5,
      totalSold: 14,
      archived: false,
    },
    {
      id: 6,
      name: 'TrailBlaze GTX',
      format: 'Waterproof trail boot · Sand',
      kind: 'boots',
      price: 4890,
      stock: 3,
      imageUrl: shoeSvg('#231e17', '#2e2922', '#9a7a55', '#e8a33d', 'boot'),
      lowStock: true,
      soldThisWeek: 4,
      totalSold: 11,
      archived: false,
    },
    {
      id: 7,
      name: 'Velocity Knit Pro',
      format: 'Carbon-plate racer · Gold',
      kind: 'running',
      price: 5490,
      stock: 0,
      imageUrl: shoeSvg('#1d1812', '#f2ede4', '#e8a33d', '#17140f', 'runner'),
      lowStock: false,
      soldThisWeek: 3,
      totalSold: 9,
      archived: false,
    },
    {
      id: 8,
      name: 'Street Suede 84',
      format: 'Retro court sneaker · Walnut',
      kind: 'sneakers',
      price: 2490,
      stock: 16,
      imageUrl: shoeSvg('#282118', '#cfc6ba', '#6b533b', '#e8a33d', 'low'),
      lowStock: false,
      soldThisWeek: 2,
      totalSold: 6,
      archived: false,
    },
  ];

  const orders: DemoOrderRecord[] = [
    {
      id: 2041,
      number: '#CD-2041',
      customer: 'Demo Shopper',
      email: 'demo-shopper@example.com',
      channel: 'online_store',
      payment: 'paid',
      fulfillment: 'unfulfilled',
      total: 6380,
      date: daysAgoIso(0, 11),
      items: [
        { name: 'AeroStride Runner', format: 'Mesh running shoe · Obsidian / Amber', qty: 1 },
        { name: 'Court Classic Low', format: 'Full-grain leather sneaker · Chalk', qty: 1 },
      ],
      isMine: true,
    },
    {
      id: 2040,
      number: '#CD-2040',
      customer: 'Marco Reyes',
      email: 'marco.reyes@example.com',
      channel: 'instagram',
      payment: 'paid',
      fulfillment: 'unfulfilled',
      total: 4150,
      date: daysAgoIso(1, 16),
      items: [{ name: 'Apex High-Top', format: 'Canvas & suede basketball shoe', qty: 1 }],
    },
    {
      id: 2039,
      number: '#CD-2039',
      customer: 'Clara Santos',
      email: 'clara.santos@example.com',
      channel: 'online_store',
      payment: 'pending',
      fulfillment: 'unfulfilled',
      total: 4890,
      date: daysAgoIso(2, 13),
      items: [{ name: 'TrailBlaze GTX', format: 'Waterproof trail boot · Sand', qty: 1 }],
    },
    {
      id: 2038,
      number: '#CD-2038',
      customer: 'Demo Shopper',
      email: 'demo-shopper@example.com',
      channel: 'online_store',
      payment: 'paid',
      fulfillment: 'fulfilled',
      total: 2900,
      date: daysAgoIso(3, 15),
      items: [{ name: 'CloudSlip Recovery', format: 'EVA slip-on mule · Charcoal', qty: 2 }],
      isMine: true,
    },
    {
      id: 2037,
      number: '#CD-2037',
      customer: 'Liam Tan',
      email: 'liam.tan@example.com',
      channel: 'other',
      payment: 'paid',
      fulfillment: 'fulfilled',
      total: 3750,
      date: daysAgoIso(4, 10),
      items: [{ name: 'Metro Penny Loafer', format: 'Hand-stitched suede · Espresso', qty: 1 }],
    },
    {
      id: 2036,
      number: '#CD-2036',
      customer: 'Ava Cruz',
      email: 'ava.cruz@example.com',
      channel: 'online_store',
      payment: 'paid',
      fulfillment: 'fulfilled',
      total: 6980,
      date: daysAgoIso(5, 17),
      items: [{ name: 'AeroStride Runner', format: 'Mesh running shoe · Obsidian / Amber', qty: 2 }],
    },
    {
      id: 2035,
      number: '#CD-2035',
      customer: 'Noah Garcia',
      email: 'noah.garcia@example.com',
      channel: 'instagram',
      payment: 'paid',
      fulfillment: 'fulfilled',
      total: 5490,
      date: daysAgoIso(6, 12),
      items: [{ name: 'Velocity Knit Pro', format: 'Carbon-plate racer · Gold', qty: 1 }],
    },
    {
      id: 2034,
      number: '#CD-2034',
      customer: 'Clara Santos',
      email: 'clara.santos@example.com',
      channel: 'online_store',
      payment: 'paid',
      fulfillment: 'fulfilled',
      total: 4980,
      date: daysAgoIso(10, 14),
      items: [{ name: 'Street Suede 84', format: 'Retro court sneaker · Walnut', qty: 2 }],
    },
  ];

  const customers: Customer[] = [
    { id: 1, name: 'Clara Santos', email: 'clara.santos@example.com', orders: 4, spent: 14760, lastOrder: daysAgoIso(2, 13) },
    { id: 2, name: 'Demo Shopper', email: 'demo-shopper@example.com', orders: 2, spent: 9280, lastOrder: daysAgoIso(0, 11) },
    { id: 3, name: 'Ava Cruz', email: 'ava.cruz@example.com', orders: 2, spent: 9870, lastOrder: daysAgoIso(5, 17) },
    { id: 4, name: 'Noah Garcia', email: 'noah.garcia@example.com', orders: 1, spent: 5490, lastOrder: daysAgoIso(6, 12) },
    { id: 5, name: 'Marco Reyes', email: 'marco.reyes@example.com', orders: 1, spent: 4150, lastOrder: daysAgoIso(1, 16) },
    { id: 6, name: 'Liam Tan', email: 'liam.tan@example.com', orders: 1, spent: 3750, lastOrder: daysAgoIso(4, 10) },
  ];

  const discounts: Discount[] = [
    { id: 1, code: 'KICKS15', description: '15% off any pair of shoes', percentOff: 15, amountOff: null, active: true, uses: 34 },
    { id: 2, code: 'RUN250', description: '₱250 off running & trail pairs', percentOff: null, amountOff: 250, active: true, uses: 19 },
    { id: 3, code: 'SNEAKER20', description: '20% off weekend sneaker drop', percentOff: 20, amountOff: null, active: false, uses: 0 },
  ];

  return {
    store: {
      storeName: 'Coda Kicks',
      domain: 'demo.codakicks.shop',
      contactEmail: 'demo@codakicks.shop',
      isOnline: true,
      accentColor: '#e8a33d',
    },
    products,
    orders,
    customers,
    discounts,
    nextProductId: 9,
    nextOrderId: 2042,
    nextDiscountId: 4,
  };
}

let state: DemoState = createInitialState();

export function getDemoRole(): Role | null {
  try {
    const r = sessionStorage.getItem(DEMO_ROLE_KEY);
    return r === 'customer' || r === 'admin' ? r : null;
  } catch {
    return null;
  }
}

export function isDemoMode(): boolean {
  return getDemoRole() !== null;
}

export function enterDemo(role: Role): User {
  try {
    sessionStorage.setItem(DEMO_ROLE_KEY, role);
  } catch {
    /* ignore storage errors */
  }
  return demoUser(role);
}

export function exitDemo(): void {
  try {
    sessionStorage.removeItem(DEMO_ROLE_KEY);
  } catch {
    /* ignore storage errors */
  }
  state = createInitialState();
}

export function demoUser(role: Role): User {
  return {
    id: 0,
    name: role === 'admin' ? 'Alex Morgan' : 'Demo Shopper',
    role,
    isDemo: true,
  };
}

const toProduct = (p: DemoProductRecord): Product => ({
  id: p.id,
  name: p.name,
  format: p.format,
  kind: p.kind,
  price: p.price,
  inStock: p.stock === null || p.stock > 0,
  imageUrl: p.imageUrl,
});

const toAdminProduct = (p: DemoProductRecord): AdminProduct => ({
  id: p.id,
  name: p.name,
  format: p.format,
  kind: p.kind,
  price: p.price,
  stock: p.stock,
  imageUrl: p.imageUrl,
  lowStock: p.stock !== null && p.stock > 0 && p.stock <= 5,
  soldThisWeek: p.soldThisWeek,
});

function dateKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

export const demoShopApi = {
  store: async (): Promise<Store> => ({ ...state.store }),
  products: async (): Promise<Product[]> => state.products.filter((p) => !p.archived).map(toProduct),
  topProducts: async (): Promise<TopProduct[]> =>
    state.products
      .filter((p) => !p.archived)
      .slice()
      .sort((a, b) => b.totalSold - a.totalSold || a.id - b.id)
      .map((p) => ({ ...toProduct(p), sold: p.totalSold })),
  discounts: async (): Promise<ShopDiscount[]> =>
    state.discounts
      .filter((d) => d.active)
      .map((d) => ({
        id: d.id,
        code: d.code,
        description: d.description,
        percentOff: d.percentOff,
        amountOff: d.amountOff,
      })),
  checkout: async (body: {
    items: { productId: number; qty: number }[];
    discountCode?: string;
    guest?: { name: string; email: string };
  }) => {
    if (!state.store.isOnline) throw new Error('The store is offline right now.');
    const qtyById = new Map<number, number>();
    for (const i of body.items) qtyById.set(i.productId, (qtyById.get(i.productId) ?? 0) + i.qty);

    let subtotal = 0;
    const orderItems: { name: string; format: string; qty: number }[] = [];
    for (const [id, qty] of qtyById) {
      const p = state.products.find((x) => x.id === id && !x.archived);
      if (!p) throw new Error('One of the items in your cart is no longer available.');
      if (p.stock !== null && p.stock < qty) throw new Error(`Only ${p.stock} left of ${p.name}.`);
      subtotal += p.price * qty;
      orderItems.push({ name: p.name, format: p.format, qty });
    }

    let discount = 0;
    if (body.discountCode) {
      const code = body.discountCode.trim().toUpperCase();
      const d = state.discounts.find((x) => x.code === code && x.active);
      if (!d) throw new Error('That discount code is not valid.');
      discount = d.percentOff ? Math.round(subtotal * (d.percentOff / 100) * 100) / 100 : Math.min(d.amountOff ?? 0, subtotal);
      d.uses += 1;
    }

    for (const [id, qty] of qtyById) {
      const p = state.products.find((x) => x.id === id)!;
      if (p.stock !== null) {
        p.stock -= qty;
        p.lowStock = p.stock > 0 && p.stock <= 5;
      }
      p.soldThisWeek += qty;
      p.totalSold += qty;
    }

    const total = Math.max(0, Math.round((subtotal - discount) * 100) / 100);
    const id = state.nextOrderId++;
    const number = `#CD-${id}`;
    const role = getDemoRole();
    const customerName = body.guest?.name || (role === 'admin' ? 'Alex Morgan' : 'Demo Shopper');
    const customerEmail = body.guest?.email || 'demo-shopper@example.com';

    state.orders.unshift({
      id,
      number,
      customer: customerName,
      email: customerEmail,
      channel: 'online_store',
      payment: 'paid',
      fulfillment: 'unfulfilled',
      total,
      date: new Date().toISOString(),
      items: orderItems,
      isMine: !body.guest,
    });

    const existingCustomer = state.customers.find((c) => c.email.toLowerCase() === customerEmail.toLowerCase());
    if (existingCustomer) {
      existingCustomer.orders += 1;
      existingCustomer.spent += total;
      existingCustomer.lastOrder = new Date().toISOString();
    } else {
      state.customers.unshift({
        id: state.customers.length + 1,
        name: customerName,
        email: customerEmail,
        orders: 1,
        spent: total,
        lastOrder: new Date().toISOString(),
      });
    }

    return { number, subtotal, discount, total };
  },
  myOrders: async (): Promise<MyOrder[]> =>
    state.orders
      .filter((o) => o.isMine)
      .map((o) => ({
        id: o.id,
        number: o.number,
        payment: o.payment,
        fulfillment: o.fulfillment,
        total: o.total,
        date: o.date,
      })),
};

export const demoAdminApi = {
  stats: async (range: '7d' | '30d'): Promise<Stats> => {
    const days = range === '7d' ? 7 : 30;
    const now = new Date();
    const startCur = new Date(now);
    startCur.setDate(now.getDate() - (days - 1));
    startCur.setHours(0, 0, 0, 0);
    const startPrev = new Date(startCur);
    startPrev.setDate(startCur.getDate() - days);

    const counted = state.orders.filter((o) => o.payment !== 'refunded');
    const curOrders = counted.filter((o) => new Date(o.date) >= startCur);
    const prevOrders = counted.filter((o) => {
      const dt = new Date(o.date);
      return dt >= startPrev && dt < startCur;
    });

    const revenue = curOrders.reduce((s, o) => s + o.total, 0);
    const prevRevenue = prevOrders.reduce((s, o) => s + o.total, 0);
    const pct = (a: number, b: number) => (b === 0 ? null : Math.round(((a - b) / b) * 1000) / 10);

    const daily = Array.from({ length: days }, (_, idx) => {
      const day = new Date(startCur);
      day.setDate(startCur.getDate() + idx);
      const prevDay = new Date(day);
      prevDay.setDate(day.getDate() - days);
      const dk = dateKey(day);
      const pk = dateKey(prevDay);
      return {
        day: dk,
        revenue: counted.filter((o) => o.date.slice(0, 10) === dk).reduce((s, o) => s + o.total, 0),
        previous: counted.filter((o) => o.date.slice(0, 10) === pk).reduce((s, o) => s + o.total, 0),
      };
    });

    const channelMap = new Map<Channel, number>();
    for (const o of curOrders) channelMap.set(o.channel, (channelMap.get(o.channel) ?? 0) + o.total);
    const channels = (['online_store', 'instagram', 'other'] as Channel[])
      .map((channel) => ({ channel, revenue: channelMap.get(channel) ?? 0 }))
      .filter((c) => c.revenue > 0)
      .sort((a, b) => b.revenue - a.revenue);

    const bestSellers = state.products
      .filter((p) => !p.archived)
      .map((p) => ({ name: p.name, format: p.format, sold: p.soldThisWeek, revenue: p.soldThisWeek * p.price }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 3);

    return {
      range,
      revenue,
      revenueChange: pct(revenue, prevRevenue),
      orders: curOrders.length,
      ordersChange: pct(curOrders.length, prevOrders.length),
      averageOrderValue: curOrders.length ? Math.round((revenue / curOrders.length) * 100) / 100 : 0,
      toFulfill: state.orders.filter((o) => o.fulfillment === 'unfulfilled' && o.payment === 'paid').length,
      daily,
      channels,
      bestSellers,
    };
  },

  orders: async (status: OrderFilter = 'all'): Promise<AdminOrder[]> => {
    const filtered = state.orders.filter((o) => {
      if (status === 'to_fulfill') return o.fulfillment === 'unfulfilled';
      if (status === 'pending') return o.payment === 'pending';
      if (status === 'fulfilled') return o.fulfillment === 'fulfilled';
      return true;
    });
    return filtered.map(({ isMine: _isMine, ...o }) => ({ ...o, items: o.items.map((it) => ({ ...it })) }));
  },

  fulfill: async (id: number) => {
    const o = state.orders.find((x) => x.id === id);
    if (!o) throw new Error('Order not found.');
    if (o.payment !== 'paid') throw new Error('Wait until this order is paid before marking it fulfilled.');
    o.fulfillment = 'fulfilled';
    return { id: o.id, fulfillment: o.fulfillment };
  },

  products: async (): Promise<AdminProduct[]> =>
    state.products.filter((p) => !p.archived).map(toAdminProduct),

  createProduct: async (form: FormData) => {
    const name = String(form.get('name') ?? '').trim();
    const format = String(form.get('format') ?? '').trim();
    const kind = String(form.get('kind') ?? 'sneakers').trim();
    const priceCents = Number(form.get('priceCents') ?? 0);
    const stockRaw = String(form.get('stock') ?? '').trim();
    const stock = stockRaw === '' ? null : Number(stockRaw);
    const file = form.get('image');
    const imageUrl = file instanceof File && file.size > 0
      ? URL.createObjectURL(file)
      : shoeSvg('#241d15', '#f2ede4', '#5c4f42', '#e8a33d', 'low');

    const id = state.nextProductId++;
    state.products.push({
      id,
      name,
      format,
      kind,
      price: Math.round(priceCents) / 100,
      stock,
      imageUrl,
      lowStock: stock !== null && stock > 0 && stock <= 5,
      soldThisWeek: 0,
      totalSold: 0,
      archived: false,
    });
    return { id };
  },

  updateProduct: async (id: number, form: FormData) => {
    const p = state.products.find((x) => x.id === id && !x.archived);
    if (!p) throw new Error('Product not found.');
    p.name = String(form.get('name') ?? p.name).trim();
    p.format = String(form.get('format') ?? p.format).trim();
    p.kind = String(form.get('kind') ?? p.kind).trim();
    p.price = Math.round(Number(form.get('priceCents') ?? p.price * 100)) / 100;
    const stockRaw = String(form.get('stock') ?? '').trim();
    p.stock = stockRaw === '' ? null : Number(stockRaw);
    p.lowStock = p.stock !== null && p.stock > 0 && p.stock <= 5;
    const file = form.get('image');
    if (file instanceof File && file.size > 0) p.imageUrl = URL.createObjectURL(file);
    else if (form.get('removeImage') === 'true') p.imageUrl = null;
    return { id };
  },

  removeProduct: async (id: number) => {
    const p = state.products.find((x) => x.id === id && !x.archived);
    if (!p) throw new Error('Product not found.');
    p.archived = true;
    return { id };
  },

  restock: async (id: number, amount: number) => {
    const p = state.products.find((x) => x.id === id && !x.archived);
    if (!p || p.stock === null) throw new Error('Product not found.');
    p.stock += amount;
    p.lowStock = p.stock > 0 && p.stock <= 5;
    return { id: p.id, stock: p.stock };
  },

  customers: async (q: string): Promise<Customer[]> => {
    const term = q.trim().toLowerCase();
    return state.customers
      .filter((c) => !term || c.name.toLowerCase().includes(term) || c.email.toLowerCase().includes(term))
      .slice()
      .sort((a, b) => b.spent - a.spent);
  },

  discounts: async (): Promise<Discount[]> => state.discounts.map((d) => ({ ...d })),

  createDiscount: async (d: { code: string; description: string; percentOff?: number; amountOffCents?: number }) => {
    if (state.discounts.some((x) => x.code === d.code)) throw new Error('A discount with this code already exists.');
    const id = state.nextDiscountId++;
    state.discounts.push({
      id,
      code: d.code,
      description: d.description,
      percentOff: d.percentOff ?? null,
      amountOff: d.amountOffCents ? Math.round(d.amountOffCents) / 100 : null,
      active: true,
      uses: 0,
    });
    return { id };
  },

  updateDiscount: async (id: number, d: { code: string; description: string; percentOff?: number; amountOffCents?: number }) => {
    if (state.discounts.some((x) => x.code === d.code && x.id !== id)) {
      throw new Error('A discount with this code already exists.');
    }
    const row = state.discounts.find((x) => x.id === id);
    if (!row) throw new Error('Discount not found.');
    row.code = d.code;
    row.description = d.description;
    row.percentOff = d.percentOff ?? null;
    row.amountOff = d.amountOffCents ? Math.round(d.amountOffCents) / 100 : null;
    return { id };
  },

  removeDiscount: async (id: number) => {
    const idx = state.discounts.findIndex((x) => x.id === id);
    if (idx === -1) throw new Error('Discount not found.');
    state.discounts.splice(idx, 1);
    return { id };
  },

  setDiscount: async (id: number, active: boolean) => {
    const row = state.discounts.find((x) => x.id === id);
    if (!row) throw new Error('Discount not found.');
    row.active = active;
    return { id: row.id, active: row.active };
  },

  store: async (): Promise<Store> => ({ ...state.store }),

  updateStore: async (changes: Partial<Store>): Promise<Store> => {
    state.store = { ...state.store, ...changes };
    return { ...state.store };
  },
};
