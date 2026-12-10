
import axios, {
  type InternalAxiosRequestConfig,
} from 'axios'

import API_ENDPOINTS from './apiEndpoints'

declare module 'axios' {
  interface InternalAxiosRequestConfig<D = any> {
    _retry?: boolean
  }
}

// Chỉ duy trì một request Refresh Token tại một thời điểm.
let refreshPromise: Promise<string> | null = null

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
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

    // Giữ nguyên xử lý FormData.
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

// Kiểm tra các endpoint không được tự động refresh.
function isExcludedAuthEndpoint(url: string): boolean {
  const excludedEndpoints = [
    API_ENDPOINTS.AUTH.LOGIN,
    API_ENDPOINTS.AUTH.REGISTER,
    API_ENDPOINTS.AUTH.REFRESH,
    API_ENDPOINTS.AUTH.LOGOUT,
  ]

  return excludedEndpoints.some((endpoint) =>
    url.includes(endpoint),
  )
}

// Gọi Refresh Token trực tiếp bằng Axios gốc,
// tránh chạy lại response interceptor của axiosClient.
async function refreshAccessToken(): Promise<string> {
  const response = await axios.post<{
    accessToken: string
    tokenType: string
    expiresIn: number
  }>(
    API_ENDPOINTS.AUTH.REFRESH,
    null,
    {
      baseURL: import.meta.env.VITE_API_BASE_URL,
      timeout: 15000,
      withCredentials: true,
      headers: {
        Accept: 'application/json',
      },
    },
  )

  const newAccessToken = response.data.accessToken

  if (!newAccessToken) {
    throw new Error('Không nhận được Access Token mới')
  }

  sessionStorage.setItem('accessToken', newAccessToken)

  return newAccessToken
}

// Tự động refresh khi API trả về 401.
axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest:
      | InternalAxiosRequestConfig
      | undefined = error.config

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isExcludedAuthEndpoint(originalRequest.url ?? '')
    ) {
      return Promise.reject(error)
    }

    originalRequest._retry = true

    try {
      // Nếu đã có request refresh thì chờ kết quả.
      // Nếu chưa có thì tạo request refresh mới.
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken()
          .catch((refreshError) => {
            sessionStorage.removeItem('accessToken')

            // AuthContext sẽ tiếp nhận sự kiện này
            // và đưa người dùng về trạng thái đăng xuất.
            window.dispatchEvent(
              new CustomEvent('auth:session-expired'),
            )

            throw refreshError
          })
          .finally(() => {
            refreshPromise = null
          })
      }

      const newAccessToken = await refreshPromise

      // Gắn Access Token mới vào request đang chờ.
      originalRequest.headers.set(
        'Authorization',
        `Bearer ${newAccessToken}`,
      )

      // Gửi lại request ban đầu.
      return axiosClient(originalRequest)
    } catch (refreshError) {
      return Promise.reject(refreshError)
    }
  },
)

export default axiosClient
