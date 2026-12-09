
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
        : 'Bạn có chắc chắn muốn gửi hồ sơ này cho cán bộ tiếp nhận không? Mã QR chỉ được cấp sau khi hồ sơ được phê duyệt.'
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
          : 'Đã gửi hồ sơ thành công. Hồ sơ đang chờ cán bộ tiếp nhận và kiểm tra.'
      )
    } catch (err) {
      console.error('Không thể gửi hồ sơ:', err)
      setSubmitError(
        'Gửi hồ sơ không thành công. Vui lòng kiểm tra thông tin và thử lại.'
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
      <div className="flex min-h-64 items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  if (error || !registration) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6">
          <p className="text-red-700">
            {error || 'Không tìm thấy hồ sơ đăng ký.'}
          </p>

          <button
            type="button"
            onClick={() => void fetchDetail()}
            className="mt-4 inline-flex items-center gap-2 font-medium text-red-700"
          >
            <RefreshCw size={16} />
            Thử tải lại
          </button>
        </div>

        <Link
          to="/registrations"
          className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          <ArrowLeft size={16} />
          Quay lại danh sách hồ sơ
        </Link>
      </div>
    )
  }

  const status = getStatus(registration.status)

  const canEdit =
    registration.status === 'DRAFT' ||
    registration.status === 'RETURNED'

  const isReturned = registration.status === 'RETURNED'

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
      {/* Tiêu đề */}
      <div>
        <Link
          to="/registrations"
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-blue-600"
        >
          <ArrowLeft size={16} />
          Quay lại danh sách hồ sơ
        </Link>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Chi tiết hồ sơ đăng ký thăm
            </h1>

            <p className="mt-1 break-all text-sm text-gray-500">
              Mã hồ sơ: {registration.registrationCode}
            </p>
          </div>

          <span
            className={`w-fit rounded-full px-4 py-2 text-sm font-semibold ${status.className}`}
          >
            {status.label}
          </span>
        </div>
      </div>

      {/* Thông báo hồ sơ bị trả */}
      {isReturned && (
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={22}
              className="mt-0.5 shrink-0 text-orange-600"
            />

            <div className="min-w-0">
              <h2 className="font-semibold text-orange-900">
                Hồ sơ cần được chỉnh sửa
              </h2>

              <p className="mt-1 text-sm text-orange-800">
                Cán bộ đã trả lại hồ sơ. Vui lòng xem lý do, cập nhật thông tin
                theo yêu cầu và gửi lại.
              </p>

              <div className="mt-3 rounded-lg border border-orange-200 bg-white p-3">
                <p className="text-xs font-semibold uppercase text-gray-500">
                  Lý do trả hồ sơ
                </p>

                <p className="mt-1 whitespace-pre-wrap text-sm text-gray-800">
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
          className={`rounded-xl border p-5 ${
            isReturned
              ? 'border-orange-200 bg-orange-50'
              : 'border-blue-200 bg-blue-50'
          }`}
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2
                className={`font-semibold ${
                  isReturned ? 'text-orange-900' : 'text-blue-900'
                }`}
              >
                {isReturned
                  ? 'Chỉnh sửa và gửi lại hồ sơ'
                  : 'Hồ sơ chưa được gửi'}
              </h2>

              <p
                className={`mt-1 text-sm ${
                  isReturned ? 'text-orange-800' : 'text-blue-700'
                }`}
              >
                {isReturned
                  ? 'Bạn có thể cập nhật thông tin theo yêu cầu của cán bộ rồi gửi lại hồ sơ.'
                  : 'Bạn có thể chỉnh sửa thông tin hoặc gửi hồ sơ cho cán bộ tiếp nhận.'}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Link
                to={`/registrations/${registration.id}/edit`}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-600 bg-white px-5 py-3 font-semibold text-blue-700 hover:bg-blue-50"
              >
                <Pencil size={18} />
                Chỉnh sửa hồ sơ
              </Link>

              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <LoaderCircle size={18} className="animate-spin" />
                    Đang gửi hồ sơ...
                  </>
                ) : (
                  <>
                    <Send size={18} />
                    {isReturned ? 'Gửi lại hồ sơ' : 'Gửi hồ sơ'}
                  </>
                )}
              </button>
            </div>
          </div>

          {submitError && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p>{submitError}</p>
            </div>
          )}
        </div>
      )}

      {/* Thông báo gửi thành công */}
      {successMessage && (
        <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-green-800">
          <FileCheck size={20} className="mt-0.5 shrink-0" />
          <p className="text-sm font-medium">{successMessage}</p>
        </div>
      )}

      {/* Thông tin quy trình */}
      {registration.status === 'SUBMITTED' && (
        <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-blue-800">
          <Info size={20} className="mt-0.5 shrink-0" />
          <p className="text-sm">
            Hồ sơ đã được gửi và đang chờ cán bộ tiếp nhận, kiểm tra. Mã QR sẽ
            được cấp sau khi hồ sơ được phê duyệt.
          </p>
        </div>
      )}

      {/* Nội dung */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <RegistrationInfo registration={registration} />
        </div>

        <div className="lg:sticky lg:top-6">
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
