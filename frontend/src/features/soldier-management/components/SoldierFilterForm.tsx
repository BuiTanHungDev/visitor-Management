
import type { FormEvent } from 'react'
import {
  Building2,
  Filter,
  RotateCcw,
  Search,
  UserRound,
} from 'lucide-react'

import type { UnitLevel } from '../utils/soldierUnitHelpers'
import type { SoldierManagementUnit } from '../types/soldier.types'

export interface SoldierFilterFormProps {
  keyword: string
  rankName: string
  positionTitle: string
  status: string
  units: SoldierManagementUnit[]
  unitPathIds: string[]
  unitLevels: UnitLevel[]
  unitError: string
  onChangeKeyword: (value: string) => void
  onChangeRankName: (value: string) => void
  onChangePositionTitle: (value: string) => void
  onChangeStatus: (value: string) => void
  onUnitLevelChange: (level: number, value: string) => void
  onSearch: (event: FormEvent<HTMLFormElement>) => void
  onReset: () => void
}

const inputClassName =
  'min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 hover:border-gray-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-50'

const labelClassName =
  'mb-1.5 block text-xs font-semibold text-gray-700'

export function SoldierFilterForm({
  keyword,
  rankName,
  positionTitle,
  status,
  units,
  unitPathIds,
  unitLevels,
  unitError,
  onChangeKeyword,
  onChangeRankName,
  onChangePositionTitle,
  onChangeStatus,
  onUnitLevelChange,
  onSearch,
  onReset,
}: SoldierFilterFormProps) {
  const selectedUnits = unitPathIds
    .map((id) => units.find((unit) => unit.unitId === id))
    .filter((unit): unit is SoldierManagementUnit => Boolean(unit))

  const hasFilters = Boolean(
    keyword.trim() ||
    rankName.trim() ||
    positionTitle.trim() ||
    status ||
    unitPathIds.length,
  )

  return (
    <form
      onSubmit={onSearch}
      className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
    >
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-4 sm:px-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <Filter size={19} />
        </div>

        <div className="min-w-0">
          <h2 className="text-sm font-bold text-gray-900 sm:text-base">
            Tìm kiếm và lọc quân nhân
          </h2>
          <p className="mt-0.5 text-xs text-gray-500">
            Nhập thông tin hoặc chọn điều kiện để tra cứu.
          </p>
        </div>
      </div>

      <div className="space-y-5 p-4 sm:p-5">
        {/* Basic filters */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <UserRound size={16} className="text-blue-600" />
            <h3 className="text-xs font-bold uppercase tracking-wide text-gray-700">
              Thông tin quân nhân
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <label className={labelClassName}>Họ và tên</label>
              <input
                value={keyword}
                onChange={(event) => onChangeKeyword(event.target.value)}
                placeholder="Nhập tên quân nhân..."
                className={inputClassName}
              />
            </div>

            <div>
              <label className={labelClassName}>Cấp bậc</label>
              <input
                value={rankName}
                onChange={(event) => onChangeRankName(event.target.value)}
                placeholder="Ví dụ: Thiếu úy..."
                className={inputClassName}
              />
            </div>

            <div>
              <label className={labelClassName}>Chức vụ</label>
              <input
                value={positionTitle}
                onChange={(event) =>
                  onChangePositionTitle(event.target.value)
                }
                placeholder="Nhập chức vụ..."
                className={inputClassName}
              />
            </div>

            <div>
              <label className={labelClassName}>Trạng thái</label>
              <select
                value={status}
                onChange={(event) => onChangeStatus(event.target.value)}
                className={inputClassName}
              >
                <option value="">Tất cả trạng thái</option>
                <option value="ACTIVE">Đang phục vụ</option>
                <option value="INACTIVE">Không hoạt động</option>
              </select>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-100" />

        {/* Organization filters */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Building2 size={16} className="text-blue-600" />
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-gray-700">
                Đơn vị công tác
              </h3>
              <p className="mt-0.5 text-xs text-gray-500">
                Chọn lần lượt từ cấp đơn vị cao đến cấp đơn vị trực thuộc.
              </p>
            </div>
          </div>

          {unitError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-600">
              {unitError}
            </div>
          ) : unitLevels.length === 0 ? (
            <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 text-xs text-gray-500">
              Chưa có dữ liệu đơn vị để lọc.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {unitLevels.map((level, index) => (
                <div key={index} className="min-w-0">
                  <label className={labelClassName}>
                    {level.label || `Cấp đơn vị ${index + 1}`}
                  </label>

                  <select
                    value={unitPathIds[index] ?? ''}
                    onChange={(event) =>
                      onUnitLevelChange(index, event.target.value)
                    }
                    aria-label={`Cấp đơn vị ${index + 1}`}
                    className={inputClassName}
                  >
                    <option value="">
                      {index === 0 ? 'Tất cả đơn vị' : 'Tất cả đơn vị trực thuộc'}
                    </option>

                    {level.units.map((unit) => (
                      <option key={unit.unitId} value={unit.unitId}>
                        {unit.unitName}
                        {unit.unitCode ? ` (${unit.unitCode})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}

          {selectedUnits.length > 0 && (
            <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">
                Đường dẫn đơn vị đang chọn
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {selectedUnits.map((unit, index) => (
                  <span key={unit.unitId} className="contents">
                    {index > 0 && (
                      <span className="text-xs text-blue-400">/</span>
                    )}
                    <span className="text-xs font-semibold text-blue-900">
                      {unit.unitName}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onReset}
            disabled={!hasFilters}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw size={15} />
            Xóa bộ lọc
          </button>

          <button
            type="submit"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100"
          >
            <Search size={16} />
            Tìm kiếm quân nhân
          </button>
        </div>
      </div>
    </form>
  )
}
