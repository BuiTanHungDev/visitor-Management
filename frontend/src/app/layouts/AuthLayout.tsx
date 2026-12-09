
import { Outlet } from 'react-router-dom'

function AuthLayout() {
  return (
    <div className="flex min-h-screen min-h-dvh bg-slate-50 lg:grid lg:grid-cols-2">

      {/* Branding panel - Desktop */}
      <aside className="relative hidden overflow-hidden bg-[#102747] px-12 py-14 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">

        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-40 -left-32 h-[500px] w-[500px] rounded-full border border-white/10" />

        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-xl font-bold">
              V
            </div>

            <div>
              <p className="text-lg font-bold">Visitor Management</p>
              <p className="text-xs text-blue-200">
                Hệ thống quản lý thăm khách
              </p>
            </div>
          </div>
        </div>

        <div className="relative max-w-lg">
          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-blue-300">
            Kết nối và quản lý
          </p>

          <h1 className="text-4xl font-bold leading-tight xl:text-5xl">
            Quản lý thăm khách
            <span className="mt-2 block text-blue-300">
              nhanh chóng, thuận tiện và an toàn.
            </span>
          </h1>

          <p className="mt-6 max-w-md text-base leading-7 text-slate-300">
            Nền tảng hỗ trợ thân nhân đăng ký thăm khách và giúp cán bộ
            quản lý, theo dõi quy trình đăng ký trên một hệ thống thống nhất.
          </p>
        </div>

        <p className="relative text-xs text-slate-400">
          © {new Date().getFullYear()} Visitor Management System
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex min-h-screen min-h-dvh min-w-0 flex-col">

        {/* Mobile branding */}
        <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-4 sm:px-6 sm:py-5 lg:hidden">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#102747] font-bold text-white">
            V
          </div>

          <div className="min-w-0">
            <p className="truncate font-bold text-slate-800">
              Visitor Management
            </p>

            <p className="text-xs text-slate-500">
              Hệ thống quản lý thăm khách
            </p>
          </div>
        </div>

        {/* Form content */}
        <div className="flex flex-1 items-start justify-center px-4 py-8 sm:items-center sm:px-8 sm:py-10 lg:px-10 xl:px-16">
          <div className="my-auto w-full max-w-md">
            <Outlet />
          </div>
        </div>

        {/* Footer */}
        <footer className="border-t border-slate-100 px-4 py-4 text-center text-xs text-slate-400 sm:py-5">
          Hệ thống quản lý thân nhân thăm khách
        </footer>
      </main>
    </div>
  )
}

export default AuthLayout
