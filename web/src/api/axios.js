import axios from 'axios'

const baseURL =
  import.meta.env.VITE_NODE_ENV === 'production'
    ? import.meta.env.VITE_LIVE_API_URL
    : import.meta.env.VITE_LOCAL_API_URL

const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

export default api
