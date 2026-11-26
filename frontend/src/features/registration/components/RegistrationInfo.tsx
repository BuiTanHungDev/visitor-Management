
import {
  CalendarDays,
  Clock,
  User,
  Users,
  FileText,
} from 'lucide-react'

import type { VisitRegistration } from '../types/registration.types'

interface Props {
  registration: VisitRegistration
}

function formatDate(date: string) {
  if (!date) return '--'

  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year}`
}

function formatTime(time: string) {
  return time ? time.slice(0, 5) : '--:--'
}

export default function RegistrationInfo({ registration }: Props) {
  return (
    <div className="space-y-6">
      {/* Thông tin lượt đăng ký */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-5 text-lg font-semibold text-gray-900">
          Thông tin lượt đăng ký
        </h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <p className="text-sm text-gray-500">Mã đăng ký</p>
            <p className="mt-1 break-all font-semibold text-gray-900">
              {registration.registrationCode}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Hình thức đăng ký</p>
            <p className="mt-1 font-medium text-gray-900">
              {registration.registrationChannel === 'ONLINE'
                ? 'Trực tuyến'
                : registration.registrationChannel === 'MANUAL'
                  ? 'Trực tiếp'
                  : registration.registrationChannel}
            </p>
          </div>

          <div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <CalendarDays size={16} />
              Ngày thăm
            </div>
            <p className="mt-1 font-medium text-gray-900">
              {formatDate(registration.visitDate)}
            </p>
          </div>

          <div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Clock size={16} />
              Thời gian thăm
            </div>
            <p className="mt-1 font-medium text-gray-900">
              {formatTime(registration.expectedArrivalTime)}
              {' – '}
              {formatTime(registration.expectedDepartureTime)}
            </p>
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <FileText size={16} />
              Mục đích thăm
            </div>
            <p className="mt-1 text-gray-900">
              {registration.purpose || 'Không có thông tin'}
            </p>
          </div>

          {registration.notes && (
            <div className="sm:col-span-2">
              <p className="text-sm text-gray-500">Ghi chú</p>
              <p className="mt-1 text-gray-900">
                {registration.notes}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Thông tin quân nhân */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900">
          <User size={20} className="text-blue-600" />
          Thông tin quân nhân
        </h2>

        <p className="text-sm text-gray-500">Họ và tên</p>
        <p className="mt-1 text-lg font-semibold text-gray-900">
          {registration.soldierRank
            ? `${registration.soldierRank} `
            : ''}
          {registration.soldierName}
        </p>
      </section>

      {/* Danh sách người tham gia */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900">
          <Users size={20} className="text-blue-600" />
          Danh sách thân nhân tham gia
        </h2>

        <div className="space-y-3">
          {registration.participants?.filter(
            (participant) => participant.status === 'ACTIVE',
          ).map((participant, index) => (
            <div
              key={participant.participantId}
              className="flex flex-col justify-between gap-2 rounded-lg bg-gray-50 p-4 sm:flex-row sm:items-center"
            >
              <div>
                <p className="font-medium text-gray-900">
                  {index + 1}. {participant.fullName}
                </p>

                {participant.phone && (
                  <p className="mt-1 text-sm text-gray-500">
                    SĐT: {participant.phone}
                  </p>
                )}

                {participant.notes && (
                  <p className="mt-1 text-sm text-gray-500">
                    {participant.notes}
                  </p>
                )}
              </div>

              {participant.representative && (
                <span className="w-fit rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                  Người đại diện
                </span>
              )}
            </div>
          ))}

          {(!registration.participants ||
            registration.participants.filter(
              (participant) => participant.status === 'ACTIVE',
            ).length === 0) && (
            <p className="text-sm text-gray-500">
              Chưa có thông tin người tham gia.
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
