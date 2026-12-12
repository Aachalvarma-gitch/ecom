import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import config from '../../config';

export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${config.API_URL}/auth`,
    credentials: 'include',
  }),
  tagTypes: [],
  endpoints: (builder) => ({

    adminLogin: builder.mutation({
      query: (userData) => ({
        url: '/admin/signin',
        method: 'POST',
        body: userData
      }),
      invalidatesTags: []
    }),
    adminLogout: builder.mutation({
      query: (userData) => ({
        url: '/admin/signout',
        method: 'POST',
        body: userData
      }),
      invalidatesTags: []
    }),
    adminChangePassword: builder.mutation({
      query: (userData) => ({
        url: '/admin/change-password',
        method: 'POST',
        body: userData
      }),
      invalidatesTags: []
    }),
  })
});

export const { useAdminLoginMutation, useAdminLogoutMutation, useAdminChangePasswordMutation } = authApi;