
import axiosClient from '../../../services/api/axiosClient'
import API_ENDPOINTS from '../../../services/api/apiEndpoints'

import type {
    AddUserRolesRequest,
    CreateUserRequest,
    PageResponse,
    ResetPasswordRequest,
    RoleResponse,
    UpdateUserRequest,
    UserResponse,
    OrganizationAssignmentRequest,
    OrganizationAssignmentResponse,
} from '../types/user-management.types'

const userManagementService = {
    // Lấy danh sách tài khoản có phân trang.
    async getUsers(
        page = 0,
        size = 10,
        group: 'ALL' | 'RELATIVE' | 'STAFF' = 'ALL',
    ): Promise<PageResponse<UserResponse>> {
        const response = await axiosClient.get<PageResponse<UserResponse>>(
            API_ENDPOINTS.USER.BASE,
            {
                params: {
                    page,
                    size,
                    group,
                },
            },
        )

        return response.data
    },

    // Lấy thông tin một tài khoản.
    async getUserById(userId: string): Promise<UserResponse> {
        const response = await axiosClient.get<UserResponse>(
            API_ENDPOINTS.USER.DETAIL(userId),
        )

        return response.data
    },

    // Tạo tài khoản nhân viên.
    async createStaff(
        request: CreateUserRequest,
    ): Promise<UserResponse> {
        const response = await axiosClient.post<UserResponse>(
            API_ENDPOINTS.USER.CREATE_STAFF,
            request,
        )

        return response.data
    },

    // Cập nhật thông tin tài khoản.
    async updateUser(
        userId: string,
        request: UpdateUserRequest,
    ): Promise<UserResponse> {
        const response = await axiosClient.put<UserResponse>(
            API_ENDPOINTS.USER.UPDATE(userId),
            request,
        )

        return response.data
    },

    // Khóa tài khoản.
    async lockUser(userId: string): Promise<UserResponse> {
        const response = await axiosClient.patch<UserResponse>(
            API_ENDPOINTS.USER.LOCK(userId),
        )

        return response.data
    },

    // Mở khóa tài khoản.
    async unlockUser(userId: string): Promise<UserResponse> {
        const response = await axiosClient.patch<UserResponse>(
            API_ENDPOINTS.USER.UNLOCK(userId),
        )

        return response.data
    },

    // Đặt lại mật khẩu tài khoản.
    async resetPassword(
        userId: string,
        request: ResetPasswordRequest,
    ): Promise<void> {
        await axiosClient.post<void>(
            API_ENDPOINTS.USER.RESET_PASSWORD(userId),
            request,
        )
    },

    // Lấy danh sách vai trò hệ thống.
    async getRoles(): Promise<RoleResponse[]> {
        const response = await axiosClient.get<RoleResponse[]>(
            API_ENDPOINTS.ROLE.BASE,
        )

        return response.data
    },

    // Lấy danh sách vai trò đang được giao cho tài khoản.
    async getUserRoles(userId: string): Promise<RoleResponse[]> {
        const response = await axiosClient.get<RoleResponse[]>(
            API_ENDPOINTS.USER.ROLES(userId),
        )

        return response.data
    },

    // Gán một hoặc nhiều vai trò cho tài khoản.
    async addUserRoles(
        userId: string,
        request: AddUserRolesRequest,
    ): Promise<RoleResponse[]> {
        const response = await axiosClient.post<RoleResponse[]>(
            API_ENDPOINTS.USER.ROLES(userId),
            request,
        )

        return response.data
    },

    // Thu hồi một vai trò.
    async removeUserRole(
        userId: string,
        roleId: string,
    ): Promise<RoleResponse[]> {
        const response = await axiosClient.delete<RoleResponse[]>(
            API_ENDPOINTS.USER.REMOVE_ROLE(userId, roleId),
        )

        return response.data
    },
    // Phân công cán bộ phụ trách đơn vị.
    async assignOrganizationUnit(
        request: OrganizationAssignmentRequest,
    ): Promise<OrganizationAssignmentResponse> {
        const response = await axiosClient.post<OrganizationAssignmentResponse>(
            API_ENDPOINTS.ORGANIZATION_ASSIGNMENT.BASE,
            request,
        )

        return response.data
    },

    // Thu hồi phân công đơn vị.
    async deactivateOrganizationAssignment(
        assignmentId: string,
    ): Promise<OrganizationAssignmentResponse> {
        const response = await axiosClient.patch<OrganizationAssignmentResponse>(
            API_ENDPOINTS.ORGANIZATION_ASSIGNMENT.DEACTIVATE(assignmentId),
        )

        return response.data
    },
}

export default userManagementService
