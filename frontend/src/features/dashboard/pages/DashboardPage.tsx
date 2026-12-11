import { useEffect, useState } from 'react'
import { LoaderCircle, RefreshCw } from 'lucide-react'

import { useAuth } from '../../auth/context/AuthContext'
import dashboardService from '../service/dashboardService'
import {
  DailyRegistrationsChart,
  DashboardFilterBar,
  DashboardHero,
  DashboardQuickActions,
  DashboardStatCards,
  UnitVisitorOverviewChart,
  RegistrationStatusChart,
} from '../components'
import {
  getFirstDayOfMonth,
  getToday,
} from '../components/dashboardFormatters'
import type { DashboardSummary } from '../types/dashboard.types'

function DashboardPage() {
  const { user } = useAuth()

  const [fromDate, setFromDate] = useState(getFirstDayOfMonth)
  const [toDate, setToDate] = useState(getToday)

  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [appliedFilter, setAppliedFilter] = useState({
    fromDate: getFirstDayOfMonth(),
    toDate: getToday(),
  })

  const loadDashboard = async (filter = appliedFilter) => {
    setLoading(true)
    setError('')

    try {
      const result = await dashboardService.getSummary(filter)
      setSummary(result)
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Không thể tải dữ liệu Dashboard.'

      setError(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadDashboard(appliedFilter)
    // Chỉ tải dữ liệu khi trang được mở lần đầu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const applyRangeAndLoad = (nextFrom: string, nextTo: string) => {
    if (!nextFrom || !nextTo) {
      setError('Vui lòng chọn đầy đủ ngày bắt đầu và ngày kết thúc.')
      return
    }

    if (nextFrom > nextTo) {
      setError('Ngày bắt đầu không được lớn hơn ngày kết thúc.')
      return
    }

    const nextFilter = { fromDate: nextFrom, toDate: nextTo }
    setFromDate(nextFrom)
    setToDate(nextTo)
    setAppliedFilter(nextFilter)
    void loadDashboard(nextFilter)
  }

  const handleFilter = () => {
    applyRangeAndLoad(fromDate, toDate)
  }

  const handleRefresh = () => {
    void loadDashboard(appliedFilter)
  }

  if (!user) return null

  const isGateScope = summary?.scope === 'GATE'
  const showUnitSection = !isGateScope && summary?.scope !== 'PERSONAL'

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-8 sm:space-y-7">
      {/* TẦNG 1: Lời chào & Bộ lọc thời gian */}
      <div className="space-y-4">
        <DashboardHero fullName={user.fullName} scope={summary?.scope} />
        <DashboardFilterBar
          fromDate={fromDate}
          toDate={toDate}
          appliedFromDate={summary?.fromDate}
          appliedToDate={summary?.toDate}
          loading={loading}
          onChangeFromDate={setFromDate}
          onChangeToDate={setToDate}
          onApplyFilter={handleFilter}
          onSelectPreset={applyRangeAndLoad}
        />
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-500 shadow-2xs">
          <LoaderCircle size={20} className="animate-spin text-violet-700" />
          Đang tải dữ liệu Dashboard...
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-700">
            Không thể tải dữ liệu Dashboard
          </p>
          <p className="mt-1 break-words text-xs text-red-600">{error}</p>
          <button
            type="button"
            onClick={handleRefresh}
            className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-300 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            <RefreshCw size={14} />
            Thử tải lại
          </button>
        </div>
      )}

      {!loading && summary && (
        <>
          {/* TẦNG 2: Chỉ số tổng quan */}
          <DashboardStatCards summary={summary} onRefresh={handleRefresh} />

          {/* TẦNG 3 & 4: Biểu đồ phân tích & Thống kê chi tiết theo đơn vị */}
          {!isGateScope && (
            <div className="space-y-5">
              {/* Biểu đồ xu hướng ngày (8 cột) + Trạng thái hồ sơ (4 cột) */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="lg:col-span-8">
                  <DailyRegistrationsChart
                    data={summary.dailyRegistrations}
                  />
                </div>
                <div className="lg:col-span-4">
                  <RegistrationStatusChart
                    statuses={summary.registrationStatuses}
                  />
                </div>
              </div>

              {/* Biểu đồ thống kê thăm khách toàn đơn vị (Full-width) */}
              {showUnitSection && (
                <UnitVisitorOverviewChart units={summary.organizationUnits} />
              )}

             
            </div>
          )}
        </>
      )}

      {/* TẦNG 5: Chức năng nhanh & Lưu ý */}
      <DashboardQuickActions permissions={user.permissions ?? []} />

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:p-5">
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