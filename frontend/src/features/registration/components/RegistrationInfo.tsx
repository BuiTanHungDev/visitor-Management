
import {
  CalendarDays,
  Clock,
  User,
  Users,
  FileText,
  CreditCard,
  Phone,
  Heart,
  ClipboardList,
} from 'lucide-react'

import type { VisitRegistration } from '../types/registration.types'

interface Props {
  registration: VisitRegistration
}

function formatDate(date: string | null) {
  if (!date) return 'Chưa có thông tin'

  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year}`
}

function formatTime(time: string) {
  return time ? time.slice(0, 5) : '--:--'
}

function getIdentityDocumentType(type: string | null) {
  if (!type) return 'Chưa có thông tin'

  switch (type.toUpperCase()) {
    case 'CCCD':
      return 'Căn cước công dân'
    case 'CMND':
      return 'Chứng minh nhân dân'
    case 'PASSPORT':
      return 'Hộ chiếu'
    default:
      return type
  }
}

export default function RegistrationInfo({ registration }: Props) {
  const activeParticipants = registration.participants?.filter(
    (participant) => participant.status === 'ACTIVE',
  ) ?? []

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

        <div className="space-y-4">
          {activeParticipants.map((participant, index) => (
            <div
              key={participant.participantId}
              className="rounded-lg border border-gray-200 bg-gray-50 p-4"
            >
              {/* Họ tên và vai trò */}
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <p className="font-semibold text-gray-900">
                  {index + 1}. {participant.fullName}
                </p>

                <span
                  className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                    participant.representative
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {participant.representative
                    ? 'Người đại diện'
                    : 'Người đi cùng'}
                </span>
              </div>

              {/* Thông tin chi tiết */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <CalendarDays size={15} />
                    Ngày sinh
                  </div>
                  <p className="mt-1 text-sm font-medium text-gray-900">
                    {formatDate(participant.dateOfBirth)}
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Heart size={15} />
                    Mối quan hệ
                  </div>
                  <p className="mt-1 text-sm font-medium text-gray-900">
                    {participant.relationshipType || 'Chưa có thông tin'}
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <CreditCard size={15} />
                    Loại giấy tờ
                  </div>
                  <p className="mt-1 text-sm font-medium text-gray-900">
                    {getIdentityDocumentType(
                      participant.identityDocumentType,
                    )}
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <CreditCard size={15} />
                    Số giấy tờ tùy thân
                  </div>
                  <p className="mt-1 break-all text-sm font-medium text-gray-900">
                    {participant.identityDocumentNumber || 'Chưa có thông tin'}
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Phone size={15} />
                    Số điện thoại
                  </div>
                  <p className="mt-1 text-sm font-medium text-gray-900">
                    {participant.phone || 'Chưa có thông tin'}
                  </p>
                </div>

                {participant.notes && (
                  <div className="sm:col-span-2">
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <ClipboardList size={15} />
                      Ghi chú
                    </div>
                    <p className="mt-1 text-sm text-gray-900">
                      {participant.notes}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}

          {activeParticipants.length === 0 && (
            <p className="text-sm text-gray-500">
              Chưa có thông tin người tham gia.
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
