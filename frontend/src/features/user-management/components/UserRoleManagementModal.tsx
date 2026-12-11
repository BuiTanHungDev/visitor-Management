
import { useCallback, useEffect, useState } from 'react'
import {
    AlertCircle,
    CheckCircle2,
    Loader2,
    Shield,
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

/**
 * Chỉ các vai trò nghiệp vụ được phép phân công tại màn hình này.
 * ADMIN và RELATIVE tuyệt đối không nằm trong danh sách.
 */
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
    APPROVER:
        'Được phép thực hiện nghiệp vụ xét duyệt đăng ký thăm khách.',
    COMMANDER:
        'Được cấp quyền thực hiện các nghiệp vụ thuộc vai trò chỉ huy.',
    COORDINATOR:
        'Được phép thực hiện nghiệp vụ điều phối và xác nhận tại đơn vị.',
    GATE_OFFICER:
        'Được phép thực hiện nghiệp vụ kiểm tra, xác nhận tại cổng.',
    REGISTRATION_OFFICER:
        'Được phép tiếp nhận và xử lý đăng ký thăm khách.',
    DUTY_OFFICER:
        'Được phép thực hiện nghiệp vụ trực ban và tiếp nhận thông báo.',
    SOLDIER_IMPORTER:
        'Được phép xem danh sách quân nhân và nhập danh sách quân nhân từ Excel.',
    SOLDIER_EDITOR:
        'Được phép xem danh sách quân nhân và cập nhật hồ sơ quân nhân.',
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

    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [removingRoleId, setRemovingRoleId] = useState<string | null>(null)

    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const userRoleCodes = user.roleCodes ?? []

    const isRelative = userRoleCodes.includes('RELATIVE')
    const isAdmin = userRoleCodes.includes('ADMIN')

    // Tài khoản không có RELATIVE hoặc ADMIN được xem là tài khoản STAFF.
    const isStaff = !isRelative && !isAdmin

    const loadData = useCallback(async () => {
        setLoading(true)
        setError('')

        try {
            const [allRoles, currentRoles] = await Promise.all([
                userManagementService.getRoles(),
                userManagementService.getUserRoles(user.id),
            ])

            // Chỉ hiển thị vai trò nghiệp vụ trong danh sách được quản lý.
            setRoles(
                allRoles.filter(
                    (role) =>
                        MANAGED_ROLE_CODES.includes(role.code) &&
                        role.code !== 'ADMIN' &&
                        role.code !== 'RELATIVE',
                ),
            )

            setAssignedRoles(currentRoles)

            setSelectedRoleIds(
                currentRoles
                    .filter((role) =>
                        MANAGED_ROLE_CODES.includes(role.code),
                    )
                    .map((role) => role.id),
            )
        } catch (requestError) {
            setError(getErrorMessage(requestError))
        } finally {
            setLoading(false)
        }
    }, [user.id])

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

    const handleSave = async () => {
        if (!isStaff) {
            setError('Chỉ tài khoản STAFF mới được phép phân công vai trò nghiệp vụ.')
            return
        }

        setError('')
        setSuccess('')
        setSaving(true)

        try {
            let currentRoles = [...assignedRoles]

            const currentlyAssignedManaged = currentRoles.filter(
                (role) => MANAGED_ROLE_CODES.includes(role.code),
            )

            // Thu hồi những vai trò nghiệp vụ đã bỏ chọn.
            for (const role of currentlyAssignedManaged) {
                if (!selectedRoleIds.includes(role.id)) {
                    currentRoles = await userManagementService.removeUserRole(
                        user.id,
                        role.id,
                    )
                }
            }

            // Xác định các vai trò mới được chọn nhưng chưa được gán.
            const currentManagedIds = currentRoles
                .filter((role) => MANAGED_ROLE_CODES.includes(role.code))
                .map((role) => role.id)

            const newRoleIds = selectedRoleIds.filter(
                (roleId) => !currentManagedIds.includes(roleId),
            )

            // Gán các vai trò mới trong một lần gọi API.
            if (newRoleIds.length > 0) {
                currentRoles = await userManagementService.addUserRoles(
                    user.id,
                    {
                        roleIds: newRoleIds,
                    },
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

            setSuccess('Đã cập nhật phân công nhiệm vụ thành công.')
            onUpdated?.()
        } catch (requestError) {
            setError(getErrorMessage(requestError))
            await loadData()
        } finally {
            setSaving(false)
        }
    }

    const handleRemoveRole = async (roleId: string) => {
        const confirmed = window.confirm(
            'Bạn có chắc chắn muốn thu hồi vai trò này khỏi tài khoản?',
        )

        if (!confirmed) return

        setError('')
        setSuccess('')
        setRemovingRoleId(roleId)

        try {
            const updatedRoles =
                await userManagementService.removeUserRole(
                    user.id,
                    roleId,
                )

            setAssignedRoles(updatedRoles)

            setSelectedRoleIds(
                updatedRoles
                    .filter((role) =>
                        MANAGED_ROLE_CODES.includes(role.code),
                    )
                    .map((role) => role.id),
            )

            setSuccess('Đã thu hồi vai trò thành công.')
            onUpdated?.()
        } catch (requestError) {
            setError(getErrorMessage(requestError))
        } finally {
            setRemovingRoleId(null)
        }
    }

    const managedAssignedRoles = assignedRoles.filter(
        (role) => MANAGED_ROLE_CODES.includes(role.code),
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
            assignedIds.some(
                (id, index) => id !== selectedIds[index],
            )
        )
    })()

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
            <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-xl">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">
                            Phân công nhiệm vụ
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Quản lý vai trò nghiệp vụ được giao cho nhân viên
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving || removingRoleId !== null}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                        aria-label="Đóng"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="space-y-5 p-6">
                    {/* Thông tin tài khoản */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <p className="font-semibold text-slate-900">
                            {user.fullName}
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                            Tài khoản: @{user.username || '—'}
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                            {user.email ||
                                user.phone ||
                                'Chưa cập nhật thông tin liên hệ'}
                        </p>
                    </div>

                    {/* Chặn tài khoản không phải STAFF */}
                    {!isStaff && (
                        <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                            <AlertCircle size={18} className="shrink-0" />

                            <span>
                                {isAdmin
                                    ? 'Không thực hiện phân công vai trò nghiệp vụ cho tài khoản ADMIN.'
                                    : 'Tài khoản RELATIVE không được phép nhận vai trò nghiệp vụ STAFF.'}
                            </span>
                        </div>
                    )}

                    {error && (
                        <div className="flex gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            <AlertCircle size={18} className="shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {success && (
                        <div className="flex gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                            <CheckCircle2 size={18} className="shrink-0" />
                            <span>{success}</span>
                        </div>
                    )}

                    {loading ? (
                        <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500">
                            <Loader2 size={20} className="animate-spin" />
                            Đang tải thông tin phân quyền...
                        </div>
                    ) : isStaff ? (
                        <>
                            {/* Vai trò hiện tại */}
                            <section>
                                <div className="mb-3 flex items-center gap-2">
                                    <Shield
                                        size={18}
                                        className="text-blue-600"
                                    />

                                    <h3 className="font-semibold text-slate-900">
                                        Vai trò hiện tại
                                    </h3>
                                </div>

                                {managedAssignedRoles.length === 0 ? (
                                    <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-500">
                                        Nhân viên chưa được giao vai trò
                                        nghiệp vụ nào.
                                    </p>
                                ) : (
                                    <div className="space-y-2">
                                        {managedAssignedRoles.map((role) => (
                                            <div
                                                key={role.id}
                                                className="flex flex-col gap-3 rounded-lg border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between"
                                            >
                                                <div>
                                                    <p className="text-sm font-semibold text-slate-800">
                                                        {roleLabels[role.code] ||
                                                            role.name}
                                                    </p>

                                                    <p className="mt-1 text-xs text-slate-500">
                                                        {role.code}
                                                    </p>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        void handleRemoveRole(
                                                            role.id,
                                                        )
                                                    }
                                                    disabled={
                                                        removingRoleId !== null ||
                                                        saving
                                                    }
                                                    className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                                >
                                                    {removingRoleId === role.id
                                                        ? 'Đang thu hồi...'
                                                        : 'Thu hồi vai trò'}
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>

                            {/* Các vai trò khác */}
                            {otherRoles.length > 0 && (
                                <section>
                                    <h3 className="mb-2 text-sm font-semibold text-slate-800">
                                        Các vai trò khác đang được giao
                                    </h3>

                                    <div className="flex flex-wrap gap-2">
                                        {otherRoles.map((role) => (
                                            <span
                                                key={role.id}
                                                className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600"
                                            >
                                                {role.name}
                                            </span>
                                        ))}
                                    </div>

                                    <p className="mt-2 text-xs text-slate-500">
                                        Những vai trò này không được chỉnh
                                        sửa tại màn hình phân công nhiệm vụ.
                                    </p>
                                </section>
                            )}

                            {/* Danh sách vai trò có thể phân công */}
                            <section>
                                <h3 className="mb-3 font-semibold text-slate-900">
                                    Phân công nhiệm vụ
                                </h3>

                                {roles.length === 0 ? (
                                    <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                                        Không tìm thấy vai trò nghiệp vụ
                                        được cấu hình trong hệ thống.
                                        Hãy kiểm tra dữ liệu vai trò và
                                        migration tương ứng.
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        {roles.map((role) => {
                                            const assigned =
                                                assignedRoles.some(
                                                    (item) =>
                                                        item.id === role.id,
                                                )

                                            const checked =
                                                selectedRoleIds.includes(
                                                    role.id,
                                                )

                                            return (
                                                <label
                                                    key={role.id}
                                                    className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${
                                                        checked
                                                            ? 'border-blue-300 bg-blue-50/50'
                                                            : 'border-slate-200 hover:border-slate-300'
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() =>
                                                            toggleRole(role.id)
                                                        }
                                                        disabled={
                                                            saving ||
                                                            removingRoleId !==
                                                                null
                                                        }
                                                        className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                    />

                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="text-sm font-semibold text-slate-900">
                                                                {roleLabels[
                                                                    role.code
                                                                ] || role.name}
                                                            </span>

                                                            {assigned && (
                                                                <span className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-medium text-green-700">
                                                                    Đã được giao
                                                                </span>
                                                            )}
                                                        </div>

                                                        <p className="mt-1 text-xs text-slate-500">
                                                            {role.code}
                                                        </p>

                                                        <p className="mt-2 text-sm text-slate-600">
                                                            {roleDescriptions[
                                                                role.code
                                                            ] ||
                                                                role.description ||
                                                                'Chưa có mô tả cho vai trò này.'}
                                                        </p>
                                                    </div>
                                                </label>
                                            )
                                        })}
                                    </div>
                                )}
                            </section>
                        </>
                    ) : null}
                </div>

                {/* Footer */}
                <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-6 py-4 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving || removingRoleId !== null}
                        className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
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
                                removingRoleId !== null ||
                                roles.length === 0 ||
                                !hasChanges
                            }
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {saving && (
                                <Loader2
                                    size={16}
                                    className="animate-spin"
                                />
                            )}

                            {saving ? 'Đang lưu...' : 'Lưu phân công'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

export default UserRoleManagementModal
