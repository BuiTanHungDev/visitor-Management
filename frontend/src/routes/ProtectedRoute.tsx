
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../features/auth/context/AuthContext'

interface ProtectedRouteProps {
  requiredPermission?: string
  requiredRole?: string
}

function ProtectedRoute({
  requiredPermission,
  requiredRole,
}: ProtectedRouteProps) {
  const { user, isAuthenticated, isInitializing } = useAuth()
  const location = useLocation()

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-sm text-slate-500">
          Đang kiểm tra phiên đăng nhập...
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    )
  }

  // Kiểm tra vai trò tài khoản.
  if (
    requiredRole &&
    !user?.roles?.includes(requiredRole)
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mb-3 text-4xl font-bold text-red-500">
            403
          </div>

          <h1 className="text-lg font-semibold text-slate-800">
            Không có quyền truy cập
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Chức năng này chỉ dành cho tài khoản quản trị hệ thống.
          </p>

          <Link
            to="/dashboard"
            className="mt-6 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Quay lại trang chủ
          </Link>
        </div>
      </div>
    )
  }

  // Kiểm tra quyền chức năng.
  if (
    requiredPermission &&
    !user?.permissions?.includes(requiredPermission)
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mb-3 text-4xl font-bold text-red-500">
            403
          </div>

          <h1 className="text-lg font-semibold text-slate-800">
            Không có quyền truy cập
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Tài khoản của bạn không được cấp quyền thực hiện chức năng này.
          </p>

          <Link
            to="/dashboard"
            className="mt-6 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Quay lại trang chủ
          </Link>
        </div>
      </div>
    )
  }

  return <Outlet />
}

export default ProtectedRoute
