
import axiosClient from '../../../services/api/axiosClient'
import API_ENDPOINTS from '../../../services/api/apiEndpoints'

import type {
    AddUserRolesRequest,
    CreateUserRequest,
    PageResponse,
    RoleResponse,
    UserResponse,
    UserRoleResponse,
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

    // Lấy danh sách vai trò hệ thống.
    async getRoles(): Promise<RoleResponse[]> {
        const response = await axiosClient.get<RoleResponse[]>(
            API_ENDPOINTS.ROLE.BASE,
        )

        return response.data
    },

    // Lấy vai trò đang được giao cho tài khoản.
    async getUserRoles(userId: string): Promise<UserRoleResponse[]> {
        const response = await axiosClient.get<UserRoleResponse[]>(
            API_ENDPOINTS.USER.ROLES(userId),
        )

        return response.data
    },

    // Gán một hoặc nhiều vai trò cho tài khoản.
    async addUserRoles(
        userId: string,
        request: AddUserRolesRequest,
    ): Promise<UserRoleResponse[]> {
        const response = await axiosClient.post<UserRoleResponse[]>(
            API_ENDPOINTS.USER.ROLES(userId),
            request,
        )

        return response.data
    },

    // Thu hồi một vai trò.
    async removeUserRole(
        userId: string,
        roleId: string,
    ): Promise<UserRoleResponse[]> {
        const response = await axiosClient.delete<UserRoleResponse[]>(
            API_ENDPOINTS.USER.REMOVE_ROLE(userId, roleId),
        )

        return response.data
    },
}

export default userManagementService
