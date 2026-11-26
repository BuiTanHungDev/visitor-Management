
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  Clock,
  FileText,
  MapPin,
  Eye,
  RefreshCw,
} from 'lucide-react'

import registrationService from '../services/registrationService'
import type { VisitRegistration } from '../types/registration.types'

function formatDate(date: string) {
  if (!date) return 'Chưa có thông tin'

  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year}`
}

function formatTime(time: string) {
  return time ? time.slice(0, 5) : '--:--'
}

function getStatus(status: string) {
  switch (status) {
    case 'SUBMITTED':
      return {
        label: 'Đã gửi đăng ký',
        className: 'bg-green-100 text-green-700',
      }
    case 'DRAFT':
      return {
        label: 'Bản nháp',
        className: 'bg-yellow-100 text-yellow-700',
      }
    case 'CANCELLED':
      return {
        label: 'Đã hủy',
        className: 'bg-red-100 text-red-700',
      }
    default:
      return {
        label: status,
        className: 'bg-gray-100 text-gray-700',
      }
  }
}

export default function RegistrationListPage() {
  const [registrations, setRegistrations] = useState<VisitRegistration[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchRegistrations = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await registrationService.getMyRegistrations()
      setRegistrations(data)
    } catch (err) {
      console.error('Không thể tải danh sách đăng ký:', err)
      setError('Không thể tải danh sách đăng ký. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchRegistrations()
  }, [])

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Đăng ký thăm khách
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Theo dõi và quản lý các lượt đăng ký thăm của bạn.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchRegistrations()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          Làm mới
        </button>
      </div>

      {loading && (
        <div className="flex justify-center py-16">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void fetchRegistrations()}
            className="mt-3 text-sm font-semibold text-red-700 underline"
          >
            Thử lại
          </button>
        </div>
      )}

      {!loading && !error && registrations.length === 0 && (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
          <FileText className="mx-auto h-12 w-12 text-gray-300" />
          <h2 className="mt-4 text-lg font-semibold text-gray-800">
            Chưa có đăng ký thăm
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Các lượt đăng ký thăm của bạn sẽ xuất hiện tại đây.
          </p>
        </div>
      )}

      {!loading && !error && registrations.length > 0 && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {registrations.map((registration) => {
            const status = getStatus(registration.status)

            return (
              <div
                key={registration.id}
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                      Mã đăng ký
                    </p>
                    <p className="mt-1 break-all font-semibold text-gray-900">
                      {registration.registrationCode}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="my-4 border-t border-gray-100" />

                <h2 className="text-lg font-semibold text-gray-900">
                  {registration.soldierRank
                    ? `${registration.soldierRank} `
                    : ''}
                  {registration.soldierName}
                </h2>

                <div className="mt-4 space-y-3 text-sm text-gray-600">
                  <div className="flex items-center gap-3">
                    <CalendarDays size={17} className="shrink-0 text-blue-600" />
                    <span>
                      Ngày thăm: {formatDate(registration.visitDate)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <Clock size={17} className="shrink-0 text-blue-600" />
                    <span>
                      {formatTime(registration.expectedArrivalTime)}
                      {' – '}
                      {formatTime(registration.expectedDepartureTime)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <MapPin size={17} className="shrink-0 text-blue-600" />
                    <span>
                      {registration.participants?.length ?? 0} người tham gia
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex justify-end border-t border-gray-100 pt-4">
                  <Link
                    to={`/registrations/${registration.id}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
                  >
                    <Eye size={16} />
                    Xem chi tiết
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
