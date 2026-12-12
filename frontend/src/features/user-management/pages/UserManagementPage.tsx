
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type FormEvent,
} from 'react'
import {
    Plus,
    RefreshCw,
    UserRound,
    Users,
    X,
    KeyRound,
} from 'lucide-react'

import {
    CreateStaffAccountModal,
    UserAccountListSection,
    UserManagementStatsCards,
    UserRoleManagementModal,
} from '../components'

import userManagementService from '../services/userManagementService'
import { getErrorMessage } from '../utils/userManagementFormatters'
import organizationManagementService from '../../organization-management/services/organizationManagementService'

import type {
    RoleResponse,
} from '../types/user-management.types'

import type {
    OrganizationUnitManagementTreeNode,
} from '../../organization-management/types/organization.types'

import type {
    CreateUserRequest,
    UpdateUserRequest,
    ResetPasswordRequest,
    PageResponse,
    UserResponse,
} from '../types/user-management.types'
import OrganizationAssignmentModal from '../components/OrganizationAssignmentModal'
const PAGE_SIZE = 10

type AccountTab = 'RELATIVE' | 'STAFF'

const initialForm: CreateUserRequest = {
    username: '',
    password: '',
    fullName: '',
    email: null,
    phone: null,
}

const initialEditForm: UpdateUserRequest = {
    fullName: '',
    email: null,
    phone: null,
}

function UserManagementPage() {
    const [users, setUsers] = useState<UserResponse[]>([])
    const [pageData, setPageData] =
        useState<PageResponse<UserResponse> | null>(null)

    const [page, setPage] = useState(0)
    const [keyword, setKeyword] = useState('')
    const [activeTab, setActiveTab] = useState<AccountTab>('RELATIVE')

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // Tạo tài khoản
    const [showCreateModal, setShowCreateModal] = useState(false)
    const [form, setForm] = useState<CreateUserRequest>(initialForm)
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [creating, setCreating] = useState(false)
    const [createError, setCreateError] = useState('')
    const [availableRoles, setAvailableRoles] = useState<RoleResponse[]>([])
    const [organizationTree, setOrganizationTree] = useState<
        OrganizationUnitManagementTreeNode[]
    >([])
    const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([])
    const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([])
    const [loadingCreateOptions, setLoadingCreateOptions] = useState(false)

    // Lưu tiến trình nếu tài khoản đã tạo nhưng bước phân quyền/phân công bị lỗi.
    const [createdUserForSetup, setCreatedUserForSetup] =
        useState<UserResponse | null>(null)
    const [rolesAssignedForSetup, setRolesAssignedForSetup] = useState(false)
    const [assignedUnitIdsForSetup, setAssignedUnitIdsForSetup] =
        useState<string[]>([])

    // Sửa thông tin
    const [editingUser, setEditingUser] = useState<UserResponse | null>(null)
    const [editForm, setEditForm] =
        useState<UpdateUserRequest>(initialEditForm)
    const [editError, setEditError] = useState('')
    const [savingEdit, setSavingEdit] = useState(false)

    // Đặt lại mật khẩu
    const [resetPasswordUser, setResetPasswordUser] =
        useState<UserResponse | null>(null)
    const [newPassword, setNewPassword] = useState('')
    const [confirmNewPassword, setConfirmNewPassword] = useState('')
    const [resetPasswordError, setResetPasswordError] = useState('')
    const [resettingPassword, setResettingPassword] = useState(false)

    // Phân quyền
    const [selectedUser, setSelectedUser] = useState<UserResponse | null>(null)
    // Phân công đơn vị
    const [assignmentUser, setAssignmentUser] = useState<UserResponse | null>(null)
    const [successMessage, setSuccessMessage] = useState('')
    const [actionError, setActionError] = useState('')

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
    useEffect(() => {
        if (!showCreateModal) return

        let cancelled = false

        const loadCreateOptions = async () => {
            setLoadingCreateOptions(true)
            setCreateError('')

            try {
                const [roles, tree] = await Promise.all([
                    userManagementService.getRoles(),
                    organizationManagementService.getManagementTree(),
                ])

                if (cancelled) return

                setAvailableRoles(roles)
                setOrganizationTree(tree)
            } catch (requestError) {
                if (!cancelled) {
                    setCreateError(
                        `Không thể tải dữ liệu vai trò hoặc đơn vị: ${getErrorMessage(requestError)}`,
                    )
                }
            } finally {
                if (!cancelled) {
                    setLoadingCreateOptions(false)
                }
            }
        }

        void loadCreateOptions()

        return () => {
            cancelled = true
        }
    }, [showCreateModal])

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

    // =========================
    // TẠO TÀI KHOẢN
    // =========================

    const updateForm = (field: keyof CreateUserRequest, value: string) => {
        setForm((current) => ({
            ...current,
            [field]:
                value.trim() === '' &&
                    (field === 'email' || field === 'phone')
                    ? null
                    : value,
        }))
    }

    const resetCreateFlow = () => {
        setShowCreateModal(false)
        setForm(initialForm)
        setConfirmPassword('')
        setShowPassword(false)
        setCreateError('')
        setSelectedRoleIds([])
        setSelectedUnitIds([])
        setCreatedUserForSetup(null)
        setRolesAssignedForSetup(false)
        setAssignedUnitIdsForSetup([])
    }

    const closeCreateModal = () => {
        // Không đóng khi đang xử lý hoặc còn bước phân quyền/phân công chưa hoàn tất.
        if (creating || createdUserForSetup) return
        resetCreateFlow()
    }

    const handleToggleRole = (roleId: string) => {
        if (createdUserForSetup || creating) return

        const coordinatorRole = availableRoles.find(
            (role) => role.code === 'COORDINATOR',
        )

        setSelectedRoleIds((current) => {
            const next = current.includes(roleId)
                ? current.filter((id) => id !== roleId)
                : [...current, roleId]

            // Nếu bỏ vai trò COORDINATOR thì xóa các đơn vị đã chọn.
            if (coordinatorRole?.id === roleId && current.includes(roleId)) {
                setSelectedUnitIds([])
            }

            return next
        })
    }

    const handleToggleUnit = (unitId: string) => {
        if (createdUserForSetup || creating) return

        setSelectedUnitIds((current) =>
            current.includes(unitId)
                ? current.filter((id) => id !== unitId)
                : [...current, unitId],
        )
    }


    const ORGANIZATION_ASSIGNMENT_ROLE_CODES = [
        'COORDINATOR',
        'DUTY_OFFICER',
    ]

    const handleCreateUser = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        setCreateError('')
        setSuccessMessage('')

        // Xác định tài khoản có vai trò cần phân công đơn vị hay không.
        const requiresOrganizationAssignment = selectedRoleIds.some((roleId) =>
            availableRoles.some(
                (role) =>
                    role.id === roleId &&
                    ORGANIZATION_ASSIGNMENT_ROLE_CODES.includes(role.code),
            ),
        )

        // Chỉ kiểm tra dữ liệu tạo mới khi tài khoản chưa được tạo.
        if (!createdUserForSetup) {
            if (!form.username.trim()) {
                setCreateError('Vui lòng nhập tên đăng nhập.')
                return
            }

            if (!form.fullName.trim()) {
                setCreateError('Vui lòng nhập họ và tên.')
                return
            }

            if (form.password.length < 8) {
                setCreateError('Mật khẩu phải có ít nhất 8 ký tự.')
                return
            }

            if (form.password !== confirmPassword) {
                setCreateError('Mật khẩu xác nhận không khớp.')
                return
            }

            if (!form.email?.trim() && !form.phone?.trim()) {
                setCreateError('Vui lòng nhập email hoặc số điện thoại.')
                return
            }

            if (selectedRoleIds.length === 0) {
                setCreateError('Vui lòng chọn ít nhất một vai trò.')
                return
            }

            if (
                requiresOrganizationAssignment &&
                selectedUnitIds.length === 0
            ) {
                setCreateError(
                    'Tài khoản COORDINATOR hoặc DUTY_OFFICER phải được phân công ít nhất một đơn vị.',
                )
                return
            }
        }

        setCreating(true)

        // Giữ lại tài khoản đã tạo nếu bước cấp Role hoặc phân công đơn vị lỗi.
        let setupUser = createdUserForSetup

        try {
            // Bước 1: Tạo tài khoản đúng một lần.
            let user = setupUser

            if (!user) {
                const request: CreateUserRequest = {
                    username: form.username.trim(),
                    password: form.password,
                    fullName: form.fullName.trim(),
                    email: form.email?.trim() || null,
                    phone: form.phone?.trim() || null,
                }

                user = await userManagementService.createStaff(request)
                setupUser = user
                setCreatedUserForSetup(user)
            }

            // Bước 2: Cấp vai trò.
            if (!rolesAssignedForSetup) {
                await userManagementService.addUserRoles(user.id, {
                    roleIds: selectedRoleIds,
                })

                setRolesAssignedForSetup(true)
            }

            // Bước 3: Phân công đơn vị cho COORDINATOR hoặc DUTY_OFFICER.
            if (requiresOrganizationAssignment) {
                const alreadyAssigned = new Set(assignedUnitIdsForSetup)

                for (const organizationUnitId of selectedUnitIds) {
                    if (alreadyAssigned.has(organizationUnitId)) continue

                    await userManagementService.assignOrganizationUnit({
                        userId: user.id,
                        organizationUnitId,
                    })

                    alreadyAssigned.add(organizationUnitId)
                    setAssignedUnitIdsForSetup([...alreadyAssigned])
                }
            }

            // Hoàn tất toàn bộ quy trình.
            resetCreateFlow()

            setSuccessMessage(
                `Tạo tài khoản ${user.username || user.fullName} và thiết lập vai trò${requiresOrganizationAssignment
                    ? ', đơn vị phụ trách'
                    : ''
                } thành công.`,
            )

            setKeyword('')

            if (activeTab === 'STAFF' && page === 0) {
                await loadUsers()
            } else {
                setActiveTab('STAFF')
                setPage(0)
            }
        } catch (requestError) {
            if (setupUser) {
                setCreateError(
                    `Tài khoản đã được tạo. Chưa hoàn tất thiết lập quyền hoặc đơn vị: ${getErrorMessage(requestError)}. Nhấn "Tiếp tục hoàn tất" để thử lại; hệ thống sẽ không tạo tài khoản mới.`,
                )
            } else {
                setCreateError(getErrorMessage(requestError))
            }
        } finally {
            setCreating(false)
        }
    }


    // =========================
    // SỬA THÔNG TIN TÀI KHOẢN
    // =========================

    const openEditModal = (user: UserResponse) => {
        setEditingUser(user)
        setEditForm({
            fullName: user.fullName || '',
            email: user.email,
            phone: user.phone,
        })
        setEditError('')
        setActionError('')
        setSuccessMessage('')
    }

    const closeEditModal = () => {
        if (savingEdit) return

        setEditingUser(null)
        setEditForm(initialEditForm)
        setEditError('')
    }

    const handleSaveEdit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        if (!editingUser) return

        setEditError('')

        if (!editForm.fullName.trim()) {
            setEditError('Vui lòng nhập họ và tên.')
            return
        }

        if (!editForm.email?.trim() && !editForm.phone?.trim()) {
            setEditError('Phải có ít nhất email hoặc số điện thoại.')
            return
        }

        setSavingEdit(true)

        try {
            const request: UpdateUserRequest = {
                fullName: editForm.fullName.trim(),
                email: editForm.email?.trim() || null,
                phone: editForm.phone?.trim() || null,
            }

            await userManagementService.updateUser(editingUser.id, request)

            setEditingUser(null)
            setSuccessMessage('Cập nhật thông tin tài khoản thành công.')
            await loadUsers()
        } catch (requestError) {
            setEditError(getErrorMessage(requestError))
        } finally {
            setSavingEdit(false)
        }
    }

    // =========================
    // ĐẶT LẠI MẬT KHẨU
    // =========================

    const openResetPasswordModal = (user: UserResponse) => {
        setResetPasswordUser(user)
        setNewPassword('')
        setConfirmNewPassword('')
        setResetPasswordError('')
        setActionError('')
        setSuccessMessage('')
    }

    const closeResetPasswordModal = () => {
        if (resettingPassword) return

        setResetPasswordUser(null)
        setNewPassword('')
        setConfirmNewPassword('')
        setResetPasswordError('')
    }

    const handleResetPassword = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        if (!resetPasswordUser) return

        setResetPasswordError('')

        if (newPassword.length < 8) {
            setResetPasswordError('Mật khẩu mới phải có ít nhất 8 ký tự.')
            return
        }

        if (newPassword !== confirmNewPassword) {
            setResetPasswordError('Mật khẩu xác nhận không khớp.')
            return
        }

        setResettingPassword(true)

        try {
            const request: ResetPasswordRequest = {
                newPassword,
            }

            await userManagementService.resetPassword(
                resetPasswordUser.id,
                request,
            )

            setResetPasswordUser(null)
            setNewPassword('')
            setConfirmNewPassword('')
            setSuccessMessage(
                `Đã đặt lại mật khẩu cho tài khoản ${resetPasswordUser.username || resetPasswordUser.fullName}.`,
            )
        } catch (requestError) {
            setResetPasswordError(getErrorMessage(requestError))
        } finally {
            setResettingPassword(false)
        }
    }

    // =========================
    // KHÓA / MỞ KHÓA TÀI KHOẢN
    // =========================

    const handleLockUser = async (user: UserResponse) => {
        if ((user.roleCodes ?? []).includes('ADMIN')) {
            setActionError('Không thể khóa tài khoản quản trị viên.')
            return
        }

        const confirmed = window.confirm(
            `Bạn có chắc chắn muốn khóa tài khoản "${user.fullName}" không?`,
        )

        if (!confirmed) return

        setActionError('')
        setSuccessMessage('')

        try {
            await userManagementService.lockUser(user.id)

            setSuccessMessage(
                `Đã khóa tài khoản ${user.fullName} thành công.`,
            )

            await loadUsers()
        } catch (requestError) {
            setActionError(getErrorMessage(requestError))
        } finally {

        }
    }

    const handleUnlockUser = async (user: UserResponse) => {
        if ((user.roleCodes ?? []).includes('ADMIN')) {
            setActionError('Không thể thay đổi trạng thái tài khoản quản trị viên tại đây.')
            return
        }

        const confirmed = window.confirm(
            `Bạn có chắc chắn muốn mở khóa tài khoản "${user.fullName}" không?`,
        )

        if (!confirmed) return

        setActionError('')
        setSuccessMessage('')

        try {
            await userManagementService.unlockUser(user.id)

            setSuccessMessage(
                `Đã mở khóa tài khoản ${user.fullName} thành công.`,
            )

            await loadUsers()
        } catch (requestError) {
            setActionError(getErrorMessage(requestError))
        } finally {

        }
    }

    // =========================
    // TAB VÀ PHÂN TRANG
    // =========================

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
                {/* Tiêu đề */}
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
                                if (createdUserForSetup) return
                                resetCreateFlow()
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

                {/* Thông báo */}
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

                {actionError && (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-700 sm:px-4 sm:text-sm">
                        <span className="break-words">{actionError}</span>
                        <button
                            type="button"
                            onClick={() => setActionError('')}
                            className="shrink-0 font-medium underline"
                        >
                            Đóng
                        </button>
                    </div>
                )}

                <UserManagementStatsCards
                    pageData={pageData}
                    displayedCount={filteredUsers.length}
                />

                {/* Tab */}
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm sm:flex sm:flex-wrap">
                    <button
                        type="button"
                        onClick={() => handleChangeTab('RELATIVE')}
                        className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-4 sm:py-2.5 sm:text-sm ${activeTab === 'RELATIVE'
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
                        className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-4 sm:py-2.5 sm:text-sm ${activeTab === 'STAFF'
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'text-slate-600 hover:bg-slate-100'
                            }`}
                    >
                        <UserRound size={17} className="shrink-0" />
                        <span>Cán bộ đơn vị</span>
                    </button>
                </div>

                {/* Danh sách tài khoản */}
                <UserAccountListSection
                    activeTab={activeTab}
                    keyword={keyword}
                    users={filteredUsers}
                    pageData={pageData}
                    page={page}
                    loading={loading}
                    error={error}
                    onChangeKeyword={setKeyword}
                    onRetry={() => void loadUsers()}
                    onSelectUser={setSelectedUser}
                    onPreviousPage={handlePreviousPage}
                    onNextPage={handleNextPage}
                    onEditUser={openEditModal}
                    onResetPassword={openResetPasswordModal}
                    onLockUser={(user) => void handleLockUser(user)}
                    onUnlockUser={(user) => void handleUnlockUser(user)}
                    onSelectOrganizationAssignment={setAssignmentUser}
                />
            </div>

            {/* Modal tạo tài khoản */}
            <CreateStaffAccountModal
                open={showCreateModal}
                form={form}
                confirmPassword={confirmPassword}
                showPassword={showPassword}
                creating={creating}
                createError={createError}
                roles={availableRoles}
                organizationTree={organizationTree}
                selectedRoleIds={selectedRoleIds}
                selectedUnitIds={selectedUnitIds}
                loadingOptions={loadingCreateOptions}
                setupLocked={Boolean(createdUserForSetup)}
                onChangeField={updateForm}
                onChangeConfirmPassword={setConfirmPassword}
                onToggleShowPassword={() => setShowPassword((prev) => !prev)}
                onToggleRole={handleToggleRole}
                onToggleUnit={handleToggleUnit}
                onClose={closeCreateModal}
                onSubmit={handleCreateUser}
            />
            {/* Modal phân công đơn vị */}
            {assignmentUser && (
                <OrganizationAssignmentModal
                    user={assignmentUser}
                    onClose={() => setAssignmentUser(null)}
                    onUpdated={() => void loadUsers()}
                />
            )}
            {/* Modal sửa thông tin */}
            {editingUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
                    <div className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    Sửa thông tin tài khoản
                                </h2>
                                <p className="mt-1 text-xs text-slate-500">
                                    @{editingUser.username || '—'}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeEditModal}
                                disabled={savingEdit}
                                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveEdit} className="space-y-4 p-5">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Họ và tên
                                </label>
                                <input
                                    value={editForm.fullName}
                                    onChange={(event) =>
                                        setEditForm((current) => ({
                                            ...current,
                                            fullName: event.target.value,
                                        }))
                                    }
                                    required
                                    maxLength={150}
                                    className="min-h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Email
                                </label>
                                <input
                                    type="email"
                                    value={editForm.email ?? ''}
                                    onChange={(event) =>
                                        setEditForm((current) => ({
                                            ...current,
                                            email: event.target.value || null,
                                        }))
                                    }
                                    maxLength={150}
                                    className="min-h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    placeholder="Nhập email"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Số điện thoại
                                </label>
                                <input
                                    value={editForm.phone ?? ''}
                                    onChange={(event) =>
                                        setEditForm((current) => ({
                                            ...current,
                                            phone: event.target.value || null,
                                        }))
                                    }
                                    maxLength={20}
                                    className="min-h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    placeholder="Nhập số điện thoại"
                                />
                            </div>

                            {editError && (
                                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                                    {editError}
                                </p>
                            )}

                            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                                <button
                                    type="button"
                                    onClick={closeEditModal}
                                    disabled={savingEdit}
                                    className="min-h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
                                >
                                    Hủy
                                </button>

                                <button
                                    type="submit"
                                    disabled={savingEdit}
                                    className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {savingEdit && (
                                        <RefreshCw size={15} className="animate-spin" />
                                    )}
                                    Lưu thay đổi
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal đặt lại mật khẩu */}
            {resetPasswordUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
                    <div className="my-auto w-full max-w-md rounded-2xl bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    Đặt lại mật khẩu
                                </h2>
                                <p className="mt-1 text-xs text-slate-500">
                                    Tài khoản: {resetPasswordUser.username || resetPasswordUser.fullName}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeResetPasswordModal}
                                disabled={resettingPassword}
                                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <form onSubmit={handleResetPassword} className="space-y-4 p-5">
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Mật khẩu mới
                                </label>
                                <input
                                    type="password"
                                    value={newPassword}
                                    onChange={(event) => setNewPassword(event.target.value)}
                                    required
                                    minLength={8}
                                    maxLength={100}
                                    autoComplete="new-password"
                                    className="min-h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    placeholder="Ít nhất 8 ký tự"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                                    Xác nhận mật khẩu mới
                                </label>
                                <input
                                    type="password"
                                    value={confirmNewPassword}
                                    onChange={(event) => setConfirmNewPassword(event.target.value)}
                                    required
                                    minLength={8}
                                    maxLength={100}
                                    autoComplete="new-password"
                                    className="min-h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    placeholder="Nhập lại mật khẩu mới"
                                />
                            </div>

                            {resetPasswordError && (
                                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                                    {resetPasswordError}
                                </p>
                            )}

                            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                                <button
                                    type="button"
                                    onClick={closeResetPasswordModal}
                                    disabled={resettingPassword}
                                    className="min-h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
                                >
                                    Hủy
                                </button>

                                <button
                                    type="submit"
                                    disabled={resettingPassword}
                                    className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                                >
                                    {resettingPassword ? (
                                        <RefreshCw size={15} className="animate-spin" />
                                    ) : (
                                        <KeyRound size={15} />
                                    )}
                                    Đặt lại mật khẩu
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
                    onUpdated={() => void loadUsers()}
                />
            )}
        </>
    )
}

export default UserManagementPage
