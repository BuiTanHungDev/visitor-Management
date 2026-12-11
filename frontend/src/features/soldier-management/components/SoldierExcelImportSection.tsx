
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  FileUp,
  LoaderCircle,
  Upload,
  XCircle,
} from 'lucide-react'

import type { RefObject } from 'react'
import type {
  SoldierExcelImportPreviewResponse,
  SoldierExcelImportResponse,
} from '../types/soldier.types'

export interface SoldierExcelImportSectionProps {
  fileInputRef: RefObject<HTMLInputElement | null>
  selectedExcelFile: File | null
  excelPreview: SoldierExcelImportPreviewResponse | null
  excelImportResult: SoldierExcelImportResponse | null
  previewingExcel: boolean
  confirmingExcel: boolean
  excelError: string
  onFileChange: (file: File | null) => void
  onPreview: () => void
  onConfirmImport: () => void
}

export function SoldierExcelImportSection({
  fileInputRef,
  selectedExcelFile,
  excelPreview,
  excelImportResult,
  previewingExcel,
  confirmingExcel,
  excelError,
  onFileChange,
  onPreview,
  onConfirmImport,
}: SoldierExcelImportSectionProps) {
  const isProcessing = previewingExcel || confirmingExcel

  const formatFileSize = (size: number) => {
    if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(1)} KB`
    }

    return `${(size / (1024 * 1024)).toFixed(2)} MB`
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-start gap-3 border-b border-gray-100 px-4 py-4 sm:px-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <FileSpreadsheet size={22} />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold text-gray-900 sm:text-base">
            Nhập danh sách quân nhân từ Excel
          </h2>
          <p className="mt-1 text-xs leading-5 text-gray-500 sm:text-sm">
            Tải lên file Excel để kiểm tra dữ liệu trước khi ghi vào hệ thống.
          </p>
        </div>
      </div>

      <div className="space-y-5 p-4 sm:p-5">
        {/* File selection */}
        <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50/70 p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-700 shadow-sm">
                <FileUp size={20} />
              </div>

              <div className="min-w-0 flex-1">
                <label
                  htmlFor="soldier-excel-file"
                  className="block text-sm font-semibold text-gray-800"
                >
                  Chọn file dữ liệu
                </label>

                <p className="mt-1 text-xs leading-5 text-gray-500">
                  Hỗ trợ định dạng .xlsx
                </p>

                <input
                  ref={fileInputRef}
                  id="soldier-excel-file"
                  type="file"
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  disabled={isProcessing}
                  onChange={(event) =>
                    onFileChange(event.target.files?.[0] ?? null)
                  }
                  className="mt-3 block w-full min-w-0 text-xs text-gray-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-emerald-700 hover:file:bg-emerald-100 disabled:opacity-50 sm:text-sm"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onPreview}
              disabled={!selectedExcelFile || isProcessing}
              className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {previewingExcel ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Đang kiểm tra...
                </>
              ) : (
                <>
                  <ClipboardCheck size={17} />
                  Xem trước dữ liệu
                </>
              )}
            </button>
          </div>

          {selectedExcelFile && (
            <div className="mt-4 flex min-w-0 items-center gap-2 rounded-lg border border-emerald-100 bg-white px-3 py-2.5">
              <FileSpreadsheet
                size={17}
                className="shrink-0 text-emerald-600"
              />
              <div className="min-w-0 flex-1">
                <p className="break-all text-xs font-medium text-gray-800">
                  {selectedExcelFile.name}
                </p>
                <p className="mt-0.5 text-[11px] text-gray-500">
                  {formatFileSize(selectedExcelFile.size)}
                </p>
              </div>
              <CheckCircle2
                size={17}
                className="shrink-0 text-emerald-600"
              />
            </div>
          )}
        </div>

        {/* Error */}
        {excelError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p className="break-words leading-5">{excelError}</p>
          </div>
        )}

        {/* Preview */}
        {excelPreview && (
          <div className="space-y-5 border-t border-gray-100 pt-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Kết quả kiểm tra dữ liệu
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Kiểm tra các dòng dữ liệu trước khi xác nhận nhập.
                </p>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                <ClipboardCheck size={13} />
                Đã kiểm tra
              </span>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 sm:p-4">
                <p className="text-[11px] font-medium text-gray-500 sm:text-xs">
                  Tổng số dòng
                </p>
                <p className="mt-2 text-xl font-bold tabular-nums text-gray-900 sm:text-2xl">
                  {excelPreview.totalRows}
                </p>
                <div className="mt-2 flex items-center gap-1 text-[10px] text-gray-500 sm:text-xs">
                  <FileSpreadsheet size={12} />
                  Tổng dữ liệu
                </div>
              </div>

              <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 sm:p-4">
                <p className="text-[11px] font-medium text-emerald-700 sm:text-xs">
                  Dòng hợp lệ
                </p>
                <p className="mt-2 text-xl font-bold tabular-nums text-emerald-800 sm:text-2xl">
                  {excelPreview.validCount}
                </p>
                <div className="mt-2 flex items-center gap-1 text-[10px] text-emerald-700 sm:text-xs">
                  <CheckCircle2 size={12} />
                  Có thể nhập
                </div>
              </div>

              <div className="rounded-xl border border-red-100 bg-red-50/70 p-3 sm:p-4">
                <p className="text-[11px] font-medium text-red-700 sm:text-xs">
                  Dòng lỗi
                </p>
                <p className="mt-2 text-xl font-bold tabular-nums text-red-800 sm:text-2xl">
                  {excelPreview.failedCount}
                </p>
                <div className="mt-2 flex items-center gap-1 text-[10px] text-red-700 sm:text-xs">
                  <XCircle size={12} />
                  Cần kiểm tra
                </div>
              </div>
            </div>

            {/* Valid rows */}
            {excelPreview.validRows.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                    <CheckCircle2
                      size={17}
                      className="text-emerald-600"
                    />
                    Danh sách quân nhân hợp lệ
                  </h3>

                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    {excelPreview.validRows.length} dòng
                  </span>
                </div>

                {/* Mobile cards */}
                <div className="max-h-80 space-y-2 overflow-y-auto md:hidden">
                  {excelPreview.validRows.map((row) => (
                    <div
                      key={`mobile-${row.rowNumber}-${row.fullName}-${row.unitPath}`}
                      className="rounded-xl border border-gray-200 bg-white p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="break-words text-sm font-semibold text-gray-900">
                          {row.fullName}
                        </p>
                        <span className="shrink-0 rounded-md bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-600">
                          Dòng {row.rowNumber}
                        </span>
                      </div>

                      <div className="mt-2 space-y-1.5 text-xs text-gray-600">
                        <p>
                          <span className="text-gray-400">Cấp bậc:</span>{' '}
                          {row.rankName || '—'}
                        </p>
                        <p>
                          <span className="text-gray-400">Chức vụ:</span>{' '}
                          {row.positionTitle || '—'}
                        </p>
                        <p>
                          <span className="text-gray-400">Đơn vị:</span>{' '}
                          {row.unitName}
                        </p>
                        <p className="break-all text-gray-400">
                          Mã đường dẫn: {row.unitPath}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop table */}
                <div className="hidden max-h-80 overflow-auto rounded-xl border border-gray-200 md:block">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-gray-50 text-xs font-semibold text-gray-500">
                      <tr>
                        <th className="px-3 py-3">Dòng</th>
                        <th className="px-3 py-3">Họ và tên</th>
                        <th className="px-3 py-3">Cấp bậc</th>
                        <th className="px-3 py-3">Chức vụ</th>
                        <th className="px-3 py-3">Đơn vị</th>
                        <th className="px-3 py-3">Đường dẫn mã đơn vị</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {excelPreview.validRows.map((row) => (
                        <tr
                          key={`${row.rowNumber}-${row.fullName}-${row.unitPath}`}
                          className="transition hover:bg-gray-50"
                        >
                          <td className="px-3 py-2.5 text-gray-500">
                            {row.rowNumber}
                          </td>
                          <td className="px-3 py-2.5 font-medium text-gray-900">
                            {row.fullName}
                          </td>
                          <td className="px-3 py-2.5 text-gray-600">
                            {row.rankName || '—'}
                          </td>
                          <td className="px-3 py-2.5 text-gray-600">
                            {row.positionTitle || '—'}
                          </td>
                          <td className="px-3 py-2.5 text-gray-700">
                            {row.unitName}
                          </td>
                          <td className="px-3 py-2.5 text-gray-500">
                            {row.unitPath}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Invalid rows */}
            {excelPreview.errors.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                    <AlertCircle size={17} className="text-red-600" />
                    Các dòng dữ liệu cần kiểm tra
                  </h3>

                  <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
                    {excelPreview.errors.length} dòng
                  </span>
                </div>

                {/* Mobile error cards */}
                <div className="max-h-64 space-y-2 overflow-y-auto md:hidden">
                  {excelPreview.errors.map((row, index) => (
                    <div
                      key={`mobile-err-${row.rowNumber}-${index}`}
                      className="rounded-xl border border-red-100 bg-red-50/50 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="break-words text-sm font-semibold text-gray-900">
                          {row.fullName || 'Không rõ họ tên'}
                        </p>
                        <span className="shrink-0 rounded-md bg-red-100 px-2 py-1 text-[10px] font-semibold text-red-700">
                          Dòng {row.rowNumber}
                        </span>
                      </div>
                      <p className="mt-2 break-words text-xs leading-5 text-red-700">
                        {row.reason}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Desktop error table */}
                <div className="hidden max-h-64 overflow-auto rounded-xl border border-red-100 md:block">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-red-50 text-xs font-semibold text-red-700">
                      <tr>
                        <th className="px-3 py-3">Dòng</th>
                        <th className="px-3 py-3">Họ và tên</th>
                        <th className="px-3 py-3">Nguyên nhân</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-red-100">
                      {excelPreview.errors.map((row, index) => (
                        <tr key={`${row.rowNumber}-${index}`}>
                          <td className="px-3 py-2.5 text-gray-600">
                            {row.rowNumber}
                          </td>
                          <td className="px-3 py-2.5 font-medium text-gray-800">
                            {row.fullName || '—'}
                          </td>
                          <td className="px-3 py-2.5 text-red-700">
                            {row.reason}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Confirm import */}
            <div className="flex flex-col gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                  <Upload size={16} />
                </div>

                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    Sẵn sàng nhập dữ liệu?
                  </p>
                  <p className="mt-1 text-xs leading-5 text-gray-600">
                    Chỉ các dòng hợp lệ được ghi vào hệ thống. Các dòng lỗi sẽ
                    không được nhập.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onConfirmImport}
                disabled={
                  excelPreview.validCount <= 0 ||
                  isProcessing
                }
                className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {confirmingExcel ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Đang nhập dữ liệu...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={17} />
                    Xác nhận nhập {excelPreview.validCount} quân nhân
                    <ChevronRight size={16} />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Import result */}
        {excelImportResult && (
          <div className="space-y-3 border-t border-gray-100 pt-5">
            <div className="flex items-start gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <CheckCircle2 size={21} />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold text-gray-900">
                  Kết quả nhập dữ liệu
                </h3>
                <p className="mt-1 text-sm leading-6 text-gray-700">
                  <span className="font-semibold text-emerald-700">
                    {excelImportResult.successCount}
                  </span>{' '}
                  thành công / {excelImportResult.totalRows} dòng;
                  <span className="ml-1 font-semibold text-red-700">
                    {excelImportResult.failedCount}
                  </span>{' '}
                  thất bại.
                </p>
              </div>
            </div>

            {excelImportResult.errors.length > 0 && (
              <div className="rounded-xl border border-red-100 bg-red-50/50 p-3.5">
                <h4 className="flex items-center gap-2 text-sm font-semibold text-red-800">
                  <AlertCircle size={16} />
                  Chi tiết các dòng nhập thất bại
                </h4>

                <ul className="mt-2 space-y-2 text-xs leading-5 text-red-700">
                  {excelImportResult.errors.map((item, index) => (
                    <li
                      key={`${item.rowNumber}-${index}`}
                      className="break-words"
                    >
                      <span className="font-semibold">
                        Dòng {item.rowNumber}:
                      </span>{' '}
                      {item.fullName || 'Không rõ tên'} — {item.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
