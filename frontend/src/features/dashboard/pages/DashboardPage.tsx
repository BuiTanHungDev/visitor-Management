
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
    <div className="mx-auto max-w-7xl space-y-8">
      <section className="rounded-2xl bg-gradient-to-r from-blue-900 to-blue-700 px-6 py-8 text-white shadow-sm">
        <p className="text-sm font-medium text-blue-100">
          HỆ THỐNG QUẢN LÝ THÂN NHÂN THĂM KHÁCH
        </p>

        <h1 className="mt-3 text-2xl font-bold md:text-3xl">
          Xin chào, {user.fullName}!
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100">
          Chào mừng bạn đến với hệ thống quản lý tập trung.
          Hãy lựa chọn chức năng phù hợp để tiếp tục công việc.
        </p>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Chức năng dành cho bạn
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Các chức năng được hiển thị theo quyền sử dụng của tài khoản.
          </p>
        </div>

        {visibleActions.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {visibleActions.map((item) => {
              const Icon = item.icon

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                      <Icon size={24} />
                    </div>

                    <ArrowRight
                      size={20}
                      className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-700"
                    />
                  </div>

                  <h3 className="mt-5 font-bold text-slate-900">
                    {item.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {item.description}
                  </p>
                </Link>
              )
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
            <ShieldCheck
              size={32}
              className="mx-auto text-slate-400"
            />

            <p className="mt-3 font-medium text-slate-700">
              Chưa có chức năng được phân quyền
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Vui lòng liên hệ cán bộ quản trị hệ thống để được cấp quyền.
            </p>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-slate-900">
          Lưu ý khi sử dụng hệ thống
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          Vui lòng kiểm tra kỹ thông tin hồ sơ và thường xuyên theo dõi
          thông báo để cập nhật tình trạng xử lý đăng ký thăm khách.
        </p>
      </section>
    </div>
  )
}

export default DashboardPage
