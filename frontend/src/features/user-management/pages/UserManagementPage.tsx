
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

    /**
     * Tải danh sách tài khoản theo tab hiện tại.
     */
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

    /**
     * TỰ ĐỘNG TẢI DỮ LIỆU
     *
     * Đây là phần trước đó còn thiếu khiến trang chỉ hiển thị
     * vòng xoay mà không gửi request đến backend.
     *
     * Khi mở trang, chuyển tab hoặc chuyển trang,
     * loadUsers sẽ tự động được gọi.
     */
    useEffect(() => {
        void loadUsers()
    }, [loadUsers])

    /**
     * Tìm kiếm trên danh sách đã tải về.
     */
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

    /**
     * Cập nhật dữ liệu biểu mẫu.
     */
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

    /**
     * Đóng modal tạo tài khoản.
     */
    const closeCreateModal = () => {
        if (creating) return

        setShowCreateModal(false)
        setForm(initialForm)
        setConfirmPassword('')
        setCreateError('')
        setShowPassword(false)
    }

    /**
     * Tạo tài khoản nhân viên.
     */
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

            // Chuyển sang tab cán bộ đơn vị.
            setKeyword('')

            if (activeTab === 'STAFF' && page === 0) {
                // Đang ở đúng tab và trang đầu: tải lại ngay.
                await loadUsers()
            } else {
                // Trường hợp khác: useEffect tự tải lại sau khi đổi state.
                setActiveTab('STAFF')
                setPage(0)
            }
        } catch (requestError) {
            setCreateError(getErrorMessage(requestError))
        } finally {
            setCreating(false)
        }
    }

    /**
     * Chuyển tab tài khoản.
     */
    const handleChangeTab = (tab: AccountTab) => {
        if (tab === activeTab) return

        setActiveTab(tab)
        setPage(0)
        setKeyword('')
        setError('')
    }

    /**
     * Chuyển trang trước.
     */
    const handlePreviousPage = () => {
        if (page > 0) {
            setPage((current) => current - 1)
        }
    }

    /**
     * Chuyển trang sau.
     */
    const handleNextPage = () => {
        if (pageData && page < pageData.totalPages - 1) {
            setPage((current) => current + 1)
        }
    }

    return (
        <>
            <div className="space-y-6">

                {/* Tiêu đề và thao tác */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                            <Users size={21} />
                        </div>

                        <div>
                            <h1 className="text-xl font-bold text-slate-900">
                                Quản lý tài khoản
                            </h1>

                            <p className="mt-0.5 text-sm text-slate-500">
                                Quản lý tài khoản và phân công nhiệm vụ nhân viên
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                setCreateError('')
                                setSuccessMessage('')
                                setShowCreateModal(true)
                            }}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
                        >
                            <Plus size={17} />
                            Tạo tài khoản
                        </button>

                        <button
                            type="button"
                            onClick={() => void loadUsers()}
                            disabled={loading}
                            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                        >
                            <RefreshCw
                                size={16}
                                className={loading ? 'animate-spin' : ''}
                            />
                            Làm mới
                        </button>
                    </div>
                </div>

                {/* Thông báo thành công */}
                {successMessage && (
                    <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                        {successMessage}
                    </div>
                )}

                {/* Thống kê */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Tổng số trong nhóm
                                </p>

                                <p className="mt-2 text-2xl font-bold text-slate-900">
                                    {pageData?.totalElements ?? '—'}
                                </p>
                            </div>

                            <div className="rounded-lg bg-blue-50 p-3 text-blue-700">
                                <Users size={22} />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Đang hiển thị
                                </p>

                                <p className="mt-2 text-2xl font-bold text-slate-900">
                                    {users.length}
                                </p>
                            </div>

                            <div className="rounded-lg bg-green-50 p-3 text-green-700">
                                <UserRound size={22} />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">
                                    Trang hiện tại
                                </p>

                                <p className="mt-2 text-2xl font-bold text-slate-900">
                                    {pageData ? pageData.number + 1 : '—'}

                                    <span className="ml-1 text-base font-medium text-slate-400">
                                        / {pageData?.totalPages ?? '—'}
                                    </span>
                                </p>
                            </div>

                            <div className="rounded-lg bg-violet-50 p-3 text-violet-700">
                                <CalendarDays size={22} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Hai nhóm tài khoản */}
                <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
                    <button
                        type="button"
                        onClick={() => handleChangeTab('RELATIVE')}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${activeTab === 'RELATIVE'
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'text-slate-600 hover:bg-slate-100'
                            }`}
                    >
                        <Users size={17} />
                        Thân nhân
                    </button>

                    <button
                        type="button"
                        onClick={() => handleChangeTab('STAFF')}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${activeTab === 'STAFF'
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'text-slate-600 hover:bg-slate-100'
                            }`}
                    >
                        <UserRound size={17} />
                        Cán bộ đơn vị
                    </button>
                </div>

                {/* Danh sách tài khoản */}
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                    {/* Tiêu đề danh sách và tìm kiếm */}
                    <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="font-semibold text-slate-900">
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
                                className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                    </div>

                    {/* Thông báo lỗi */}
                    {error && (
                        <div className="m-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    {/* Đang tải */}
                    {loading ? (
                        <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-slate-500">
                            <RefreshCw
                                size={24}
                                className="animate-spin"
                            />

                            <p className="text-sm">
                                Đang tải danh sách tài khoản...
                            </p>
                        </div>
                    ) : error ? (
                        <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-4 text-center">
                            <p className="font-medium text-red-700">
                                Không thể tải danh sách tài khoản
                            </p>

                            <button
                                type="button"
                                onClick={() => void loadUsers()}
                                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                            >
                                Thử tải lại
                            </button>
                        </div>
                    ) : filteredUsers.length === 0 ? (
                        <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-4 text-center">
                            <div className="rounded-full bg-slate-100 p-4 text-slate-400">
                                <Users size={28} />
                            </div>

                            <p className="font-medium text-slate-700">
                                {keyword
                                    ? 'Không tìm thấy tài khoản phù hợp'
                                    : 'Chưa có tài khoản nào'}
                            </p>

                            <p className="text-sm text-slate-500">
                                {keyword
                                    ? 'Thử tìm kiếm bằng từ khóa khác.'
                                    : 'Danh sách tài khoản hiện đang trống.'}
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Bảng tài khoản */}
                            <div className="overflow-x-auto">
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
                                                                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${roleCode === 'ADMIN'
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

                                                {/* Phân công: ADMIN đã có toàn quyền, không mở chức năng phân quyền */}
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
                            <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-sm text-slate-500">
                                    Hiển thị {filteredUsers.length} tài khoản trên trang này
                                    {' · '}
                                    Tổng {pageData?.totalElements ?? 0} tài khoản
                                </p>

                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={handlePreviousPage}
                                        disabled={page === 0 || loading}
                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <ChevronLeft size={16} />
                                        Trước
                                    </button>

                                    <span className="px-2 text-sm text-slate-600">
                                        {pageData
                                            ? pageData.number + 1
                                            : 1}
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
                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        Sau
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* Modal tạo tài khoản */}
                {showCreateModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
                        <div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-xl">

                            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900">
                                        Tạo tài khoản nhân viên
                                    </h2>

                                    <p className="mt-1 text-sm text-slate-500">
                                        Nhập thông tin để tạo tài khoản mới
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={closeCreateModal}
                                    disabled={creating}
                                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
                                    aria-label="Đóng"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <form
                                onSubmit={handleCreateUser}
                                className="space-y-4 p-6"
                            >
                                {createError && (
                                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                        {createError}
                                    </div>
                                )}

                                {/* Họ và tên */}
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                        Họ và tên <span className="text-red-500">*</span>
                                    </label>

                                    <input
                                        required
                                        maxLength={150}
                                        value={form.fullName}
                                        onChange={(event) =>
                                            updateForm('fullName', event.target.value)
                                        }
                                        placeholder="Nhập họ và tên nhân viên"
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    />
                                </div>

                                {/* Tên đăng nhập */}
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                        Tên đăng nhập <span className="text-red-500">*</span>
                                    </label>

                                    <input
                                        required
                                        maxLength={100}
                                        value={form.username}
                                        onChange={(event) =>
                                            updateForm('username', event.target.value)
                                        }
                                        placeholder="Ví dụ: nguyenvana"
                                        autoComplete="username"
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    />
                                </div>

                                {/* Mật khẩu */}
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                        Mật khẩu <span className="text-red-500">*</span>
                                    </label>

                                    <div className="relative">
                                        <input
                                            required
                                            minLength={8}
                                            maxLength={100}
                                            type={showPassword ? 'text' : 'password'}
                                            value={form.password}
                                            onChange={(event) =>
                                                updateForm('password', event.target.value)
                                            }
                                            placeholder="Ít nhất 8 ký tự"
                                            autoComplete="new-password"
                                            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 pr-11 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                        />

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowPassword((value) => !value)
                                            }
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                                            aria-label={
                                                showPassword
                                                    ? 'Ẩn mật khẩu'
                                                    : 'Hiện mật khẩu'
                                            }
                                        >
                                            {showPassword
                                                ? <EyeOff size={18} />
                                                : <Eye size={18} />}
                                        </button>
                                    </div>
                                </div>

                                {/* Xác nhận mật khẩu */}
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                        Xác nhận mật khẩu <span className="text-red-500">*</span>
                                    </label>

                                    <input
                                        required
                                        type={showPassword ? 'text' : 'password'}
                                        value={confirmPassword}
                                        onChange={(event) =>
                                            setConfirmPassword(event.target.value)
                                        }
                                        placeholder="Nhập lại mật khẩu"
                                        autoComplete="new-password"
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    />
                                </div>

                                {/* Email và số điện thoại */}
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div>
                                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                            Email
                                        </label>

                                        <input
                                            type="email"
                                            maxLength={150}
                                            value={form.email ?? ''}
                                            onChange={(event) =>
                                                updateForm('email', event.target.value)
                                            }
                                            placeholder="name@example.com"
                                            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                            Số điện thoại
                                        </label>

                                        <input
                                            type="tel"
                                            maxLength={20}
                                            value={form.phone ?? ''}
                                            onChange={(event) =>
                                                updateForm('phone', event.target.value)
                                            }
                                            placeholder="Nhập số điện thoại"
                                            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                        />
                                    </div>
                                </div>

                                <p className="text-xs text-slate-500">
                                    Cần cung cấp ít nhất email hoặc số điện thoại để tạo tài khoản.
                                </p>

                                {/* Nút thao tác */}
                                <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={closeCreateModal}
                                        disabled={creating}
                                        className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                    >
                                        Hủy
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={creating}
                                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {creating && (
                                            <RefreshCw
                                                size={16}
                                                className="animate-spin"
                                            />
                                        )}

                                        {creating
                                            ? 'Đang tạo...'
                                            : 'Tạo tài khoản'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>

            {/* Modal phân quyền */}
            {selectedUser && (
                <UserRoleManagementModal
                    user={selectedUser}
                    onClose={() => setSelectedUser(null)}
                    onUpdated={() => {
                        void loadUsers()
                    }}
                />
            )}
        </>
    )
}

export default UserManagementPage
