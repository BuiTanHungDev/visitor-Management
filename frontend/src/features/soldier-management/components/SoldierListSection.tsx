
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Users,
} from 'lucide-react'

import type {
  ManagedSoldier,
  ManagedSoldierPage,
} from '../types/soldier.types'

export interface SoldierListSectionProps {
  soldiers: ManagedSoldier[]
  pageData: ManagedSoldierPage
  page: number
  loading: boolean
  error: string
  canUpdateSoldier: boolean
  onEdit: (soldier: ManagedSoldier) => void
  onGoToPage: (nextPage: number) => void
}

export function SoldierListSection({
  soldiers,
  pageData,
  page,
  loading,
  error,
  canUpdateSoldier,
  onEdit,
  onGoToPage,
}: SoldierListSectionProps) {
  const formatStatus = (status?: string) => {
    if (status === 'ACTIVE') return 'Đang phục vụ'
    if (status === 'INACTIVE') return 'Không hoạt động'
    return status || 'Chưa xác định'
  }

  const getStatusClass = (status?: string) => {
    if (status === 'ACTIVE') {
      return 'bg-green-50 text-green-700 ring-green-600/20'
    }

    if (status === 'INACTIVE') {
      return 'bg-gray-100 text-gray-600 ring-gray-500/20'
    }

    return 'bg-amber-50 text-amber-700 ring-amber-600/20'
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <h2 className="text-base font-bold text-gray-900">
            Danh sách quân nhân
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Thông tin quân nhân thuộc phạm vi quản lý
          </p>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-700">
          <Users size={16} />
          <span>
            Tổng cộng{' '}
            <strong className="tabular-nums">
              {pageData.totalElements.toLocaleString('vi-VN')}
            </strong>
            {' '}quân nhân
          </span>
        </div>
      </div>

      {error && (
        <div className="m-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-56 flex-col items-center justify-center gap-3 text-sm text-gray-500">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-gray-200 border-t-blue-600" />
          Đang tải danh sách quân nhân...
        </div>
      ) : soldiers.length === 0 ? (
        <div className="flex min-h-56 flex-col items-center justify-center px-4 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
            <Users size={22} />
          </div>
          <p className="text-sm font-semibold text-gray-700">
            Không tìm thấy quân nhân
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Hãy thử thay đổi từ khóa hoặc điều kiện lọc.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile */}
          <div className="divide-y divide-gray-100 md:hidden">
            {soldiers.map((soldier) => (
              <article
                key={soldier.soldierId}
                className="space-y-3 px-4 py-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-bold text-gray-900">
                      {soldier.fullName}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Mã quân nhân:{' '}
                      <span className="font-medium text-gray-700">
                        {soldier.serviceNumber || 'Chưa cập nhật'}
                      </span>
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${getStatusClass(soldier.status)}`}
                  >
                    {formatStatus(soldier.status)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl bg-gray-50 p-3">
                  <div>
                    <p className="text-[11px] text-gray-500">Cấp bậc</p>
                    <p className="mt-1 break-words text-xs font-medium text-gray-800">
                      {soldier.rankName || '—'}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] text-gray-500">Chức vụ</p>
                    <p className="mt-1 break-words text-xs font-medium text-gray-800">
                      {soldier.positionTitle || '—'}
                    </p>
                  </div>

                  <div className="col-span-2">
                    <p className="text-[11px] text-gray-500">Đơn vị</p>
                    <p className="mt-1 break-words text-xs font-medium text-gray-800">
                      {soldier.unitPath || soldier.unitName || '—'}
                    </p>
                  </div>
                </div>

                {canUpdateSoldier && (
                  <button
                    type="button"
                    onClick={() => onEdit(soldier)}
                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
                  >
                    <Pencil size={14} />
                    Cập nhật thông tin
                  </button>
                )}
              </article>
            ))}
          </div>

          {/* Desktop */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-50/80 text-xs text-gray-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Quân nhân</th>
                  <th className="px-4 py-3.5 font-semibold">Cấp bậc</th>
                  <th className="px-4 py-3.5 font-semibold">Chức vụ</th>
                  <th className="px-4 py-3.5 font-semibold">Đơn vị</th>
                  <th className="px-4 py-3.5 font-semibold">Trạng thái</th>
                  {canUpdateSoldier && (
                    <th className="px-5 py-3.5 text-right font-semibold">
                      Thao tác
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {soldiers.map((soldier) => (
                  <tr
                    key={soldier.soldierId}
                    className="transition-colors hover:bg-blue-50/30"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900">
                        {soldier.fullName}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {soldier.serviceNumber || 'Chưa có mã quân nhân'}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-gray-700">
                      {soldier.rankName || '—'}
                    </td>

                    <td className="px-4 py-4 text-gray-700">
                      {soldier.positionTitle || '—'}
                    </td>

                    <td className="max-w-64 px-4 py-4">
                      <p className="break-words text-gray-700">
                        {soldier.unitPath || soldier.unitName || '—'}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${getStatusClass(soldier.status)}`}
                      >
                        {formatStatus(soldier.status)}
                      </span>
                    </td>

                    {canUpdateSoldier && (
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => onEdit(soldier)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Pencil size={14} />
                          Cập nhật
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-xs text-gray-500">
              Hiển thị{' '}
              <strong className="text-gray-800">
                {pageData.totalElements === 0 ? 0 : page * pageData.size + 1}
                {'–'}
                {Math.min((page + 1) * pageData.size, pageData.totalElements)}
              </strong>
              {' '}trong tổng số{' '}
              <strong className="text-gray-800">
                {pageData.totalElements}
              </strong>
              {' '}quân nhân
            </p>

            {pageData.totalPages > 1 && (
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <span className="text-xs text-gray-600">
                  Trang <strong>{page + 1}</strong>/{pageData.totalPages}
                </span>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 0}
                    onClick={() => onGoToPage(page - 1)}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-200 px-3 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={15} />
                    Trước
                  </button>

                  <button
                    type="button"
                    disabled={page >= pageData.totalPages - 1}
                    onClick={() => onGoToPage(page + 1)}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-200 px-3 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Sau
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}
