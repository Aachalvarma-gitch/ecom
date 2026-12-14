import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import config from '../../config';

// Customer API. Web authentication rides on the httpOnly `customer_token`
// cookie, so `credentials: 'include'` is mandatory and no token is kept in JS.
export const customerApi = createApi({
  reducerPath: 'customerApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${config.API_URL}/customer`,
    credentials: 'include',
  }),
  tagTypes: ['Customer', 'CustomerDashboard', 'CustomerOrders', 'CustomerOrder'],
  endpoints: (builder) => ({
    sendOtp: builder.mutation({
      query: (body) => ({ url: '/send-otp', method: 'POST', body }),
    }),
    resendOtp: builder.mutation({
      query: (body) => ({ url: '/resend-otp', method: 'POST', body }),
    }),
    verifyOtp: builder.mutation({
      query: (body) => ({ url: '/verify-otp', method: 'POST', body }),
      invalidatesTags: ['Customer', 'CustomerDashboard', 'CustomerOrders'],
    }),
    checkCustomerAuth: builder.query({
      query: () => ({ url: '/check-auth', method: 'GET' }),
      providesTags: ['Customer'],
    }),
    getMe: builder.query({
      query: () => ({ url: '/me', method: 'GET' }),
      providesTags: ['Customer'],
    }),
    getDashboard: builder.query({
      query: () => ({ url: '/dashboard', method: 'GET' }),
      providesTags: ['CustomerDashboard', 'CustomerOrders'],
    }),
    getOrders: builder.query({
      query: (params = {}) => ({ url: '/orders', method: 'GET', params }),
      providesTags: (result) =>
        result?.result
          ? [
              { type: 'CustomerOrders', id: 'LIST' },
              ...result.result.map(({ id }) => ({ type: 'CustomerOrder', id })),
            ]
          : [{ type: 'CustomerOrders', id: 'LIST' }],
    }),
    getOrder: builder.query({
      query: (id) => ({ url: `/orders/${id}`, method: 'GET' }),
      providesTags: (result, error, id) => [{ type: 'CustomerOrder', id }],
    }),
    updateProfile: builder.mutation({
      query: (body) => ({ url: '/profile', method: 'PUT', body }),
      invalidatesTags: ['Customer', 'CustomerDashboard'],
    }),
    logout: builder.mutation({
      query: () => ({ url: '/logout', method: 'POST' }),
      invalidatesTags: ['Customer', 'CustomerDashboard', 'CustomerOrders', 'CustomerOrder'],
    }),
  }),
});

export const {
  useSendOtpMutation,
  useResendOtpMutation,
  useVerifyOtpMutation,
  useCheckCustomerAuthQuery,
  useGetMeQuery,
  useGetDashboardQuery,
  useGetOrdersQuery,
  useGetOrderQuery,
  useUpdateProfileMutation,
  useLogoutMutation,
} = customerApi;
