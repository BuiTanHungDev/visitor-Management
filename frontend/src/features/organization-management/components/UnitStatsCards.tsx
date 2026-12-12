interface UnitStatsCardsProps {
  totalCount: number
  activeCount: number
  inactiveCount: number
}

export function UnitStatsCards({
  totalCount,
  activeCount,
  inactiveCount,
}: UnitStatsCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
      <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-3.5 sm:col-span-1 sm:p-4">
        <p className="text-xs text-slate-500 sm:text-sm">Tổng số đơn vị</p>
        <p className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
          {totalCount}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
        <p className="text-xs text-slate-500 sm:text-sm">Đang hoạt động</p>
        <p className="mt-1 text-xl font-bold text-green-700 sm:text-2xl">
          {activeCount}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
        <p className="text-xs text-slate-500 sm:text-sm">Ngừng hoạt động</p>
        <p className="mt-1 text-xl font-bold text-slate-600 sm:text-2xl">
          {inactiveCount}
        </p>
      </div>
    </div>
  )
}