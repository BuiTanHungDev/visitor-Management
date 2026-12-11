import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type FormEvent,
} from 'react'
import { Plus, RefreshCw, UserRound, Users } from 'lucide-react'

import {
    CreateStaffAccountModal,
    UserAccountListSection,
    UserManagementStatsCards,
    UserRoleManagementModal,
} from '../components'
import userManagementService from '../services/userManagementService'
import { getErrorMessage } from '../utils/userManagementFormatters'
import type {
    CreateUserRequest,
    PageResponse,
    UserResponse,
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

function UserManagementPage() {
    const [users, setUsers] = useState<UserResponse[]>([])
    const [pageData, setPageData] =
        useState<PageResponse<UserResponse> | null>(null)

    const [page, setPage] = useState(0)
    const [keyword, setKeyword] = useState('')
    const [activeTab, setActiveTab] = useState<AccountTab>('RELATIVE')

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [showCreateModal, setShowCreateModal] = useState(false)
    const [form, setForm] = useState<CreateUserRequest>(initialForm)
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [creating, setCreating] = useState(false)
    const [createError, setCreateError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    const [selectedUser, setSelectedUser] = useState<UserResponse | null>(null)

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

    const closeCreateModal = () => {
        if (creating) return

        setShowCreateModal(false)
        setForm(initialForm)
        setConfirmPassword('')
        setCreateError('')
        setShowPassword(false)
    }

    const handleCreateUser = async (event: FormEvent<HTMLFormElement>) => {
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
            setCreateError('Vui lòng nhập email hoặc số điện thoại.')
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

            setSuccessMessage('Tạo tài khoản nhân viên thành công.')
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

                <UserManagementStatsCards
                    pageData={pageData}
                    displayedCount={filteredUsers.length}
                />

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
                />
            </div>

            <CreateStaffAccountModal
                open={showCreateModal}
                form={form}
                confirmPassword={confirmPassword}
                showPassword={showPassword}
                creating={creating}
                createError={createError}
                onChangeField={updateForm}
                onChangeConfirmPassword={setConfirmPassword}
                onToggleShowPassword={() => setShowPassword((prev) => !prev)}
                onClose={closeCreateModal}
                onSubmit={handleCreateUser}
            />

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