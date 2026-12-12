// will store data from this file
// excately like reducer
import { createSlice } from '@reduxjs/toolkit';
import { authApi } from '../services/auth.service';

const authSlice = createSlice({
    name: 'authSlice',
    initialState: {
        count: 10,
        user: JSON.parse(localStorage.getItem("ecom-user")),
        token: localStorage.getItem("ecom-token"),
    },
    reducers: {
        inc: (state, { payload }) => {
            state.count++;
        }
    },
    extraReducers: builder =>
        builder
        .addMatcher(authApi.endpoints.adminLogin.matchFulfilled, (state, { payload }) => {
            state.user = payload.result;//from backend
            state.token = payload.token || null;
            localStorage.setItem("ecom-user",JSON.stringify(payload.result))
            if (payload.token) {
                localStorage.setItem("ecom-token", payload.token)
            }
        })
        .addMatcher(authApi.endpoints.adminLogout.matchFulfilled, (state, { payload }) => {
            state.user = null;//from backend
            state.token = null;
            localStorage.removeItem("ecom-user")
            localStorage.removeItem("ecom-token")
        }),

})

export const { inc } = authSlice.actions;
export default authSlice.reducer;