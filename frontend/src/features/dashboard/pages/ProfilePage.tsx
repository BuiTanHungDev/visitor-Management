
import { useEffect, useState } from 'react'
import {
    UserRound,
    Mail,
    AtSign,
    ShieldCheck,
    KeyRound,
    CheckCircle2,
    XCircle,
    LockKeyhole,
    Clock,
} from 'lucide-react'

import { useAuth } from '../../../features/auth/context/AuthContext'
import authService from '../../../services/auth/authService'
// =====================================================
// NHÃN VAI TRÒ
// =====================================================

const ROLE_LABELS: Record<string, string> = {
    ADMIN: 'Quản trị hệ thống',
    APPROVER: 'Người phê duyệt',
    COMMANDER: 'Chỉ huy',
    COORDINATOR: 'Đầu mối đơn vị',
    DUTY_OFFICER: 'Cán bộ trực ban',
    GATE_OFFICER: 'Cán bộ cổng chính',
    REGISTRATION_OFFICER: 'Cán bộ tiếp nhận đăng ký',
    RELATIVE: 'Thân nhân quân nhân',
}

// =====================================================
// CẤU HÌNH TRẠNG THÁI TÀI KHOẢN
// =====================================================

const STATUS_CONFIG = {
    ACTIVE: {
        label: 'Đang hoạt động',
        className: 'bg-green-100 text-green-700 border-green-200',
        icon: CheckCircle2,
    },
    INACTIVE: {
        label: 'Không hoạt động',
        className: 'bg-gray-100 text-gray-600 border-gray-200',
        icon: XCircle,
    },
    LOCKED: {
        label: 'Đã khóa',
        className: 'bg-red-100 text-red-700 border-red-200',
        icon: LockKeyhole,
    },
    PENDING: {
        label: 'Chờ kích hoạt',
        className: 'bg-amber-100 text-amber-700 border-amber-200',
        icon: Clock,
    },
} as const

// =====================================================
// NHÓM QUYỀN VÀ TÊN HIỂN THỊ TIẾNG VIỆT
// =====================================================

const PERMISSION_GROUPS: {
    title: string
    permissions: Record<string, string>
}[] = [
        {
            title: 'Quản lý người dùng',
            permissions: {
                USER_VIEW: 'Xem danh sách tài khoản',
                USER_CREATE: 'Tạo tài khoản',
                USER_UPDATE: 'Cập nhật tài khoản',
                USER_DELETE: 'Xóa tài khoản',
            },
        },
        {
            title: 'Quản lý thân nhân',
            permissions: {
                VISITOR_VIEW: 'Xem danh sách thân nhân',
                VISITOR_CREATE: 'Thêm thân nhân',
                VISITOR_UPDATE: 'Cập nhật thông tin thân nhân',
                VISITOR_DELETE: 'Xóa thông tin thân nhân',
            },
        },
        {
            title: 'Quản lý quân nhân',
            permissions: {
                SOLDIER_VIEW: 'Xem danh sách quân nhân',
                SOLDIER_CREATE: 'Thêm quân nhân',
                SOLDIER_UPDATE: 'Cập nhật thông tin quân nhân',
                SOLDIER_DELETE: 'Xóa quân nhân',
            },
        },
        {
            title: 'Đăng ký thăm khách',
            permissions: {
                REGISTRATION_VIEW: 'Xem hồ sơ đăng ký',
                REGISTRATION_CREATE: 'Tạo hồ sơ đăng ký',
                REGISTRATION_UPDATE: 'Cập nhật hồ sơ đăng ký',
                REGISTRATION_DELETE: 'Xóa hồ sơ đăng ký',
                REGISTRATION_REVIEW: 'Tiếp nhận và xem xét hồ sơ',
                REGISTRATION_VERIFY: 'Xác minh hồ sơ đăng ký',
            },
        },
        {
            title: 'Phê duyệt hồ sơ',
            permissions: {
                APPROVAL_VIEW: 'Xem hồ sơ chờ phê duyệt',
                APPROVAL_APPROVE: 'Phê duyệt hồ sơ',
                APPROVAL_REJECT: 'Từ chối hồ sơ',
            },
        },
        {
            title: 'Quản lý đơn vị',
            permissions: {
                ORGANIZATION_VIEW: 'Xem cơ cấu tổ chức',
                ORGANIZATION_CREATE: 'Thêm đơn vị',
                ORGANIZATION_UPDATE: 'Cập nhật thông tin đơn vị',
                ORGANIZATION_DELETE: 'Xóa đơn vị',
                ORGANIZATION_ASSIGNMENT_MANAGE: 'Quản lý phân công cán bộ',
            },
        },
        {
            title: 'Điều phối nghiệp vụ',
            permissions: {
                COORDINATION_VIEW: 'Xem thông tin điều phối',
                COORDINATION_CREATE: 'Tạo nội dung điều phối',
                COORDINATION_UPDATE: 'Cập nhật nội dung điều phối',
                COORDINATION_DELETE: 'Xóa nội dung điều phối',
            },
        },
        {
            title: 'Nghiệp vụ cổng chính',
            permissions: {
                GATE_VIEW: 'Xem thông tin kiểm soát cổng',
                GATE_VERIFY: 'Xác minh thân nhân tại cổng',
                GATE_EXIT_CONFIRM: 'Xác nhận thân nhân ra cổng chính',
            },
        },
        {
            title: 'Nghiệp vụ đơn vị',
            permissions: {
                UNIT_EXIT_CONFIRM: 'Xác nhận thân nhân rời đơn vị',
            },
        },
        {
            title: 'Thông báo',
            permissions: {
                NOTIFICATION_VIEW: 'Xem thông báo',
                NOTIFICATION_CREATE: 'Tạo thông báo',
            },
        },
        {
            title: 'Nhật ký hoạt động',
            permissions: {
                AUDIT_VIEW: 'Xem nhật ký hoạt động hệ thống',
            },
        },
    ]

// =====================================================
// HÀM LẤY TÊN QUYỀN
// =====================================================

const getPermissionLabel = (permission: string): string => {
    for (const group of PERMISSION_GROUPS) {
        const label = group.permissions[permission]

        if (label) {
            return label
        }
    }

    return permission
}

// =====================================================
// THẺ THÔNG TIN
// =====================================================

function InfoCard({
    label,
    value,
    icon: Icon,
}: {
    label: string
    value: string
    icon: typeof UserRound
}) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-slate-500">
                <Icon size={17} />
                <span className="text-sm">{label}</span>
            </div>

            <p className="mt-3 break-words font-semibold text-slate-900">
                {value}
            </p>
        </div>
    )
}

// =====================================================
// TRANG THÔNG TIN TÀI KHOẢN
// =====================================================
function getApiErrorMessage(
    error: unknown,
    fallback: string,
): string {
    if (typeof error === 'object' && error !== null) {
        const apiError = error as {
            response?: {
                data?: {
                    message?: unknown
                    detail?: unknown
                    error?: unknown
                }
            }
            message?: unknown
        }

        const responseData = apiError.response?.data

        if (typeof responseData?.message === 'string') {
            return responseData.message
        }

        if (typeof responseData?.detail === 'string') {
            return responseData.detail
        }

        if (typeof responseData?.error === 'string') {
            return responseData.error
        }

        if (typeof apiError.message === 'string') {
            return apiError.message
        }
    }

    return fallback
}
function ProfilePage() {
    const { user, refreshCurrentUser } = useAuth()

    const [isEditingProfile, setIsEditingProfile] = useState(false)
    const [isChangingPassword, setIsChangingPassword] = useState(false)
    const [isSavingProfile, setIsSavingProfile] = useState(false)
    const [isSavingPassword, setIsSavingPassword] = useState(false)

    const [fullName, setFullName] = useState('')
    const [email, setEmail] = useState('')
    const [phone, setPhone] = useState('')

    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')

    const [profileMessage, setProfileMessage] = useState('')
    const [passwordMessage, setPasswordMessage] = useState('')

    const [profileError, setProfileError] = useState(false)
    const [passwordError, setPasswordError] = useState(false)

    useEffect(() => {
        if (user) {
            setFullName(user.fullName || '')
            setEmail(user.email || '')
            setPhone(user.phone || '')
        }
    }, [user])

    const handleUpdateProfile = async (
        event: React.FormEvent<HTMLFormElement>,
    ) => {
        event.preventDefault()

        setProfileMessage('')
        setProfileError(false)

        if (!fullName.trim()) {
            setProfileError(true)
            setProfileMessage('Họ và tên không được để trống.')
            return
        }

        try {
            setIsSavingProfile(true)

            await authService.updateProfile({
                fullName: fullName.trim(),
                email: email.trim() || null,
                phone: phone.trim() || null,
            })

            await refreshCurrentUser()

            setIsEditingProfile(false)
            setProfileMessage('Cập nhật thông tin tài khoản thành công.')
        } catch (error) {
            setProfileError(true)
            setProfileMessage(
                getApiErrorMessage(
                    error,
                    'Không thể cập nhật thông tin tài khoản.',
                ),
            )
        } finally {
            setIsSavingProfile(false)
        }
    }

    const handleChangePassword = async (
        event: React.FormEvent<HTMLFormElement>,
    ) => {
        event.preventDefault()

        setPasswordMessage('')
        setPasswordError(false)

        if (newPassword.length < 8) {
            setPasswordError(true)
            setPasswordMessage('Mật khẩu mới phải có ít nhất 8 ký tự.')
            return
        }

        if (newPassword !== confirmPassword) {
            setPasswordError(true)
            setPasswordMessage('Mật khẩu xác nhận không khớp.')
            return
        }

        try {
            setIsSavingPassword(true)

            await authService.changePassword({
                currentPassword,
                newPassword,
            })

            setCurrentPassword('')
            setNewPassword('')
            setConfirmPassword('')
            setIsChangingPassword(false)

            setPasswordMessage('Đổi mật khẩu thành công.')
        } catch (error) {
            setPasswordError(true)
            setPasswordMessage(
                getApiErrorMessage(
                    error,
                    'Không thể đổi mật khẩu.',
                ),
            )
        } finally {
        setIsSavingPassword(false)
    }
}

if (!user) {
    return null
}

const roles = user.roles ?? []
const permissions = user.permissions ?? []

const status = STATUS_CONFIG[
    user.status as keyof typeof STATUS_CONFIG
] ?? {
    label: user.status || 'Chưa xác định',
    className: 'bg-gray-100 text-gray-600 border-gray-200',
    icon: ShieldCheck,
}

const StatusIcon = status.icon

return (
    <div className="mx-auto max-w-5xl space-y-6">

        {/* TIÊU ĐỀ */}
        <section>
            <h1 className="text-2xl font-bold text-slate-900">
                Thông tin tài khoản
            </h1>

            <p className="mt-2 text-sm text-slate-500">
                Xem thông tin cá nhân, trạng thái và quyền sử dụng
                hệ thống của bạn.
            </p>
        </section>

        {/* THÔNG TIN NHẬN DIỆN */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="bg-gradient-to-r from-blue-900 to-blue-700 px-6 py-7 text-white">
                <div className="flex flex-col items-center gap-4 sm:flex-row">

                    <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white/30 bg-white/15">
                        <UserRound size={38} />
                    </div>

                    <div className="text-center sm:text-left">
                        <h2 className="text-xl font-bold">
                            {user.fullName}
                        </h2>

                        <p className="mt-1 text-sm text-blue-100">
                            {user.username || 'Chưa thiết lập tên đăng nhập'}
                        </p>

                        {/* TRẠNG THÁI */}
                        <span
                            className={`mt-3 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${status.className}`}
                        >
                            <StatusIcon size={15} />
                            {status.label}
                        </span>
                    </div>
                </div>
            </div>

            <div className="grid gap-4 p-5 sm:grid-cols-2">

                <InfoCard
                    label="Mã tài khoản"
                    value={user.userId}
                    icon={KeyRound}
                />

                <InfoCard
                    label="Họ và tên"
                    value={user.fullName}
                    icon={UserRound}
                />

                <InfoCard
                    label="Tên đăng nhập"
                    value={user.username || 'Chưa thiết lập'}
                    icon={AtSign}
                />

                <InfoCard
                    label="Địa chỉ email"
                    value={user.email || 'Chưa cập nhật'}
                    icon={Mail}
                />
                <InfoCard
                    label="Số điện thoại"
                    value={user.phone || 'Chưa cập nhật'}
                    icon={AtSign}
                />
                {/* TRẠNG THÁI TÀI KHOẢN */}
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center gap-2 text-slate-500">
                        <ShieldCheck size={17} />
                        <span className="text-sm">
                            Trạng thái tài khoản
                        </span>
                    </div>

                    <div className="mt-3">
                        <span
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold ${status.className}`}
                        >
                            <StatusIcon size={16} />
                            {status.label}
                        </span>
                    </div>
                </div>
            </div>
        </section>
        {/* CẬP NHẬT THÔNG TIN CÁ NHÂN */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                    <h2 className="font-bold text-slate-900">
                        Thông tin cá nhân
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Cập nhật họ tên, email và số điện thoại của bạn.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setIsEditingProfile(!isEditingProfile)
                        setProfileMessage('')
                        setFullName(user.fullName || '')
                        setEmail(user.email || '')
                        setPhone(user.phone || '')
                    }}
                    className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
                >
                    {isEditingProfile ? 'Đóng chỉnh sửa' : 'Chỉnh sửa thông tin'}
                </button>
            </div>

            {profileMessage && (
                <p className={`mt-4 rounded-lg px-4 py-3 text-sm ${profileError
                    ? 'bg-red-50 text-red-700'
                    : 'bg-green-50 text-green-700'
                    }`}>
                    {profileMessage}
                </p>
            )}

            {isEditingProfile && (
                <form
                    onSubmit={handleUpdateProfile}
                    className="mt-5 space-y-4"
                >
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                            Họ và tên
                        </label>
                        <input
                            type="text"
                            value={fullName}
                            onChange={(event) => setFullName(event.target.value)}
                            maxLength={150}
                            required
                            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                            Địa chỉ email
                        </label>
                        <input
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            maxLength={150}
                            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                            Số điện thoại
                        </label>
                        <input
                            type="tel"
                            value={phone}
                            onChange={(event) => setPhone(event.target.value)}
                            maxLength={20}
                            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={() => setIsEditingProfile(false)}
                            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Hủy
                        </button>

                        <button
                            type="submit"
                            disabled={isSavingProfile}
                            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isSavingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
                        </button>
                    </div>
                </form>
            )}
        </section>

        {/* ĐỔI MẬT KHẨU */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                    <h2 className="font-bold text-slate-900">
                        Bảo mật tài khoản
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Thay đổi mật khẩu để bảo vệ tài khoản của bạn.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setIsChangingPassword(!isChangingPassword)
                        setPasswordMessage('')
                    }}
                    className="rounded-lg bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                    {isChangingPassword ? 'Đóng' : 'Đổi mật khẩu'}
                </button>
            </div>

            {passwordMessage && (
                <p className={`mt-4 rounded-lg px-4 py-3 text-sm ${passwordError
                    ? 'bg-red-50 text-red-700'
                    : 'bg-green-50 text-green-700'
                    }`}>
                    {passwordMessage}
                </p>
            )}

            {isChangingPassword && (
                <form
                    onSubmit={handleChangePassword}
                    className="mt-5 space-y-4"
                >
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                            Mật khẩu hiện tại
                        </label>
                        <input
                            type="password"
                            value={currentPassword}
                            onChange={(event) => setCurrentPassword(event.target.value)}
                            autoComplete="current-password"
                            required
                            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                            Mật khẩu mới
                        </label>
                        <input
                            type="password"
                            value={newPassword}
                            onChange={(event) => setNewPassword(event.target.value)}
                            minLength={8}
                            maxLength={100}
                            autoComplete="new-password"
                            required
                            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                        <p className="mt-1 text-xs text-slate-400">
                            Mật khẩu phải có từ 8 đến 100 ký tự.
                        </p>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-slate-700">
                            Xác nhận mật khẩu mới
                        </label>
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(event) => setConfirmPassword(event.target.value)}
                            autoComplete="new-password"
                            required
                            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={() => setIsChangingPassword(false)}
                            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Hủy
                        </button>

                        <button
                            type="submit"
                            disabled={isSavingPassword}
                            className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isSavingPassword ? 'Đang cập nhật...' : 'Xác nhận đổi mật khẩu'}
                        </button>
                    </div>
                </form>
            )}
        </section>
        {/* VAI TRÒ */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                    <ShieldCheck size={21} />
                </div>

                <div>
                    <h2 className="font-bold text-slate-900">
                        Vai trò được phân công
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Các nhóm chức năng tài khoản được phép sử dụng.
                    </p>
                </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
                {roles.length > 0 ? (
                    roles.map((role) => (
                        <span
                            key={role}
                            className="rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-800"
                        >
                            {ROLE_LABELS[role] ?? role}
                        </span>
                    ))
                ) : (
                    <p className="text-sm text-slate-500">
                        Tài khoản chưa được phân công vai trò.
                    </p>
                )}
            </div>
        </section>

        {/* QUYỀN SỬ DỤNG HỆ THỐNG */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="flex items-center gap-3">
                <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
                    <LockKeyhole size={21} />
                </div>

                <div>
                    <h2 className="font-bold text-slate-900">
                        Quyền sử dụng hệ thống
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Danh sách chức năng tài khoản được phép thực hiện.
                    </p>
                </div>
            </div>

            <div className="mt-5 space-y-5">

                {permissions.length > 0 ? (
                    PERMISSION_GROUPS.map((group) => {

                        const grantedPermissions = permissions.filter(
                            (permission) =>
                                Object.prototype.hasOwnProperty.call(
                                    group.permissions,
                                    permission,
                                ),
                        )

                        if (grantedPermissions.length === 0) {
                            return null
                        }

                        return (
                            <div key={group.title}>

                                <div className="mb-3 flex items-center justify-between">
                                    <h3 className="text-sm font-bold text-slate-800">
                                        {group.title}
                                    </h3>

                                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                                        {grantedPermissions.length} quyền
                                    </span>
                                </div>

                                <div className="grid gap-2 sm:grid-cols-2">
                                    {grantedPermissions.map((permission) => (
                                        <div
                                            key={permission}
                                            className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2.5"
                                        >
                                            <CheckCircle2
                                                size={16}
                                                className="shrink-0 text-emerald-600"
                                            />

                                            <span className="text-sm text-slate-700">
                                                {getPermissionLabel(permission)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )
                    })
                ) : (
                    <p className="text-sm text-slate-500">
                        Tài khoản chưa được cấp quyền sử dụng.
                    </p>
                )}

            </div>
        </section>

        {/* GHI CHÚ */}
        <p className="text-xs leading-5 text-slate-400">
            Thông tin tài khoản và quyền sử dụng được lấy từ dữ liệu
            xác thực hiện tại. Việc thay đổi vai trò hoặc quyền sử dụng
            cần được thực hiện bởi cán bộ quản trị hệ thống.
        </p>
    </div>
)
}

export default ProfilePage
