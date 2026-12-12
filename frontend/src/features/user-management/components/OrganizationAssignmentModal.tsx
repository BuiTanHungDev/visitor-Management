
import { useEffect, useMemo, useState } from 'react'
import { Building2, RefreshCw, X, Plus, RotateCcw } from 'lucide-react'

import organizationManagementService from '../../organization-management/services/organizationManagementService'
import userManagementService from '../services/userManagementService'
import { getErrorMessage } from '../utils/userManagementFormatters'

import type { UserResponse, OrganizationAssignmentResponse } from '../types/user-management.types'
import type { OrganizationUnitManagementTreeNode } from '../../organization-management/types/organization.types'


interface OrganizationAssignmentModalProps {
    user: UserResponse
    onClose: () => void
    onUpdated: () => void
}

interface FlatUnit {
    unit: OrganizationUnitManagementTreeNode
    level: number
}

const TYPE_LABELS: Record<string, string> = {
    REGIMENT: 'Trung đoàn',
    BATTALION: 'Tiểu đoàn',
    COMPANY: 'Đại đội',
    PLATOON: 'Trung đội',
    SQUAD: 'Tiểu đội',
    GUN_CREW: 'Khẩu đội',
    UNIT: 'Đơn vị',
}

function flattenActiveUnits(
    nodes: OrganizationUnitManagementTreeNode[],
    level = 0,
): FlatUnit[] {
    return nodes.flatMap((unit) => {
        const current = unit.status === 'ACTIVE'
            ? [{ unit, level }]
            : []

        // Vẫn duyệt các cấp con để không bỏ sót đơn vị ACTIVE
        // nằm bên dưới một đơn vị INACTIVE.
        return [
            ...current,
            ...flattenActiveUnits(unit.children ?? [], level + 1),
        ]
    })
}

function OrganizationAssignmentModal({
    user,
    onClose,
    onUpdated,
}: OrganizationAssignmentModalProps) {
    const [units, setUnits] = useState<FlatUnit[]>([])
    const [assignments, setAssignments] = useState<
        OrganizationAssignmentResponse[]
    >(user.organizationAssignments ?? [])

    const [selectedUnitId, setSelectedUnitId] = useState('')
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [processingId, setProcessingId] = useState<string | null>(null)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const assignedUnitIds = useMemo(
        () => new Set(assignments.map((item) => item.organizationUnitId)),
        [assignments],
    )

    const availableUnits = useMemo(
        () => units.filter(({ unit }) => !assignedUnitIds.has(unit.unitId)),
        [units, assignedUnitIds],
    )

    useEffect(() => {
        let active = true

        const loadUnits = async () => {
            setLoading(true)
            setError('')

            try {
                const tree =
                    await organizationManagementService.getManagementTree()

                if (active) {
                    setUnits(flattenActiveUnits(tree))
                }
            } catch (requestError) {
                if (active) {
                    setError(getErrorMessage(requestError))
                }
            } finally {
                if (active) {
                    setLoading(false)
                }
            }
        }

        void loadUnits()

        return () => {
            active = false
        }
    }, [])

    const handleAssign = async () => {
        if (!selectedUnitId) {
            setError('Vui lòng chọn đơn vị cần phân công.')
            return
        }

        if (assignedUnitIds.has(selectedUnitId)) {
            setError('Tài khoản đã được phân công đơn vị này.')
            return
        }

        setSaving(true)
        setError('')
        setSuccess('')

        try {
            const result = await userManagementService.assignOrganizationUnit({
                userId: user.id,
                organizationUnitId: selectedUnitId,
            })

            setAssignments((current) => {
                const exists = current.some(
                    (item) => item.id === result.id,
                )

                return exists ? current : [...current, result]
            })

            setSelectedUnitId('')
            setSuccess('Phân công đơn vị thành công.')
            onUpdated()
        } catch (requestError) {
            setError(getErrorMessage(requestError))
        } finally {
            setSaving(false)
        }
    }

    const handleDeactivate = async (
        assignment: OrganizationAssignmentResponse,
    ) => {
        const confirmed = window.confirm(
            `Bạn có chắc muốn thu hồi phân công tại "${assignment.organizationUnitName}"?`,
        )

        if (!confirmed) return

        setProcessingId(assignment.id)
        setError('')
        setSuccess('')

        try {
            await userManagementService.deactivateOrganizationAssignment(
                assignment.id,
            )

            setAssignments((current) =>
                current.filter((item) => item.id !== assignment.id),
            )

            setSuccess(
                `Đã thu hồi phân công tại ${assignment.organizationUnitName}.`,
            )

            onUpdated()
        } catch (requestError) {
            setError(getErrorMessage(requestError))
        } finally {
            setProcessingId(null)
        }
    }

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[2px] sm:p-5"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose()
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="organization-assignment-title"
                className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
                    <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                            <Building2 size={20} />
                        </div>

                        <div className="min-w-0">
                            <h2
                                id="organization-assignment-title"
                                className="text-base font-bold text-slate-900"
                            >
                                Phân công đơn vị
                            </h2>
                            <p className="mt-1 break-words text-xs text-slate-500">
                                {user.fullName} · {user.username || '—'}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        aria-label="Đóng"
                    >
                        <X size={19} />
                    </button>
                </div>

                <div className="max-h-[70vh] space-y-5 overflow-y-auto p-4 sm:p-5">
                    {error && (
                        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2.5 text-sm text-green-700">
                            {success}
                        </div>
                    )}

                    <section>
                        <h3 className="mb-2 text-sm font-semibold text-slate-800">
                            Đơn vị đã phân công
                        </h3>

                        {assignments.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-slate-300 px-3 py-5 text-center text-sm text-slate-500">
                                Tài khoản chưa được phân công đơn vị nào.
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {assignments.map((assignment) => (
                                    <div
                                        key={assignment.id}
                                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3"
                                    >
                                        <div className="flex min-w-0 items-start gap-2.5">
                                            <Building2
                                                size={17}
                                                className="mt-0.5 shrink-0 text-blue-600"
                                            />

                                            <div className="min-w-0">
                                                <p className="break-words text-sm font-semibold text-slate-800">
                                                    {assignment.organizationUnitName}
                                                </p>
                                                <p className="mt-0.5 text-xs text-slate-500">
                                                    {assignment.organizationUnitCode}
                                                    {' · '}
                                                    {TYPE_LABELS[assignment.organizationUnitType] ??
                                                        assignment.organizationUnitType}
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => void handleDeactivate(assignment)}
                                            disabled={processingId !== null || saving}
                                            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-200 px-2.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {processingId === assignment.id ? (
                                                <RefreshCw size={14} className="animate-spin" />
                                            ) : (
                                                <RotateCcw size={14} />
                                            )}
                                            Thu hồi
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    <section className="border-t border-slate-100 pt-4">
                        <h3 className="mb-2 text-sm font-semibold text-slate-800">
                            Thêm phân công mới
                        </h3>

                        <label
                            htmlFor="assignment-unit"
                            className="mb-1.5 block text-sm text-slate-600"
                        >
                            Chọn đơn vị đang hoạt động
                        </label>

                        <select
                            id="assignment-unit"
                            value={selectedUnitId}
                            onChange={(event) => {
                                setSelectedUnitId(event.target.value)
                                setError('')
                                setSuccess('')
                            }}
                            disabled={loading || saving}
                            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                        >
                            <option value="">
                                {loading
                                    ? 'Đang tải cây đơn vị...'
                                    : '— Chọn đơn vị —'}
                            </option>

                            {availableUnits.map(({ unit, level }) => (
                                <option
                                    key={unit.unitId}
                                    value={unit.unitId}
                                >
                                    {'— '.repeat(Math.min(level, 6))}
                                    {unit.unitName} ({unit.unitCode})
                                </option>
                            ))}
                        </select>

                        {!loading && availableUnits.length === 0 && (
                            <p className="mt-2 text-xs text-slate-500">
                                Không còn đơn vị ACTIVE nào chưa được phân công.
                            </p>
                        )}

                        <button
                            type="button"
                            onClick={() => void handleAssign()}
                            disabled={
                                loading ||
                                saving ||
                                !selectedUnitId
                            }
                            className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving ? (
                                <RefreshCw size={16} className="animate-spin" />
                            ) : (
                                <Plus size={17} />
                            )}
                            {saving ? 'Đang phân công...' : 'Phân công đơn vị'}
                        </button>
                    </section>
                </div>

                <div className="flex justify-end border-t border-slate-100 px-4 py-3 sm:px-5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="min-h-10 rounded-lg border border-slate-300 px-5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    )
}

export default OrganizationAssignmentModal
