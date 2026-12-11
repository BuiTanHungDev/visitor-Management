import { formatNumber } from './dashboardFormatters'
import type { OrganizationUnitStat } from '../types/dashboard.types'

export interface OrganizationUnitSectionProps {
  units: OrganizationUnitStat[]
}

export function OrganizationUnitSection({
  units,
}: OrganizationUnitSectionProps) {
  return (
    <section className="w-full">
      <div className="w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="border-b border-slate-100 p-4 sm:p-5">
          <h2 className="text-base font-bold text-slate-900">
            Thống kê chi tiết theo đơn vị
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Số lượt đăng ký và hoạt động thăm khách tại từng đơn vị.
          </p>
        </div>

        {units.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Đơn vị</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Lượt đăng ký
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Người tham gia
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Đã vào
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Đã ra
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {units.map((unit) => (
                  <tr
                    key={unit.organizationUnitId}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">
                        {unit.organizationUnitName}
                      </p>
                      <p className="mt-1 text-xs font-medium text-slate-500">
                        {unit.organizationUnitPath || unit.organizationUnitCode}
                      </p>
                    </td>

                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatNumber(unit.registrationCount)}
                    </td>

                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatNumber(unit.participantCount)}
                    </td>

                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatNumber(unit.checkedInCount)}
                    </td>

                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatNumber(unit.checkedOutCount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-8 text-center text-sm text-slate-400">
            Chưa có dữ liệu thống kê theo đơn vị.
          </p>
        )}
      </div>
    </section>
  )
}

export default OrganizationUnitSection