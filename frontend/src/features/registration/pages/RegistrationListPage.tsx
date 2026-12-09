
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  Clock,
  FileText,
  MapPin,
  Eye,
  RefreshCw,
  Search,
  Filter,
  X,
  Plus,
  Users,
} from 'lucide-react'

import { useAuth } from '../../auth/context/AuthContext'
import registrationService from '../services/registrationService'
import type {
  VisitRegistration,
  RegistrationStatus,
} from '../types/registration.types'

const statusConfig: Record<
  string,
  { label: string; className: string }
> = {
  DRAFT: {
    label: 'Bản nháp',
    className: 'bg-amber-50 text-amber-700 ring-amber-200',
  },
  SUBMITTED: {
    label: 'Đã gửi',
    className: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  },
  UNDER_REVIEW: {
    label: 'Đang tiếp nhận',
    className: 'bg-blue-50 text-blue-700 ring-blue-200',
  },
  RETURNED: {
    label: 'Yêu cầu bổ sung',
    className: 'bg-orange-50 text-orange-700 ring-orange-200',
  },
  VERIFIED: {
    label: 'Đã xác minh',
    className: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  },
  APPROVED: {
    label: 'Đã phê duyệt',
    className: 'bg-green-50 text-green-700 ring-green-200',
  },
  REJECTED: {
    label: 'Đã từ chối',
    className: 'bg-red-50 text-red-700 ring-red-200',
  },
  CANCELLED: {
    label: 'Đã hủy',
    className: 'bg-gray-50 text-gray-700 ring-gray-200',
  },
}

type RegistrationViewMode = 'ADMIN' | 'REVIEW' | 'RELATIVE' | 'NONE'

const formatDate = (date: string) => {
  if (!date) return ''
  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year}`
}

const formatTime = (time: string) => {
  return time?.slice(0, 5) ?? ''
}

const RegistrationListPage = () => {
  const { user } = useAuth()

  const [registrations, setRegistrations] = useState<VisitRegistration[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  // Xác định vai trò ưu tiên: ADMIN > REGISTRATION_OFFICER > RELATIVE.
  const roles = user?.roles ?? []

  const viewMode: RegistrationViewMode = roles.includes('ADMIN')
    ? 'ADMIN'
    : roles.includes('REGISTRATION_OFFICER')
      ? 'REVIEW'
      : roles.includes('RELATIVE')
        ? 'RELATIVE'
        : 'NONE'

  /**
   * Tải danh sách hồ sơ theo vai trò tài khoản.
   */
  const fetchRegistrations = async () => {
    if (viewMode === 'NONE') {
      setRegistrations([])
      setLoading(false)
      setError('')
      return
    }

    try {
      setLoading(true)
      setError('')

      let data: VisitRegistration[]

      switch (viewMode) {
        case 'ADMIN':
          data = await registrationService.getAllRegistrations()
          break
        case 'REVIEW':
          data = await registrationService.getPendingReview()
          break
        case 'RELATIVE':
          data = await registrationService.getMyRegistrations()
          break
      }

      setRegistrations(data)
    } catch (err) {
      console.error('Lỗi tải danh sách đăng ký:', err)
      setError('Không thể tải danh sách đăng ký. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchRegistrations()
  }, [viewMode])

  /**
   * Lọc danh sách theo từ khóa, trạng thái và ngày thăm.
   */
  const filteredRegistrations = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase()

    return registrations
      .filter((registration) => {
        const matchesSearch =
          !keyword ||
          registration.registrationCode.toLowerCase().includes(keyword) ||
          registration.soldierName.toLowerCase().includes(keyword) ||
          (registration.registrantName ?? '').toLowerCase().includes(keyword)

        const matchesStatus =
          statusFilter === 'ALL' ||
          registration.status === statusFilter

        const matchesFromDate =
          !fromDate || registration.visitDate >= fromDate

        const matchesToDate =
          !toDate || registration.visitDate <= toDate

        return (
          matchesSearch &&
          matchesStatus &&
          matchesFromDate &&
          matchesToDate
        )
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [registrations, searchTerm, statusFilter, fromDate, toDate])

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    statusFilter !== 'ALL' ||
    fromDate !== '' ||
    toDate !== ''

  const clearFilters = () => {
    setSearchTerm('')
    setStatusFilter('ALL')
    setFromDate('')
    setToDate('')
  }

  const getStatusConfig = (status: RegistrationStatus | string) => {
    return (
      statusConfig[status] ?? {
        label: status,
        className: 'bg-gray-50 text-gray-700 ring-gray-200',
      }
    )
  }

  const pageTitle =
    viewMode === 'ADMIN'
      ? 'Toàn bộ hồ sơ đăng ký thăm'
      : viewMode === 'REVIEW'
        ? 'Hồ sơ chờ tiếp nhận'
        : 'Danh sách đăng ký thăm'

  const pageDescription =
    viewMode === 'ADMIN'
      ? 'Theo dõi toàn bộ hồ sơ đăng ký thăm quân nhân trong hệ thống.'
      : viewMode === 'REVIEW'
        ? 'Danh sách hồ sơ đã gửi và đang được cán bộ tiếp nhận xử lý.'
        : 'Quản lý và theo dõi các lượt đăng ký thăm quân nhân của bạn.'

  const emptyTitle =
    viewMode === 'ADMIN'
      ? 'Hệ thống chưa có hồ sơ đăng ký'
      : viewMode === 'REVIEW'
        ? 'Không có hồ sơ chờ tiếp nhận'
        : 'Chưa có lượt đăng ký nào'

  const emptyDescription =
    viewMode === 'ADMIN'
      ? 'Hiện tại chưa có hồ sơ đăng ký thăm nào trong hệ thống.'
      : viewMode === 'REVIEW'
        ? 'Hiện tại không có hồ sơ nào ở trạng thái đã gửi hoặc đang tiếp nhận.'
        : 'Bạn chưa tạo lượt đăng ký thăm quân nhân nào. Hãy tạo đăng ký mới để bắt đầu.'

  if (viewMode === 'NONE') {
    return (
      <div className="mx-auto w-full max-w-3xl rounded-xl border border-gray-200 bg-white p-5 text-center sm:p-8">
        <FileText size={32} className="mx-auto text-gray-400" />
        <h2 className="mt-4 text-lg font-semibold text-gray-900">
          Không có quyền truy cập
        </h2>
        <p className="mt-2 text-sm leading-6 text-gray-500">
          Tài khoản hiện tại không được phân quyền xem danh sách hồ sơ đăng ký thăm.
          Vui lòng liên hệ cán bộ quản trị hệ thống.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-4 sm:space-y-6">
      {/* Tiêu đề và thao tác */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
            {pageTitle}
          </h1>
          <p className="mt-1 text-sm leading-6 text-gray-500">
            {pageDescription}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
          <button
            type="button"
            onClick={() => void fetchRegistrations()}
            disabled={loading}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 sm:px-4"
          >
            <RefreshCw
              size={16}
              className={loading ? 'animate-spin' : ''}
            />
            Làm mới
          </button>

          {viewMode === 'RELATIVE' && (
            <Link
              to="/registrations/create"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 sm:px-4"
            >
              <Plus size={17} />
              Tạo đăng ký
            </Link>
          )}
        </div>
      </div>

      {/* Thông báo lỗi */}
      {error && (
        <div className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-6 text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void fetchRegistrations()}
            className="min-h-10 shrink-0 text-left text-sm font-semibold text-red-700 hover:text-red-800 sm:text-center"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Bộ lọc */}
      {!loading && !error && registrations.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Filter size={18} className="text-gray-500" />
              <h2 className="font-semibold text-gray-900">
                Tìm kiếm và lọc
              </h2>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-blue-600 hover:bg-blue-50 hover:text-blue-700"
              >
                <X size={15} />
                Xóa bộ lọc
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 sm:gap-4">
            <div className="min-w-0 sm:col-span-2">
              <label
                htmlFor="registration-search"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Tìm kiếm
              </label>
              <div className="relative">
                <Search
                  size={18}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  id="registration-search"
                  type="text"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Mã đăng ký, tên quân nhân hoặc người đăng ký..."
                  className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:text-sm"
                />
              </div>
            </div>

            <div className="min-w-0">
              <label
                htmlFor="registration-status"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Trạng thái
              </label>
              <select
                id="registration-status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:text-sm"
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="DRAFT">Bản nháp</option>
                <option value="SUBMITTED">Đã gửi</option>
                <option value="UNDER_REVIEW">Đang tiếp nhận</option>
                <option value="RETURNED">Yêu cầu bổ sung</option>
                <option value="VERIFIED">Đã xác minh</option>
                <option value="APPROVED">Đã phê duyệt</option>
                <option value="REJECTED">Đã từ chối</option>
                <option value="CANCELLED">Đã hủy</option>
              </select>
            </div>

            <div className="min-w-0">
              <label
                htmlFor="registration-from-date"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Từ ngày thăm
              </label>
              <input
                id="registration-from-date"
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(event) => setFromDate(event.target.value)}
                className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:text-sm"
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="registration-to-date"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Đến ngày thăm
              </label>
              <input
                id="registration-to-date"
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(event) => setToDate(event.target.value)}
                className="min-h-11 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:text-sm"
              />
            </div>
          </div>

          <div className="mt-4 border-t border-gray-100 pt-3">
            <p className="text-sm text-gray-500">
              Tìm thấy{' '}
              <span className="font-semibold text-gray-900">
                {filteredRegistrations.length}
              </span>{' '}
              / {registrations.length} lượt đăng ký
            </p>
          </div>
        </div>
      )}

      {/* Đang tải */}
      {loading && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-16">
          <RefreshCw size={28} className="animate-spin text-blue-600" />
          <p className="mt-3 text-sm text-gray-500">
            Đang tải danh sách đăng ký...
          </p>
        </div>
      )}

      {/* Danh sách rỗng */}
      {!loading && !error && registrations.length === 0 && (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-12 text-center sm:py-16">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50">
            <FileText size={26} className="text-blue-600" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-gray-900">
            {emptyTitle}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
            {emptyDescription}
          </p>

          {viewMode === 'RELATIVE' && (
            <Link
              to="/registrations/create"
              className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus size={17} />
              Tạo đăng ký mới
            </Link>
          )}
        </div>
      )}

      {/* Không tìm thấy kết quả */}
      {!loading &&
        !error &&
        registrations.length > 0 &&
        filteredRegistrations.length === 0 && (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-12 text-center sm:py-14">
            <Search size={30} className="mx-auto text-gray-400" />
            <h3 className="mt-3 font-semibold text-gray-900">
              Không tìm thấy kết quả
            </h3>
            <p className="mt-1 text-sm leading-6 text-gray-500">
              Không có lượt đăng ký nào phù hợp với điều kiện tìm kiếm.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 min-h-10 rounded-lg px-3 text-sm font-semibold text-blue-600 hover:bg-blue-50 hover:text-blue-700"
            >
              Xóa bộ lọc
            </button>
          </div>
        )}

      {/* Các thẻ hồ sơ */}
      {!loading && !error && filteredRegistrations.length > 0 && (
        <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2 sm:gap-4">
          {filteredRegistrations.map((registration) => {
            const status = getStatusConfig(registration.status)

            const detailPath =
              viewMode === 'RELATIVE'
                ? `/registrations/${registration.id}`
                : `/registrations/review/${registration.id}`

            return (
              <article
                key={registration.id}
                className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-blue-200 hover:shadow-md sm:p-5"
              >
                <div className="flex min-w-0 items-start justify-between gap-2 sm:gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                      Mã đăng ký
                    </p>
                    <h3 className="mt-1 break-all text-sm font-bold text-gray-900">
                      {registration.registrationCode}
                    </h3>
                  </div>

                  <span
                    className={`inline-flex max-w-[48%] shrink-0 items-center justify-center rounded-full px-2.5 py-1 text-center text-xs font-semibold leading-5 ring-1 ring-inset sm:px-3 ${status.className}`}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="mt-4 flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                    <Users size={20} className="text-blue-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-gray-500">
                      Quân nhân được thăm
                    </p>
                    <p className="mt-0.5 break-words font-semibold text-gray-900">
                      {registration.soldierRank
                        ? `${registration.soldierRank} `
                        : ''}
                      {registration.soldierName}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <CalendarDays
                      size={17}
                      className="mt-0.5 shrink-0 text-gray-400"
                    />
                    <div className="min-w-0">
                      <p className="text-xs text-gray-500">Ngày thăm</p>
                      <p className="mt-0.5 text-sm font-medium text-gray-800">
                        {formatDate(registration.visitDate)}
                      </p>
                    </div>
                  </div>

                  <div className="flex min-w-0 items-start gap-2.5">
                    <Clock
                      size={17}
                      className="mt-0.5 shrink-0 text-gray-400"
                    />
                    <div className="min-w-0">
                      <p className="text-xs text-gray-500">Thời gian</p>
                      <p className="mt-0.5 break-words text-sm font-medium text-gray-800">
                        {formatTime(registration.expectedArrivalTime)}
                        {' - '}
                        {formatTime(registration.expectedDepartureTime)}
                      </p>
                    </div>
                  </div>

                  <div className="flex min-w-0 items-start gap-2.5">
                    <Users
                      size={17}
                      className="mt-0.5 shrink-0 text-gray-400"
                    />
                    <div className="min-w-0">
                      <p className="text-xs text-gray-500">
                        Số người tham gia
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-gray-800">
                        {registration.participants?.filter(
                          (participant) => participant.status === 'ACTIVE',
                        ).length ?? 0}{' '}
                        người
                      </p>
                    </div>
                  </div>

                  <div className="flex min-w-0 items-start gap-2.5">
                    <MapPin
                      size={17}
                      className="mt-0.5 shrink-0 text-gray-400"
                    />
                    <div className="min-w-0">
                      <p className="text-xs text-gray-500">
                        Người đăng ký
                      </p>
                      <p className="mt-0.5 break-words text-sm font-medium text-gray-800">
                        {registration.registrantName}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 border-t border-gray-100 pt-3">
                  <p className="text-xs text-gray-500">Mục đích thăm</p>
                  <p className="mt-1 line-clamp-2 break-words text-sm leading-6 text-gray-700">
                    {registration.purpose}
                  </p>
                </div>

                <div className="mt-4 flex justify-end border-t border-gray-100 pt-3">
                  <Link
                    to={detailPath}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100 sm:w-auto"
                  >
                    <Eye size={16} />
                    Xem chi tiết
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default RegistrationListPage
