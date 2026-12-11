import type { UnitReportItem } from '../types/gateTracking.types'

export interface GateUnitReportTableProps {
  units: UnitReportItem[]
  onSelectUnit: (unitId: string) => void
}

export function GateUnitReportTable({
  units,
  onSelectUnit,
}: GateUnitReportTableProps) {
  if (units.length === 0) {
    return (
      <div className="p-12 text-center text-sm text-slate-400">
        Chưa có dữ liệu thống kê theo đơn vị trong kỳ báo cáo này.
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead className="bg-slate-50 text-xs text-slate-500">
          <tr>
            <th className="px-4 py-3 font-semibold">STT</th>
            <th className="px-4 py-3 font-semibold">Đơn vị</th>
            <th className="px-4 py-3 text-right font-semibold">Lượt đăng ký</th>
            <th className="px-4 py-3 text-right font-semibold">
              Người tham gia
            </th>
            <th className="px-4 py-3 text-right font-semibold">Đã vào cổng</th>
            <th className="px-4 py-3 text-right font-semibold">Đã ra cổng</th>
            <th className="px-4 py-3 text-right font-semibold">
              Đang ở trong
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {units.map((unit, idx) => {
            const inside = Math.max(
              0,
              unit.checkedInCount - unit.checkedOutCount,
            )
            return (
              <tr
                key={unit.organizationUnitId}
                onClick={() => onSelectUnit(unit.organizationUnitId)}
                title="Bấm để xem danh sách khách chi tiết của đơn vị này"
                className="cursor-pointer transition hover:bg-blue-50/40"
              >
                <td className="px-4 py-3 text-xs tabular-nums text-slate-400">
                  {idx + 1}
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900">
                    {unit.organizationUnitName}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {unit.organizationUnitPath || unit.organizationUnitCode}
                  </p>
                </td>
                <td className="px-4 py-3 text-right font-medium tabular-nums">
                  {unit.registrationCount}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-blue-700 tabular-nums">
                  {unit.participantCount}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-emerald-700 tabular-nums">
                  {unit.checkedInCount}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                  {unit.checkedOutCount}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {inside > 0 ? (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                      {inside}
                    </span>
                  ) : (
                    <span className="text-slate-400">0</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}