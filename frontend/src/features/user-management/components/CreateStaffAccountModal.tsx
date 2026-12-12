
import type { FormEvent } from 'react'
import {
    Eye,
    EyeOff,
    Plus,
    RefreshCw,
    X,
    Building2,
    ShieldCheck,
} from 'lucide-react'

import type {
    CreateUserRequest,
    RoleResponse,
} from '../types/user-management.types'

import type {
    OrganizationUnitManagementTreeNode,
} from '../../organization-management/types/organization.types'

export interface CreateStaffAccountModalProps {
    open: boolean
    form: CreateUserRequest
    confirmPassword: string
    showPassword: boolean
    creating: boolean
    createError: string
    roles: RoleResponse[]
    organizationTree: OrganizationUnitManagementTreeNode[]
    selectedRoleIds: string[]
    selectedUnitIds: string[]
    loadingOptions: boolean
    setupLocked: boolean
    onChangeField: (field: keyof CreateUserRequest, value: string) => void
    onChangeConfirmPassword: (value: string) => void
    onToggleShowPassword: () => void
    onToggleRole: (roleId: string) => void
    onToggleUnit: (unitId: string) => void
    onClose: () => void
    onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

interface UnitOption {
    id: string
    code: string
    name: string
    type: string
    level: number
}

function flattenActiveUnits(
    nodes: OrganizationUnitManagementTreeNode[],
    level = 0,
): UnitOption[] {
    return nodes.flatMap((node) => {
        // Không hiển thị đơn vị INACTIVE và các đơn vị con của nó.
        if (node.status !== 'ACTIVE') {
            return []
        }

        return [
            {
                id: node.unitId,
                code: node.unitCode,
                name: node.unitName,
                type: node.unitType,
                level,
            },
            ...flattenActiveUnits(node.children ?? [], level + 1),
        ]
    })
}

export function CreateStaffAccountModal({
    open,
    form,
    confirmPassword,
    showPassword,
    creating,
    createError,
    roles,
    organizationTree,
    selectedRoleIds,
    selectedUnitIds,
    loadingOptions,
    setupLocked,
    onChangeField,
    onChangeConfirmPassword,
    onToggleShowPassword,
    onToggleRole,
    onToggleUnit,
    onClose,
    onSubmit,
}: CreateStaffAccountModalProps) {
    if (!open) return null

    const staffRoles = roles.filter(
        (role) => role.code !== 'RELATIVE',
    )

    const units = flattenActiveUnits(organizationTree)

    const organizationAssignmentRoleCodes = [
        'COORDINATOR',
        'DUTY_OFFICER',
    ]

    const hasOrganizationAssignmentRole = staffRoles.some(
        (role) =>
            organizationAssignmentRoleCodes.includes(role.code) &&
            selectedRoleIds.includes(role.id),
    )

    const canClose = !creating && !setupLocked

    const handleClose = () => {
        if (canClose) {
            onClose()
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-[1px]"
            onClick={handleClose}
        >
            <div
                className="my-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-xl"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <div>
                        <h3 className="text-base font-bold text-slate-900">
                            Tạo tài khoản cán bộ / nhân viên
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Khai báo tài khoản, vai trò và phạm vi phụ trách.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={!canClose}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label="Đóng"
                    >
                        <X size={18} />
                    </button>
                </div>

                <form
                    onSubmit={onSubmit}
                    className="max-h-[80vh] space-y-5 overflow-y-auto p-5 text-sm"
                >
                    {createError && (
                        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                            {createError}
                        </div>
                    )}

                    {setupLocked && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                            Tài khoản đã được tạo. Hệ thống đang tiếp tục hoàn tất cấp vai trò và phân công đơn vị. Không thay đổi lựa chọn hoặc đóng cửa sổ trong lúc này.
                        </div>
                    )}

                    {/* 1. Thông tin tài khoản */}
                    <section className="space-y-4">
                        <h4 className="font-semibold text-slate-800">
                            1. Thông tin tài khoản
                        </h4>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    Tên đăng nhập *
                                </label>
                                <input
                                    required
                                    disabled={setupLocked}
                                    value={form.username}
                                    onChange={(event) =>
                                        onChangeField('username', event.target.value)
                                    }
                                    placeholder="vd: canbo_c1"
                                    className="min-h-[40px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-slate-100"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    Họ và tên *
                                </label>
                                <input
                                    required
                                    disabled={setupLocked}
                                    value={form.fullName}
                                    onChange={(event) =>
                                        onChangeField('fullName', event.target.value)
                                    }
                                    placeholder="Nguyễn Văn A"
                                    className="min-h-[40px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-slate-100"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    Mật khẩu *
                                </label>
                                <div className="relative">
                                    <input
                                        required
                                        disabled={setupLocked}
                                        type={showPassword ? 'text' : 'password'}
                                        value={form.password}
                                        onChange={(event) =>
                                            onChangeField('password', event.target.value)
                                        }
                                        placeholder="Ít nhất 8 ký tự"
                                        className="min-h-[40px] w-full rounded-lg border border-slate-200 py-2 pr-9 pl-3 text-sm outline-none focus:border-blue-500 disabled:bg-slate-100"
                                    />

                                    <button
                                        type="button"
                                        onClick={onToggleShowPassword}
                                        disabled={setupLocked}
                                        className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600 disabled:opacity-40"
                                        aria-label={
                                            showPassword
                                                ? 'Ẩn mật khẩu'
                                                : 'Hiện mật khẩu'
                                        }
                                    >
                                        {showPassword
                                            ? <EyeOff size={16} />
                                            : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    Nhập lại mật khẩu *
                                </label>
                                <input
                                    required
                                    disabled={setupLocked}
                                    type={showPassword ? 'text' : 'password'}
                                    value={confirmPassword}
                                    onChange={(event) =>
                                        onChangeConfirmPassword(event.target.value)
                                    }
                                    placeholder="Khớp mật khẩu"
                                    className="min-h-[40px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-slate-100"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    Email
                                </label>
                                <input
                                    type="email"
                                    disabled={setupLocked}
                                    value={form.email ?? ''}
                                    onChange={(event) =>
                                        onChangeField('email', event.target.value)
                                    }
                                    placeholder="vd: canbo@donvi.vn"
                                    className="min-h-[40px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-slate-100"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    Số điện thoại
                                </label>
                                <input
                                    disabled={setupLocked}
                                    value={form.phone ?? ''}
                                    onChange={(event) =>
                                        onChangeField('phone', event.target.value)
                                    }
                                    placeholder="09xxxxxxxx"
                                    className="min-h-[40px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-slate-100"
                                />
                            </div>
                        </div>

                        <p className="text-[11px] text-slate-500">
                            Lưu ý: cần cung cấp ít nhất email hoặc số điện thoại theo quy định tạo tài khoản.
                        </p>
                    </section>

                    <div className="border-t border-slate-100" />

                    {/* 2. Phân công vai trò */}
                    <section className="space-y-3">
                        <div className="flex items-center gap-2">
                            <ShieldCheck size={17} className="text-blue-600" />
                            <h4 className="font-semibold text-slate-800">
                                2. Phân công vai trò *
                            </h4>
                        </div>

                        {loadingOptions ? (
                            <p className="text-xs text-slate-500">
                                Đang tải danh sách vai trò...
                            </p>
                        ) : staffRoles.length === 0 ? (
                            <p className="text-xs text-red-600">
                                Không có vai trò khả dụng.
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {staffRoles.map((role) => (
                                    <label
                                        key={role.id}
                                        className={`flex items-start gap-2 rounded-lg border border-slate-200 p-3 ${setupLocked
                                                ? 'cursor-not-allowed opacity-60'
                                                : 'cursor-pointer hover:bg-slate-50'
                                            }`}
                                    >
                                        <input
                                            type="checkbox"
                                            disabled={setupLocked}
                                            checked={selectedRoleIds.includes(role.id)}
                                            onChange={() => onToggleRole(role.id)}
                                            className="mt-0.5"
                                        />

                                        <span>
                                            <span className="block text-xs font-semibold text-slate-800">
                                                {role.name}
                                            </span>
                                            <span className="mt-0.5 block text-[11px] text-slate-500">
                                                {role.code}
                                            </span>

                                            {role.description && (
                                                <span className="mt-1 block text-[11px] text-slate-500">
                                                    {role.description}
                                                </span>
                                            )}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        )}

                        {!loadingOptions && selectedRoleIds.length === 0 && (
                            <p className="text-xs text-amber-700">
                                Vui lòng chọn ít nhất một vai trò cho tài khoản.
                            </p>
                        )}
                    </section>

                    <div className="border-t border-slate-100" />

                    {/* 3. Phân công đơn vị */}
                    <section className="space-y-3">
                        <div className="flex items-center gap-2">
                            <Building2 size={17} className="text-blue-600" />
                            <h4 className="font-semibold text-slate-800">
                                3. Phân công đơn vị
                            </h4>
                        </div>

                        {!hasOrganizationAssignmentRole ? (
                            <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
                                Chỉ tài khoản có vai trò COORDINATOR mới cần được phân công đơn vị phụ trách. Hãy chọn vai trò COORDINATOR ở mục trên để thiết lập phạm vi phụ trách.
                            </p>
                        ) : (
                            <>
                                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                                    Tài khoản COORDINATOR bắt buộc phải được phân công ít nhất một đơn vị.
                                </p>

                                {loadingOptions ? (
                                    <p className="text-xs text-slate-500">
                                        Đang tải cây đơn vị...
                                    </p>
                                ) : units.length === 0 ? (
                                    <p className="text-xs text-red-600">
                                        Không có đơn vị ACTIVE để phân công.
                                    </p>
                                ) : (
                                    <div className="max-h-52 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2">
                                        {units.map((unit) => (
                                            <label
                                                key={unit.id}
                                                className={`flex items-center gap-2 rounded-md px-2 py-2 ${setupLocked
                                                        ? 'cursor-not-allowed opacity-60'
                                                        : 'cursor-pointer hover:bg-slate-50'
                                                    }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    disabled={setupLocked}
                                                    checked={selectedUnitIds.includes(unit.id)}
                                                    onChange={() => onToggleUnit(unit.id)}
                                                />

                                                <span
                                                    className="text-xs text-slate-700"
                                                    style={{
                                                        paddingLeft: `${unit.level * 14}px`,
                                                    }}
                                                >
                                                    <span className="font-semibold">
                                                        {unit.code}
                                                    </span>
                                                    {' — '}
                                                    {unit.name}
                                                    <span className="ml-1 text-slate-400">
                                                        ({unit.type})
                                                    </span>
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                )}

                                {selectedUnitIds.length === 0 && (
                                    <p className="text-xs text-red-600">
                                        Vui lòng chọn ít nhất một đơn vị cho COORDINATOR.
                                    </p>
                                )}
                            </>
                        )}
                    </section>

                    {/* Nút thao tác */}
                    <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={!canClose}
                            className="min-h-[40px] rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Hủy
                        </button>

                        <button
                            type="submit"
                            disabled={
                                creating ||
                                loadingOptions ||
                                staffRoles.length === 0 ||
                                selectedRoleIds.length === 0 ||
                                (hasOrganizationAssignmentRole && selectedUnitIds.length === 0)
                            }
                            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {creating ? (
                                <RefreshCw size={15} className="animate-spin" />
                            ) : (
                                <Plus size={15} />
                            )}

                            <span>
                                {creating
                                    ? 'Đang xử lý...'
                                    : setupLocked
                                        ? 'Tiếp tục hoàn tất'
                                        : 'Tạo tài khoản'}
                            </span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
