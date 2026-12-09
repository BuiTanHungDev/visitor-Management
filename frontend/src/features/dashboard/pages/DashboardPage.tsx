import {
  ArrowRight,
  ClipboardList,
  ClipboardPlus,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { useAuth } from '../../auth/context/AuthContext'

function DashboardPage() {
  const { user } = useAuth()

  if (!user) return null

  const permissions = user.permissions ?? []

  const actionCards = [
    {
      title: 'Đăng ký thăm khách',
      description:
        'Tạo hồ sơ đăng ký thăm quân nhân và khai báo thân nhân tham gia.',
      to: '/registrations/create',
      permission: 'REGISTRATION_CREATE',
      icon: ClipboardPlus,
    },
    {
      title: 'Danh sách đăng ký',
      description:
        'Theo dõi các hồ sơ đã tạo và trạng thái xử lý đăng ký thăm khách.',
      to: '/registrations',
      permission: 'REGISTRATION_CREATE',
      icon: ClipboardList,
    },
    {
      title: 'Xử lý hồ sơ',
      description:
        'Tiếp nhận, xem xét và xác minh hồ sơ trong phạm vi được phân quyền.',
      to: '/registrations/review',
      permission: 'REGISTRATION_REVIEW',
      icon: ShieldCheck,
    },
  ]

  const visibleActions = actionCards.filter((item) =>
    permissions.includes(item.permission),
  )

  return (
    <div className="mx-auto max-w-7xl space-y-5 sm:space-y-8">
      <section className="rounded-xl bg-gradient-to-r from-blue-900 to-blue-700 px-4 py-5 text-white shadow-sm sm:rounded-2xl sm:px-6 sm:py-8">
        <p className="text-xs font-medium tracking-wide text-blue-100 sm:text-sm">
          HỆ THỐNG QUẢN LÝ THÂN NHÂN THĂM KHÁCH
        </p>

        <h1 className="mt-2 break-words text-xl font-bold sm:mt-3 sm:text-2xl md:text-3xl">
          Xin chào, {user.fullName}!
        </h1>

        <p className="mt-2 max-w-2xl text-xs leading-5 text-blue-100 sm:mt-3 sm:text-sm sm:leading-6">
          Chào mừng bạn đến với hệ thống quản lý tập trung.
          Hãy lựa chọn chức năng phù hợp để tiếp tục công việc.
        </p>
      </section>

      <section>
        <div className="mb-3 sm:mb-4">
          <h2 className="text-base font-bold text-slate-900 sm:text-lg">
            Chức năng dành cho bạn
          </h2>

          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Các chức năng được hiển thị theo quyền sử dụng của tài khoản.
          </p>
        </div>

        {visibleActions.length > 0 ? (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {visibleActions.map((item) => {
              const Icon = item.icon

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-md active:scale-[0.99] sm:p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700 sm:p-3">
                      <Icon size={22} className="sm:h-6 sm:w-6" />
                    </div>

                    <ArrowRight
                      size={20}
                      className="shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-700"
                    />
                  </div>

                  <h3 className="mt-4 text-sm font-bold text-slate-900 sm:mt-5 sm:text-base">
                    {item.title}
                  </h3>

                  <p className="mt-1.5 text-xs leading-5 text-slate-500 sm:mt-2 sm:text-sm sm:leading-6">
                    {item.description}
                  </p>
                </Link>
              )
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center sm:px-6 sm:py-10">
            <ShieldCheck
              size={30}
              className="mx-auto text-slate-400 sm:h-8 sm:w-8"
            />

            <p className="mt-3 text-sm font-medium text-slate-700 sm:text-base">
              Chưa có chức năng được phân quyền
            </p>

            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Vui lòng liên hệ cán bộ quản trị hệ thống để được cấp quyền.
            </p>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-sm font-bold text-slate-900 sm:text-base">
          Lưu ý khi sử dụng hệ thống
        </h2>

        <p className="mt-1.5 text-xs leading-5 text-slate-500 sm:mt-2 sm:text-sm sm:leading-6">
          Vui lòng kiểm tra kỹ thông tin hồ sơ và thường xuyên theo dõi
          thông báo để cập nhật tình trạng xử lý đăng ký thăm khách.
        </p>
      </section>
    </div>
  )
}

export default DashboardPage