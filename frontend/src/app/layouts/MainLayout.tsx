
import { useState } from 'react'
import { LogOut, Menu, ShieldCheck } from 'lucide-react'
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
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
  }

  const roles =
    user?.roles.map((role) => roleLabels[role] ?? role).join(', ') ||
    'Chưa được phân quyền'

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-slate-50">
      <Sidebar
        mobileOpen={sidebarOpen}
        onMobileClose={() => setSidebarOpen(false)}
      />

      <div className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
        <header className="relative z-30 flex min-h-16 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-3 shadow-sm sm:px-5 lg:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 md:hidden"
              aria-label="Mở menu điều hướng"
              aria-expanded={sidebarOpen}
            >
              <Menu size={21} />
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold text-slate-800 sm:text-base">
                Hệ thống quản lý thân nhân thăm khách
              </h1>

              <p className="mt-0.5 hidden text-xs text-slate-500 sm:block">
                Phần mềm quản lý tập trung
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <NotificationBell />

            <div className="hidden text-right lg:block">
              <p className="max-w-40 truncate text-sm font-semibold text-slate-800">
                {user?.fullName}
              </p>

              <p className="max-w-48 truncate text-xs text-slate-500">
                {roles}
              </p>
            </div>

            <div
              className="hidden h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-700 sm:flex"
              title={roles}
            >
              <ShieldCheck size={18} />
            </div>

            {/* Chỉ hiển thị nút đăng xuất trên desktop */}
            <button
              type="button"
              onClick={handleLogout}
              className="hidden h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 md:flex"
              title="Đăng xuất"
              aria-label="Đăng xuất"
            >
              <LogOut size={16} />
              <span>Đăng xuất</span>
            </button>
          </div>
        </header>

        <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-3 sm:p-5 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default MainLayout
