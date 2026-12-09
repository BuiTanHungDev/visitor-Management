import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  RefreshCw,
  Send,
  LoaderCircle,
  AlertCircle,
  Pencil,
  FileCheck,
  Info,
} from 'lucide-react'

import registrationService from '../services/registrationService'
import type { VisitRegistration } from '../types/registration.types'

import RegistrationInfo from '../components/RegistrationInfo'
import RegistrationQRCode from '../components/RegistrationQRCode'

function getStatus(status: string) {
  switch (status) {
    case 'SUBMITTED':
      return {
        label: 'Đã gửi hồ sơ',
        className: 'bg-blue-100 text-blue-700',
      }

    case 'DRAFT':
      return {
        label: 'Bản nháp',
        className: 'bg-yellow-100 text-yellow-700',
      }

    case 'UNDER_REVIEW':
      return {
        label: 'Đang được tiếp nhận, kiểm tra',
        className: 'bg-indigo-100 text-indigo-700',
      }

    case 'RETURNED':
      return {
        label: 'Đã trả lại – cần chỉnh sửa',
        className: 'bg-orange-100 text-orange-700',
      }

    case 'VERIFIED':
      return {
        label: 'Đã xác minh',
        className: 'bg-cyan-100 text-cyan-700',
      }

    case 'APPROVED':
      return {
        label: 'Đã phê duyệt',
        className: 'bg-green-100 text-green-700',
      }

    case 'REJECTED':
      return {
        label: 'Bị từ chối',
        className: 'bg-red-100 text-red-700',
      }

    case 'CANCELLED':
      return {
        label: 'Đã hủy',
        className: 'bg-gray-100 text-gray-700',
      }

    default:
      return {
        label: 'Chưa xác định',
        className: 'bg-gray-100 text-gray-700',
      }
  }
}

export default function RegistrationDetailPage() {
  const { id } = useParams<{ id: string }>()

  const [registration, setRegistration] =
    useState<VisitRegistration | null>(null)

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const fetchDetail = async () => {
    if (!id) {
      setError('Không tìm thấy mã đăng ký.')
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError('')

      const data = await registrationService.getRegistrationDetail(id)
      setRegistration(data)
    } catch (err) {
      console.error('Không thể tải chi tiết đăng ký:', err)
      setError('Không thể tải thông tin đăng ký. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (
      !id ||
      !registration ||
      !['DRAFT', 'RETURNED'].includes(registration.status)
    ) {
      return
    }

    const isResubmission = registration.status === 'RETURNED'

    const confirmed = window.confirm(
      isResubmission
        ? 'Bạn xác nhận đã chỉnh sửa hồ sơ theo yêu cầu và muốn gửi lại cho cán bộ tiếp nhận?'
        : 'Bạn có chắc chắn muốn gửi hồ sơ này cho cán bộ tiếp nhận không? Mã QR chỉ được cấp sau khi hồ sơ được phê duyệt.',
    )

    if (!confirmed) return

    try {
      setSubmitting(true)
      setSubmitError('')
      setSuccessMessage('')

      const updatedRegistration = await registrationService.submit(id)

      setRegistration(updatedRegistration)

      setSuccessMessage(
        isResubmission
          ? 'Đã gửi lại hồ sơ thành công. Hồ sơ đang chờ cán bộ tiếp nhận và kiểm tra.'
          : 'Đã gửi hồ sơ thành công. Hồ sơ đang chờ cán bộ tiếp nhận và kiểm tra.',
      )
    } catch (err) {
      console.error('Không thể gửi hồ sơ:', err)
      setSubmitError(
        'Gửi hồ sơ không thành công. Vui lòng kiểm tra thông tin và thử lại.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  useEffect(() => {
    void fetchDetail()
  }, [id])

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center p-4">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  if (error || !registration) {
    return (
      <div className="mx-auto w-full max-w-3xl px-3 py-4 sm:p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 sm:p-6">
          <p className="break-words text-sm text-red-700 sm:text-base">
            {error || 'Không tìm thấy hồ sơ đăng ký.'}
          </p>

          <button
            type="button"
            onClick={() => void fetchDetail()}
            className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-100/50"
          >
            <RefreshCw size={16} />
            <span>Thử tải lại</span>
          </button>
        </div>

        <Link
          to="/registrations"
          className="mt-4 inline-flex items-center gap-2 py-1 text-sm font-medium text-blue-600 hover:text-blue-700 sm:mt-5"
        >
          <ArrowLeft size={16} />
          <span>Quay lại danh sách hồ sơ</span>
        </Link>
      </div>
    )
  }

  const status = getStatus(registration.status)

  const canEdit =
    registration.status === 'DRAFT' ||
    registration.status === 'RETURNED'

  const isReturned = registration.status === 'RETURNED'
  const isApproved = registration.status === 'APPROVED'

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 overflow-x-hidden px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6">
      {/* Tiêu đề */}
      <div>
        <Link
          to="/registrations"
          className="mb-3 inline-flex items-center gap-2 py-1 text-sm font-medium text-gray-500 hover:text-blue-600 sm:mb-4"
        >
          <ArrowLeft size={16} />
          <span>Quay lại danh sách hồ sơ</span>
        </Link>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">
              Chi tiết hồ sơ đăng ký thăm
            </h1>

            <p className="mt-1 break-all text-xs text-gray-500 sm:text-sm">
              Mã hồ sơ:{' '}
              <span className="font-medium text-gray-700">
                {registration.registrationCode}
              </span>
            </p>
          </div>

          <span
            className={`w-fit shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold sm:px-4 sm:py-2 sm:text-sm ${status.className}`}
          >
            {status.label}
          </span>
        </div>
      </div>

      {/* Thông báo hồ sơ bị trả */}
      {isReturned && (
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={20}
              className="mt-0.5 shrink-0 text-orange-600 sm:h-[22px] sm:w-[22px]"
            />

            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold text-orange-900 sm:text-base">
                Hồ sơ cần được chỉnh sửa
              </h2>

              <p className="mt-1 text-xs text-orange-800 sm:text-sm">
                Cán bộ đã trả lại hồ sơ. Vui lòng xem lý do, cập nhật thông tin
                theo yêu cầu và gửi lại.
              </p>

              <div className="mt-3 rounded-lg border border-orange-200 bg-white p-3">
                <p className="text-xs font-semibold uppercase text-gray-500">
                  Lý do trả hồ sơ
                </p>

                <p className="mt-1 break-words whitespace-pre-wrap text-sm text-gray-800">
                  {registration.returnReason ||
                    'Cán bộ chưa cung cấp lý do trả hồ sơ.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Thao tác bản nháp và hồ sơ bị trả */}
      {canEdit && (
        <div
          className={`rounded-xl border p-4 sm:p-5 ${
            isReturned
              ? 'border-orange-200 bg-orange-50'
              : 'border-blue-200 bg-blue-50'
          }`}
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="min-w-0">
              <h2
                className={`text-sm font-semibold sm:text-base ${
                  isReturned ? 'text-orange-900' : 'text-blue-900'
                }`}
              >
                {isReturned
                  ? 'Chỉnh sửa và gửi lại hồ sơ'
                  : 'Hồ sơ chưa được gửi'}
              </h2>

              <p
                className={`mt-1 text-xs sm:text-sm ${
                  isReturned ? 'text-orange-800' : 'text-blue-700'
                }`}
              >
                {isReturned
                  ? 'Bạn có thể cập nhật thông tin theo yêu cầu của cán bộ rồi gửi lại hồ sơ.'
                  : 'Bạn có thể chỉnh sửa thông tin hoặc gửi hồ sơ cho cán bộ tiếp nhận.'}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:shrink-0 sm:gap-3">
              <Link
                to={`/registrations/${registration.id}/edit`}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-blue-600 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50 sm:w-auto sm:px-5 sm:py-3"
              >
                <Pencil size={18} />
                <span>Chỉnh sửa hồ sơ</span>
              </Link>

              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={submitting}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-5 sm:py-3"
              >
                {submitting ? (
                  <>
                    <LoaderCircle size={18} className="animate-spin" />
                    <span>Đang gửi hồ sơ...</span>
                  </>
                ) : (
                  <>
                    <Send size={18} />
                    <span>{isReturned ? 'Gửi lại hồ sơ' : 'Gửi hồ sơ'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {submitError && (
            <div className="mt-3.5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 sm:mt-4 sm:text-sm">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p className="break-words">{submitError}</p>
            </div>
          )}
        </div>
      )}

      {/* Thông báo gửi thành công */}
      {successMessage && (
        <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-3.5 text-green-800 sm:p-4">
          <FileCheck size={20} className="mt-0.5 shrink-0" />
          <p className="break-words text-xs font-medium sm:text-sm">
            {successMessage}
          </p>
        </div>
      )}

      {/* Thông tin quy trình */}
      {registration.status === 'SUBMITTED' && (
        <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-blue-800 sm:p-4">
          <Info size={20} className="mt-0.5 shrink-0" />
          <p className="break-words text-xs sm:text-sm">
            Hồ sơ đã được gửi và đang chờ cán bộ tiếp nhận, kiểm tra. Mã QR sẽ
            được cấp sau khi hồ sơ được phê duyệt.
          </p>
        </div>
      )}

      {/* Nội dung */}
      <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 sm:space-y-6 lg:col-span-2">
          <RegistrationInfo registration={registration} />
        </div>

        <div
          className={`min-w-0 lg:sticky lg:top-6 ${
            isApproved ? 'order-first lg:order-last' : ''
          }`}
        >
          <RegistrationQRCode
            qrToken={registration.qrToken}
            registrationCode={registration.registrationCode}
            status={registration.status}
          />
        </div>
      </div>
    </div>
  )
}