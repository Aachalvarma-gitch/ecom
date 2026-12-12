export default {
    NODE_ENV: import.meta.env.VITE_NODE_ENV,
    LIVE_API_URL: import.meta.env.VITE_LIVE_API_URL,
    LOCAL_API_URL: import.meta.env.VITE_LOCAL_API_URL,
    API_URL: import.meta.env.VITE_NODE_ENV === "development"
        ? import.meta.env.VITE_LOCAL_API_URL
        : import.meta.env.VITE_LIVE_API_URL
}