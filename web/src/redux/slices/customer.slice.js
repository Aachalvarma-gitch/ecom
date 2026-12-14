import { createSlice } from '@reduxjs/toolkit';
import { customerApi } from '../services/customer.service';

const STORAGE_KEY = 'ecom-customer';

// Only non-sensitive profile fields are persisted; the auth token itself stays
// in the httpOnly cookie and is never readable from JavaScript.
const readPersisted = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { user: null, authenticated: false };
    const parsed = JSON.parse(raw);
    return {
      user: parsed?.user || null,
      authenticated: Boolean(parsed?.authenticated),
    };
  } catch {
    return { user: null, authenticated: false };
  }
};

const persist = (state) => {
  try {
    if (state.authenticated && state.user) {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ user: state.user, authenticated: true }),
      );
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors (private mode, quota, ...).
  }
};

const persisted = readPersisted();

const customerSlice = createSlice({
  name: 'customer',
  initialState: {
    user: persisted.user,
    authenticated: persisted.authenticated,
    checked: false,
  },
  reducers: {
    clearCustomer: (state) => {
      state.user = null;
      state.authenticated = false;
      state.checked = true;
      persist(state);
    },
  },
  extraReducers: (builder) => {
    builder
      .addMatcher(
        customerApi.endpoints.verifyOtp.matchFulfilled,
        (state, { payload }) => {
          state.user = payload?.result || null;
          state.authenticated = Boolean(payload?.result);
          state.checked = true;
          persist(state);
        },
      )
      .addMatcher(
        customerApi.endpoints.checkCustomerAuth.matchFulfilled,
        (state, { payload }) => {
          state.authenticated = Boolean(payload?.authenticated);
          state.user = payload?.result || null;
          state.checked = true;
          persist(state);
        },
      )
      .addMatcher(
        customerApi.endpoints.checkCustomerAuth.matchRejected,
        (state) => {
          state.authenticated = false;
          state.user = null;
          state.checked = true;
          persist(state);
        },
      )
      .addMatcher(
        customerApi.endpoints.getMe.matchFulfilled,
        (state, { payload }) => {
          state.user = payload?.result || state.user;
          state.authenticated = true;
          state.checked = true;
          persist(state);
        },
      )
      .addMatcher(
        customerApi.endpoints.updateProfile.matchFulfilled,
        (state, { payload }) => {
          state.user = payload?.result || state.user;
          persist(state);
        },
      )
      .addMatcher(
        customerApi.endpoints.logout.matchFulfilled,
        (state) => {
          state.user = null;
          state.authenticated = false;
          state.checked = true;
          persist(state);
        },
      );
  },
});

export const { clearCustomer } = customerSlice.actions;
export const selectCustomer = (state) => state.customer;
export const selectCustomerAuthenticated = (state) => state.customer.authenticated;

export default customerSlice.reducer;
