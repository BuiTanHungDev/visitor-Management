import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  LoaderCircle,
  RefreshCw,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  GateTrackingFilterBar,
  GateTrackingSummaryCards,
  GateUnitReportTable,
  GateVisitorDetailDrawer,
  GateVisitorLogsTable,
} from '../components'
import gateTrackingService from '../service/gateTrackingService'
import {
  downloadCsv,
  formatDate,
  formatFullDateTime,
  getCurrentMonth,
  getCurrentYear,
  getTodayStr,
  resolveDateRange,
  STATUS_META,
} from '../utils/gateTrackingFormatters'
import type {
  GateTrackingPageResponse,
  GateVisitorDetail,
  GateVisitStatus,
  ReportPeriodMode,
  ReportTab,
} from '../types/gateTracking.types'

function GateTrackingPage() {
  const [activeTab, setActiveTab] = useState<ReportTab>('VISITORS')

  const [periodMode, setPeriodMode] = useState<ReportPeriodMode>('MONTH')
  const [dayValue, setDayValue] = useState(getTodayStr)
  const [monthValue, setMonthValue] = useState<number>(getCurrentMonth)
  const [monthYearValue, setMonthYearValue] = useState<number>(getCurrentYear)
  const [yearValue, setYearValue] = useState<number>(getCurrentYear)
  const [rangeFrom, setRangeFrom] = useState(() => {
    const y = getCurrentYear()
    const m = String(getCurrentMonth()).padStart(2, '0')
    return `${y}-${m}-01`
  })
  const [rangeTo, setRangeTo] = useState(getTodayStr)

  const [selectedUnitId, setSelectedUnitId] = useState<string>('ALL')
  const [status, setStatus] = useState<'ALL' | GateVisitStatus>('ALL')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)

  const [data, setData] = useState<GateTrackingPageResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedVisitor, setSelectedVisitor] =
    useState<GateVisitorDetail | null>(null)

  const yearOptions = useMemo(() => {
    const current = getCurrentYear()
    return Array.from({ length: 5 }, (_, i) => current - i)
  }, [])

  const fetchReport = async (
    targetPage = page,
    targetSize = size,
    overrideUnitId = selectedUnitId,
  ) => {
    const { fromDate, toDate } = resolveDateRange(
      periodMode,
      dayValue,
      monthYearValue,
      monthValue,
      yearValue,
      rangeFrom,
      rangeTo,
    )

    if (!fromDate || !toDate || fromDate > toDate) {
      setError('Khoảng thời gian báo cáo không hợp lệ.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await gateTrackingService.getReport({
        fromDate,
        toDate,
        unitId: overrideUnitId,
        status,
        keyword,
        page: targetPage,
        size: targetSize,
      })
      setData(res)
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải dữ liệu theo dõi ra/vào cổng.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchReport(page, size)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, size])

  const handleApplyFilter = () => {
    setPage(1)
    void fetchReport(1, size)
  }

  const handleSelectUnitFromReport = (unitId: string) => {
    setSelectedUnitId(unitId)
    setActiveTab('VISITORS')
    setPage(1)
    void fetchReport(1, size, unitId)
  }

  const unitSummaries = useMemo(
    () => data?.unitSummaries ?? [],
    [data?.unitSummaries],
  )

  const handleExportCsv = () => {
    if (activeTab === 'UNITS') {
      if (!unitSummaries.length) return
      const headers = [
        'STT',
        'Tên đơn vị',
        'Mã / Đường dẫn đơn vị',
        'Lượt đăng ký',
        'Tổng thân nhân',
        'Đã vào cổng',
        'Đã ra cổng',
        'Đang ở trong',
      ]
      const rows = unitSummaries.map((u, i) => [
        i + 1,
        u.organizationUnitName,
        u.organizationUnitPath || u.organizationUnitCode,
        u.registrationCount,
        u.participantCount,
        u.checkedInCount,
        u.checkedOutCount,
        Math.max(0, u.checkedInCount - u.checkedOutCount),
      ])
      downloadCsv(headers, rows, `bao-cao-theo-don-vi-${getTodayStr()}.csv`)
      return
    }

    if (!data?.items.length) return
    const headers = [
      'STT',
      'Ngày thăm',
      'Họ tên thân nhân',
      'Số CCCD',
      'Quan hệ',
      'Quân nhân được thăm',
      'Đơn vị',
      'Đường dẫn đơn vị',
      'Giờ vào cổng',
      'Giờ ra cổng',
      'Trạng thái',
    ]
    const rows = data.items.map((item, index) => [
      (page - 1) * size + index + 1,
      formatDate(item.visitDate),
      item.visitorName,
      item.idNumber ?? '',
      item.relationship ?? '',
      [item.soldierRank, item.soldierName].filter(Boolean).join(' '),
      item.unitName,
      item.unitPath || item.unitCode,
      formatFullDateTime(item.checkInTime),
      formatFullDateTime(item.checkOutTime),
      STATUS_META[item.status].label,
    ])
    downloadCsv(headers, rows, `bao-cao-chi-tiet-khach-${getTodayStr()}.csv`)
  }

  const items = data?.items ?? []
  const totalPages = Math.max(1, data?.totalPages ?? 1)
  const summary = data?.summary ?? {
    totalRegistrations: 0,
    totalVisitors: 0,
    checkedInCount: 0,
    checkedOutCount: 0,
    currentlyInsideCount: 0,
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800"
          >
            <ArrowLeft size={14} />
            Quay lại Dashboard tổng quan
          </Link>
          <h1 className="mt-1.5 text-xl font-bold text-slate-900 sm:text-2xl">
            Theo dõi & Báo cáo thăm khách chi tiết
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Tra cứu lịch sử từng thân nhân ra/vào cổng và thống kê chi tiết theo
            từng đơn vị theo ngày, tháng, năm.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={
            activeTab === 'VISITORS'
              ? items.length === 0
              : unitSummaries.length === 0
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
        >
          <Download size={16} className="text-emerald-600" />
          Xuất Excel / CSV
        </button>
      </div>

      <GateTrackingFilterBar
        periodMode={periodMode}
        dayValue={dayValue}
        monthValue={monthValue}
        monthYearValue={monthYearValue}
        yearValue={yearValue}
        rangeFrom={rangeFrom}
        rangeTo={rangeTo}
        yearOptions={yearOptions}
        unitSummaries={unitSummaries}
        selectedUnitId={selectedUnitId}
        status={status}
        keyword={keyword}
        loading={loading}
        onChangePeriodMode={setPeriodMode}
        onChangeDayValue={setDayValue}
        onChangeMonthValue={setMonthValue}
        onChangeMonthYearValue={setMonthYearValue}
        onChangeYearValue={setYearValue}
        onChangeRangeFrom={setRangeFrom}
        onChangeRangeTo={setRangeTo}
        onChangeUnitId={setSelectedUnitId}
        onChangeStatus={setStatus}
        onChangeKeyword={setKeyword}
        onApplyFilter={handleApplyFilter}
      />

      <GateTrackingSummaryCards {...summary} />

      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('VISITORS')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === 'VISITORS'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users size={16} />
          Chi tiết từng người ra/vào ({data?.totalItems ?? 0})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('UNITS')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === 'UNITS'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileSpreadsheet size={16} />
          Thống kê chi tiết theo đơn vị ({unitSummaries.length})
        </button>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
            <LoaderCircle size={20} className="animate-spin text-blue-700" />
            Đang tải dữ liệu báo cáo...
          </div>
        ) : error ? (
          <div className="p-6 text-center">
            <p className="text-sm font-medium text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => void fetchReport(page, size)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={14} />
              Thử lại
            </button>
          </div>
        ) : activeTab === 'VISITORS' ? (
          <GateVisitorLogsTable
            items={items}
            totalItems={data?.totalItems ?? 0}
            page={page}
            size={size}
            totalPages={totalPages}
            onSelectVisitor={setSelectedVisitor}
            onChangePage={setPage}
            onChangeSize={(nextSize) => {
              setSize(nextSize)
              setPage(1)
            }}
          />
        ) : (
          <GateUnitReportTable
            units={unitSummaries}
            onSelectUnit={handleSelectUnitFromReport}
          />
        )}
      </section>

      <GateVisitorDetailDrawer
        visitor={selectedVisitor}
        onClose={() => setSelectedVisitor(null)}
      />
    </div>
  )
}

export default GateTrackingPage