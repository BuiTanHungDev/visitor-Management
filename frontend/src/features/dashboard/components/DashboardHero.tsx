import { ShieldCheck } from 'lucide-react'
import { SCOPE_LABELS } from './dashboardFormatters'
import type { DashboardScope } from '../types/dashboard.types'

interface DashboardHeroProps {
  fullName: string
  scope?: DashboardScope
}

export function DashboardHero({ fullName, scope }: DashboardHeroProps) {
  return (
    <section className="rounded-xl bg-gradient-to-r from-blue-950 via-blue-800 to-blue-700 px-4 py-5 text-white shadow-sm sm:rounded-2xl sm:px-6 sm:py-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-200 sm:text-sm">
            Hệ thống quản lý thân nhân thăm khách
          </p>

          <h1 className="mt-2 break-words text-xl font-bold sm:text-2xl md:text-3xl">
            Xin chào, {fullName}!
          </h1>

          <p className="mt-2 max-w-2xl text-xs leading-5 text-blue-100 sm:text-sm sm:leading-6">
            Theo dõi tình hình đăng ký, hoạt động thăm khách và các chức năng
            được phân quyền.
          </p>
        </div>

        {scope && (
          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-sm">
            <ShieldCheck size={16} className="text-emerald-300" />
            <span>{SCOPE_LABELS[scope] ?? 'Phạm vi được cấp quyền'}</span>
          </div>
        )}
      </div>
    </section>
  )
}