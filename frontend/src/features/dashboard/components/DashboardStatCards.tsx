import {
  ClipboardList,
  DoorClosed,
  DoorOpen,
  RefreshCw,
  UserCheck,
  Users,
} from 'lucide-react'
import { DashboardCard } from './DashboardCard'
import type { DashboardSummary } from '../types/dashboard.types'

interface DashboardStatCardsProps {
  summary: DashboardSummary
  onRefresh: () => void
}

export function DashboardStatCards({
  summary,
  onRefresh,
}: DashboardStatCardsProps) {
  const isGateScope = summary.scope === 'GATE'
  const checkInRate =
    summary.totalParticipants > 0
      ? `${Math.min(
          100,
          Math.round((summary.checkedInCount / summary.totalParticipants) * 100),
        )}% vào cổng`
      : 'Theo kỳ lọc'

  const insideRate =
    summary.checkedInCount > 0
      ? `${Math.max(
          0,
          Math.round((summary.currentlyInsideCount / summary.checkedInCount) * 100),
        )}% tại đơn vị`
      : '0% tại đơn vị'

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Chỉ số hoạt động
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Tổng hợp hồ sơ đăng ký, thân nhân và lưu lượng ra/vào cổng.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          title="Làm mới dữ liệu"
          className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 shadow-2xs transition hover:border-violet-200 hover:bg-violet-50/60 hover:text-violet-700"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-5">
        {!isGateScope && (
          <>
            <DashboardCard
              title="Lượt đăng ký"
              value={summary.totalRegistrations}
              description="Tổng hồ sơ trong kỳ"
              icon={ClipboardList}
              color="bg-violet-50 text-violet-700"
              badgeText="Hồ sơ"
              badgeTone="purple"
              sparkColor="#7c3aed"
              sparkValues={[30, 52, 48, 76, 95]}
            />

            <DashboardCard
              title="Thân nhân tham gia"
              value={summary.totalParticipants}
              description="Người tham gia ACTIVE"
              icon={Users}
              color="bg-indigo-50 text-indigo-700"
              badgeText={checkInRate}
              badgeTone="blue"
              sparkColor="#4f46e5"
              sparkValues={[40, 60, 55, 80, 90]}
            />
          </>
        )}

        <DashboardCard
          title="Đã vào cổng"
          value={summary.checkedInCount}
          description="Đã thực hiện check-in"
          icon={DoorOpen}
          color="bg-emerald-50 text-emerald-700"
          badgeText="Check-in"
          badgeTone="green"
          sparkColor="#10b981"
          sparkValues={[25, 45, 70, 50, 88]}
        />

        <DashboardCard
          title="Đã ra cổng"
          value={summary.checkedOutCount}
          description="Đã hoàn thành checkout"
          icon={DoorClosed}
          color="bg-rose-50 text-rose-600"
          badgeText="Check-out"
          badgeTone="red"
          sparkColor="#f43f5e"
          sparkValues={[65, 42, 58, 36, 72]}
        />

        <DashboardCard
          title="Đang ở trong đơn vị"
          value={summary.currentlyInsideCount}
          description="Đã vào chưa checkout"
          icon={UserCheck}
          color="bg-amber-50 text-amber-700"
          badgeText={insideRate}
          badgeTone="amber"
          sparkColor="#f59e0b"
          sparkValues={[20, 38, 62, 74, 46]}
        />
      </div>
    </section>
  )
}