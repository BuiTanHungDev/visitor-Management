import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react'
import {
  Building2,
  ChevronDown,
  ChevronRight,
  CirclePlus,
  Edit3,
  Network,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react'
import { createPortal } from 'react-dom'
import { useAuth } from '../../auth/context/AuthContext'
import organizationManagementService from '../services/organizationManagementService'

import type {
  OrganizationUnitManagementTreeNode,
  OrganizationUnitRequest,
  OrganizationUnitType,
} from '../types/organization.types'

type FormMode = 'create' | 'edit'

interface UnitFormState {
  parentUnitId: string
  unitCode: string
  unitName: string
  unitType: OrganizationUnitType
  description: string
}

const TYPE_LABELS: Record<OrganizationUnitType, string> = {
  REGIMENT: 'Trung đoàn',
  BATTALION: 'Tiểu đoàn',
  COMPANY: 'Đại đội',
  PLATOON: 'Trung đội',
  SQUAD: 'Tiểu đội',
  GUN_CREW: 'Khẩu đội',
  UNIT: 'Đơn vị cũ',
}

const EMPTY_FORM: UnitFormState = {
  parentUnitId: '',
  unitCode: '',
  unitName: '',
  unitType: 'REGIMENT',
  description: '',
}

function flattenTree(
  nodes: OrganizationUnitManagementTreeNode[],
  level = 0,
): Array<{ unit: OrganizationUnitManagementTreeNode; level: number }> {
  return nodes.flatMap((unit) => [
    { unit, level },
    ...flattenTree(unit.children ?? [], level + 1),
  ])
}

function getAllowedTypes(
  parentType: string | null,
): OrganizationUnitType[] {
  if (!parentType) return ['REGIMENT']

  switch (parentType) {
    case 'REGIMENT':
      return ['BATTALION', 'COMPANY']

    case 'BATTALION':
      return ['COMPANY', 'PLATOON']

    case 'COMPANY':
      return ['PLATOON', 'SQUAD']

    case 'PLATOON':
      return ['SQUAD', 'GUN_CREW']

    default:
      return []
  }
}

function getErrorMessage(error: unknown): string {
  const err = error as {
    response?: { data?: { message?: string; error?: string } }
    message?: string
  }

  return (
    err.response?.data?.message ||
    err.response?.data?.error ||
    err.message ||
    'Đã xảy ra lỗi. Vui lòng thử lại.'
  )
}

interface UnitTreeItemProps {
  unit: OrganizationUnitManagementTreeNode
  level: number
  canCreate: boolean
  canUpdate: boolean
  onCreateChild: (unit: OrganizationUnitManagementTreeNode) => void
  onEdit: (unit: OrganizationUnitManagementTreeNode) => void
  onActivate: (unit: OrganizationUnitManagementTreeNode) => void
  onDeactivate: (unit: OrganizationUnitManagementTreeNode) => void
  onDelete: (unit: OrganizationUnitManagementTreeNode) => void
  deletingId: string | null
}

function UnitTreeItem({
  unit,
  level,
  canCreate,
  canUpdate,
  deletingId,
  onCreateChild,
  onEdit,
  onActivate,
  onDeactivate,
  onDelete,
}: UnitTreeItemProps) {
  const [expanded, setExpanded] = useState(true)
  const hasChildren = unit.children.length > 0
  const isActive = unit.status === 'ACTIVE'

  const indentStyle = {
    marginLeft: `calc(var(--unit-indent, 12px) * ${Math.min(level, 6)})`,
  } as CSSProperties

  return (
    <div className="min-w-0">
      <div
        className={[
          'group flex flex-col gap-2.5 rounded-lg border px-2.5 py-2.5 transition sm:flex-row sm:items-center sm:gap-3 sm:px-3 sm:py-3',
          isActive
            ? 'border-slate-200 bg-white hover:border-blue-200'
            : 'border-slate-200 bg-slate-50 opacity-75',
        ].join(' ')}
        style={indentStyle}
      >
        <div className="flex min-w-0 flex-1 items-start gap-2 sm:items-center">
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-slate-100 sm:h-7 sm:w-7"
            aria-label={
              hasChildren ? 'Mở hoặc thu gọn' : 'Đơn vị không có cấp dưới'
            }
            disabled={!hasChildren}
          >
            {hasChildren ? (
              expanded ? (
                <ChevronDown size={17} />
              ) : (
                <ChevronRight size={17} />
              )
            ) : (
              <Building2 size={16} />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="break-words text-sm font-semibold text-slate-800 sm:text-base">
                {unit.unitName}
              </span>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {unit.unitCode}
              </span>
              <span className="text-xs text-slate-500">
                {TYPE_LABELS[unit.unitType]}
              </span>
              <span
                className={[
                  'rounded-full px-2 py-0.5 text-[11px] font-semibold sm:text-xs',
                  isActive
                    ? 'bg-green-50 text-green-700'
                    : 'bg-slate-200 text-slate-600',
                ].join(' ')}
              >
                {isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}
              </span>
            </div>

            {unit.description && (
              <p className="mt-1 break-words text-xs text-slate-500">
                {unit.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-1 border-t border-slate-100 pt-2 sm:border-t-0 sm:pt-0">
          {canCreate &&
            isActive &&
            unit.unitType !== 'SQUAD' &&
            unit.unitType !== 'GUN_CREW' &&
            unit.unitType !== 'UNIT' && (
              <button
                type="button"
                onClick={() => onCreateChild(unit)}
                title="Thêm đơn vị cấp dưới"
                aria-label="Thêm đơn vị cấp dưới"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50"
              >
                <CirclePlus size={17} />
              </button>
            )}

          {canUpdate && (
            <>
              <button
                type="button"
                onClick={() => onEdit(unit)}
                title="Chỉnh sửa"
                aria-label="Chỉnh sửa"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
              >
                <Edit3 size={16} />
              </button>

              {isActive ? (
                <button
                  type="button"
                  onClick={() => onDeactivate(unit)}
                  title="Ngừng hoạt động"
                  aria-label="Ngừng hoạt động"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                >
                  <X size={17} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onActivate(unit)}
                  title="Kích hoạt lại"
                  aria-label="Kích hoạt lại"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-green-600 hover:bg-green-50"
                >
                  <RotateCcw size={17} />
                </button>

              )}
              <button
                type="button"
                onClick={() => onDelete(unit)}
                disabled={deletingId === unit.unitId}
                title="Xóa vĩnh viễn"
                aria-label="Xóa vĩnh viễn"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {deletingId === unit.unitId ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <Trash2 size={16} />
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {hasChildren && expanded && (
        <div className="mt-2 space-y-2">
          {unit.children.map((child) => (
            <UnitTreeItem
              key={child.unitId}
              unit={child}
              level={level + 1}
              canCreate={canCreate}
              canUpdate={canUpdate}
              onCreateChild={onCreateChild}
              onEdit={onEdit}
              onActivate={onActivate}
              onDeactivate={onDeactivate}
              onDelete={onDelete}
              deletingId={deletingId}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function OrganizationManagementPage() {
  const { user } = useAuth()

  const canCreate = Boolean(
    user?.permissions?.includes('ORGANIZATION_CREATE'),
  )
  const canUpdate = Boolean(
    user?.permissions?.includes('ORGANIZATION_UPDATE'),
  )

  const [units, setUnits] = useState<OrganizationUnitManagementTreeNode[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [formMode, setFormMode] = useState<FormMode | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  useEffect(() => {
    if (!formMode) return

    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [formMode])
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [form, setForm] = useState<UnitFormState>(EMPTY_FORM)

  const flatUnits = useMemo(() => flattenTree(units), [units])

  const selectedParent = flatUnits.find(
    (item) => item.unit.unitId === form.parentUnitId,
  )?.unit

  const allowedTypes = getAllowedTypes(
    selectedParent?.unitType ?? null,
  )

  const loadTree = async () => {
    setLoading(true)
    setError('')

    try {
      const data = await organizationManagementService.getManagementTree()
      setUnits(data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadTree()
  }, [])

  const closeForm = () => {
    setFormMode(null)
    setEditingId(null)
    setForm(EMPTY_FORM)
  }

  const openCreateForm = (
    parent?: OrganizationUnitManagementTreeNode,
  ) => {
    setError('')
    setSuccess('')
    setEditingId(null)
    setFormMode('create')

    setForm({
      ...EMPTY_FORM,
      parentUnitId: parent?.unitId ?? '',
      unitType: parent
        ? getAllowedTypes(parent.unitType)[0] ?? 'REGIMENT'
        : 'REGIMENT',
    })
  }

  const openEditForm = (unit: OrganizationUnitManagementTreeNode) => {
    setError('')
    setSuccess('')
    setEditingId(unit.unitId)
    setFormMode('edit')

    setForm({
      parentUnitId: unit.parentUnitId ?? '',
      unitCode: unit.unitCode,
      unitName: unit.unitName,
      unitType: unit.unitType,
      description: unit.description ?? '',
    })
  }

  const handleParentChange = (parentUnitId: string) => {
    const parent = flatUnits.find(
      (item) => item.unit.unitId === parentUnitId,
    )?.unit

    const nextAllowedTypes = getAllowedTypes(parent?.unitType ?? null)

    setForm((current) => ({
      ...current,
      parentUnitId,
      unitType: nextAllowedTypes.includes(current.unitType)
        ? current.unitType
        : nextAllowedTypes[0] ?? 'REGIMENT',
    }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (!form.unitCode.trim() || !form.unitName.trim()) {
      setError('Vui lòng nhập đầy đủ mã và tên đơn vị.')
      return
    }

    const request: OrganizationUnitRequest = {
      parentUnitId: form.parentUnitId || null,
      unitCode: form.unitCode.trim(),
      unitName: form.unitName.trim(),
      unitType: form.unitType,
      description: form.description.trim() || null,
    }

    setSaving(true)

    try {
      if (formMode === 'create') {
        await organizationManagementService.create(request)
        setSuccess('Tạo đơn vị thành công.')
      } else if (editingId) {
        await organizationManagementService.update(editingId, request)
        setSuccess('Cập nhật đơn vị thành công.')
      }

      closeForm()
      await loadTree()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const handleActivate = async (
    unit: OrganizationUnitManagementTreeNode,
  ) => {
    if (!window.confirm(`Bạn có chắc muốn kích hoạt "${unit.unitName}"?`)) {
      return
    }

    setError('')
    setSuccess('')

    try {
      await organizationManagementService.activate(unit.unitId)
      setSuccess(`Đã kích hoạt ${unit.unitName}.`)
      await loadTree()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const handleDeactivate = async (
    unit: OrganizationUnitManagementTreeNode,
  ) => {
    if (
      !window.confirm(
        `Bạn có chắc muốn ngừng hoạt động "${unit.unitName}"?`,
      )
    ) {
      return
    }

    setError('')
    setSuccess('')

    try {
      await organizationManagementService.deactivate(unit.unitId)
      setSuccess(`Đã ngừng hoạt động ${unit.unitName}.`)
      await loadTree()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }
  const handleDelete = async (
    unit: OrganizationUnitManagementTreeNode,
  ) => {
    const confirmed = window.confirm(
      `CẢNH BÁO: Bạn đang thực hiện XÓA VĨNH VIỄN đơn vị.\n\n` +
      `Tên đơn vị: ${unit.unitName}\n` +
      `Mã đơn vị: ${unit.unitCode}\n\n` +
      `Dữ liệu sẽ không thể khôi phục bằng chức năng kích hoạt lại.\n\n` +
      `Bạn có chắc chắn muốn tiếp tục?`,
    )

    if (!confirmed) {
      return
    }

    setError('')
    setSuccess('')
    setDeletingId(unit.unitId)

    try {
      await organizationManagementService.delete(unit.unitId)

      setSuccess(`Đã xóa vĩnh viễn đơn vị ${unit.unitName}.`)

      await loadTree()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setDeletingId(null)
    }
  }
  const activeCount = flatUnits.filter(
    (item) => item.unit.status === 'ACTIVE',
  ).length

  const inactiveCount = flatUnits.length - activeCount

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 overflow-x-hidden px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start sm:gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Network className="shrink-0 text-blue-700" size={24} />
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Quản lý đơn vị
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Quản lý danh mục và cơ cấu tổ chức theo cấp đơn vị.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:shrink-0">
          <button
            type="button"
            onClick={() => void loadTree()}
            disabled={loading}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:w-auto sm:px-3"
          >
            <RefreshCw
              size={16}
              className={loading ? 'animate-spin' : ''}
            />
            <span>Làm mới</span>
          </button>

          {canCreate && (
            <button
              type="button"
              onClick={() => openCreateForm()}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 sm:w-auto"
            >
              <CirclePlus size={17} />
              <span>Thêm đơn vị gốc</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-3.5 sm:col-span-1 sm:p-4">
          <p className="text-xs text-slate-500 sm:text-sm">Tổng số đơn vị</p>
          <p className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
            {flatUnits.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
          <p className="text-xs text-slate-500 sm:text-sm">Đang hoạt động</p>
          <p className="mt-1 text-xl font-bold text-green-700 sm:text-2xl">
            {activeCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
          <p className="text-xs text-slate-500 sm:text-sm">Ngừng hoạt động</p>
          <p className="mt-1 text-xl font-bold text-slate-600 sm:text-2xl">
            {inactiveCount}
          </p>
        </div>
      </div>

      {error && (
        <div className="break-words rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-700 sm:px-4 sm:text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="break-words rounded-lg border border-green-200 bg-green-50 px-3.5 py-3 text-xs text-green-700 sm:px-4 sm:text-sm">
          {success}
        </div>
      )}



      {formMode &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[2px] sm:p-5"
            onClick={closeForm}
          >
            <form
              onSubmit={handleSubmit}
              onClick={(event) => event.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="organization-form-title"
              className="w-full max-w-5xl space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-6"
              style={{ maxHeight: 'calc(100dvh - 2rem)' }}
            >
              {/* Tiêu đề */}
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="organization-form-title"
                  className="text-base font-semibold text-slate-900 sm:text-lg"
                >
                  {formMode === 'create'
                    ? 'Thêm đơn vị mới'
                    : 'Chỉnh sửa đơn vị'}
                </h2>

                <button
                  type="button"
                  onClick={closeForm}
                  aria-label="Đóng biểu mẫu"
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Nội dung biểu mẫu */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="min-w-0">
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Đơn vị cấp trên
                  </label>
                  <select
                    value={form.parentUnitId}
                    onChange={(event) => handleParentChange(event.target.value)}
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
                      setForm((current) => ({
                        ...current,
                        unitType: event.target.value as OrganizationUnitType,
                      }))
                    }
                    className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    {formMode === 'edit' && form.unitType === 'UNIT' && (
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
                      setForm((current) => ({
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
                      setForm((current) => ({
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
                      setForm((current) => ({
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

              {/* Nút thao tác */}
              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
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
        )}



      <section className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 sm:mb-4">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
              Cơ cấu tổ chức
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:mt-1">
              Chọn từng đơn vị để mở rộng hoặc thu gọn các cấp trực thuộc.
            </p>
          </div>
          <span className="shrink-0 text-xs text-slate-500">
            {flatUnits.length} đơn vị
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-500 sm:text-sm">
            Đang tải danh sách đơn vị...
          </div>
        ) : units.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 sm:text-sm">
            Chưa có dữ liệu đơn vị.
          </div>
        ) : (
          <div className="space-y-2 [--unit-indent:10px] sm:[--unit-indent:22px]">
            {units.map((unit) => (
              <UnitTreeItem
                key={unit.unitId}
                unit={unit}
                level={0}
                canCreate={canCreate}
                canUpdate={canUpdate}
                onCreateChild={openCreateForm}
                onEdit={openEditForm}
                onActivate={(item) => void handleActivate(item)}
                onDeactivate={(item) => void handleDeactivate(item)}
                onDelete={(item) => void handleDelete(item)}
                deletingId={deletingId}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default OrganizationManagementPage