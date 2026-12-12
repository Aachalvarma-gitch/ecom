import { createSlice } from '@reduxjs/toolkit';

const STORAGE_KEY = 'ecom-cart';

const loadCart = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const persistCart = (items) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    /* storage unavailable - cart still lives in memory */
  }
};

const normalizeQuantity = (qty, stock) => {
  const max = Number.isFinite(Number(stock)) && Number(stock) > 0 ? Number(stock) : 1;
  const next = Math.max(1, Math.floor(Number(qty) || 1));
  return Math.min(next, max);
};

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: loadCart() },
  reducers: {
    addToCart: (state, { payload }) => {
      const qty = Math.max(1, Math.floor(Number(payload.qty) || 1));
      const stock = Number(payload.stock) || 0;
      const existing = state.items.find((item) => item.id === payload.id);

      if (existing) {
        existing.stock = stock;
        existing.price = Number(payload.price) || existing.price;
        existing.qty = normalizeQuantity(existing.qty + qty, stock);
      } else {
        state.items.push({
          id: payload.id,
          name: payload.name,
          price: Number(payload.price) || 0,
          images: payload.images || '',
          stock,
          qty: normalizeQuantity(qty, stock),
        });
      }

      persistCart(state.items);
    },
    removeFromCart: (state, { payload }) => {
      state.items = state.items.filter((item) => item.id !== payload);
      persistCart(state.items);
    },
    increaseQty: (state, { payload }) => {
      const item = state.items.find((entry) => entry.id === payload);
      if (item) {
        item.qty = normalizeQuantity(item.qty + 1, item.stock);
      }
      persistCart(state.items);
    },
    decreaseQty: (state, { payload }) => {
      const item = state.items.find((entry) => entry.id === payload);
      if (item) {
        item.qty = normalizeQuantity(item.qty - 1, item.stock);
      }
      persistCart(state.items);
    },
    clearCart: (state) => {
      state.items = [];
      persistCart(state.items);
    },
  },
});

export const {
  addToCart,
  removeFromCart,
  increaseQty,
  decreaseQty,
  clearCart,
} = cartSlice.actions;

export const selectCartItems = (state) => state.cart.items;
export const selectCartCount = (state) =>
  state.cart.items.reduce((count, item) => count + item.qty, 0);
export const selectCartSubtotal = (state) =>
  state.cart.items.reduce((total, item) => total + item.price * item.qty, 0);

export default cartSlice.reducer;
