
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'

import { useAuth } from '../../auth/context/AuthContext'
import soldierManagementService from '../services/soldierManagementService'

import type {
  ManagedSoldier,
  ManagedSoldierPage,
  SoldierManagementQuery,
  SoldierManagementUnit,
  UpdateSoldierRequest,
  CreateSoldierRequest,
  SoldierExcelImportPreviewResponse,
  SoldierExcelImportResponse,
} from '../types/soldier.types'

const PAGE_SIZE = 20

const emptyPage: ManagedSoldierPage = {
  content: [],
  totalElements: 0,
  totalPages: 0,
  number: 0,
  size: PAGE_SIZE,
}

interface UnitOption {
  unitId: string
  label: string
}

interface SoldierFormData {
  fullName: string
  rankName: string
  positionTitle: string
  unitId: string
}

const emptyFormData: SoldierFormData = {
  fullName: '',
  rankName: '',
  positionTitle: '',
  unitId: '',
}

function buildUnitOptions(units: SoldierManagementUnit[]): UnitOption[] {
  const childrenMap = new Map<string | null, SoldierManagementUnit[]>()

  units.forEach((unit) => {
    const children = childrenMap.get(unit.parentUnitId) ?? []
    children.push(unit)
    childrenMap.set(unit.parentUnitId, children)
  })

  childrenMap.forEach((children) => {
    children.sort((a, b) => a.unitName.localeCompare(b.unitName, 'vi'))
  })

  const options: UnitOption[] = []
  const visited = new Set<string>()

  const visit = (parentId: string | null, level: number) => {
    const children = childrenMap.get(parentId) ?? []

    children.forEach((unit) => {
      if (visited.has(unit.unitId)) return

      visited.add(unit.unitId)

      options.push({
        unitId: unit.unitId,
        label: `${'　'.repeat(level)}${unit.unitName}${unit.unitCode ? ` (${unit.unitCode})` : ''}`,
      })

      visit(unit.unitId, level + 1)
    })
  }

  visit(null, 0)

  units.forEach((unit) => {
    if (!visited.has(unit.unitId)) {
      options.push({
        unitId: unit.unitId,
        label: `${unit.unitName}${unit.unitCode ? ` (${unit.unitCode})` : ''}`,
      })
    }
  })

  return options
}

export default function SoldierManagementPage() {
  const { user } = useAuth()

  const canCreateSoldier =
    user?.permissions?.includes('SOLDIER_CREATE') ?? false

  const canUpdateSoldier =
    user?.permissions?.includes('SOLDIER_UPDATE') ?? false

  const canImportSoldiers =
    user?.permissions?.includes('SOLDIER_IMPORT') ?? false

  const [soldiers, setSoldiers] = useState<ManagedSoldier[]>([])
  const [pageData, setPageData] = useState<ManagedSoldierPage>(emptyPage)
  const [units, setUnits] = useState<SoldierManagementUnit[]>([])

  const [keyword, setKeyword] = useState('')
  const [rankName, setRankName] = useState('')
  const [positionTitle, setPositionTitle] = useState('')
  const [status, setStatus] = useState('')
  // Lưu đường dẫn đơn vị đã chọn từ cấp gốc đến cấp sâu nhất.
  const [unitPathIds, setUnitPathIds] = useState<string[]>([])

  const selectedUnitId = unitPathIds[unitPathIds.length - 1] ?? ''

  const [appliedFilters, setAppliedFilters] =
    useState<SoldierManagementQuery>({})

  const [page, setPage] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [unitError, setUnitError] = useState('')

  const [editingSoldier, setEditingSoldier] =
    useState<ManagedSoldier | null>(null)

  const [creatingSoldier, setCreatingSoldier] = useState(false)

  const [formData, setFormData] =
    useState<SoldierFormData>(emptyFormData)

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Trạng thái nhập quân nhân từ Excel.
  const [selectedExcelFile, setSelectedExcelFile] = useState<File | null>(null)
  const [excelPreview, setExcelPreview] =
    useState<SoldierExcelImportPreviewResponse | null>(null)
  const [excelImportResult, setExcelImportResult] =
    useState<SoldierExcelImportResponse | null>(null)
  const [previewingExcel, setPreviewingExcel] = useState(false)
  const [confirmingExcel, setConfirmingExcel] = useState(false)
  const [excelError, setExcelError] = useState('')
  const excelFileInputRef = useRef<HTMLInputElement>(null)

  const unitOptions = useMemo(
    () => buildUnitOptions(units),
    [units],
  )
  // Tạo danh sách các cấp đơn vị dựa trên quan hệ cha - con thực tế.
  const unitLevels = useMemo(() => {
    const levels: {
      label: string
      units: SoldierManagementUnit[]
    }[] = []

    let parentUnitId: string | null = null

    for (let level = 0; level <= unitPathIds.length; level++) {
      const children = units
        .filter((unit) => unit.parentUnitId === parentUnitId)
        .sort((a, b) => a.unitName.localeCompare(b.unitName, 'vi'))

      if (children.length === 0) break

      levels.push({
        label:
          level === 0
            ? 'Đơn vị cấp cao nhất'
            : `Đơn vị trực thuộc cấp ${level}`,
        units: children,
      })

      const selectedId = unitPathIds[level]

      if (
        !selectedId ||
        !children.some((unit) => unit.unitId === selectedId)
      ) {
        break
      }

      parentUnitId = selectedId
    }

    return levels
  }, [units, unitPathIds])

  // Khi thay đổi một cấp, xóa lựa chọn ở tất cả cấp thấp hơn.
  const handleUnitLevelChange = (level: number, value: string) => {
    setUnitPathIds((current) => {
      const next = current.slice(0, level)

      if (value) {
        next.push(value)
      }

      return next
    })
  }
  // Tải cây đơn vị.
  useEffect(() => {
    let cancelled = false

    const loadUnits = async () => {
      try {
        const result = await soldierManagementService.getManagedUnits()

        if (!cancelled) {
          setUnits(result)
          setUnitError('')
        }
      } catch {
        if (!cancelled) {
          setUnitError('Không thể tải danh sách đơn vị.')
        }
      }
    }

    void loadUnits()

    return () => {
      cancelled = true
    }
  }, [])

  // Tải danh sách quân nhân.
  useEffect(() => {
    let cancelled = false

    const loadSoldiers = async () => {
      setLoading(true)
      setError('')

      try {
        const result = await soldierManagementService.getManagedSoldiers({
          ...appliedFilters,
          page,
          size: PAGE_SIZE,
        })

        if (!cancelled) {
          setSoldiers(result.content ?? [])
          setPageData(result)
        }
      } catch {
        if (!cancelled) {
          setError('Không thể tải danh sách quân nhân. Vui lòng thử lại.')
          setSoldiers([])
          setPageData(emptyPage)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadSoldiers()

    return () => {
      cancelled = true
    }
  }, [appliedFilters, page, refreshKey])

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setPage(0)
    setAppliedFilters({
      keyword: keyword.trim() || undefined,
      rankName: rankName.trim() || undefined,
      positionTitle: positionTitle.trim() || undefined,
      status: status || undefined,
      unitId: selectedUnitId || undefined,
    })
  }

  const handleReset = () => {
    setKeyword('')
    setRankName('')
    setPositionTitle('')
    setStatus('')
    setUnitPathIds([])
    setPage(0)
    setAppliedFilters({})
  }

  // Mở biểu mẫu thêm quân nhân.
  const handleOpenCreate = () => {
    setFormData(emptyFormData)
    setSaveError('')
    setSuccessMessage('')
    setCreatingSoldier(true)
  }

  const handleCloseCreate = () => {
    if (saving) return

    setCreatingSoldier(false)
    setFormData(emptyFormData)
    setSaveError('')
  }

  // Tạo quân nhân mới.
  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!formData.fullName.trim()) {
      setSaveError('Vui lòng nhập họ và tên quân nhân.')
      return
    }

    if (!formData.unitId) {
      setSaveError('Vui lòng chọn đơn vị.')
      return
    }

    const request: CreateSoldierRequest = {
      fullName: formData.fullName.trim(),
      rankName: formData.rankName.trim() || null,
      positionTitle: formData.positionTitle.trim() || null,
      unitId: formData.unitId,
    }

    setSaving(true)
    setSaveError('')

    try {
      await soldierManagementService.createSoldier(request)

      setCreatingSoldier(false)
      setFormData(emptyFormData)
      setSuccessMessage('Thêm quân nhân thành công.')

      setPage(0)
      setAppliedFilters({})
      setKeyword('')
      setRankName('')
      setPositionTitle('')
      setStatus('')
      setUnitPathIds([])
      setRefreshKey((current) => current + 1)
    } catch {
      setSaveError(
        'Không thể thêm quân nhân. Vui lòng kiểm tra thông tin, đơn vị và quyền truy cập. Quân nhân có thể đã tồn tại trong đơn vị này.',
      )
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (soldier: ManagedSoldier) => {
    setEditingSoldier(soldier)

    setFormData({
      fullName: soldier.fullName,
      rankName: soldier.rankName ?? '',
      positionTitle: soldier.positionTitle ?? '',
      unitId: soldier.unitId,
    })

    setSaveError('')
    setSuccessMessage('')
  }

  const handleCloseEdit = () => {
    if (saving) return

    setEditingSoldier(null)
    setSaveError('')
  }

  // Cập nhật quân nhân.
  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!editingSoldier) return

    if (!formData.fullName.trim()) {
      setSaveError('Vui lòng nhập họ và tên quân nhân.')
      return
    }

    if (!formData.unitId) {
      setSaveError('Vui lòng chọn đơn vị.')
      return
    }

    const request: UpdateSoldierRequest = {
      fullName: formData.fullName.trim(),
      rankName: formData.rankName.trim() || null,
      positionTitle: formData.positionTitle.trim() || null,
      unitId: formData.unitId,
    }

    setSaving(true)
    setSaveError('')

    try {
      await soldierManagementService.updateSoldier(
        editingSoldier.soldierId,
        request,
      )

      setEditingSoldier(null)
      setSuccessMessage('Cập nhật thông tin quân nhân thành công.')
      setRefreshKey((current) => current + 1)
    } catch {
      setSaveError(
        'Không thể cập nhật quân nhân. Vui lòng kiểm tra thông tin và quyền truy cập.',
      )
    } finally {
      setSaving(false)
    }
  }

  // Chọn file mới sẽ xóa kết quả xem trước của file cũ.
  const handleExcelFileChange = (file: File | null) => {
    setSelectedExcelFile(file)
    setExcelPreview(null)
    setExcelImportResult(null)
    setExcelError('')
  }

  // Gửi file lên backend để kiểm tra, chưa ghi dữ liệu.
  const handlePreviewExcel = async () => {
    if (!selectedExcelFile) {
      setExcelError('Vui lòng chọn file Excel trước khi xem trước.')
      return
    }

    const isExcelFile = /\.xlsx$/i.test(selectedExcelFile.name)
    if (!isExcelFile) {
      setExcelError('Chỉ hỗ trợ file Excel định dạng .xlsx.')
      return
    }

    setPreviewingExcel(true)
    setExcelError('')
    setExcelImportResult(null)

    try {
      const result =
        await soldierManagementService.previewImportExcel(selectedExcelFile)
      setExcelPreview(result)
    } catch {
      setExcelPreview(null)
      setExcelError(
        'Không thể xem trước file Excel. Vui lòng kiểm tra định dạng file, dữ liệu và quyền SOLDIER_IMPORT.',
      )
    } finally {
      setPreviewingExcel(false)
    }
  }

  // Chỉ xác nhận khi backend đã trả về preview và có ít nhất một dòng hợp lệ.
  const handleConfirmExcelImport = async () => {
    if (!selectedExcelFile || !excelPreview) return

    if (excelPreview.validCount <= 0) {
      setExcelError('Không có dòng dữ liệu hợp lệ để nhập.')
      return
    }

    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn nhập ${excelPreview.validCount} quân nhân hợp lệ vào hệ thống?`,
    )
    if (!confirmed) return

    setConfirmingExcel(true)
    setExcelError('')

    try {
      const result = await soldierManagementService.confirmImportExcel(
        selectedExcelFile,
        excelPreview.fileHash,
      )

      setExcelImportResult(result)
      setExcelPreview(null)
      setSelectedExcelFile(null)

      if (excelFileInputRef.current) {
        excelFileInputRef.current.value = ''
      }

      setRefreshKey((current) => current + 1)
      setSuccessMessage(
        `Đã hoàn tất nhập Excel: ${result.successCount} quân nhân thành công, ${result.failedCount} dòng thất bại.`,
      )
    } catch {
      setExcelError(
        'Không thể xác nhận nhập Excel. File có thể đã thay đổi, dữ liệu đã được nhập trước đó hoặc tài khoản không có quyền.',
      )
    } finally {
      setConfirmingExcel(false)
    }
  }

  const goToPage = (nextPage: number) => {
    if (nextPage < 0 || nextPage >= pageData.totalPages) return
    setPage(nextPage)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Quản lý quân nhân
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Tra cứu, quản lý và cập nhật thông tin quân nhân thuộc Trung đoàn 95.
          </p>
        </div>

        {canCreateSoldier && (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700"
          >
            + Thêm quân nhân
          </button>
        )}
      </div>

      {successMessage && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {successMessage}
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="ml-3 font-medium underline"
          >
            Đóng
          </button>
        </div>
      )}

      {canImportSoldiers && (
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div>
            <h2 className="font-semibold text-gray-900">
              Nhập danh sách quân nhân từ Excel
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Chọn file .xlsx để kiểm tra dữ liệu trước. Hệ thống chỉ ghi dữ liệu
              sau khi bạn xác nhận nhập.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[260px] flex-1">
              <label
                htmlFor="soldier-excel-file"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                File Excel (.xlsx)
              </label>
              <input
                ref={excelFileInputRef}
                id="soldier-excel-file"
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                disabled={previewingExcel || confirmingExcel}
                onChange={(event) =>
                  handleExcelFileChange(event.target.files?.[0] ?? null)
                }
                className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50"
              />
            </div>

            <button
              type="button"
              onClick={handlePreviewExcel}
              disabled={!selectedExcelFile || previewingExcel || confirmingExcel}
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {previewingExcel ? 'Đang kiểm tra...' : 'Xem trước dữ liệu'}
            </button>
          </div>

          {excelError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {excelError}
            </div>
          )}

          {excelPreview && (
            <div className="space-y-4 border-t border-gray-100 pt-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Tổng số dòng dữ liệu</p>
                  <p className="mt-1 text-xl font-semibold text-gray-900">
                    {excelPreview.totalRows}
                  </p>
                </div>
                <div className="rounded-lg bg-green-50 p-3">
                  <p className="text-xs text-green-700">Dòng hợp lệ</p>
                  <p className="mt-1 text-xl font-semibold text-green-800">
                    {excelPreview.validCount}
                  </p>
                </div>
                <div className="rounded-lg bg-red-50 p-3">
                  <p className="text-xs text-red-700">Dòng lỗi</p>
                  <p className="mt-1 text-xl font-semibold text-red-800">
                    {excelPreview.failedCount}
                  </p>
                </div>
              </div>


              {excelPreview.validRows.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-gray-800">
                    Danh sách quân nhân hợp lệ
                  </h3>

                  <div className="max-h-80 overflow-auto rounded-lg border border-gray-200">
                    <table className="w-full min-w-[900px] text-left text-sm">
                      <thead className="sticky top-0 bg-gray-50 text-xs text-gray-500">
                        <tr>
                          <th className="px-3 py-2">Dòng</th>
                          <th className="px-3 py-2">Họ và tên</th>
                          <th className="px-3 py-2">Cấp bậc</th>
                          <th className="px-3 py-2">Chức vụ</th>
                          <th className="px-3 py-2">Đơn vị</th>
                          <th className="px-3 py-2">Đường dẫn mã đơn vị</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-gray-100">
                        {excelPreview.validRows.map((row) => (
                          <tr
                            key={`${row.rowNumber}-${row.fullName}-${row.unitPath}`}
                          >
                            <td className="px-3 py-2 text-gray-500">
                              {row.rowNumber}
                            </td>

                            <td className="px-3 py-2 font-medium text-gray-900">
                              {row.fullName}
                            </td>

                            <td className="px-3 py-2">
                              {row.rankName || '—'}
                            </td>

                            <td className="px-3 py-2">
                              {row.positionTitle || '—'}
                            </td>

                            <td className="px-3 py-2">
                              {row.unitName}
                            </td>

                            <td className="px-3 py-2 text-gray-600">
                              {row.unitPath}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}


              {excelPreview.errors.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-red-700">
                    Các dòng dữ liệu cần kiểm tra
                  </h3>
                  <div className="max-h-64 overflow-auto rounded-lg border border-red-100">
                    <table className="w-full min-w-[560px] text-left text-sm">
                      <thead className="sticky top-0 bg-red-50 text-xs text-red-700">
                        <tr>
                          <th className="px-3 py-2">Dòng</th>
                          <th className="px-3 py-2">Họ và tên</th>
                          <th className="px-3 py-2">Nguyên nhân</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-red-50">
                        {excelPreview.errors.map((row, index) => (
                          <tr key={`${row.rowNumber}-${index}`}>
                            <td className="px-3 py-2">{row.rowNumber}</td>
                            <td className="px-3 py-2">{row.fullName || '—'}</td>
                            <td className="px-3 py-2 text-red-700">
                              {row.reason}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                <p className="text-xs text-gray-500">
                  Chỉ các dòng hợp lệ mới được gửi để nhập. Các dòng lỗi sẽ
                  không được ghi vào hệ thống.
                </p>
                <button
                  type="button"
                  onClick={handleConfirmExcelImport}
                  disabled={
                    excelPreview.validCount <= 0 ||
                    confirmingExcel ||
                    previewingExcel
                  }
                  className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {confirmingExcel
                    ? 'Đang nhập dữ liệu...'
                    : `Xác nhận nhập ${excelPreview.validCount} quân nhân`}
                </button>
              </div>
            </div>
          )}

          {excelImportResult && (
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm">
              <p className="font-medium text-gray-900">
                Kết quả nhập: {excelImportResult.successCount} thành công /
                {excelImportResult.totalRows} dòng;{' '}
                {excelImportResult.failedCount} thất bại.
              </p>
              {excelImportResult.errors.length > 0 && (
                <ul className="mt-2 list-inside list-disc space-y-1 text-red-700">
                  {excelImportResult.errors.map((item, index) => (
                    <li key={`${item.rowNumber}-${index}`}>
                      Dòng {item.rowNumber}: {item.fullName || 'Không rõ tên'} —{' '}
                      {item.reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}

      <form
        onSubmit={handleSearch}
        className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Họ và tên
            </label>
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Nhập tên quân nhân..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Cấp bậc
            </label>
            <input
              value={rankName}
              onChange={(event) => setRankName(event.target.value)}
              placeholder="Ví dụ: Thiếu úy..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Chức vụ
            </label>
            <input
              value={positionTitle}
              onChange={(event) => setPositionTitle(event.target.value)}
              placeholder="Nhập chức vụ..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
          </div>


          <div className="space-y-3">
            <div>
              <h3 className="mb-2 text-sm font-medium text-gray-700">
                Lọc theo đơn vị
              </h3>

              <div className="flex flex-wrap items-end gap-3">
                {unitLevels.map((level, index) => (
                  <div
                    key={index}
                    className="min-w-[220px] flex-1"
                  >
                    <select
                      value={unitPathIds[index] ?? ''}
                      onChange={(event) =>
                        handleUnitLevelChange(index, event.target.value)
                      }
                      aria-label={`Cấp đơn vị ${index + 1}`}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="">
                        {index === 0 ? 'Tất cả đơn vị' : 'Tất cả'}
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
            </div>

            {unitPathIds.length > 0 && (
              <div className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2">
                <p className="text-xs font-medium text-blue-700">
                  Đường dẫn đơn vị đang chọn
                </p>

                <p className="mt-1 text-sm text-blue-900">
                  {unitPathIds
                    .map((id) => units.find((unit) => unit.unitId === id))
                    .filter(
                      (unit): unit is SoldierManagementUnit => Boolean(unit),
                    )
                    .map((unit) => unit.unitName)
                    .join(' / ')}
                </p>
              </div>
            )}

            {unitError && (
              <p className="mt-1 text-xs text-red-600">{unitError}</p>
            )}
          </div>


          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Trạng thái
            </label>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang phục vụ</option>
              <option value="INACTIVE">Không hoạt động</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Xóa bộ lọc
          </button>

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Tìm kiếm
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-4 py-3">
          <h2 className="font-semibold text-gray-900">
            Danh sách quân nhân
          </h2>

          <span className="text-sm text-gray-500">
            Tổng số: {pageData.totalElements} quân nhân
          </span>
        </div>

        {error && (
          <div className="m-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">STT</th>
                <th className="px-4 py-3">Họ và tên</th>
                <th className="px-4 py-3">Cấp bậc</th>
                <th className="px-4 py-3">Chức vụ</th>
                <th className="px-4 py-3">Đơn vị</th>
                <th className="px-4 py-3">Mã quân nhân</th>
                {canUpdateSoldier && (
                  <th className="px-4 py-3 text-center">Thao tác</th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={canUpdateSoldier ? 7 : 6}
                    className="px-4 py-10 text-center text-gray-500"
                  >
                    Đang tải danh sách quân nhân...
                  </td>
                </tr>
              ) : soldiers.length === 0 ? (
                <tr>
                  <td
                    colSpan={canUpdateSoldier ? 7 : 6}
                    className="px-4 py-10 text-center text-gray-500"
                  >
                    Không tìm thấy quân nhân phù hợp.
                  </td>
                </tr>
              ) : (
                soldiers.map((soldier, index) => (
                  <tr key={soldier.soldierId} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-500">
                      {page * PAGE_SIZE + index + 1}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {soldier.fullName}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {soldier.rankName || '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {soldier.positionTitle || '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {soldier.unitPath || soldier.unitName || '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {soldier.serviceNumber || '—'}
                    </td>

                    {canUpdateSoldier && (
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleEdit(soldier)}
                          className="rounded-lg border border-blue-200 px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-50"
                        >
                          Chỉnh sửa
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-4 py-3">
          <span className="text-sm text-gray-500">
            Trang {pageData.totalPages === 0 ? 0 : page + 1}
            {' / '}
            {pageData.totalPages}
          </span>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={page === 0 || loading}
              onClick={() => goToPage(page - 1)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
            >
              Trước
            </button>

            <button
              type="button"
              disabled={page + 1 >= pageData.totalPages || loading}
              onClick={() => goToPage(page + 1)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
            >
              Tiếp
            </button>
          </div>
        </div>
      </div>

      {/* Biểu mẫu thêm quân nhân */}
      {creatingSoldier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="w-full max-w-xl rounded-xl bg-white shadow-xl">
            <div className="border-b border-gray-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Thêm quân nhân mới
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Nhập thông tin quân nhân và lựa chọn đơn vị công tác.
              </p>
            </div>

            <form onSubmit={handleCreate}>
              <div className="space-y-4 px-6 py-5">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Họ và tên <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    maxLength={150}
                    autoFocus
                    value={formData.fullName}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        fullName: event.target.value,
                      }))
                    }
                    placeholder="Nhập họ và tên quân nhân..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Cấp bậc
                  </label>
                  <input
                    maxLength={100}
                    value={formData.rankName}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        rankName: event.target.value,
                      }))
                    }
                    placeholder="Ví dụ: Thiếu úy, Trung sĩ..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Chức vụ
                  </label>
                  <input
                    maxLength={150}
                    value={formData.positionTitle}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        positionTitle: event.target.value,
                      }))
                    }
                    placeholder="Nhập chức vụ..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Đơn vị <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={formData.unitId}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        unitId: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">Chọn đơn vị</option>
                    {unitOptions.map((unit) => (
                      <option key={unit.unitId} value={unit.unitId}>
                        {unit.label}
                      </option>
                    ))}
                  </select>
                  {unitError && (
                    <p className="mt-1 text-xs text-red-600">{unitError}</p>
                  )}
                </div>

                {saveError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {saveError}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-gray-200 px-6 py-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleCloseCreate}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  disabled={saving || units.length === 0}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? 'Đang lưu...' : 'Thêm quân nhân'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Biểu mẫu chỉnh sửa quân nhân */}
      {editingSoldier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="w-full max-w-xl rounded-xl bg-white shadow-xl">
            <div className="border-b border-gray-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Chỉnh sửa thông tin quân nhân
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Cập nhật thông tin và đơn vị công tác.
              </p>
            </div>

            <form onSubmit={handleSave}>
              <div className="space-y-4 px-6 py-5">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Họ và tên <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    maxLength={150}
                    value={formData.fullName}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        fullName: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Cấp bậc
                  </label>
                  <input
                    maxLength={100}
                    value={formData.rankName}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        rankName: event.target.value,
                      }))
                    }
                    placeholder="Nhập cấp bậc..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Chức vụ
                  </label>
                  <input
                    maxLength={150}
                    value={formData.positionTitle}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        positionTitle: event.target.value,
                      }))
                    }
                    placeholder="Nhập chức vụ..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Đơn vị <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={formData.unitId}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        unitId: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">Chọn đơn vị</option>
                    {unitOptions.map((unit) => (
                      <option key={unit.unitId} value={unit.unitId}>
                        {unit.label}
                      </option>
                    ))}
                  </select>
                  {unitError && (
                    <p className="mt-1 text-xs text-red-600">{unitError}</p>
                  )}
                </div>

                {saveError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {saveError}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-gray-200 px-6 py-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleCloseEdit}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
