
import {
    ChevronLeft,
    ChevronRight,
    Mail,
    Phone,
    RefreshCw,
    Search,
    Users,
    Building2,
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
}: UserAccountListSectionProps) {

    const hasRole = (user: UserResponse, role: string) =>
        (user.roleCodes ?? []).includes(role)

    const isAdmin = (user: UserResponse) => hasRole(user, 'ADMIN')

    const isRelative = (user: UserResponse) => hasRole(user, 'RELATIVE')

    const isGateOfficer = (user: UserResponse) =>
        hasRole(user, 'GATE_OFFICER')

    const canShowOrganization = (user: UserResponse) =>
        !isAdmin(user) && !isGateOfficer(user) && !isRelative(user)

    /**
     * Hiển thị phạm vi phụ trách theo nghiệp vụ,
     * không đưa mã kỹ thuật lên giao diện.
     */
    const renderOrganizationAssignments = (user: UserResponse) => {
        if (!canShowOrganization(user)) {
            return (
                <span className="text-xs text-slate-300">—</span>
            )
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
                    // Trực ban khối trực thuộc được phân công ở cấp Trung đoàn.
                    // Không hiển thị tên Trung đoàn hoặc mã e95.
                    const unitLabel =
                        isDutyOfficer && unit.unitType === 'REGIMENT'
                            ? 'Trực ban khối trực thuộc'
                            : unit.unitName

                    return (
                        <div
                            key={unit.id}
                            className="flex items-start gap-2"
                        >
                            <Building2
                                size={14}
                                className="mt-0.5 shrink-0 text-slate-400"
                            />

                            <span className="text-xs font-medium text-slate-700">
                                {unitLabel}
                            </span>
                        </div>
                    )
                })}
            </div>
        )
    }

    const renderRoleBadges = (user: UserResponse) => (
        <div className="flex flex-wrap gap-1.5">
            {(user.roleCodes ?? []).length > 0 ? (
                user.roleCodes.map((roleCode) => (
                    <span
                        key={roleCode}
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${
                            roleCode === 'ADMIN'
                                ? 'bg-purple-100 text-purple-700'
                                : roleCode === 'RELATIVE'
                                    ? 'bg-blue-50 text-blue-700'
                                    : 'bg-amber-50 text-amber-700'
                        }`}
                    >
                        {getRoleLabel(roleCode)}
                    </span>
                ))
            ) : (
                <span className="text-xs text-slate-400">
                    Chưa được phân quyền
                </span>
            )}
        </div>
    )

    const renderPermissionAction = (user: UserResponse) => {
        if (isAdmin(user)) {
            return (
                <span className="text-xs font-semibold text-purple-700">
                    Toàn quyền
                </span>
            )
        }

        if (isRelative(user)) {
            return (
                <span className="text-xs text-slate-400">
                    Không áp dụng
                </span>
            )
        }

        return (
            <button
                type="button"
                onClick={() => onSelectUser(user)}
                className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
            >
                Phân quyền
            </button>
        )
    }

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

            {/* Tiêu đề và tìm kiếm */}
            <div className="flex flex-col gap-3 border-b border-slate-100 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                        {activeTab === 'RELATIVE'
                            ? 'Danh sách thân nhân quân nhân'
                            : 'Danh sách cán bộ đơn vị'}
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                        {activeTab === 'RELATIVE'
                            ? 'Các tài khoản thân nhân quân nhân'
                            : 'Quản lý tài khoản và phạm vi công tác của cán bộ'}
                    </p>
                </div>

                <div className="relative w-full sm:max-w-xs">
                    <Search
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                        type="text"
                        value={keyword}
                        onChange={(event) => onChangeKeyword(event.target.value)}
                        placeholder="Tìm tên, tài khoản, email..."
                        className="min-h-[40px] w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                </div>
            </div>

            {/* Thông báo lỗi */}
            {error && (
                <div className="m-3.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-700 sm:m-4 sm:px-4 sm:text-sm">
                    {error}
                </div>
            )}

            {/* Nội dung */}
            {loading ? (
                <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-4 text-slate-500">
                    <RefreshCw size={24} className="animate-spin" />
                    <p className="text-xs sm:text-sm">
                        Đang tải danh sách tài khoản...
                    </p>
                </div>
            ) : error ? (
                <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-4 text-center">
                    <p className="text-sm font-medium text-red-700">
                        Không thể tải danh sách tài khoản
                    </p>

                    <button
                        type="button"
                        onClick={onRetry}
                        className="min-h-[40px] rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    >
                        Thử tải lại
                    </button>
                </div>
            ) : users.length === 0 ? (
                <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-4 text-center">
                    <div className="rounded-full bg-slate-100 p-4 text-slate-400">
                        <Users size={28} />
                    </div>

                    <p className="text-sm font-medium text-slate-700">
                        {keyword
                            ? 'Không tìm thấy tài khoản phù hợp'
                            : 'Chưa có tài khoản nào'}
                    </p>

                    <p className="text-xs text-slate-500 sm:text-sm">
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
                                className="space-y-3 p-3.5 sm:p-4"
                            >
                                <div className="flex items-start justify-between gap-2.5">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700">
                                            {user.fullName?.charAt(0)?.toUpperCase() || 'U'}
                                        </div>

                                        <div className="min-w-0">
                                            <p className="break-words text-sm font-semibold text-slate-800">
                                                {user.fullName}
                                            </p>

                                            <p className="truncate text-xs text-slate-500">
                                                @{user.username || '—'}
                                            </p>
                                        </div>
                                    </div>

                                    <span
                                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset ${getStatusClass(user.status)}`}
                                    >
                                        {getStatusLabel(user.status)}
                                    </span>
                                </div>

                                <div className="space-y-1.5 break-words text-xs text-slate-600">
                                    <p className="flex items-center gap-2">
                                        <Mail size={14} className="shrink-0 text-slate-400" />
                                        <span>{user.email || 'Chưa cập nhật email'}</span>
                                    </p>

                                    <p className="flex items-center gap-2">
                                        <Phone size={14} className="shrink-0 text-slate-400" />
                                        <span>{user.phone || 'Chưa cập nhật số điện thoại'}</span>
                                    </p>
                                </div>

                                {renderRoleBadges(user)}

                                {activeTab === 'STAFF' && canShowOrganization(user) && (
                                    <div className="border-t border-slate-100 pt-2.5">
                                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                                            Phạm vi phụ trách
                                        </p>
                                        {renderOrganizationAssignments(user)}
                                    </div>
                                )}

                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                                    <span>
                                        Đăng nhập gần nhất: {formatDate(user.lastLoginAt)}
                                    </span>
                                </div>

                                <div className="pt-0.5">
                                    {renderPermissionAction(user)}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Desktop */}
                    <div className="hidden overflow-x-auto lg:block">
                        <table className="w-full min-w-[900px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs text-slate-500">
                                <tr>
                                    <th className="px-5 py-3 font-semibold">
                                        Tài khoản
                                    </th>

                                    <th className="px-5 py-3 font-semibold">
                                        Vai trò
                                    </th>

                                    <th className="px-5 py-3 font-semibold">
                                        Trạng thái
                                    </th>

                                    <th className="px-5 py-3 font-semibold">
                                        Đăng nhập gần nhất
                                    </th>

                                    {activeTab === 'STAFF' && (
                                        <th className="px-5 py-3 font-semibold">
                                            Phạm vi phụ trách
                                        </th>
                                    )}

                                    <th className="px-5 py-3 text-right font-semibold">
                                        Thao tác
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {users.map((user) => (
                                    <tr
                                        key={user.id}
                                        className="transition hover:bg-slate-50"
                                    >
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 font-semibold text-blue-700">
                                                    {user.fullName?.charAt(0)?.toUpperCase() || 'U'}
                                                </div>

                                                <div className="min-w-0">
                                                    <p className="font-semibold text-slate-800">
                                                        {user.fullName}
                                                    </p>

                                                    <p className="mt-1 text-xs text-slate-500">
                                                        @{user.username || '—'}
                                                    </p>

                                                    <div className="mt-1.5 space-y-1 text-xs text-slate-500">
                                                        {user.email && (
                                                            <p className="flex items-center gap-1.5">
                                                                <Mail size={12} />
                                                                {user.email}
                                                            </p>
                                                        )}

                                                        {user.phone && (
                                                            <p className="flex items-center gap-1.5">
                                                                <Phone size={12} />
                                                                {user.phone}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-5 py-4">
                                            {renderRoleBadges(user)}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${getStatusClass(user.status)}`}
                                            >
                                                {getStatusLabel(user.status)}
                                            </span>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-600">
                                            {formatDate(user.lastLoginAt)}
                                        </td>

                                        {activeTab === 'STAFF' && (
                                            <td className="px-5 py-4">
                                                {renderOrganizationAssignments(user)}
                                            </td>
                                        )}

                                        <td className="px-5 py-4 text-right">
                                            {renderPermissionAction(user)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Phân trang */}
                    {pageData && pageData.totalPages > 0 && (
                        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-600 sm:flex-row">
                            <span>
                                Hiển thị trang{' '}
                                <strong className="text-slate-900">
                                    {page + 1}
                                </strong>
                                {' / '}
                                <strong className="text-slate-900">
                                    {pageData.totalPages}
                                </strong>
                                {' · Tổng '}
                                <strong className="text-slate-900">
                                    {pageData.totalElements}
                                </strong>
                                {' tài khoản'}
                            </span>

                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    disabled={page <= 0 || loading}
                                    onClick={onPreviousPage}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-40"
                                >
                                    <ChevronLeft size={14} />
                                    Trước
                                </button>

                                <button
                                    type="button"
                                    disabled={page >= pageData.totalPages - 1 || loading}
                                    onClick={onNextPage}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-40"
                                >
                                    Sau
                                    <ChevronRight size={14} />
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
