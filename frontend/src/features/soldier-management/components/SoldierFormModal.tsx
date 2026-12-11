
import type { FormEvent } from 'react'
import {
  Building2,
  Check,
  LoaderCircle,
  Pencil,
  Plus,
  ShieldCheck,
  UserRound,
} from 'lucide-react'

import type {
  SoldierFormData,
  UnitOption,
} from '../utils/soldierUnitHelpers'

export interface SoldierFormModalProps {
  open: boolean
  mode: 'create' | 'edit'
  formData: SoldierFormData
  unitOptions: UnitOption[]
  saving: boolean
  saveError: string
  onChangeField: (field: keyof SoldierFormData, value: string) => void
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

const inputClassName =
  'min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 hover:border-gray-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-50 disabled:cursor-not-allowed disabled:bg-gray-50'

const labelClassName =
  'mb-1.5 block text-xs font-semibold text-gray-700'

export function SoldierFormModal({
  open,
  mode,
  formData,
  unitOptions,
  saving,
  saveError,
  onChangeField,
  onClose,
  onSubmit,
}: SoldierFormModalProps) {
  if (!open) return null

  const isCreate = mode === 'create'

  const handleBackdropClick = () => {
    if (!saving) onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 p-3 backdrop-blur-[2px] sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleBackdropClick()
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="soldier-modal-title"
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start gap-3 border-b border-gray-100 px-4 py-4 sm:px-6 sm:py-5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isCreate
                ? 'bg-blue-50 text-blue-600'
                : 'bg-amber-50 text-amber-600'
            }`}
          >
            {isCreate ? <Plus size={21} /> : <Pencil size={19} />}
          </div>

          <div className="min-w-0 flex-1">
            <h2
              id="soldier-modal-title"
              className="text-base font-bold text-gray-900 sm:text-lg"
            >
              {isCreate
                ? 'Thêm quân nhân mới'
                : 'Cập nhật thông tin quân nhân'}
            </h2>

            <p className="mt-1 text-xs leading-5 text-gray-500 sm:text-sm">
              {isCreate
                ? 'Khai báo thông tin cơ bản và đơn vị công tác của quân nhân.'
                : 'Cập nhật thông tin cá nhân và đơn vị công tác.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Đóng biểu mẫu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="text-xl leading-none">×</span>
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={onSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="space-y-5 overflow-y-auto p-4 sm:p-6">
            {saveError && (
              <div
                role="alert"
                className="flex gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3"
              >
                <ShieldCheck
                  size={17}
                  className="mt-0.5 shrink-0 text-red-600"
                />
                <p className="text-xs leading-5 text-red-700 sm:text-sm">
                  {saveError}
                </p>
              </div>
            )}

            <div>
              <div className="mb-3 flex items-center gap-2">
                <UserRound size={16} className="text-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wide text-gray-700">
                  Thông tin quân nhân
                </h3>
              </div>

              <div className="space-y-4">
                <div>
                  <label className={labelClassName}>
                    Họ và tên <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    autoFocus
                    value={formData.fullName}
                    onChange={(event) =>
                      onChangeField('fullName', event.target.value)
                    }
                    placeholder="Nhập đầy đủ họ và tên quân nhân"
                    disabled={saving}
                    className={inputClassName}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClassName}>Cấp bậc</label>
                    <input
                      value={formData.rankName}
                      onChange={(event) =>
                        onChangeField('rankName', event.target.value)
                      }
                      placeholder="Ví dụ: Trung úy"
                      disabled={saving}
                      className={inputClassName}
                    />
                  </div>

                  <div>
                    <label className={labelClassName}>Chức vụ</label>
                    <input
                      value={formData.positionTitle}
                      onChange={(event) =>
                        onChangeField('positionTitle', event.target.value)
                      }
                      placeholder="Ví dụ: Trung đội trưởng"
                      disabled={saving}
                      className={inputClassName}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100" />

            <div>
              <div className="mb-3 flex items-center gap-2">
                <Building2 size={16} className="text-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wide text-gray-700">
                  Đơn vị công tác
                </h3>
              </div>

              <label className={labelClassName}>
                Đơn vị <span className="text-red-500">*</span>
              </label>

              <select
                required
                value={formData.unitId}
                onChange={(event) =>
                  onChangeField('unitId', event.target.value)
                }
                disabled={saving}
                className={inputClassName}
              >
                <option value="">-- Chọn đơn vị công tác --</option>

                {unitOptions.map((option) => (
                  <option key={option.unitId} value={option.unitId}>
                    {option.label}
                  </option>
                ))}
              </select>

              <p className="mt-2 text-xs leading-5 text-gray-500">
                Chọn đơn vị trực tiếp mà quân nhân đang công tác.
              </p>
            </div>

            <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-3.5 py-3">
              <div className="flex items-start gap-2">
                <ShieldCheck
                  size={16}
                  className="mt-0.5 shrink-0 text-blue-600"
                />
                <p className="text-xs leading-5 text-blue-800">
                  Vui lòng kiểm tra chính xác họ tên và đơn vị trước khi lưu
                  thông tin.
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50/70 px-4 py-4 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Hủy
            </button>

            <button
              type="submit"
              disabled={saving || !formData.fullName.trim() || !formData.unitId}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Đang lưu...
                </>
              ) : (
                <>
                  <Check size={16} />
                  {isCreate ? 'Thêm quân nhân' : 'Lưu thay đổi'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
