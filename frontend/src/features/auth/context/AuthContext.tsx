
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import authService from '../../../services/auth/authService'

import type {
  CurrentUser,
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
} from '../types/auth.types'

export interface AuthContextType {
  user: CurrentUser | null
  isAuthenticated: boolean
  isInitializing: boolean

  login: (data: LoginRequest) => Promise<void>
  register: (data: RegisterRequest) => Promise<RegisterResponse>
  logout: () => Promise<void>
  refreshCurrentUser: () => Promise<CurrentUser>
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [isInitializing, setIsInitializing] = useState(true)

  // Theo dõi thời điểm gửi activity gần nhất.
  const lastActivitySentAt = useRef(0)

  // Ngăn gửi nhiều request activity đồng thời.
  const activityRequestInFlight = useRef(false)

  // Khôi phục phiên đăng nhập khi tải ứng dụng.
  useEffect(() => {
    let mounted = true

    const restoreSession = async () => {
      try {
        let token = sessionStorage.getItem('accessToken')

        // Không có Access Token thì thử khôi phục bằng Refresh Token Cookie.
        if (!token) {
          const refreshed = await authService.refresh()
          token = refreshed.accessToken
        }

        if (!token) {
          throw new Error('Không thể khôi phục phiên đăng nhập')
        }

        const currentUser = await authService.getCurrentUser()

        if (mounted) {
          setUser(currentUser)
        }
      } catch {
        sessionStorage.removeItem('accessToken')

        if (mounted) {
          setUser(null)
        }
      } finally {
        if (mounted) {
          setIsInitializing(false)
        }
      }
    }

    void restoreSession()

    return () => {
      mounted = false
    }
  }, [])

  // Lắng nghe sự kiện phiên đăng nhập hết hạn từ Axios.
  useEffect(() => {
    const handleSessionExpired = () => {
      sessionStorage.removeItem('accessToken')
      setUser(null)

      lastActivitySentAt.current = 0
      activityRequestInFlight.current = false
    }

    window.addEventListener(
      'auth:session-expired',
      handleSessionExpired,
    )

    return () => {
      window.removeEventListener(
        'auth:session-expired',
        handleSessionExpired,
      )
    }
  }, [])

  // Theo dõi hoạt động thực tế của người dùng.
  useEffect(() => {
    if (!user) {
      lastActivitySentAt.current = 0
      activityRequestInFlight.current = false
      return
    }

    const ACTIVITY_INTERVAL = 60 * 1000

    const handleUserActivity = () => {
      const now = Date.now()

      // Chỉ gửi tối đa một request mỗi 60 giây.
      if (
        now - lastActivitySentAt.current < ACTIVITY_INTERVAL
      ) {
        return
      }

      // Không gửi request mới nếu request trước chưa hoàn thành.
      if (activityRequestInFlight.current) {
        return
      }

      // Chỉ xử lý khi người dùng đang ở tab hiện tại.
      if (document.visibilityState !== 'visible') {
        return
      }

      lastActivitySentAt.current = now
      activityRequestInFlight.current = true

      void authService.recordActivity()
        .catch(() => {
          // Không tự đăng xuất khi có lỗi mạng tạm thời.
          // Axios interceptor xử lý trường hợp Access Token hết hạn.
        })
        .finally(() => {
          activityRequestInFlight.current = false
        })
    }

    const activityEvents: Array<keyof DocumentEventMap> = [
      'pointerdown',
      'pointermove',
      'keydown',
      'scroll',
      'touchstart',
    ]

    activityEvents.forEach((eventName) => {
      document.addEventListener(
        eventName,
        handleUserActivity,
        { passive: true },
      )
    })

    return () => {
      activityEvents.forEach((eventName) => {
        document.removeEventListener(
          eventName,
          handleUserActivity,
        )
      })
    }
  }, [user])

  // Đăng nhập.
  const login = useCallback(async (data: LoginRequest) => {
    await authService.login(data)

    try {
      const currentUser = await authService.getCurrentUser()

      lastActivitySentAt.current = 0
      setUser(currentUser)
    } catch (error) {
      sessionStorage.removeItem('accessToken')
      setUser(null)
      throw error
    }
  }, [])

  // Đăng ký.
  const register = useCallback(async (data: RegisterRequest) => {
    return authService.register(data)
  }, [])

  // Tải lại thông tin tài khoản hiện tại.
  const refreshCurrentUser = useCallback(async () => {
    const currentUser = await authService.getCurrentUser()

    setUser(currentUser)

    return currentUser
  }, [])

  // Đăng xuất.
  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      sessionStorage.removeItem('accessToken')
      setUser(null)

      lastActivitySentAt.current = 0
      activityRequestInFlight.current = false
    }
  }, [])

  const value: AuthContextType = {
    user,
    isAuthenticated: user !== null,
    isInitializing,
    login,
    register,
    logout,
    refreshCurrentUser,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// Hook sử dụng AuthContext.
export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider')
  }

  return context
}
