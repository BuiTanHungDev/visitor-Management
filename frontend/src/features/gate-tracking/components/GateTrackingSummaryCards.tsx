export interface GateTrackingSummaryProps {
  totalRegistrations: number
  totalVisitors: number
  checkedInCount: number
  checkedOutCount: number
  currentlyInsideCount: number
}

export function GateTrackingSummaryCards({
  totalRegistrations,
  totalVisitors,
  checkedInCount,
  checkedOutCount,
  currentlyInsideCount,
}: GateTrackingSummaryProps) {
  return (
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-5 sm:gap-3.5">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
        <p className="text-xs font-medium text-slate-500">Hồ sơ đăng ký</p>
        <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
          {totalRegistrations}
        </p>
      </div>

      <div className="rounded-2xl border border-blue-200/80 bg-blue-50/40 p-4">
        <p className="text-xs font-medium text-blue-700">Tổng lượt khách</p>
        <p className="mt-1.5 text-2xl font-bold tabular-nums text-blue-900">
          {totalVisitors}
        </p>
      </div>

      <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/30 p-4">
        <p className="text-xs font-medium text-emerald-700">Đã vào cổng</p>
        <p className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-800">
          {checkedInCount}
        </p>
      </div>

      <div className="rounded-2xl border border-cyan-200/80 bg-cyan-50/30 p-4">
        <p className="text-xs font-medium text-cyan-700">Đã ra cổng</p>
        <p className="mt-1.5 text-2xl font-bold tabular-nums text-cyan-800">
          {checkedOutCount}
        </p>
      </div>

      <div className="col-span-2 rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4 sm:col-span-1">
        <p className="text-xs font-medium text-amber-800">
          Đang ở trong đơn vị
        </p>
        <p className="mt-1.5 text-2xl font-bold tabular-nums text-amber-900">
          {currentlyInsideCount}
        </p>
      </div>
    </section>
  )
}