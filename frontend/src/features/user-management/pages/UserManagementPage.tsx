import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type FormEvent,
} from 'react'

import axios from 'axios'

import {
    RefreshCw,
    Search,
    Users,
    ChevronLeft,
    ChevronRight,
    UserRound,
    Mail,
    Phone,
    CalendarDays,
    Plus,
    X,
    Eye,
    EyeOff,
} from 'lucide-react'

import UserRoleManagementModal from '../components/UserRoleManagementModal'
import userManagementService from '../services/userManagementService'

import type {
    CreateUserRequest,
    UserResponse,
    PageResponse,
} from '../types/user-management.types'

const PAGE_SIZE = 10

type AccountTab = 'RELATIVE' | 'STAFF'

const initialForm: CreateUserRequest = {
    username: '',
    password: '',
    fullName: '',
    email: null,
    phone: null,
}

function formatDate(value: string | null) {
    if (!value) return 'Chưa đăng nhập'

    return new Intl.DateTimeFormat('vi-VN', {
        dateStyle: 'short',
        timeStyle: 'short',
    }).format(new Date(value))
}

function getStatusLabel(status: string) {
    switch (status?.toUpperCase()) {
        case 'ACTIVE':
            return 'Đang hoạt động'
        case 'LOCKED':
            return 'Đã khóa'
        case 'INACTIVE':
            return 'Ngừng hoạt động'
        default:
            return status || 'Không xác định'
    }
}

function getStatusClass(status: string) {
    switch (status?.toUpperCase()) {
        case 'ACTIVE':
            return 'bg-green-50 text-green-700 ring-green-600/20'
        case 'LOCKED':
            return 'bg-red-50 text-red-700 ring-red-600/20'
        case 'INACTIVE':
            return 'bg-slate-100 text-slate-600 ring-slate-500/20'
        default:
            return 'bg-amber-50 text-amber-700 ring-amber-600/20'
    }
}

function getRoleLabel(roleCode: string) {
    const roleLabels: Record<string, string> = {
        ADMIN: 'Cán bộ quản trị hệ thống',
        RELATIVE: 'Thân nhân quân nhân',
        APPROVER: 'Cán bộ phê duyệt',
        COMMANDER: 'Chỉ huy',
        COORDINATOR: 'Đầu mối các đơn vị',
        GATE_OFFICER: 'Cán bộ cổng chính',
        REGISTRATION_OFFICER: 'Cán bộ đăng ký',
        SOLDIER_IMPORTER: 'Nhân viên nhập quân nhân',
        SOLDIER_EDITOR: 'Nhân viên cập nhật quân nhân',
    }

    return roleLabels[roleCode] || roleCode
}

function getErrorMessage(error: unknown) {
    if (axios.isAxiosError(error)) {
        const data = error.response?.data

        if (typeof data?.message === 'string') {
            return data.message
        }

        if (typeof data?.error === 'string') {
            return data.error
        }
    }

    return 'Không thể thực hiện thao tác. Vui lòng kiểm tra kết nối và thử lại.'
}

function UserManagementPage() {
    // Danh sách tài khoản
    const [users, setUsers] = useState<UserResponse[]>([])
    const [pageData, setPageData] =
        useState<PageResponse<UserResponse> | null>(null)

    // Bộ lọc và phân trang
    const [page, setPage] = useState(0)
    const [keyword, setKeyword] = useState('')
    const [activeTab, setActiveTab] = useState<AccountTab>('RELATIVE')

    // Trạng thái tải dữ liệu
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // Tạo tài khoản
    const [showCreateModal, setShowCreateModal] = useState(false)
    const [form, setForm] = useState<CreateUserRequest>(initialForm)
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [creating, setCreating] = useState(false)
    const [createError, setCreateError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    // Phân quyền
    const [selectedUser, setSelectedUser] =
        useState<UserResponse | null>(null)

    const loadUsers = useCallback(async () => {
        setLoading(true)
        setError('')

        try {
            const result = await userManagementService.getUsers(
                page,
                PAGE_SIZE,
                activeTab,
            )

            setUsers(result.content)
            setPageData(result)
        } catch (requestError) {
            setUsers([])
            setPageData(null)
            setError(getErrorMessage(requestError))
        } finally {
            setLoading(false)
        }
    }, [page, activeTab])

    useEffect(() => {
        void loadUsers()
    }, [loadUsers])

    const filteredUsers = useMemo(() => {
        const normalizedKeyword = keyword.trim().toLowerCase()

        if (!normalizedKeyword) {
            return users
        }

        return users.filter((user) => {
            const searchableText = [
                user.username,
                user.fullName,
                user.email,
                user.phone,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()

            return searchableText.includes(normalizedKeyword)
        })
    }, [users, keyword])

    const updateForm = (
        field: keyof CreateUserRequest,
        value: string,
    ) => {
        setForm((current) => ({
            ...current,
            [field]:
                value.trim() === '' &&
                (field === 'email' || field === 'phone')
                    ? null
                    : value,
        }))
    }

    const closeCreateModal = () => {
        if (creating) return

        setShowCreateModal(false)
        setForm(initialForm)
        setConfirmPassword('')
        setCreateError('')
        setShowPassword(false)
    }

    const handleCreateUser = async (
        event: FormEvent<HTMLFormElement>,
    ) => {
        event.preventDefault()

        setCreateError('')
        setSuccessMessage('')

        if (form.password.length < 8) {
            setCreateError('Mật khẩu phải có ít nhất 8 ký tự.')
            return
        }

        if (form.password !== confirmPassword) {
            setCreateError('Mật khẩu xác nhận không khớp.')
            return
        }

        if (!form.email && !form.phone) {
            setCreateError(
                'Vui lòng nhập email hoặc số điện thoại.',
            )
            return
        }

        setCreating(true)

        try {
            const request: CreateUserRequest = {
                username: form.username.trim(),
                password: form.password,
                fullName: form.fullName.trim(),
                email: form.email?.trim() || null,
                phone: form.phone?.trim() || null,
            }

            await userManagementService.createStaff(request)

            setShowCreateModal(false)
            setForm(initialForm)
            setConfirmPassword('')
            setShowPassword(false)

            setSuccessMessage(
                'Tạo tài khoản nhân viên thành công.',
            )

            setKeyword('')

            if (activeTab === 'STAFF' && page === 0) {
                await loadUsers()
            } else {
                setActiveTab('STAFF')
                setPage(0)
            }
        } catch (requestError) {
            setCreateError(getErrorMessage(requestError))
        } finally {
            setCreating(false)
        }
    }

    const handleChangeTab = (tab: AccountTab) => {
        if (tab === activeTab) return

        setActiveTab(tab)
        setPage(0)
        setKeyword('')
        setError('')
    }

    const handlePreviousPage = () => {
        if (page > 0) {
            setPage((current) => current - 1)
        }
    }

    const handleNextPage = () => {
        if (pageData && page < pageData.totalPages - 1) {
            setPage((current) => current + 1)
        }
    }

    return (
        <>
            <div className="space-y-4 sm:space-y-6">
                {/* Tiêu đề và thao tác */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2.5 sm:items-center">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                            <Users size={21} />
                        </div>

                        <div className="min-w-0">
                            <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
                                Quản lý tài khoản
                            </h1>

                            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                                Quản lý tài khoản và phân công nhiệm vụ nhân viên
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                        <button
                            type="button"
                            onClick={() => {
                                setCreateError('')
                                setSuccessMessage('')
                                setShowCreateModal(true)
                            }}
                            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 sm:px-4"
                        >
                            <Plus size={17} />
                            <span>Tạo tài khoản</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => void loadUsers()}
                            disabled={loading}
                            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:px-4"
                        >
                            <RefreshCw
                                size={16}
                                className={loading ? 'animate-spin' : ''}
                            />
                            <span>Làm mới</span>
                        </button>
                    </div>
                </div>

                {/* Thông báo thành công */}
                {successMessage && (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-green-200 bg-green-50 px-3.5 py-3 text-xs text-green-700 sm:px-4 sm:text-sm">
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

                {/* Thống kê */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5">
                        <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-xs text-slate-500 sm:text-sm">
                                    Tổng số trong nhóm
                                </p>

                                <p className="mt-1.5 text-xl font-bold text-slate-900 sm:mt-2 sm:text-2xl">
                                    {pageData?.totalElements ?? '—'}
                                </p>
                            </div>

                            <div className="hidden rounded-lg bg-blue-50 p-3 text-blue-700 sm:block">
                                <Users size={22} />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5">
                        <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-xs text-slate-500 sm:text-sm">
                                    Đang hiển thị
                                </p>

                                <p className="mt-1.5 text-xl font-bold text-slate-900 sm:mt-2 sm:text-2xl">
                                    {users.length}
                                </p>
                            </div>

                            <div className="hidden rounded-lg bg-green-50 p-3 text-green-700 sm:block">
                                <UserRound size={22} />
                            </div>
                        </div>
                    </div>

                    <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:col-span-1 sm:p-5">
                        <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-xs text-slate-500 sm:text-sm">
                                    Trang hiện tại
                                </p>

                                <p className="mt-1.5 text-xl font-bold text-slate-900 sm:mt-2 sm:text-2xl">
                                    {pageData ? pageData.number + 1 : '—'}

                                    <span className="ml-1 text-sm font-medium text-slate-400 sm:text-base">
                                        / {pageData?.totalPages ?? '—'}
                                    </span>
                                </p>
                            </div>

                            <div className="hidden rounded-lg bg-violet-50 p-3 text-violet-700 sm:block">
                                <CalendarDays size={22} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Hai nhóm tài khoản */}
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm sm:flex sm:flex-wrap">
                    <button
                        type="button"
                        onClick={() => handleChangeTab('RELATIVE')}
                        className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-4 sm:py-2.5 sm:text-sm ${
                            activeTab === 'RELATIVE'
                                ? 'bg-blue-600 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                        <Users size={17} className="shrink-0" />
                        <span>Thân nhân</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleChangeTab('STAFF')}
                        className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-4 sm:py-2.5 sm:text-sm ${
                            activeTab === 'STAFF'
                                ? 'bg-blue-600 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                        <UserRound size={17} className="shrink-0" />
                        <span>Cán bộ đơn vị</span>
                    </button>
                </div>

                {/* Danh sách tài khoản */}
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    {/* Tiêu đề danh sách và tìm kiếm */}
                    <div className="flex flex-col gap-3 border-b border-slate-100 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                        <div className="min-w-0">
                            <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                                {activeTab === 'RELATIVE'
                                    ? 'Danh sách thân nhân quân nhân'
                                    : 'Danh sách cán bộ đơn vị'}
                            </h2>

                            <p className="mt-1 text-xs text-slate-500">
                                {activeTab === 'RELATIVE'
                                    ? 'Các tài khoản được đăng ký với vai trò thân nhân quân nhân'
                                    : 'Các tài khoản được phân công nhiệm vụ quản lý đơn vị'}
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
                                onChange={(event) =>
                                    setKeyword(event.target.value)
                                }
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

                    {/* Đang tải */}
                    {loading ? (
                        <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-4 text-slate-500">
                            <RefreshCw
                                size={24}
                                className="animate-spin"
                            />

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
                                onClick={() => void loadUsers()}
                                className="min-h-[40px] rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                            >
                                Thử tải lại
                            </button>
                        </div>
                    ) : filteredUsers.length === 0 ? (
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
                            {/* Mobile / Tablet cards */}
                            <div className="divide-y divide-slate-100 lg:hidden">
                                {filteredUsers.map((user) => {
                                    const isAdmin = (user.roleCodes ?? []).includes('ADMIN')
                                    const isRelative = (user.roleCodes ?? []).includes('RELATIVE')

                                    return (
                                        <div
                                            key={`mobile-${user.id}`}
                                            className="space-y-3 p-3.5 sm:p-4"
                                        >
                                            <div className="flex items-start justify-between gap-2.5">
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700">
                                                        {user.fullName
                                                            ?.charAt(0)
                                                            ?.toUpperCase() || 'U'}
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
                                                    <Mail
                                                        size={14}
                                                        className="shrink-0 text-slate-400"
                                                    />
                                                    <span>{user.email || 'Chưa cập nhật'}</span>
                                                </p>

                                                <p className="flex items-center gap-2">
                                                    <Phone
                                                        size={14}
                                                        className="shrink-0 text-slate-400"
                                                    />
                                                    <span>{user.phone || 'Chưa cập nhật'}</span>
                                                </p>
                                            </div>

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

                                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                                                <span>
                                                    Đăng nhập: {formatDate(user.lastLoginAt)}
                                                </span>
                                                <span>
                                                    Tạo: {formatDate(user.createdAt)}
                                                </span>
                                            </div>

                                            <div className="pt-0.5">
                                                {isAdmin ? (
                                                    <span className="text-xs font-semibold text-purple-700">
                                                        Toàn quyền
                                                    </span>
                                                ) : isRelative ? (
                                                    <span className="text-xs text-slate-400">
                                                        Không áp dụng phân quyền
                                                    </span>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedUser(user)}
                                                        className="inline-flex min-h-[38px] w-full items-center justify-center rounded-lg border border-blue-200 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                                                    >
                                                        Phân quyền
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>

                            {/* Desktop table */}
                            <div className="hidden overflow-x-auto lg:block">
                                <table className="w-full min-w-[1050px] text-left text-sm">
                                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                        <tr>
                                            <th className="px-5 py-3 font-semibold">
                                                Tài khoản
                                            </th>

                                            <th className="px-5 py-3 font-semibold">
                                                Liên hệ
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

                                            <th className="px-5 py-3 font-semibold">
                                                Ngày tạo
                                            </th>

                                            <th className="px-5 py-3 font-semibold">
                                                Phân công
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-slate-100">
                                        {filteredUsers.map((user) => (
                                            <tr
                                                key={user.id}
                                                className="transition hover:bg-slate-50"
                                            >
                                                {/* Tài khoản */}
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 font-semibold text-blue-700">
                                                            {user.fullName
                                                                ?.charAt(0)
                                                                ?.toUpperCase() || 'U'}
                                                        </div>

                                                        <div>
                                                            <p className="font-semibold text-slate-800">
                                                                {user.fullName}
                                                            </p>

                                                            <p className="mt-0.5 text-xs text-slate-500">
                                                                @{user.username || '—'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Liên hệ */}
                                                <td className="px-5 py-4">
                                                    <div className="space-y-1.5">
                                                        <p className="flex items-center gap-2 text-slate-600">
                                                            <Mail
                                                                size={14}
                                                                className="text-slate-400"
                                                            />
                                                            {user.email || 'Chưa cập nhật'}
                                                        </p>

                                                        <p className="flex items-center gap-2 text-slate-600">
                                                            <Phone
                                                                size={14}
                                                                className="text-slate-400"
                                                            />
                                                            {user.phone || 'Chưa cập nhật'}
                                                        </p>
                                                    </div>
                                                </td>

                                                {/* Vai trò */}
                                                <td className="px-5 py-4">
                                                    <div className="flex max-w-xs flex-wrap gap-1.5">
                                                        {(user.roleCodes ?? []).length > 0 ? (
                                                            user.roleCodes.map((roleCode) => (
                                                                <span
                                                                    key={roleCode}
                                                                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                                                        roleCode === 'ADMIN'
                                                                            ? 'bg-purple-100 text-purple-700'
                                                                            : roleCode === 'RELATIVE'
                                                                                ? 'bg-blue-50 text-blue-700'
                                                                                : 'bg-amber-50 text-amber-700'
                                                                    }`}
                                                                    title={roleCode}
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
                                                </td>

                                                {/* Trạng thái */}
                                                <td className="px-5 py-4">
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${getStatusClass(user.status)}`}
                                                    >
                                                        {getStatusLabel(user.status)}
                                                    </span>
                                                </td>

                                                {/* Đăng nhập gần nhất */}
                                                <td className="px-5 py-4 text-slate-600">
                                                    {formatDate(user.lastLoginAt)}
                                                </td>

                                                {/* Ngày tạo */}
                                                <td className="px-5 py-4 text-slate-600">
                                                    {formatDate(user.createdAt)}
                                                </td>

                                                {/* Phân công */}
                                                <td className="px-5 py-4">
                                                    {(user.roleCodes ?? []).includes('ADMIN') ? (
                                                        <span className="text-xs font-semibold text-purple-700">
                                                            Toàn quyền
                                                        </span>
                                                    ) : (user.roleCodes ?? []).includes('RELATIVE') ? (
                                                        <span className="text-xs text-slate-400">
                                                            Không áp dụng
                                                        </span>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedUser(user)}
                                                            className="rounded-lg border border-blue-200 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                                                        >
                                                            Phân quyền
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Phân trang */}
                            <div className="flex flex-col gap-3 border-t border-slate-100 px-3.5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
                                <p className="text-center text-xs text-slate-500 sm:text-left sm:text-sm">
                                    Hiển thị {filteredUsers.length} tài khoản trên trang này
                                    {' · '}
                                    Tổng {pageData?.totalElements ?? 0} tài khoản
                                </p>

                                <div className="flex items-center justify-between gap-2 sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={handlePreviousPage}
                                        disabled={page === 0 || loading}
                                        className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-initial sm:text-sm"
                                    >
                                        <ChevronLeft size={16} />
                                        <span>Trước</span>
                                    </button>

                                    <span className="px-2 text-xs text-slate-600 sm:text-sm">
                                        {pageData ? pageData.number + 1 : 1}
                                        {' / '}
                                        {pageData?.totalPages ?? 1}
                                    </span>

                                    <button
                                        type="button"
                                        onClick={handleNextPage}
                                        disabled={
                                            !pageData ||
                                            page >= pageData.totalPages - 1 ||
                                            loading
                                        }
                                        className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-initial sm:text-sm"
                                    >
                                        <span>Sau</span>
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Modal tạo tài khoản */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
                    <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-6">
                        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                                Tạo tài khoản cán bộ
                            </h2>

                            <button
                                type="button"
                                onClick={closeCreateModal}
                                disabled={creating}
                                aria-label="Đóng"
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form
                            onSubmit={(event) => void handleCreateUser(event)}
                            className="mt-4 space-y-3.5 sm:space-y-4"
                        >
                            {createError && (
                                <div className="break-words rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 sm:text-sm">
                                    {createError}
                                </div>
                            )}

                            <div>
                                <label
                                    htmlFor="create-fullname"
                                    className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
                                >
                                    Họ và tên <span className="text-red-500">*</span>
                                </label>
                                <input
                                    id="create-fullname"
                                    required
                                    value={form.fullName}
                                    onChange={(event) =>
                                        updateForm('fullName', event.target.value)
                                    }
                                    placeholder="Nhập họ và tên..."
                                    className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="create-username"
                                    className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
                                >
                                    Tên đăng nhập <span className="text-red-500">*</span>
                                </label>
                                <input
                                    id="create-username"
                                    required
                                    value={form.username}
                                    onChange={(event) =>
                                        updateForm('username', event.target.value)
                                    }
                                    placeholder="Nhập tên đăng nhập..."
                                    className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="create-password"
                                        className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
                                    >
                                        Mật khẩu <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="create-password"
                                            type={showPassword ? 'text' : 'password'}
                                            required
                                            value={form.password}
                                            onChange={(event) =>
                                                updateForm('password', event.target.value)
                                            }
                                            placeholder="Ít nhất 8 ký tự"
                                            className="min-h-[40px] w-full rounded-lg border border-slate-300 py-2 pl-3 pr-10 text-sm outline-none focus:border-blue-500"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowPassword((current) => !current)
                                            }
                                            aria-label="Ẩn hoặc hiện mật khẩu"
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                        >
                                            {showPassword ? (
                                                <EyeOff size={17} />
                                            ) : (
                                                <Eye size={17} />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="create-confirm-password"
                                        className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
                                    >
                                        Xác nhận mật khẩu{' '}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        id="create-confirm-password"
                                        type={showPassword ? 'text' : 'password'}
                                        required
                                        value={confirmPassword}
                                        onChange={(event) =>
                                            setConfirmPassword(event.target.value)
                                        }
                                        placeholder="Nhập lại mật khẩu..."
                                        className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="create-email"
                                        className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
                                    >
                                        Email
                                    </label>
                                    <input
                                        id="create-email"
                                        type="email"
                                        value={form.email ?? ''}
                                        onChange={(event) =>
                                            updateForm('email', event.target.value)
                                        }
                                        placeholder="ten@donvi.vn"
                                        className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="create-phone"
                                        className="mb-1 block text-xs font-medium text-slate-700 sm:text-sm"
                                    >
                                        Số điện thoại
                                    </label>
                                    <input
                                        id="create-phone"
                                        type="tel"
                                        value={form.phone ?? ''}
                                        onChange={(event) =>
                                            updateForm('phone', event.target.value)
                                        }
                                        placeholder="09xxxxxxxx"
                                        className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={closeCreateModal}
                                    disabled={creating}
                                    className="inline-flex min-h-[40px] w-full items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
                                >
                                    Hủy
                                </button>

                                <button
                                    type="submit"
                                    disabled={creating}
                                    className="inline-flex min-h-[40px] w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 sm:w-auto"
                                >
                                    {creating ? 'Đang tạo...' : 'Tạo tài khoản'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal phân quyền */}
            {selectedUser && (
                <UserRoleManagementModal
                    user={selectedUser}
                    onClose={() => setSelectedUser(null)}
                    onUpdated={() => {
                        setSelectedUser(null)
                        void loadUsers()
                    }}
                />
            )}
        </>
    )
}

export default UserManagementPage