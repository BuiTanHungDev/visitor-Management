
import { useCallback, useEffect, useState } from 'react'
import {
    AlertCircle,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    Loader2,
    Shield,
    ShieldCheck,
    X,
} from 'lucide-react'
import axios from 'axios'

import userManagementService from '../services/userManagementService'

import type {
    RoleResponse,
    UserResponse,
} from '../types/user-management.types'

interface UserRoleManagementModalProps {
    user: UserResponse
    onClose: () => void
    onUpdated?: () => void
}

const MANAGED_ROLE_CODES = [
    'APPROVER',
    'COMMANDER',
    'COORDINATOR',
    'GATE_OFFICER',
    'REGISTRATION_OFFICER',
    'DUTY_OFFICER',
    'SOLDIER_IMPORTER',
    'SOLDIER_EDITOR',
]

const roleLabels: Record<string, string> = {
    APPROVER: 'Người xét duyệt',
    COMMANDER: 'Chỉ huy',
    COORDINATOR: 'Đầu mối đơn vị',
    GATE_OFFICER: 'Cán bộ cổng',
    REGISTRATION_OFFICER: 'Cán bộ tiếp nhận đăng ký',
    DUTY_OFFICER: 'Trực ban',
    SOLDIER_IMPORTER: 'Nhân viên nhập quân nhân',
    SOLDIER_EDITOR: 'Nhân viên cập nhật quân nhân',
}

const roleDescriptions: Record<string, string> = {
    APPROVER: 'Thực hiện nghiệp vụ xét duyệt đăng ký thăm khách.',
    COMMANDER: 'Thực hiện các nghiệp vụ thuộc vai trò chỉ huy.',
    COORDINATOR: 'Điều phối và xác nhận tại đơn vị.',
    GATE_OFFICER: 'Kiểm tra và xác nhận tại cổng.',
    REGISTRATION_OFFICER: 'Tiếp nhận và xử lý đăng ký thăm khách.',
    DUTY_OFFICER: 'Thực hiện nghiệp vụ trực ban và tiếp nhận thông báo.',
    SOLDIER_IMPORTER: 'Xem và nhập danh sách quân nhân từ Excel.',
    SOLDIER_EDITOR: 'Xem và cập nhật hồ sơ quân nhân.',
}

function getErrorMessage(error: unknown): string {
    if (axios.isAxiosError(error)) {
        const data = error.response?.data

        if (typeof data?.message === 'string') {
            return data.message
        }

        if (typeof data?.error === 'string') {
            return data.error
        }
    }

    return 'Không thể thực hiện thao tác phân quyền. Vui lòng thử lại.'
}

function UserRoleManagementModal({
    user,
    onClose,
    onUpdated,
}: UserRoleManagementModalProps) {
    const [roles, setRoles] = useState<RoleResponse[]>([])
    const [assignedRoles, setAssignedRoles] = useState<RoleResponse[]>([])
    const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([])
    const [expandedRoleIds, setExpandedRoleIds] = useState<string[]>([])

    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const userRoleCodes = user.roleCodes ?? []
    const isAdmin = userRoleCodes.includes('ADMIN')
    const isRelative = userRoleCodes.includes('RELATIVE')
    const isStaff = !isAdmin && !isRelative

    const loadData = useCallback(async () => {
        setLoading(true)
        setError('')

        try {
            const allRoles = await userManagementService.getRoles()

            const managedRoles = allRoles.filter((role) =>
                MANAGED_ROLE_CODES.includes(role.code),
            )

            // Lấy danh sách vai trò hiện có từ dữ liệu tài khoản.
            const existingRoleCodes = user.roleCodes ?? []

            // Chỉ hiển thị và cho phép chỉnh sửa các vai trò nghiệp vụ.
            const assignedManagedRoles = managedRoles.filter((role) =>
                existingRoleCodes.includes(role.code),
            )

            setRoles(managedRoles)
            setAssignedRoles(assignedManagedRoles)

            // Khởi tạo checkbox theo roleCodes của tài khoản.
            setSelectedRoleIds(
                assignedManagedRoles.map((role) => role.id),
            )
        } catch (requestError) {
            setError(getErrorMessage(requestError))
        } finally {
            setLoading(false)
        }
    }, [user.id, user.roleCodes])

    useEffect(() => {
        if (isStaff) {
            void loadData()
        } else {
            setLoading(false)
        }
    }, [isStaff, loadData])

    const toggleRole = (roleId: string) => {
        setSelectedRoleIds((current) =>
            current.includes(roleId)
                ? current.filter((id) => id !== roleId)
                : [...current, roleId],
        )

        setError('')
        setSuccess('')
    }

    const toggleExpanded = (roleId: string) => {
        setExpandedRoleIds((current) =>
            current.includes(roleId)
                ? current.filter((id) => id !== roleId)
                : [...current, roleId],
        )
    }

    const handleSave = async () => {
        if (!isStaff) {
            setError('Chỉ tài khoản cán bộ mới được phép phân công vai trò nghiệp vụ.')
            return
        }

        setSaving(true)
        setError('')
        setSuccess('')

        try {
            let currentRoles = [...assignedRoles]

            const currentManagedRoles = currentRoles.filter((role) =>
                MANAGED_ROLE_CODES.includes(role.code),
            )

            // Xác định vai trò cần thu hồi.
            const rolesToRemove = currentManagedRoles.filter(
                (role) => !selectedRoleIds.includes(role.id),
            )

            // Thu hồi từng vai trò.
            for (const role of rolesToRemove) {
                currentRoles = await userManagementService.removeUserRole(
                    user.id,
                    role.id,
                )
            }

            // Xác định vai trò cần bổ sung.
            const currentManagedIds = currentRoles
                .filter((role) => MANAGED_ROLE_CODES.includes(role.code))
                .map((role) => role.id)

            const rolesToAdd = selectedRoleIds.filter(
                (roleId) => !currentManagedIds.includes(roleId),
            )

            // Bổ sung các vai trò mới.
            if (rolesToAdd.length > 0) {
                currentRoles = await userManagementService.addUserRoles(
                    user.id,
                    { roleIds: rolesToAdd },
                )
            }

            setAssignedRoles(currentRoles)

            setSelectedRoleIds(
                currentRoles
                    .filter((role) =>
                        MANAGED_ROLE_CODES.includes(role.code),
                    )
                    .map((role) => role.id),
            )

            setSuccess('Đã cập nhật vai trò và phân quyền thành công.')
            onUpdated?.()
        } catch (requestError) {
            setError(getErrorMessage(requestError))
            await loadData()
        } finally {
            setSaving(false)
        }
    }

    const managedAssignedRoles = assignedRoles.filter((role) =>
        MANAGED_ROLE_CODES.includes(role.code),
    )

    const otherRoles = assignedRoles.filter(
        (role) => !MANAGED_ROLE_CODES.includes(role.code),
    )

    const hasChanges = (() => {
        const assignedIds = managedAssignedRoles
            .map((role) => role.id)
            .sort()

        const selectedIds = [...selectedRoleIds].sort()

        return (
            assignedIds.length !== selectedIds.length ||
            assignedIds.some((id, index) => id !== selectedIds[index])
        )
    })()

    const getRoleName = (role: RoleResponse) =>
        roleLabels[role.code] || role.name

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-[2px] sm:p-5">
            <div className="my-auto flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                            <Shield size={21} />
                        </div>

                        <div>
                            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                                Quản lý phân quyền
                            </h2>
                            <p className="mt-0.5 text-xs text-slate-500">
                                Xem và chỉnh sửa vai trò của tài khoản
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                        aria-label="Đóng"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Scrollable content */}
                <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">

                    {/* User information */}
                    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-lg font-bold text-blue-700">
                            {user.fullName?.charAt(0)?.toUpperCase() || 'U'}
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-slate-900">
                                {user.fullName}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                                @{user.username || '—'}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                                {user.email || user.phone || 'Chưa cập nhật thông tin liên hệ'}
                            </p>
                        </div>
                    </div>

                    {/* Account restriction */}
                    {!isStaff && (
                        <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                            <AlertCircle size={18} className="shrink-0" />
                            <span>
                                {isAdmin
                                    ? 'Không thực hiện phân công vai trò nghiệp vụ cho tài khoản ADMIN.'
                                    : 'Tài khoản RELATIVE không được phép nhận vai trò nghiệp vụ STAFF.'}
                            </span>
                        </div>
                    )}

                    {/* Error */}
                    {error && (
                        <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            <AlertCircle size={18} className="shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Success */}
                    {success && (
                        <div className="flex gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                            <CheckCircle2 size={18} className="shrink-0" />
                            <span>{success}</span>
                        </div>
                    )}

                    {loading ? (
                        <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-slate-500">
                            <Loader2 size={20} className="animate-spin" />
                            Đang tải thông tin phân quyền...
                        </div>
                    ) : isStaff ? (
                        <>
                            {/* Current roles */}
                            <section>
                                <div className="mb-3 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <ShieldCheck size={18} className="text-green-600" />
                                        <h3 className="text-sm font-bold text-slate-900">
                                            Vai trò đang được cấp
                                        </h3>
                                    </div>

                                    <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                                        {managedAssignedRoles.length} vai trò
                                    </span>
                                </div>

                                {managedAssignedRoles.length === 0 ? (
                                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-sm text-slate-500">
                                        Tài khoản chưa được cấp vai trò nghiệp vụ.
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {managedAssignedRoles.map((role) => (
                                            <div
                                                key={role.id}
                                                className="rounded-xl border border-green-200 bg-green-50/40 p-3"
                                            >
                                                <div className="flex items-center justify-between gap-3">
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-semibold text-slate-800">
                                                            {getRoleName(role)}
                                                        </p>
                                                        <p className="mt-0.5 text-xs text-slate-500">
                                                            {role.code}
                                                        </p>
                                                    </div>

                                                    <span className="shrink-0 rounded-full bg-green-100 px-2.5 py-1 text-[11px] font-semibold text-green-700">
                                                        Đang cấp
                                                    </span>
                                                </div>

                                                <div className="mt-3 border-t border-green-100 pt-2">
                                                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                                        Quyền thành phần
                                                    </p>

                                                    {role.permissions?.length ? (
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {role.permissions.map((permission) => (
                                                                <span
                                                                    key={permission.id}
                                                                    className="rounded-md border border-green-100 bg-white px-2 py-1 text-[11px] text-slate-700"
                                                                    title={permission.code}
                                                                >
                                                                    {permission.name}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <p className="text-xs text-slate-400">
                                                            Vai trò chưa có quyền thành phần được trả về.
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>

                            {/* Other roles */}
                            {otherRoles.length > 0 && (
                                <section className="rounded-xl border border-slate-200 p-3">
                                    <p className="mb-2 text-xs font-semibold text-slate-600">
                                        Vai trò hệ thống khác
                                    </p>

                                    <div className="flex flex-wrap gap-2">
                                        {otherRoles.map((role) => (
                                            <span
                                                key={role.id}
                                                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600"
                                            >
                                                {role.name}
                                            </span>
                                        ))}
                                    </div>

                                    <p className="mt-2 text-xs text-slate-400">
                                        Các vai trò này không được chỉnh sửa tại màn hình này.
                                    </p>
                                </section>
                            )}

                            {/* Editable role list */}
                            <section>
                                <div className="mb-3">
                                    <h3 className="text-sm font-bold text-slate-900">
                                        Danh sách vai trò có thể phân công
                                    </h3>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Chọn hoặc bỏ chọn vai trò. Mở rộng từng mục để xem các quyền thành phần.
                                    </p>
                                </div>

                                {roles.length === 0 ? (
                                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
                                        Không tìm thấy vai trò nghiệp vụ được cấu hình trong hệ thống.
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {roles.map((role) => {
                                            const assigned = assignedRoles.some(
                                                (item) => item.id === role.id,
                                            )

                                            const checked = selectedRoleIds.includes(
                                                role.id,
                                            )

                                            const expanded = expandedRoleIds.includes(
                                                role.id,
                                            )

                                            return (
                                                <div
                                                    key={role.id}
                                                    className={`overflow-hidden rounded-xl border transition ${checked
                                                            ? 'border-blue-300 bg-blue-50/40'
                                                            : 'border-slate-200 bg-white hover:border-slate-300'
                                                        }`}
                                                >
                                                    <div className="flex items-start gap-3 p-3 sm:p-4">
                                                        <input
                                                            type="checkbox"
                                                            checked={checked}
                                                            onChange={() => toggleRole(role.id)}
                                                            disabled={saving}
                                                            className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                            aria-label={`Chọn vai trò ${getRoleName(role)}`}
                                                        />

                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <p className="text-sm font-semibold text-slate-900">
                                                                    {getRoleName(role)}
                                                                </p>

                                                                {assigned && (
                                                                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-700">
                                                                        Đang được cấp
                                                                    </span>
                                                                )}

                                                                {!assigned && checked && (
                                                                    <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                                                                        Sẽ được cấp
                                                                    </span>
                                                                )}

                                                                {assigned && !checked && (
                                                                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                                                                        Sẽ thu hồi
                                                                    </span>
                                                                )}
                                                            </div>

                                                            <p className="mt-1 text-xs text-slate-500">
                                                                {role.code}
                                                            </p>

                                                            <p className="mt-2 text-xs leading-5 text-slate-600">
                                                                {roleDescriptions[role.code] ||
                                                                    role.description ||
                                                                    'Chưa có mô tả cho vai trò này.'}
                                                            </p>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            onClick={() => toggleExpanded(role.id)}
                                                            className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                                                        >
                                                            {expanded ? (
                                                                <>
                                                                    Thu gọn
                                                                    <ChevronDown size={15} />
                                                                </>
                                                            ) : (
                                                                <>
                                                                    Quyền
                                                                    <ChevronRight size={15} />
                                                                </>
                                                            )}
                                                        </button>
                                                    </div>

                                                    {expanded && (
                                                        <div className="border-t border-slate-200 bg-white px-4 py-3">
                                                            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                                                                Các Permission thuộc vai trò
                                                            </p>

                                                            {role.permissions?.length ? (
                                                                <div className="space-y-2">
                                                                    {role.permissions.map((permission) => (
                                                                        <div
                                                                            key={permission.id}
                                                                            className="flex items-start gap-2"
                                                                        >
                                                                            <CheckCircle2
                                                                                size={14}
                                                                                className="mt-0.5 shrink-0 text-green-600"
                                                                            />
                                                                            <div className="min-w-0">
                                                                                <p className="text-xs font-medium text-slate-700">
                                                                                    {permission.name}
                                                                                </p>
                                                                                <p className="mt-0.5 break-all text-[11px] text-slate-400">
                                                                                    {permission.code}
                                                                                </p>
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            ) : (
                                                                <p className="text-xs text-slate-400">
                                                                    Chưa có Permission được trả về cho vai trò này.
                                                                </p>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}
                            </section>

                            {/* Change summary */}
                            {hasChanges && (
                                <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
                                    <p className="text-sm font-semibold text-blue-800">
                                        Bạn đang có thay đổi chưa lưu
                                    </p>
                                    <p className="mt-1 text-xs text-blue-700">
                                        Hệ thống chỉ cập nhật quyền sau khi bạn nhấn Lưu phân công.
                                    </p>
                                </div>
                            )}
                        </>
                    ) : null}
                </div>

                {/* Footer */}
                <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <p className="text-xs text-slate-500">
                        {isStaff
                            ? `${selectedRoleIds.length} vai trò được chọn`
                            : 'Chỉ xem thông tin tài khoản'}
                    </p>

                    <div className="flex flex-col-reverse gap-2 sm:flex-row">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={saving}
                            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                        >
                            Đóng
                        </button>

                        {isStaff && (
                            <button
                                type="button"
                                onClick={() => void handleSave()}
                                disabled={
                                    loading ||
                                    saving ||
                                    !hasChanges
                                }
                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {saving && (
                                    <Loader2 size={16} className="animate-spin" />
                                )}
                                {saving ? 'Đang lưu...' : 'Lưu phân công'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default UserRoleManagementModal
