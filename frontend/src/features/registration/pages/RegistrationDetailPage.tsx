
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, RefreshCw } from 'lucide-react'

import registrationService from '../services/registrationService'
import type { VisitRegistration } from '../types/registration.types'

import RegistrationInfo from '../components/RegistrationInfo'
import RegistrationQRCode from '../components/RegistrationQRCode'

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

export default function RegistrationDetailPage() {
  const { id } = useParams<{ id: string }>()

  const [registration, setRegistration] =
    useState<VisitRegistration | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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
            {error || 'Không tìm thấy đăng ký.'}
          </p>

          <button
            type="button"
            onClick={() => void fetchDetail()}
            className="mt-4 inline-flex items-center gap-2 font-medium text-red-700"
          >
            <RefreshCw size={16} />
            Thử lại
          </button>
        </div>

        <Link
          to="/registrations"
          className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          <ArrowLeft size={16} />
          Quay lại danh sách
        </Link>
      </div>
    )
  }

  const status = getStatus(registration.status)

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
      {/* Tiêu đề */}
      <div>
        <Link
          to="/registrations"
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-blue-600"
        >
          <ArrowLeft size={16} />
          Quay lại danh sách đăng ký
        </Link>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Chi tiết đăng ký thăm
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
