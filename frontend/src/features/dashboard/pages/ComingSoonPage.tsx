import { useLocation } from 'react-router-dom'

function ComingSoonPage() {
  const location = useLocation()

  const title =
    location.pathname === '/registrations/create'
      ? 'Đăng ký thăm khách'
      : 'Thông tin cá nhân'

  return (
    <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 md:p-8">
      <h1 className="break-words text-lg font-bold text-slate-900 sm:text-xl">
        {title}
      </h1>
      <p className="mt-1.5 text-xs text-slate-500 sm:mt-2 sm:text-sm">
        Chức năng đang được xây dựng.
      </p>
    </div>
  )
}

export default ComingSoonPage