import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'

import { useAuth } from '../../auth/context/AuthContext'
import {
  SoldierExcelImportSection,
  SoldierFilterForm,
  SoldierFormModal,
  SoldierListSection,
} from '../components'
import soldierManagementService from '../services/soldierManagementService'
import {
  buildUnitLevels,
  buildUnitOptions,
  EMPTY_SOLDIER_FORM,
  type SoldierFormData,
} from '../utils/soldierUnitHelpers'

import type {
  CreateSoldierRequest,
  ManagedSoldier,
  ManagedSoldierPage,
  SoldierExcelImportPreviewResponse,
  SoldierExcelImportResponse,
  SoldierManagementQuery,
  SoldierManagementUnit,
  UpdateSoldierRequest,
} from '../types/soldier.types'

const PAGE_SIZE = 20

const emptyPage: ManagedSoldierPage = {
  content: [],
  totalElements: 0,
  totalPages: 0,
  number: 0,
  size: PAGE_SIZE,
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
    useState<SoldierFormData>(EMPTY_SOLDIER_FORM)

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [selectedExcelFile, setSelectedExcelFile] = useState<File | null>(null)
  const [excelPreview, setExcelPreview] =
    useState<SoldierExcelImportPreviewResponse | null>(null)
  const [excelImportResult, setExcelImportResult] =
    useState<SoldierExcelImportResponse | null>(null)
  const [previewingExcel, setPreviewingExcel] = useState(false)
  const [confirmingExcel, setConfirmingExcel] = useState(false)
  const [excelError, setExcelError] = useState('')
  const excelFileInputRef = useRef<HTMLInputElement>(null)

  const unitOptions = useMemo(() => buildUnitOptions(units), [units])
  const unitLevels = useMemo(
    () => buildUnitLevels(units, unitPathIds),
    [units, unitPathIds],
  )

  const handleUnitLevelChange = (level: number, value: string) => {
    setUnitPathIds((current) => {
      const next = current.slice(0, level)
      if (value) next.push(value)
      return next
    })
  }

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

  const handleOpenCreate = () => {
    setFormData(EMPTY_SOLDIER_FORM)
    setSaveError('')
    setSuccessMessage('')
    setCreatingSoldier(true)
  }

  const handleCloseModal = () => {
    if (saving) return

    setCreatingSoldier(false)
    setEditingSoldier(null)
    setFormData(EMPTY_SOLDIER_FORM)
    setSaveError('')
  }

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
      setFormData(EMPTY_SOLDIER_FORM)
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

  const handleExcelFileChange = (file: File | null) => {
    setSelectedExcelFile(file)
    setExcelPreview(null)
    setExcelImportResult(null)
    setExcelError('')
  }

  const handlePreviewExcel = async () => {
    if (!selectedExcelFile) {
      setExcelError('Vui lòng chọn file Excel trước khi xem trước.')
      return
    }

    if (!/\.xlsx$/i.test(selectedExcelFile.name)) {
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

  const isModalOpen = creatingSoldier || Boolean(editingSoldier)

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">
            Quản lý quân nhân
          </h1>
          <p className="mt-1 text-xs text-gray-500 sm:text-sm">
            Tra cứu, quản lý và cập nhật thông tin quân nhân thuộc Trung đoàn 95.
          </p>
        </div>

        {canCreateSoldier && (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex min-h-[40px] w-full shrink-0 items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 sm:w-auto"
          >
            + Thêm quân nhân
          </button>
        )}
      </div>

      {successMessage && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-green-200 bg-green-50 px-3.5 py-3 text-xs text-green-700 sm:px-4 sm:text-sm">
          <span className="break-words">{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="shrink-0 font-medium underline"
          >
            Đóng
          </button>
        </div>
      )}

      {canImportSoldiers && (
        <SoldierExcelImportSection
          fileInputRef={excelFileInputRef}
          selectedExcelFile={selectedExcelFile}
          excelPreview={excelPreview}
          excelImportResult={excelImportResult}
          previewingExcel={previewingExcel}
          confirmingExcel={confirmingExcel}
          excelError={excelError}
          onFileChange={handleExcelFileChange}
          onPreview={() => void handlePreviewExcel()}
          onConfirmImport={() => void handleConfirmExcelImport()}
        />
      )}

      <SoldierFilterForm
        keyword={keyword}
        rankName={rankName}
        positionTitle={positionTitle}
        status={status}
        units={units}
        unitPathIds={unitPathIds}
        unitLevels={unitLevels}
        unitError={unitError}
        onChangeKeyword={setKeyword}
        onChangeRankName={setRankName}
        onChangePositionTitle={setPositionTitle}
        onChangeStatus={setStatus}
        onUnitLevelChange={handleUnitLevelChange}
        onSearch={handleSearch}
        onReset={handleReset}
      />

      <SoldierListSection
        soldiers={soldiers}
        pageData={pageData}
        page={page}
        loading={loading}
        error={error}
        canUpdateSoldier={canUpdateSoldier}
        onEdit={handleEdit}
        onGoToPage={goToPage}
      />

      <SoldierFormModal
        open={isModalOpen}
        mode={creatingSoldier ? 'create' : 'edit'}
        formData={formData}
        unitOptions={unitOptions}
        saving={saving}
        saveError={saveError}
        onChangeField={(field, value) =>
          setFormData((current) => ({ ...current, [field]: value }))
        }
        onClose={handleCloseModal}
        onSubmit={creatingSoldier ? handleCreate : handleSave}
      />
    </div>
  )
}