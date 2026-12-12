import { AlertCircle, LoaderCircle, X } from 'lucide-react'

export type ModalActionType = 'return' | 'verify' | 'approve' | 'reject'

interface ReviewActionModalProps {
  action: ModalActionType | null
  note: string
  error: string
  submitting: boolean
  onChangeNote: (value: string) => void
  onConfirm: () => void
  onClose: () => void
}

const MODAL_CONFIG: Record<
  ModalActionType,
  {
    title: string
    description: string
    label: string
    placeholder: string
    confirmLabel: string
    required: boolean
    buttonClass: string
  }
> = {
  return: {
    title: 'Trả hồ sơ để bổ sung',
    description:
      'Vui lòng cho thân nhân biết nội dung cần bổ sung hoặc chỉnh sửa.',
    label: 'Lý do trả hồ sơ',
    placeholder: 'Ví dụ: Vui lòng bổ sung thông tin giấy tờ tùy thân...',
    confirmLabel: 'Xác nhận trả hồ sơ',
    required: true,
    buttonClass: 'bg-orange-600 hover:bg-orange-700',
  },
  verify: {
    title: 'Xác minh hồ sơ',
    description:
      'Nhập ghi chú xác minh nếu cần. Nội dung này sẽ được lưu vào hồ sơ.',
    label: 'Ghi chú xác minh',
    placeholder: 'Nhập ghi chú xác minh (không bắt buộc)...',
    confirmLabel: 'Xác nhận xác minh',
    required: false,
    buttonClass: 'bg-blue-600 hover:bg-blue-700',
  },
  approve: {
    title: 'Phê duyệt hồ sơ',
    description:
      'Nhập ghi chú phê duyệt nếu cần. Sau khi phê duyệt, hệ thống sẽ cấp mã QR.',
    label: 'Ghi chú phê duyệt',
    placeholder: 'Nhập ghi chú phê duyệt (không bắt buộc)...',
    confirmLabel: 'Xác nhận phê duyệt',
    required: false,
    buttonClass: 'bg-green-600 hover:bg-green-700',
  },
  reject: {
    title: 'Từ chối hồ sơ',
    description:
      'Vui lòng nêu rõ lý do từ chối để thân nhân biết kết quả xử lý.',
    label: 'Lý do từ chối',
    placeholder: 'Nhập lý do từ chối hồ sơ...',
    confirmLabel: 'Xác nhận từ chối',
    required: true,
    buttonClass: 'bg-red-600 hover:bg-red-700',
  },
}

export function ReviewActionModal({
  action,
  note,
  error,
  submitting,
  onChangeNote,
  onConfirm,
  onClose,
}: ReviewActionModalProps) {
  if (!action) return null

  const config = MODAL_CONFIG[action]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-4 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-gray-900 sm:text-lg">
              {config.title}
            </h2>
            <p className="mt-1 text-xs text-gray-500 sm:text-sm">
              {config.description}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Đóng popup"
            className="shrink-0 rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-3 overflow-y-auto px-4 py-4 sm:px-6">
          <label className="block text-sm font-semibold text-gray-700">
            {config.label}
            {config.required && <span className="ml-1 text-red-600">*</span>}
          </label>

          <textarea
            value={note}
            onChange={(e) => onChangeNote(e.target.value)}
            rows={4}
            maxLength={1000}
            disabled={submitting}
            placeholder={config.placeholder}
            className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
            autoFocus
          />

          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>
              {config.required
                ? 'Thông tin bắt buộc'
                : 'Có thể để trống nếu không có ghi chú'}
            </span>
            <span>{note.length}/1000</span>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 sm:text-sm">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p className="break-words">{error}</p>
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-gray-100 px-4 py-3.5 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="min-h-[42px] w-full rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 sm:w-auto"
          >
            Hủy
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className={`inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 sm:w-auto ${config.buttonClass}`}
          >
            {submitting && <LoaderCircle size={16} className="animate-spin" />}
            <span>{config.confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  )
}