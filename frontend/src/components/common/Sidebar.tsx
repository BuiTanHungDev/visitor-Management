
import { useEffect } from 'react'

import {
  ClipboardList,
  ClipboardPlus,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Network,
  ScanLine,
  ShieldCheck,
  UserRound,
  Users,
  UserRoundCog,
  X,
  ClipboardCheck,
} from 'lucide-react'

import { NavLink } from 'react-router-dom'
import { useAuth } from '../../features/auth/context/AuthContext'

type MenuSection =
  | 'NGHIEP_VU'
  | 'QUAN_TRI'
  | 'CA_NHAN'

interface MenuItem {
  label: string
  to: string
  permission: string | null
  roles?: string[]
  icon: typeof LayoutDashboard
  section: MenuSection
}

interface SidebarProps {
  mobileOpen?: boolean
  onMobileClose?: () => void
}

const sectionLabels: Record<MenuSection, string> = {
  NGHIEP_VU: 'NGHIỆP VỤ',
  QUAN_TRI: 'QUẢN TRỊ HỆ THỐNG',
  CA_NHAN: 'CÁ NHÂN',
}

const menuItems: MenuItem[] = [
  {
    label: 'Tổng quan',
    to: '/dashboard',
    permission: null,
    roles: [
      'ADMIN',
      'COMMANDER',
      'COORDINATOR',
      'GATE_OFFICER',
      'DUTY_OFFICER',
    ],
    icon: LayoutDashboard,
    section: 'NGHIEP_VU',
  },
  {
    label: 'Danh sách đăng ký',
    to: '/registrations',
    permission: 'REGISTRATION_CREATE',
    roles: ['RELATIVE'],
    icon: ClipboardList,
    section: 'NGHIEP_VU',
  },
  {
    label: 'Đăng ký thăm khách',
    to: '/registrations/create',
    permission: 'REGISTRATION_CREATE',
    roles: ['RELATIVE'],
    icon: ClipboardPlus,
    section: 'NGHIEP_VU',
  },
  {
    label: 'Xử lý hồ sơ',
    to: '/registrations/review',
    permission: 'REGISTRATION_REVIEW',
    roles: ['ADMIN'],
    icon: ShieldCheck,
    section: 'NGHIEP_VU',
  },
  {
    label: 'Quét mã QR tại cổng',
    to: '/gate/scan',
    permission: 'GATE_VERIFY',
    roles: ['GATE_OFFICER'],
    icon: ScanLine,
    section: 'NGHIEP_VU',
  },
  {
    label: 'Theo dõi & Báo cáo',
    to: '/gate-tracking',
    permission: null,
    roles: [
      'ADMIN',
      'COMMANDER',
      'COORDINATOR',
      'GATE_OFFICER',
      'DUTY_OFFICER',
    ],
    icon: FileBarChart2,
    section: 'NGHIEP_VU',
  },
  {
    label: 'Tổng quan đơn vị',
    to: '/coordinator',
    permission: null,
    roles: ['COORDINATOR'],
    icon: LayoutDashboard,
    section: 'NGHIEP_VU',
  },
  {
    label: 'Theo dõi đăng ký thăm',
    to: '/coordinator/registrations',
    permission: null,
    roles: ['COORDINATOR'],
    icon: ClipboardCheck,
    section: 'NGHIEP_VU',
  },
  {
    label: 'Quản lý đơn vị',
    to: '/organization-units',
    permission: 'ORGANIZATION_VIEW',
    roles: ['ADMIN', 'COMMANDER', 'COORDINATOR'],
    icon: Network,
    section: 'QUAN_TRI',
  },
  {
    label: 'Quản lý quân nhân',
    to: '/soldiers',
    permission: 'SOLDIER_VIEW',
    roles: ['ADMIN', 'COMMANDER', 'COORDINATOR'],
    icon: Users,
    section: 'QUAN_TRI',
  },
  {
    label: 'Quản lý tài khoản',
    to: '/admin/users',
    permission: null,
    roles: ['ADMIN'],
    icon: UserRoundCog,
    section: 'QUAN_TRI',
  },
  {
    label: 'Thông tin tài khoản',
    to: '/profile',
    permission: null,
    icon: UserRound,
    section: 'CA_NHAN',
  },
]

const exactRoutes = [
  '/dashboard',
  '/registrations',
  '/registrations/create',
  '/registrations/review',
  '/coordinator',
  '/soldiers',
  '/organization-units',
  '/gate-tracking',
  '/gate/scan',
  '/admin/users',
  '/profile',
]

function Sidebar({
  mobileOpen = false,
  onMobileClose,
}: SidebarProps) {
  const { user, logout } = useAuth()

  // Khóa cuộn trang nền khi Sidebar mobile đang mở
  useEffect(() => {
    if (!mobileOpen) return

    const originalOverflow = document.body.style.overflow
    const originalOverscrollBehavior =
      document.body.style.overscrollBehavior

    document.body.style.overflow = 'hidden'
    document.body.style.overscrollBehavior = 'none'

    return () => {
      document.body.style.overflow = originalOverflow
      document.body.style.overscrollBehavior =
        originalOverscrollBehavior
    }
  }, [mobileOpen])

  const visibleItems = menuItems.filter((item) => {
    if (!user) return false

    const hasRole =
      !item.roles ||
      item.roles.some((role) => user.roles?.includes(role))

    const hasPermission =
      item.permission === null ||
      user.permissions?.includes(item.permission)

    // Giữ nguyên quy tắc phân quyền hiện tại
    if (item.roles && item.permission) {
      return hasRole || hasPermission
    }

    return hasRole && hasPermission
  })

  const handleLogout = async () => {
    onMobileClose?.()
    await logout()
  }

  let currentSection: MenuSection | null = null

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Đóng menu"
          onClick={onMobileClose}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-[1px] md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={[
          'fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-xl transition-transform duration-300 ease-in-out',
          'md:sticky md:top-0 md:z-30 md:h-screen md:w-64 md:max-w-none md:translate-x-0 md:shrink-0 md:shadow-none',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        {/* Brand */}
        <div className="flex min-h-[73px] items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900">
              QUẢN LÝ THĂM KHÁCH
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Hệ thống quản lý tập trung
            </p>
          </div>

          <button
            type="button"
            onClick={onMobileClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 md:hidden"
            aria-label="Đóng menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 py-5">
          {visibleItems.map((item) => {
            const Icon = item.icon
            const showSection = currentSection !== item.section

            currentSection = item.section

            return (
              <div key={item.to}>
                {showSection && (
                  <p className="mb-2 mt-1 px-3 text-[10px] font-bold tracking-wider text-slate-400">
                    {sectionLabels[item.section]}
                  </p>
                )}

                <NavLink
                  to={item.to}
                  end={exactRoutes.includes(item.to)}
                  onClick={onMobileClose}
                  className={({ isActive }) =>
                    [
                      'flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                    ].join(' ')
                  }
                >
                  <Icon size={18} className="shrink-0" />

                  <span className="min-w-0">
                    {item.label}
                  </span>
                </NavLink>
              </div>
            )
          })}
        </nav>

        {/* Mobile account and logout */}
        <div className="border-t border-slate-100 px-4 py-4 md:hidden">
          <div className="mb-3 flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700">
              <UserRound size={20} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">
                {user?.fullName || 'Người dùng'}
              </p>

              <p className="text-xs text-slate-500">
                Tài khoản đang đăng nhập
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100"
          >
            <LogOut size={18} />
            Đăng xuất
          </button>
        </div>

        {/* Desktop footer */}
        <div className="hidden border-t border-slate-100 px-5 py-4 md:block">
          <p className="text-xs text-slate-400">
            Hệ thống quản lý thân nhân thăm khách
          </p>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
