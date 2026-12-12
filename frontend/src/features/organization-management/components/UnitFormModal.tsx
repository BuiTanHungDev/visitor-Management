import { useEffect, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import { createPortal } from 'react-dom'
import { Save, X } from 'lucide-react'
import {
  TYPE_LABELS,
  type FlattenedUnitItem,
  type UnitFormState,
} from '../constants/organization.constants'
import type { OrganizationUnitType } from '../types/organization.types'

export type FormMode = 'create' | 'edit'

interface UnitFormModalProps {
  mode: FormMode | null
  editingId: string | null
  form: UnitFormState
  flatUnits: FlattenedUnitItem[]
  allowedTypes: OrganizationUnitType[]
  saving: boolean
  onChangeForm: Dispatch<SetStateAction<UnitFormState>>
  onParentChange: (parentUnitId: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
}

export function UnitFormModal({
  mode,
  editingId,
  form,
  flatUnits,
  allowedTypes,
  saving,
  onChangeForm,
  onParentChange,
  onSubmit,
  onClose,
}: UnitFormModalProps) {
  useEffect(() => {
    if (!mode) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [mode])

  if (!mode) return null

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[2px] sm:p-5"
      onClick={onClose}
    >
      <form
        onSubmit={onSubmit}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="organization-form-title"
        className="w-full max-w-5xl space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-6"
        style={{ maxHeight: 'calc(100dvh - 2rem)' }}
      >
        <div className="flex items-center justify-between gap-3">
          <h2
            id="organization-form-title"
            className="text-base font-semibold text-slate-900 sm:text-lg"
          >
            {mode === 'create' ? 'Thêm đơn vị mới' : 'Chỉnh sửa đơn vị'}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu mẫu"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <X size={20} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="min-w-0">
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Đơn vị cấp trên
            </label>
            <select
              value={form.parentUnitId}
              onChange={(event) => onParentChange(event.target.value)}
              className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Không có (đơn vị gốc)</option>
              {flatUnits
                .filter(
                  ({ unit }) =>
                    unit.status === 'ACTIVE' &&
                    unit.unitId !== editingId &&
                    !['SQUAD', 'GUN_CREW', 'UNIT'].includes(unit.unitType),
                )
                .map(({ unit, level }) => (
                  <option key={unit.unitId} value={unit.unitId}>
                    {'— '.repeat(level)}
                    {unit.unitName} ({unit.unitCode})
                  </option>
                ))}
            </select>
          </div>

          <div className="min-w-0">
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Loại đơn vị
            </label>
            <select
              value={form.unitType}
              onChange={(event) =>
                onChangeForm((current) => ({
                  ...current,
                  unitType: event.target.value as OrganizationUnitType,
                }))
              }
              className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              {mode === 'edit' && form.unitType === 'UNIT' && (
                <option value="UNIT">Đơn vị cũ (UNIT)</option>
              )}
              {allowedTypes.map((type) => (
                <option key={type} value={type}>
                  {TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Mã viết tắt / ký hiệu đơn vị
              <span className="ml-1 text-red-500">*</span>
            </label>
            <input
              value={form.unitCode}
              onChange={(event) =>
                onChangeForm((current) => ({
                  ...current,
                  unitCode: event.target.value,
                }))
              }
              maxLength={50}
              required
              placeholder="Ví dụ: e95, d7, c5, b1, kđ 1..."
              className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="min-w-0">
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Tên đơn vị
              <span className="ml-1 text-red-500">*</span>
            </label>
            <input
              value={form.unitName}
              onChange={(event) =>
                onChangeForm((current) => ({
                  ...current,
                  unitName: event.target.value,
                }))
              }
              maxLength={150}
              required
              placeholder="Nhập tên đơn vị"
              className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="min-w-0 md:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Mô tả
            </label>
            <textarea
              value={form.description}
              onChange={(event) =>
                onChangeForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              maxLength={255}
              rows={3}
              placeholder="Thông tin mô tả (không bắt buộc)"
              className="w-full min-w-0 resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] w-full rounded-lg border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 sm:w-auto"
          >
            Hủy
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <Save size={16} />
            <span>{saving ? 'Đang lưu...' : 'Lưu thông tin'}</span>
          </button>
        </div>
      </form>
    </div>,
    document.body,
  )
}