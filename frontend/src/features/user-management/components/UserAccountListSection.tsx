
import {
    ChevronLeft,
    ChevronRight,
    Mail,
    Phone,
    RefreshCw,
    Search,
    Users,
    Building2,
    Pencil,
    KeyRound,
    Lock,
    LockOpen,
    ShieldCheck,
} from 'lucide-react'

import {
    formatDate,
    getRoleLabel,
    getStatusClass,
    getStatusLabel,
} from '../utils/userManagementFormatters'

import type {
    PageResponse,
    UserResponse,
} from '../types/user-management.types'

type AccountTab = 'RELATIVE' | 'STAFF'

export interface UserAccountListSectionProps {
    activeTab: AccountTab
    keyword: string
    users: UserResponse[]
    pageData: PageResponse<UserResponse> | null
    page: number
    loading: boolean
    error: string
    onChangeKeyword: (value: string) => void
    onRetry: () => void
    onSelectUser: (user: UserResponse) => void
    onPreviousPage: () => void
    onNextPage: () => void
    onEditUser: (user: UserResponse) => void
    onResetPassword: (user: UserResponse) => void
    onLockUser: (user: UserResponse) => void
    onUnlockUser: (user: UserResponse) => void
    onSelectOrganizationAssignment: (user: UserResponse) => void
}

export function UserAccountListSection({
    activeTab,
    keyword,
    users,
    pageData,
    page,
    loading,
    error,
    onChangeKeyword,
    onRetry,
    onSelectUser,
    onPreviousPage,
    onNextPage,
    onEditUser,
    onResetPassword,
    onLockUser,
    onUnlockUser,
    onSelectOrganizationAssignment,
}: UserAccountListSectionProps) {

    const hasRole = (user: UserResponse, role: string) =>
        (user.roleCodes ?? []).includes(role)

    const isAdmin = (user: UserResponse) => hasRole(user, 'ADMIN')

    const isRelative = (user: UserResponse) => hasRole(user, 'RELATIVE')

    const isGateOfficer = (user: UserResponse) =>
        hasRole(user, 'GATE_OFFICER')

    const canShowOrganization = (user: UserResponse) =>
        !isAdmin(user) && !isGateOfficer(user) && !isRelative(user)

    const getRoleClass = (roleCode: string) => {
        if (roleCode === 'ADMIN') {
            return 'bg-purple-50 text-purple-700 ring-purple-200'
        }

        if (roleCode === 'RELATIVE') {
            return 'bg-blue-50 text-blue-700 ring-blue-200'
        }

        if (roleCode === 'DUTY_OFFICER') {
            return 'bg-orange-50 text-orange-700 ring-orange-200'
        }

        if (roleCode === 'GATE_OFFICER') {
            return 'bg-amber-50 text-amber-700 ring-amber-200'
        }

        return 'bg-slate-50 text-slate-700 ring-slate-200'
    }


    const renderOrganizationAssignments = (user: UserResponse) => {
        if (!canShowOrganization(user)) {
            return <span className="text-xs text-slate-300">—</span>
        }

        const assignments = user.organizationAssignments ?? []

        if (assignments.length === 0) {
            return (
                <span className="text-xs text-slate-400">
                    Chưa phân công
                </span>
            )
        }

        const isDutyOfficer = hasRole(user, 'DUTY_OFFICER')

        return (
            <div className="flex flex-col gap-2">
                {assignments.map((unit) => {
                    const unitLabel =
                        isDutyOfficer &&
                            unit.organizationUnitType === 'REGIMENT'
                            ? 'Trực ban khối trực thuộc'
                            : unit.organizationUnitName

                    return (
                        <div
                            key={unit.id}
                            className="flex items-start gap-2"
                        >
                            <Building2
                                size={14}
                                className="mt-0.5 shrink-0 text-slate-400"
                            />
                            <span className="text-xs font-medium leading-5 text-slate-700">
                                {unitLabel}
                            </span>
                        </div>
                    )
                })}
            </div>
        )
    }

    const renderRoleBadges = (user: UserResponse) => {
        const roles = user.roleCodes ?? []

        if (roles.length === 0) {
            return (
                <span className="text-xs text-slate-400">
                    Chưa được phân quyền
                </span>
            )
        }

        return (
            <div className="flex flex-wrap gap-1.5">
                {roles.map((roleCode, index) => (
                    <span
                        key={roleCode}
                        className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold ring-1 ring-inset ${getRoleClass(roleCode)} ${index > 0 ? 'opacity-85' : ''}`}
                    >
                        {getRoleLabel(roleCode)}
                    </span>
                ))}
            </div>
        )
    }

    const renderPermissionAction = (user: UserResponse) => {
        if (isAdmin(user)) {
            return (
                <div className="inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg bg-purple-50 px-2.5 text-xs font-semibold text-purple-700 ring-1 ring-inset ring-purple-100">
                    <ShieldCheck size={14} />
                    Toàn quyền
                </div>
            )
        }

        if (isRelative(user)) {
            return (
                <span className="inline-flex min-h-8 items-center justify-center rounded-lg bg-slate-50 px-2.5 text-xs text-slate-400 ring-1 ring-inset ring-slate-200">
                    Không áp dụng
                </span>
            )
        }

        return (
            <button
                type="button"
                onClick={() => onSelectUser(user)}
                className="inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2.5 text-xs font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-50"
            >
                <ShieldCheck size={14} />
                Phân quyền
            </button>
        )
    }

    const renderAccountActions = (user: UserResponse) => {
        const locked = user.status === 'LOCKED'

        const actionClass =
            'inline-flex min-h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border bg-white px-2 py-1.5 text-xs font-medium transition'

        return (
            <div className="grid w-full grid-cols-2 gap-1.5">
                <button
                    type="button"
                    title="Sửa thông tin tài khoản"
                    onClick={() => onEditUser(user)}
                    className={`${actionClass} border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50`}
                >
                    <Pencil size={13} />
                    Sửa
                </button>

                <button
                    type="button"
                    title="Đặt lại mật khẩu"
                    onClick={() => onResetPassword(user)}
                    className={`${actionClass} border-amber-200 text-amber-700 hover:bg-amber-50`}
                >
                    <KeyRound size={13} />
                    Đặt lại MK
                </button>

                {!isAdmin(user) ? (
                    locked ? (
                        <button
                            type="button"
                            title="Mở khóa tài khoản"
                            onClick={() => onUnlockUser(user)}
                            className={`${actionClass} border-green-200 text-green-700 hover:bg-green-50`}
                        >
                            <LockOpen size={13} />
                            Mở khóa
                        </button>
                    ) : (
                        <button
                            type="button"
                            title="Khóa tài khoản"
                            onClick={() => onLockUser(user)}
                            className={`${actionClass} border-red-200 text-red-700 hover:bg-red-50`}
                        >
                            <Lock size={13} />
                            Khóa
                        </button>
                    )
                ) : (
                    <div className="flex min-h-9 items-center justify-center">
                        <span className="text-[11px] text-slate-300">
                            Tài khoản quản trị
                        </span>
                    </div>
                )}
                {hasRole(user, 'COORDINATOR') && (
                    <button
                        type="button"
                        onClick={() => onSelectOrganizationAssignment(user)}
                        className="inline-flex items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
                    >
                        <Building2 size={16} />
                        Phân công đơn vị
                    </button>
                )}
                {renderPermissionAction(user)}
            </div>
        )
    }

    const renderAccountIdentity = (user: UserResponse) => (
        <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 text-sm font-bold text-blue-700 ring-1 ring-inset ring-blue-100">
                {user.fullName?.charAt(0)?.toUpperCase() || 'U'}
            </div>

            <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">
                    {user.fullName}
                </p>

                <p className="mt-0.5 truncate text-xs text-slate-500">
                    @{user.username || '—'}
                </p>

                {user.email && (
                    <p className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
                        <Mail size={12} className="shrink-0 text-slate-400" />
                        <span className="truncate">{user.email}</span>
                    </p>
                )}

                {user.phone && (
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                        <Phone size={12} className="shrink-0 text-slate-400" />
                        <span>{user.phone}</span>
                    </p>
                )}
            </div>
        </div>
    )

    const renderStatus = (user: UserResponse) => (
        <span
            className={`inline-flex min-h-7 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${getStatusClass(user.status)}`}
        >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {getStatusLabel(user.status)}
        </span>
    )

    return (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            {/* Header */}
            <div className="flex flex-col gap-4 border-b border-slate-100 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
                <div>
                    <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <Users size={17} />
                        </div>

                        <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                            {activeTab === 'RELATIVE'
                                ? 'Danh sách thân nhân quân nhân'
                                : 'Danh sách cán bộ đơn vị'}
                        </h2>
                    </div>

                    <p className="mt-1.5 pl-10 text-xs text-slate-500">
                        {activeTab === 'RELATIVE'
                            ? 'Quản lý thông tin tài khoản thân nhân'
                            : 'Quản lý tài khoản và phạm vi công tác của cán bộ'}
                    </p>
                </div>

                <div className="relative w-full sm:max-w-xs">
                    <Search
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                        type="text"
                        value={keyword}
                        onChange={(event) => onChangeKeyword(event.target.value)}
                        placeholder="Tìm tên, tài khoản, email..."
                        className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
                    />
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="m-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {/* Content */}
            {loading ? (
                <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-4 text-slate-500">
                    <RefreshCw size={24} className="animate-spin" />
                    <p className="text-sm">Đang tải danh sách tài khoản...</p>
                </div>
            ) : error ? (
                <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-4 text-center">
                    <p className="text-sm font-medium text-red-700">
                        Không thể tải danh sách tài khoản
                    </p>

                    <button
                        type="button"
                        onClick={onRetry}
                        className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                        <RefreshCw size={14} />
                        Thử tải lại
                    </button>
                </div>
            ) : users.length === 0 ? (
                <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-4 text-center">
                    <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
                        <Users size={28} />
                    </div>

                    <p className="text-sm font-semibold text-slate-700">
                        {keyword
                            ? 'Không tìm thấy tài khoản phù hợp'
                            : 'Chưa có tài khoản nào'}
                    </p>

                    <p className="text-xs text-slate-500">
                        {keyword
                            ? 'Thử tìm kiếm bằng từ khóa khác.'
                            : 'Danh sách tài khoản hiện đang trống.'}
                    </p>
                </div>
            ) : (
                <>
                    {/* Mobile / Tablet */}
                    <div className="divide-y divide-slate-100 lg:hidden">
                        {users.map((user) => (
                            <div
                                key={`mobile-${user.id}`}
                                className="space-y-3 p-4 transition hover:bg-slate-50/70"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    {renderAccountIdentity(user)}
                                    {renderStatus(user)}
                                </div>

                                <div>
                                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                        Vai trò
                                    </p>
                                    {renderRoleBadges(user)}
                                </div>

                                {activeTab === 'STAFF' && canShowOrganization(user) && (
                                    <div className="border-t border-slate-100 pt-3">
                                        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            Phạm vi phụ trách
                                        </p>
                                        {renderOrganizationAssignments(user)}
                                    </div>
                                )}

                                <div className="border-t border-slate-100 pt-2.5">
                                    <p className="text-xs text-slate-500">
                                        Đăng nhập gần nhất:{' '}
                                        <span className="font-medium text-slate-700">
                                            {formatDate(user.lastLoginAt)}
                                        </span>
                                    </p>
                                </div>

                                <div className="border-t border-slate-100 pt-3">
                                    {renderAccountActions(user)}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Desktop */}
                    <div className="hidden overflow-x-auto lg:block">
                        <table className="w-full min-w-[1120px] table-fixed text-left">
                            <colgroup>
                                <col className="w-[25%]" />
                                <col className="w-[17%]" />
                                <col className="w-[13%]" />
                                <col className="w-[14%]" />
                                {activeTab === 'STAFF' && (
                                    <col className="w-[13%]" />
                                )}
                                <col className={activeTab === 'STAFF' ? 'w-[18%]' : 'w-[31%]'} />
                            </colgroup>

                            <thead className="bg-slate-50/90">
                                <tr className="border-b border-slate-100">
                                    <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                                        Tài khoản
                                    </th>

                                    <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                                        Vai trò
                                    </th>

                                    <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                                        Trạng thái
                                    </th>

                                    <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                                        Đăng nhập gần nhất
                                    </th>

                                    {activeTab === 'STAFF' && (
                                        <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                                            Phạm vi phụ trách
                                        </th>
                                    )}

                                    <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                                        Thao tác
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {users.map((user) => (
                                    <tr
                                        key={user.id}
                                        className="transition-colors hover:bg-blue-50/30"
                                    >
                                        <td className="px-5 py-4 align-middle">
                                            {renderAccountIdentity(user)}
                                        </td>

                                        <td className="px-4 py-4 align-middle">
                                            {renderRoleBadges(user)}
                                        </td>

                                        <td className="px-4 py-4 align-middle">
                                            {renderStatus(user)}
                                        </td>

                                        <td className="whitespace-nowrap px-4 py-4 align-middle text-xs text-slate-600">
                                            {formatDate(user.lastLoginAt)}
                                        </td>

                                        {activeTab === 'STAFF' && (
                                            <td className="px-4 py-4 align-middle">
                                                {renderOrganizationAssignments(user)}
                                            </td>
                                        )}

                                        <td className="px-4 py-4 align-middle">
                                            <div className="max-w-[280px]">
                                                {renderAccountActions(user)}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {pageData && pageData.totalPages > 0 && (
                        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 bg-white px-4 py-3.5 text-xs text-slate-600 sm:flex-row sm:px-5">
                            <span>
                                Trang{' '}
                                <strong className="text-slate-900">
                                    {page + 1}
                                </strong>
                                {' / '}
                                <strong className="text-slate-900">
                                    {pageData.totalPages}
                                </strong>
                                <span className="mx-2 text-slate-300">|</span>
                                Tổng cộng{' '}
                                <strong className="text-slate-900">
                                    {pageData.totalElements}
                                </strong>{' '}
                                tài khoản
                            </span>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={page <= 0 || loading}
                                    onClick={onPreviousPage}
                                    className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronLeft size={15} />
                                    Trước
                                </button>

                                <button
                                    type="button"
                                    disabled={page >= pageData.totalPages - 1 || loading}
                                    onClick={onNextPage}
                                    className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Sau
                                    <ChevronRight size={15} />
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
