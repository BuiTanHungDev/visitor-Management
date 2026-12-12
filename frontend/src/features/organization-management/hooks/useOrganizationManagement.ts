import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { type FormMode } from '../components/UnitFormModal'
import {
  EMPTY_FORM,
  flattenTree,
  getAllowedTypes,
  getErrorMessage,
  type UnitFormState,
} from '../constants/organization.constants'
import organizationManagementService from '../services/organizationManagementService'
import type {
  OrganizationUnitManagementTreeNode,
  OrganizationUnitRequest,
} from '../types/organization.types'

export function useOrganizationManagement() {
  const [units, setUnits] = useState<OrganizationUnitManagementTreeNode[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [formMode, setFormMode] = useState<FormMode | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [form, setForm] = useState<UnitFormState>(EMPTY_FORM)

  const flatUnits = useMemo(() => flattenTree(units), [units])

  const selectedParent = flatUnits.find(
    (item) => item.unit.unitId === form.parentUnitId,
  )?.unit

  const allowedTypes = getAllowedTypes(selectedParent?.unitType ?? null)

  const activeCount = flatUnits.filter(
    (item) => item.unit.status === 'ACTIVE',
  ).length
  const inactiveCount = flatUnits.length - activeCount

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

  const openCreateForm = (parent?: OrganizationUnitManagementTreeNode) => {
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

  const handleActivate = async (unit: OrganizationUnitManagementTreeNode) => {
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
      !window.confirm(`Bạn có chắc muốn ngừng hoạt động "${unit.unitName}"?`)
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

  const handleDelete = async (unit: OrganizationUnitManagementTreeNode) => {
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

  return {
    units,
    flatUnits,
    loading,
    saving,
    error,
    success,
    formMode,
    editingId,
    deletingId,
    form,
    allowedTypes,
    activeCount,
    inactiveCount,
    setForm,
    loadTree,
    closeForm,
    openCreateForm,
    openEditForm,
    handleParentChange,
    handleSubmit,
    handleActivate,
    handleDeactivate,
    handleDelete,
  }
}