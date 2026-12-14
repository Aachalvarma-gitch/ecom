import { configureStore } from '@reduxjs/toolkit';
import { authApi } from './services/auth.service';
import authSlice from "./slices/auth.slice"
import cartSlice from "./slices/cart.slice"
import customerSlice from "./slices/customer.slice"
import { adminApi } from './services/admin.service';
import { publicApi } from './services/public.service';
import { customerApi } from './services/customer.service';

const reduxStore = configureStore({
  reducer: {
    
    [authApi.reducerPath]: authApi.reducer,
    [adminApi.reducerPath]: adminApi.reducer,
    [publicApi.reducerPath]: publicApi.reducer,
    [customerApi.reducerPath]: customerApi.reducer,
    auth:authSlice,
    cart:cartSlice,
    customer:customerSlice
  },
  middleware: (defaultMiddleware) =>
    defaultMiddleware().concat(authApi.middleware,adminApi.middleware,publicApi.middleware,customerApi.middleware),
});

export default reduxStore;
