import type { FormEvent } from 'react'
import { Eye, EyeOff, Plus, RefreshCw, X } from 'lucide-react'
import type { CreateUserRequest } from '../types/user-management.types'

export interface CreateStaffAccountModalProps {
    open: boolean
    form: CreateUserRequest
    confirmPassword: string
    showPassword: boolean
    creating: boolean
    createError: string
    onChangeField: (field: keyof CreateUserRequest, value: string) => void
    onChangeConfirmPassword: (value: string) => void
    onToggleShowPassword: () => void
    onClose: () => void
    onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export function CreateStaffAccountModal({
    open,
    form,
    confirmPassword,
    showPassword,
    creating,
    createError,
    onChangeField,
    onChangeConfirmPassword,
    onToggleShowPassword,
    onClose,
    onSubmit,
}: CreateStaffAccountModalProps) {
    if (!open) return null

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
            onClick={onClose}
        >
            <div
                className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <div>
                        <h3 className="text-base font-bold text-slate-900">
                            Tạo tài khoản cán bộ / nhân viên
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Nhập thông tin tài khoản mới trước khi phân công vai trò.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={creating}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={onSubmit} className="space-y-4 p-5 text-sm">
                    {createError && (
                        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                            {createError}
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                                Tên đăng nhập *
                            </label>
                            <input
                                required
                                value={form.username}
                                onChange={(e) =>
                                    onChangeField('username', e.target.value)
                                }
                                placeholder="vd: canbo_c1"
                                className="min-h-[40px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                                Họ và tên *
                            </label>
                            <input
                                required
                                value={form.fullName}
                                onChange={(e) =>
                                    onChangeField('fullName', e.target.value)
                                }
                                placeholder="Nguyễn Văn A"
                                className="min-h-[40px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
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
                                    type={showPassword ? 'text' : 'password'}
                                    value={form.password}
                                    onChange={(e) =>
                                        onChangeField('password', e.target.value)
                                    }
                                    placeholder="Ít nhất 8 ký tự"
                                    className="min-h-[40px] w-full rounded-lg border border-slate-200 py-2 pr-9 pl-3 text-sm outline-none focus:border-blue-500"
                                />
                                <button
                                    type="button"
                                    onClick={onToggleShowPassword}
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                >
                                    {showPassword ? (
                                        <EyeOff size={16} />
                                    ) : (
                                        <Eye size={16} />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                                Nhập lại mật khẩu *
                            </label>
                            <input
                                required
                                type={showPassword ? 'text' : 'password'}
                                value={confirmPassword}
                                onChange={(e) =>
                                    onChangeConfirmPassword(e.target.value)
                                }
                                placeholder="Khớp mật khẩu"
                                className="min-h-[40px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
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
                                value={form.email ?? ''}
                                onChange={(e) =>
                                    onChangeField('email', e.target.value)
                                }
                                placeholder="vd: canbo@donvi.vn"
                                className="min-h-[40px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">
                                Số điện thoại
                            </label>
                            <input
                                value={form.phone ?? ''}
                                onChange={(e) =>
                                    onChangeField('phone', e.target.value)
                                }
                                placeholder="09xxxxxxxx"
                                className="min-h-[40px] w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={creating}
                            className="min-h-[40px] rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                            Hủy
                        </button>

                        <button
                            type="submit"
                            disabled={creating}
                            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {creating ? (
                                <RefreshCw size={15} className="animate-spin" />
                            ) : (
                                <Plus size={15} />
                            )}
                            <span>{creating ? 'Đang tạo...' : 'Tạo tài khoản'}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}