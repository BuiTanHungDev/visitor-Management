
import {
  ClipboardList,
  ClipboardPlus,
  LayoutDashboard,
  Network,
  ScanLine,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react'

import { NavLink } from 'react-router-dom'
import { useAuth } from '../../features/auth/context/AuthContext'

interface MenuItem {
  label: string
  to: string
  permission: string | null
  role: string | null
  icon: typeof LayoutDashboard
}

const menuItems: MenuItem[] = [
  {
    label: 'Tổng quan',
    to: '/dashboard',
    permission: null,
    role: null,
    icon: LayoutDashboard,
  },
  {
    label: 'Danh sách đăng ký',
    to: '/registrations',
    permission: 'REGISTRATION_CREATE',
    role: null,
    icon: ClipboardList,
  },
  {
    label: 'Đăng ký thăm khách',
    to: '/registrations/create',
    permission: 'REGISTRATION_CREATE',
    role: null,
    icon: ClipboardPlus,
  },
  {
    label: 'Xử lý hồ sơ',
    to: '/registrations/review',
    permission: 'REGISTRATION_REVIEW',
    role: null,
    icon: ShieldCheck,
  },
  {
    label: 'Quét mã QR tại cổng',
    to: '/gate/scan',
    permission: 'GATE_VERIFY',
    role: null,
    icon: ScanLine,
  },
  {
    label: 'Quản lý đơn vị',
    to: '/organization-units',
    permission: 'ORGANIZATION_VIEW',
    role: null,
    icon: Network,
  },
  {
    label: 'Quản lý quân nhân',
    to: '/soldiers',
    permission: 'SOLDIER_VIEW',
    role: null,
    icon: Users,
  },
  {
    label: 'Quản lý tài khoản',
    to: '/admin/users',
    permission: null,
    role: 'ADMIN',
    icon: Users,
  },
  {
    label: 'Thông tin tài khoản',
    to: '/profile',
    permission: null,
    role: null,
    icon: UserRound,
  },
]

function Sidebar() {
  const { user } = useAuth()

  const visibleItems = menuItems.filter((item) => {
    const hasPermission =
      item.permission === null ||
      user?.permissions?.includes(item.permission)

    const hasRole =
      item.role === null ||
      user?.roles?.includes(item.role)

    return hasPermission && hasRole
  })

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-5 py-5">
        <p className="text-sm font-bold text-slate-900">
          QUẢN LÝ THĂM KHÁCH
        </p>

        <p className="mt-1 text-xs text-slate-500">
          Hệ thống quản lý tập trung
        </p>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {visibleItems.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={
                item.to === '/dashboard' ||
                item.to === '/registrations' ||
                item.to === '/soldiers' ||
                item.to === '/organization-units'
              }
              className={({ isActive }) =>
                [
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition',
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                ].join(' ')
              }
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>

      <div className="border-t border-slate-100 px-5 py-4">
        <p className="text-xs text-slate-400">
          Hệ thống quản lý thân nhân thăm khách
        </p>
      </div>
    </aside>
  )
}

export default Sidebar
