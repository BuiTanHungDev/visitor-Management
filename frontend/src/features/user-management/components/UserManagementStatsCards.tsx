import { CalendarDays, UserRound, Users } from 'lucide-react'
import type { PageResponse, UserResponse } from '../types/user-management.types'

export interface UserManagementStatsCardsProps {
    pageData: PageResponse<UserResponse> | null
    displayedCount: number
}

export function UserManagementStatsCards({
    pageData,
    displayedCount,
}: UserManagementStatsCardsProps) {
    return (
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
                            {displayedCount}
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
    )
}