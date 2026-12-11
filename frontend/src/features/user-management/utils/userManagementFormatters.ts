import axios from 'axios'

export function formatDate(value: string | null) {
    if (!value) return 'Chưa đăng nhập'

    return new Intl.DateTimeFormat('vi-VN', {
        dateStyle: 'short',
        timeStyle: 'short',
    }).format(new Date(value))
}

export function getStatusLabel(status: string) {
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

export function getStatusClass(status: string) {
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

export function getRoleLabel(roleCode: string) {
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

export function getErrorMessage(error: unknown) {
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