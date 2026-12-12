import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import config from '../../config';

export const adminApi = createApi({
  reducerPath: 'adminApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${config.API_URL}/admin`,
    credentials: 'include',
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('ecom-token');
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['Product', 'User', 'Order', 'OrderStatus'],
  endpoints: (builder) => ({
    readProduct: builder.query({    //get query
      query: () => ({
        url: '/product',
        method: 'GET'
      }),
      providesTags: (result) =>
        result?.result
          ? [
              { type: 'Product', id: 'LIST' },
              ...result.result.map(({ id }) => ({ type: 'Product', id })),
            ]
          : [{ type: 'Product', id: 'LIST' }]
    }),

    createProduct: builder.mutation({
      query: (productData) => ({
        url: '/product',
        method: 'POST',
        body: productData
      }),
      invalidatesTags: [{ type: 'Product', id: 'LIST' }]
    }),
    modifyProduct: builder.mutation({
      query: ({ id, productData }) => ({
        url: `/product/${id}`,
        method: 'PUT',
        body: productData
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Product', id },
        { type: 'Product', id: 'LIST' },
      ]
    }),
    removeProduct: builder.mutation({
      query: (id) => ({
        url: `/product/${id}`,
        method: 'DELETE',
        // body: productData
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'Product', id },
        { type: 'Product', id: 'LIST' },
      ]
    }),

    readUsers: builder.query({
      query: (params = {}) => ({
        url: '/users',
        method: 'GET',
        params,
      }),
      providesTags: (result) =>
        result?.result
          ? [
              { type: 'User', id: 'LIST' },
              ...result.result.map(({ id }) => ({ type: 'User', id })),
            ]
          : [{ type: 'User', id: 'LIST' }],
    }),
    updateUserStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/users/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'User', id },
        { type: 'User', id: 'LIST' },
      ],
    }),

    readOrders: builder.query({
      query: (params = {}) => ({
        url: '/orders',
        method: 'GET',
        params,
      }),
      providesTags: (result) =>
        result?.result
          ? [
              { type: 'Order', id: 'LIST' },
              ...result.result.map(({ id }) => ({ type: 'Order', id })),
            ]
          : [{ type: 'Order', id: 'LIST' }],
    }),
    readOrder: builder.query({
      query: (id) => ({
        url: `/orders/${id}`,
        method: 'GET',
      }),
      providesTags: (result, error, id) => [{ type: 'Order', id }],
    }),
    readOrderStatuses: builder.query({
      query: () => ({
        url: '/orders/statuses',
        method: 'GET',
      }),
      providesTags: ['OrderStatus'],
    }),
    readDashboard: builder.query({
      query: (days) => ({
        url: `/admin/dashboard${days ? `?days=${days}` : ''}`,
        method: 'GET',
        credentials: 'include',
      }),
      providesTags: ['Dashboard'],
    }),
    updateOrderStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/orders/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Order', id },
        { type: 'Order', id: 'LIST' },
      ],
    }),
  })
});

export const { 
    useCreateProductMutation, 
    useModifyProductMutation,
    useRemoveProductMutation,
    useReadProductQuery,
    useReadUsersQuery,
    useUpdateUserStatusMutation,
    useReadOrdersQuery,
    useReadOrderQuery,
    useReadOrderStatusesQuery,
    useReadDashboardQuery,
    useUpdateOrderStatusMutation,
 } = adminApi;
