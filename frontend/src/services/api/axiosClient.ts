
import axios from 'axios'

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
  },
})

// Tự động đính kèm Access Token nếu có.
axiosClient.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('accessToken')

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    // Để trình duyệt/Axios tự thiết lập Content-Type và boundary
    // khi gửi FormData (upload Excel, hình ảnh, tài liệu...).
    if (
      typeof FormData !== 'undefined' &&
      config.data instanceof FormData
    ) {
      config.headers.delete('Content-Type')
    } else if (config.data !== undefined && config.data !== null) {
      config.headers.set('Content-Type', 'application/json')
    }

    return config
  },
  (error) => Promise.reject(error),
)

export default axiosClient
