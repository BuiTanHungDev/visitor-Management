
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  RefreshCw,
  ClipboardCheck,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
  CalendarDays,
  Clock,
  User,
  Users,
  FileText,
  CheckCircle2,
  XCircle,
  History,
  LoaderCircle,
  X,
} from 'lucide-react'

import registrationService from '../services/registrationService'
import type {
  VisitRegistration,
  RegistrationStatus,
} from '../types/registration.types'

type ActionType = 'review' | 'return' | 'verify' | 'approve' | 'reject' | null
type ModalActionType = Exclude<ActionType, 'review' | null>

function getStatus(status: RegistrationStatus | string) {
  switch (status) {
    case 'SUBMITTED':
      return { label: 'Đã gửi đăng ký', className: 'bg-blue-100 text-blue-700' }
    case 'UNDER_REVIEW':
      return { label: 'Đang được tiếp nhận xử lý', className: 'bg-amber-100 text-amber-700' }
    case 'RETURNED':
      return { label: 'Đã trả hồ sơ', className: 'bg-orange-100 text-orange-700' }
    case 'VERIFIED':
      return { label: 'Đã xác minh', className: 'bg-indigo-100 text-indigo-700' }
    case 'APPROVED':
      return { label: 'Đã phê duyệt', className: 'bg-green-100 text-green-700' }
    case 'REJECTED':
      return { label: 'Đã từ chối', className: 'bg-red-100 text-red-700' }
    case 'DRAFT':
      return { label: 'Bản nháp', className: 'bg-gray-100 text-gray-700' }
    case 'CANCELLED':
      return { label: 'Đã hủy', className: 'bg-gray-100 text-gray-600' }
    default:
      return { label: status, className: 'bg-gray-100 text-gray-700' }
  }
}

function formatDate(value?: string | null) {
  if (!value) return 'Chưa có thông tin'

  const parts = value.split('-')
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`
  }

  return value
}

function formatDateTime(value?: string | null) {
  if (!value) return 'Chưa ghi nhận'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleString('vi-VN')
}

function formatChannel(channel: string) {
  switch (channel) {
    case 'ONLINE':
      return 'Đăng ký trực tuyến'
    case 'MANUAL':
      return 'Đăng ký trực tiếp tại cổng'
    default:
      return channel || 'Chưa có thông tin'
  }
}

function formatRelationship(value?: string | null) {
  return value || 'Chưa khai báo'
}

function InfoItem({
  label,
  value,
}: {
  label: string
  value?: string | null
}) {
  return (
    <div>
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 break-words font-medium text-gray-900">
        {value || 'Chưa có thông tin'}
      </p>
    </div>
  )
}

function Section({
  title,
  icon,
  children,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
        <span className="text-blue-600">{icon}</span>
        <h2 className="font-semibold text-gray-900">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </section>
  )
}

export default function RegistrationReviewDetailPage() {
  const { id } = useParams<{ id: string }>()

  const [registration, setRegistration] =
    useState<VisitRegistration | null>(null)

  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<ActionType>(null)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')

  // Trạng thái popup ghi chú/lý do
  const [activeModal, setActiveModal] =
    useState<ModalActionType | null>(null)
  const [actionNote, setActionNote] = useState('')

  const loadRegistration = useCallback(async () => {
    if (!id) {
      setError('Không tìm thấy mã đăng ký.')
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError('')

      const data =
        await registrationService.getRegistrationDetailForReview(id)

      setRegistration(data)
    } catch (err) {
      console.error('Không thể tải chi tiết hồ sơ:', err)
      setError('Không thể tải thông tin hồ sơ. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void loadRegistration()
  }, [loadRegistration])

  const openActionModal = (action: ModalActionType) => {
    setActionNote('')
    setActionError('')
    setActiveModal(action)
  }

  const closeActionModal = () => {
    if (actionLoading) return

    setActiveModal(null)
    setActionNote('')
    setActionError('')
  }

  // SUBMITTED -> UNDER_REVIEW
  const handleStartReview = async () => {
    if (!id || !registration || registration.status !== 'SUBMITTED') {
      return
    }

    try {
      setActionLoading('review')
      setActionError('')

      const updated = await registrationService.startReview(id)
      setRegistration(updated)
    } catch (err) {
      console.error('Không thể tiếp nhận hồ sơ:', err)
      setActionError('Tiếp nhận hồ sơ không thành công. Vui lòng thử lại.')
    } finally {
      setActionLoading(null)
    }
  }

  // UNDER_REVIEW -> RETURNED
  const handleReturn = async () => {
    if (!id || !registration || registration.status !== 'UNDER_REVIEW') {
      return
    }

    if (!actionNote.trim()) {
      setActionError('Vui lòng nhập lý do trả hồ sơ.')
      return
    }

    try {
      setActionLoading('return')
      setActionError('')

      const updated = await registrationService.returnRegistration(
        id,
        actionNote.trim(),
      )

      setRegistration(updated)
      setActiveModal(null)
      setActionNote('')
    } catch (err) {
      console.error('Không thể trả hồ sơ:', err)
      setActionError(
        'Trả hồ sơ không thành công. Vui lòng kiểm tra và thử lại.',
      )
    } finally {
      setActionLoading(null)
    }
  }

  // UNDER_REVIEW -> VERIFIED
  const handleVerify = async () => {
    if (!id || !registration || registration.status !== 'UNDER_REVIEW') {
      return
    }

    try {
      setActionLoading('verify')
      setActionError('')

      const updated = await registrationService.verifyRegistration(
        id,
        actionNote.trim() || undefined,
      )

      setRegistration(updated)
      setActiveModal(null)
      setActionNote('')
    } catch (err) {
      console.error('Không thể xác minh hồ sơ:', err)
      setActionError('Xác minh hồ sơ không thành công. Vui lòng thử lại.')
    } finally {
      setActionLoading(null)
    }
  }

  // VERIFIED -> APPROVED
  const handleApprove = async () => {
    if (!id || !registration || registration.status !== 'VERIFIED') {
      return
    }

    try {
      setActionLoading('approve')
      setActionError('')

      const updated = await registrationService.approveRegistration(
        id,
        actionNote.trim() || undefined,
      )

      setRegistration(updated)
      setActiveModal(null)
      setActionNote('')
    } catch (err) {
      console.error('Không thể phê duyệt hồ sơ:', err)
      setActionError('Phê duyệt hồ sơ không thành công. Vui lòng thử lại.')
    } finally {
      setActionLoading(null)
    }
  }

  // VERIFIED -> REJECTED
  const handleReject = async () => {
    if (!id || !registration || registration.status !== 'VERIFIED') {
      return
    }

    if (!actionNote.trim()) {
      setActionError('Vui lòng nhập lý do từ chối hồ sơ.')
      return
    }

    try {
      setActionLoading('reject')
      setActionError('')

      const updated = await registrationService.rejectRegistration(
        id,
        actionNote.trim(),
      )

      setRegistration(updated)
      setActiveModal(null)
      setActionNote('')
    } catch (err) {
      console.error('Không thể từ chối hồ sơ:', err)
      setActionError('Từ chối hồ sơ không thành công. Vui lòng thử lại.')
    } finally {
      setActionLoading(null)
    }
  }

  const handleConfirmModal = async () => {
    if (!activeModal) return

    switch (activeModal) {
      case 'return':
        await handleReturn()
        break
      case 'verify':
        await handleVerify()
        break
      case 'approve':
        await handleApprove()
        break
      case 'reject':
        await handleReject()
        break
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <LoaderCircle className="h-9 w-9 animate-spin text-blue-600" />
      </div>
    )
  }

  if (error || !registration) {
    return (
      <div className="mx-auto max-w-3xl space-y-5 p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6">
          <div className="flex items-center gap-2 text-red-700">
            <AlertCircle size={20} />
            <p>{error || 'Không tìm thấy hồ sơ đăng ký.'}</p>
          </div>

          <button
            type="button"
            onClick={() => void loadRegistration()}
            className="mt-4 inline-flex items-center gap-2 font-medium text-red-700 hover:text-red-800"
          >
            <RefreshCw size={16} />
            Thử tải lại
          </button>
        </div>

        <Link
          to="/registrations/review"
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          <ArrowLeft size={16} />
          Quay lại danh sách tiếp nhận
        </Link>
      </div>
    )
  }

  const status = getStatus(registration.status)

  const activeParticipants = registration.participants.filter(
    (participant) => participant.status !== 'CANCELLED',
  )

  const isBusy = actionLoading !== null

  const modalTitle =
    activeModal === 'return'
      ? 'Trả hồ sơ để bổ sung'
      : activeModal === 'verify'
        ? 'Xác minh hồ sơ'
        : activeModal === 'approve'
          ? 'Phê duyệt hồ sơ'
          : 'Từ chối hồ sơ'

  const modalDescription =
    activeModal === 'return'
      ? 'Vui lòng cho thân nhân biết nội dung cần bổ sung hoặc chỉnh sửa.'
      : activeModal === 'verify'
        ? 'Nhập ghi chú xác minh nếu cần. Nội dung này sẽ được lưu vào hồ sơ.'
        : activeModal === 'approve'
          ? 'Nhập ghi chú phê duyệt nếu cần. Sau khi phê duyệt, hệ thống sẽ cấp mã QR.'
          : 'Vui lòng nêu rõ lý do từ chối để thân nhân biết kết quả xử lý.'

  const modalLabel =
    activeModal === 'return'
      ? 'Lý do trả hồ sơ'
      : activeModal === 'verify'
        ? 'Ghi chú xác minh'
        : activeModal === 'approve'
          ? 'Ghi chú phê duyệt'
          : 'Lý do từ chối'

  const modalPlaceholder =
    activeModal === 'return'
      ? 'Ví dụ: Vui lòng bổ sung thông tin giấy tờ tùy thân...'
      : activeModal === 'verify'
        ? 'Nhập ghi chú xác minh (không bắt buộc)...'
        : activeModal === 'approve'
          ? 'Nhập ghi chú phê duyệt (không bắt buộc)...'
          : 'Nhập lý do từ chối hồ sơ...'

  const modalRequired =
    activeModal === 'return' || activeModal === 'reject'

  const confirmLabel =
    activeModal === 'return'
      ? 'Xác nhận trả hồ sơ'
      : activeModal === 'verify'
        ? 'Xác nhận xác minh'
        : activeModal === 'approve'
          ? 'Xác nhận phê duyệt'
          : 'Xác nhận từ chối'

  const confirmButtonClass =
    activeModal === 'return'
      ? 'bg-orange-600 hover:bg-orange-700'
      : activeModal === 'verify'
        ? 'bg-blue-600 hover:bg-blue-700'
        : activeModal === 'approve'
          ? 'bg-green-600 hover:bg-green-700'
          : 'bg-red-600 hover:bg-red-700'

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
      {/* Tiêu đề */}
      <div>
        <Link
          to="/registrations/review"
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-blue-600"
        >
          <ArrowLeft size={16} />
          Quay lại danh sách tiếp nhận
        </Link>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Chi tiết tiếp nhận hồ sơ
            </h1>
            <p className="mt-1 break-all text-sm text-gray-500">
              Mã đăng ký: {registration.registrationCode}
            </p>
          </div>

          <span
            className={`w-fit rounded-full px-4 py-2 text-sm font-semibold ${status.className}`}
          >
            {status.label}
          </span>
        </div>
      </div>

      {/* Thao tác theo trạng thái */}
      {(registration.status === 'SUBMITTED' ||
        registration.status === 'UNDER_REVIEW' ||
        registration.status === 'VERIFIED') && (
        <section className="rounded-xl border border-blue-200 bg-blue-50 p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-semibold text-blue-900">
                {registration.status === 'SUBMITTED'
                  ? 'Hồ sơ đang chờ tiếp nhận'
                  : registration.status === 'UNDER_REVIEW'
                    ? 'Hồ sơ đang được xử lý'
                    : 'Hồ sơ đã xác minh'}
              </h2>

              <p className="mt-1 text-sm text-blue-700">
                {registration.status === 'SUBMITTED'
                  ? 'Tiếp nhận hồ sơ để bắt đầu kiểm tra thông tin.'
                  : registration.status === 'UNDER_REVIEW'
                    ? 'Kiểm tra thông tin và lựa chọn xác minh hoặc trả hồ sơ để bổ sung.'
                    : 'Hồ sơ đã xác minh. Bạn có thể phê duyệt hoặc từ chối hồ sơ.'}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              {registration.status === 'SUBMITTED' && (
                <button
                  type="button"
                  onClick={() => void handleStartReview()}
                  disabled={isBusy}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {actionLoading === 'review' ? (
                    <LoaderCircle size={18} className="animate-spin" />
                  ) : (
                    <ClipboardCheck size={18} />
                  )}
                  Tiếp nhận hồ sơ
                </button>
              )}

              {registration.status === 'UNDER_REVIEW' && (
                <>
                  <button
                    type="button"
                    onClick={() => openActionModal('return')}
                    disabled={isBusy}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-orange-300 bg-white px-5 py-3 font-semibold text-orange-700 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RotateCcw size={18} />
                    Trả hồ sơ
                  </button>

                  <button
                    type="button"
                    onClick={() => openActionModal('verify')}
                    disabled={isBusy}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <ShieldCheck size={18} />
                    Xác minh hồ sơ
                  </button>
                </>
              )}

              {registration.status === 'VERIFIED' && (
                <>
                  <button
                    type="button"
                    onClick={() => openActionModal('reject')}
                    disabled={isBusy}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-300 bg-white px-5 py-3 font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <XCircle size={18} />
                    Từ chối
                  </button>

                  <button
                    type="button"
                    onClick={() => openActionModal('approve')}
                    disabled={isBusy}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-5 py-3 font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <CheckCircle2 size={18} />
                    Phê duyệt
                  </button>
                </>
              )}
            </div>
          </div>

          {actionError && !activeModal && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p>{actionError}</p>
            </div>
          )}
        </section>
      )}

      {/* Thông tin đăng ký */}
      <Section title="Thông tin đăng ký thăm" icon={<FileText size={20} />}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <InfoItem label="Mã đăng ký" value={registration.registrationCode} />
          <InfoItem
            label="Hình thức đăng ký"
            value={formatChannel(registration.registrationChannel)}
          />
          <InfoItem
            label="Ngày thăm"
            value={formatDate(registration.visitDate)}
          />
          <InfoItem
            label="Giờ dự kiến đến"
            value={registration.expectedArrivalTime}
          />
          <InfoItem
            label="Giờ dự kiến rời đi"
            value={registration.expectedDepartureTime}
          />
          <InfoItem
            label="Ngày tạo hồ sơ"
            value={formatDateTime(registration.createdAt)}
          />
          <div className="sm:col-span-2 lg:col-span-3">
            <InfoItem label="Mục đích thăm" value={registration.purpose} />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <InfoItem label="Ghi chú đăng ký" value={registration.notes} />
          </div>
        </div>
      </Section>

      {/* Thông tin quân nhân */}
      <Section title="Thông tin quân nhân được thăm" icon={<User size={20} />}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <InfoItem label="Họ và tên" value={registration.soldierName} />
          <InfoItem label="Cấp bậc" value={registration.soldierRank} />
          <InfoItem label="Mã quân nhân" value={registration.soldierId} />
        </div>
      </Section>

      {/* Danh sách thân nhân */}
      <Section
        title={`Danh sách thân nhân tham gia (${activeParticipants.length})`}
        icon={<Users size={20} />}
      >
        {activeParticipants.length === 0 ? (
          <p className="text-sm text-gray-500">
            Hồ sơ chưa có thông tin thân nhân tham gia.
          </p>
        ) : (
          <div className="space-y-4">
            {activeParticipants.map((participant, index) => (
              <div
                key={participant.participantId}
                className="rounded-lg border border-gray-200 p-4"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-gray-900">
                    Người tham gia {index + 1}: {participant.fullName}
                  </h3>

                  {participant.representative && (
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                      Người đại diện đăng ký
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <InfoItem
                    label="Ngày sinh"
                    value={formatDate(participant.dateOfBirth)}
                  />
                  <InfoItem label="Số điện thoại" value={participant.phone} />
                  <InfoItem
                    label="Quan hệ với quân nhân"
                    value={formatRelationship(participant.relationshipType)}
                  />
                  <InfoItem
                    label="Loại giấy tờ"
                    value={participant.identityDocumentType}
                  />
                  <InfoItem
                    label="Số giấy tờ tùy thân"
                    value={participant.identityDocumentNumber}
                  />
                  <InfoItem
                    label="Trạng thái"
                    value={
                      participant.status === 'ACTIVE'
                        ? 'Đang tham gia'
                        : participant.status
                    }
                  />

                  {participant.notes && (
                    <div className="sm:col-span-2 lg:col-span-3">
                      <InfoItem label="Ghi chú" value={participant.notes} />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Nhật ký xử lý */}
      <Section title="Nhật ký xử lý hồ sơ" icon={<History size={20} />}>
        <div className="space-y-5">
          <div className="flex items-start gap-3">
            <CalendarDays className="mt-0.5 shrink-0 text-gray-400" />
            <div>
              <p className="font-medium text-gray-900">Tạo hồ sơ</p>
              <p className="mt-1 text-sm text-gray-500">
                {formatDateTime(registration.createdAt)}
              </p>
            </div>
          </div>

          {registration.reviewedAt && (
            <div className="flex items-start gap-3">
              <ClipboardCheck className="mt-0.5 shrink-0 text-blue-600" />
              <div>
                <p className="font-medium text-gray-900">
                  Cán bộ đã tiếp nhận hồ sơ
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {formatDateTime(registration.reviewedAt)}
                </p>
              </div>
            </div>
          )}

          {registration.returnedAt && (
            <div className="flex items-start gap-3">
              <RotateCcw className="mt-0.5 shrink-0 text-orange-600" />
              <div>
                <p className="font-medium text-gray-900">
                  Hồ sơ được trả để bổ sung
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {formatDateTime(registration.returnedAt)}
                </p>
                {registration.returnReason && (
                  <p className="mt-2 rounded-lg bg-orange-50 p-3 text-sm text-orange-800">
                    Lý do: {registration.returnReason}
                  </p>
                )}
              </div>
            </div>
          )}

          {registration.verifiedAt && (
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 shrink-0 text-indigo-600" />
              <div>
                <p className="font-medium text-gray-900">
                  Hồ sơ đã được xác minh
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {formatDateTime(registration.verifiedAt)}
                </p>
                {registration.verificationNotes && (
                  <p className="mt-2 rounded-lg bg-indigo-50 p-3 text-sm text-indigo-800">
                    Ghi chú: {registration.verificationNotes}
                  </p>
                )}
              </div>
            </div>
          )}

          {registration.approvedAt && (
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 shrink-0 text-green-600" />
              <div>
                <p className="font-medium text-gray-900">
                  Hồ sơ đã được phê duyệt
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {formatDateTime(registration.approvedAt)}
                </p>
                {registration.approvalNotes && (
                  <p className="mt-2 rounded-lg bg-green-50 p-3 text-sm text-green-800">
                    Ghi chú: {registration.approvalNotes}
                  </p>
                )}
              </div>
            </div>
          )}

          {registration.rejectedAt && (
            <div className="flex items-start gap-3">
              <XCircle className="mt-0.5 shrink-0 text-red-600" />
              <div>
                <p className="font-medium text-gray-900">
                  Hồ sơ đã bị từ chối
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {formatDateTime(registration.rejectedAt)}
                </p>
                {registration.rejectionReason && (
                  <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">
                    Lý do: {registration.rejectionReason}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 shrink-0 text-gray-400" />
            <div>
              <p className="font-medium text-gray-900">Cập nhật gần nhất</p>
              <p className="mt-1 text-sm text-gray-500">
                {formatDateTime(registration.updatedAt)}
              </p>
            </div>
          </div>
        </div>
      </Section>

      {/* Làm mới dữ liệu */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void loadRegistration()}
          disabled={isBusy}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
        >
          <RefreshCw size={16} />
          Tải lại hồ sơ
        </button>
      </div>

      {/* Popup nhập ghi chú / lý do */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="registration-action-modal-title"
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h2
                  id="registration-action-modal-title"
                  className="text-lg font-bold text-gray-900"
                >
                  {modalTitle}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {modalDescription}
                </p>
              </div>

              <button
                type="button"
                onClick={closeActionModal}
                disabled={isBusy}
                aria-label="Đóng popup"
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3 px-6 py-5">
              <label
                htmlFor="registration-action-note"
                className="block text-sm font-semibold text-gray-700"
              >
                {modalLabel}
                {modalRequired && <span className="ml-1 text-red-600">*</span>}
              </label>

              <textarea
                id="registration-action-note"
                value={actionNote}
                onChange={(event) => {
                  setActionNote(event.target.value)
                  if (actionError) setActionError('')
                }}
                rows={5}
                maxLength={1000}
                disabled={isBusy}
                placeholder={modalPlaceholder}
                className="w-full resize-y rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                autoFocus
              />

              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>
                  {modalRequired
                    ? 'Thông tin bắt buộc'
                    : 'Có thể để trống nếu không có ghi chú'}
                </span>
                <span>{actionNote.length}/1000</span>
              </div>

              {actionError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <p>{actionError}</p>
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-100 px-6 py-4 sm:flex-row">
              <button
                type="button"
                onClick={closeActionModal}
                disabled={isBusy}
                className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Hủy
              </button>

              <button
                type="button"
                onClick={() => void handleConfirmModal()}
                disabled={isBusy || (modalRequired && !actionNote.trim())}
                className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${confirmButtonClass}`}
              >
                {isBusy ? (
                  <LoaderCircle size={18} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={18} />
                )}
                {isBusy ? 'Đang xử lý...' : confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
