import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import RegistrationInfo from '../components/RegistrationInfo'
import { RegistrationStatusBadge } from '../components/RegistrationStatusBadge'
import { ReviewActionModal } from '../components/ReviewActionModal'
import { ReviewTimelineSection } from '../components/ReviewTimelineSection'
import { useRegistrationReviewDetail } from '../hooks/useRegistrationReviewDetail'

export default function RegistrationReviewDetailPage() {
  const { id } = useParams<{ id: string }>()

  const {
    registration,
    loading,
    actionLoading,
    isBusy,
    error,
    actionError,
    activeModal,
    actionNote,
    setActionNote,
    loadRegistration,
    openActionModal,
    closeActionModal,
    handleStartReview,
    handleConfirmModal,
  } = useRegistrationReviewDetail(id)

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center p-4">
        <LoaderCircle className="h-9 w-9 animate-spin text-blue-600" />
      </div>
    )
  }

  if (error || !registration) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4 px-3 py-4 sm:space-y-5 sm:p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 sm:p-6">
          <div className="flex items-start gap-2.5 text-red-700">
            <AlertCircle size={20} className="mt-0.5 shrink-0" />
            <p className="break-words text-sm sm:text-base">
              {error || 'Không tìm thấy hồ sơ đăng ký.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadRegistration()}
            className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-100/50"
          >
            <RefreshCw size={16} />
            <span>Thử tải lại</span>
          </button>
        </div>

        <Link
          to="/registrations/review"
          className="inline-flex items-center gap-2 py-1 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          <ArrowLeft size={16} />
          <span>Quay lại danh sách tiếp nhận</span>
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 overflow-x-hidden px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6">
      <div>
        <Link
          to="/registrations/review"
          className="mb-3 inline-flex items-center gap-2 py-1 text-sm font-medium text-gray-500 hover:text-blue-600 sm:mb-4"
        >
          <ArrowLeft size={16} />
          <span>Quay lại danh sách tiếp nhận</span>
        </Link>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">
              Chi tiết tiếp nhận hồ sơ
            </h1>
            <p className="mt-1 break-all text-xs text-gray-500 sm:text-sm">
              Mã đăng ký:{' '}
              <span className="font-medium text-gray-700">
                {registration.registrationCode}
              </span>
            </p>
          </div>

          <RegistrationStatusBadge
            status={registration.status}
            className="px-3.5 py-1.5 sm:px-4 sm:py-2 sm:text-sm"
          />
        </div>
      </div>

      {(registration.status === 'SUBMITTED' ||
        registration.status === 'UNDER_REVIEW' ||
        registration.status === 'VERIFIED') && (
        <section className="rounded-xl border border-blue-200 bg-blue-50 p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-blue-900 sm:text-base">
                {registration.status === 'SUBMITTED'
                  ? 'Hồ sơ đang chờ tiếp nhận'
                  : registration.status === 'UNDER_REVIEW'
                    ? 'Hồ sơ đang được xử lý'
                    : 'Hồ sơ đã xác minh'}
              </h2>

              <p className="mt-1 text-xs text-blue-700 sm:text-sm">
                {registration.status === 'SUBMITTED'
                  ? 'Tiếp nhận hồ sơ để bắt đầu kiểm tra thông tin.'
                  : registration.status === 'UNDER_REVIEW'
                    ? 'Kiểm tra thông tin và lựa chọn xác minh hoặc trả hồ sơ để bổ sung.'
                    : 'Hồ sơ đã xác minh. Bạn có thể phê duyệt hoặc từ chối hồ sơ.'}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:shrink-0 sm:gap-3">
              {registration.status === 'SUBMITTED' && (
                <button
                  type="button"
                  onClick={() => void handleStartReview()}
                  disabled={isBusy}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-5 sm:py-3"
                >
                  {actionLoading === 'review' ? (
                    <LoaderCircle size={18} className="animate-spin" />
                  ) : (
                    <ClipboardCheck size={18} />
                  )}
                  <span>Tiếp nhận hồ sơ</span>
                </button>
              )}

              {registration.status === 'UNDER_REVIEW' && (
                <>
                  <button
                    type="button"
                    onClick={() => openActionModal('return')}
                    disabled={isBusy}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-orange-300 bg-white px-4 py-2.5 text-sm font-semibold text-orange-700 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-5 sm:py-3"
                  >
                    <RotateCcw size={18} />
                    <span>Trả hồ sơ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openActionModal('verify')}
                    disabled={isBusy}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-5 sm:py-3"
                  >
                    <ShieldCheck size={18} />
                    <span>Xác minh hồ sơ</span>
                  </button>
                </>
              )}

              {registration.status === 'VERIFIED' && (
                <>
                  <button
                    type="button"
                    onClick={() => openActionModal('reject')}
                    disabled={isBusy}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-5 sm:py-3"
                  >
                    <XCircle size={18} />
                    <span>Từ chối</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openActionModal('approve')}
                    disabled={isBusy}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-5 sm:py-3"
                  >
                    <CheckCircle2 size={18} />
                    <span>Phê duyệt</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {actionError && !activeModal && (
            <div className="mt-3.5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 sm:mt-4 sm:text-sm">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p className="break-words">{actionError}</p>
            </div>
          )}
        </section>
      )}

      <RegistrationInfo
        registration={registration}
        showSoldierId
        showCreatedAt
      />

      <ReviewTimelineSection registration={registration} />

      <div className="flex justify-stretch sm:justify-end">
        <button
          type="button"
          onClick={() => void loadRegistration()}
          disabled={isBusy}
          className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 sm:w-auto"
        >
          <RefreshCw size={16} />
          <span>Tải lại hồ sơ</span>
        </button>
      </div>

      <ReviewActionModal
        action={activeModal}
        note={actionNote}
        error={actionError}
        submitting={actionLoading === activeModal && activeModal !== null}
        onChangeNote={setActionNote}
        onConfirm={() => void handleConfirmModal()}
        onClose={closeActionModal}
      />
    </div>
  )
}