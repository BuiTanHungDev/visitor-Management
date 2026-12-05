
import { LogOut, ShieldCheck } from 'lucide-react'
import { Outlet } from 'react-router-dom'

import { useAuth } from '../../features/auth/context/AuthContext'
import NotificationBell from '../../features/notifications/components/NotificationBell'
import Sidebar from '../../components/common/Sidebar'

const roleLabels: Record<string, string> = {
  ADMIN: 'Quản trị hệ thống',
  APPROVER: 'Người phê duyệt',
  COMMANDER: 'Chỉ huy',
  COORDINATOR: 'Đầu mối đơn vị',
  DUTY_OFFICER: 'Cán bộ trực ban',
  GATE_OFFICER: 'Cán bộ cổng chính',
  REGISTRATION_OFFICER: 'Cán bộ tiếp nhận đăng ký',
  RELATIVE: 'Thân nhân quân nhân',
}

function MainLayout() {
  const { user, logout } = useAuth()

  const handleLogout = async () => {
    await logout()
  }

  const roles =
    user?.roles.map((role) => roleLabels[role] ?? role).join(', ') ||
    'Chưa được phân quyền'

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between border-b border-slate-200 bg-white px-4 py-3 shadow-sm sm:px-6">
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-slate-800 sm:text-base">
              Hệ thống quản lý thân nhân thăm khách
            </h1>

            <p className="mt-0.5 hidden text-xs text-slate-500 sm:block">
              Phần mềm quản lý tập trung
            </p>
          </div>

          <div className="ml-4 flex shrink-0 items-center gap-2 sm:gap-3">
            <NotificationBell />

            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {user?.fullName}
              </p>

              <p className="text-xs text-slate-500">
                {roles}
              </p>
            </div>

            <div
              className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-700"
              title={roles}
            >
              <ShieldCheck size={18} />
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              title="Đăng xuất"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">
                Đăng xuất
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default MainLayout
