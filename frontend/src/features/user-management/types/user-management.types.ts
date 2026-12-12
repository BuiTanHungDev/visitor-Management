
export type UserStatus = 'ACTIVE' | 'LOCKED' | 'INACTIVE'

export interface OrganizationAssignmentResponse {
    id: string
    userId: string
    username: string
    fullName: string
    organizationUnitId: string
    organizationUnitCode: string
    organizationUnitName: string
    organizationUnitType: string
    status: 'ACTIVE' | 'INACTIVE'
    createdAt: string
    updatedAt: string
}

export interface OrganizationAssignmentRequest {
    userId: string
    organizationUnitId: string
}

export interface UserResponse {
    id: string
    username: string | null
    fullName: string
    email: string | null
    phone: string | null
    status: UserStatus | string
    lastLoginAt: string | null
    createdAt: string
    updatedAt: string
    roleCodes: string[]
    organizationAssignments: OrganizationAssignmentResponse[]
}

export interface CreateUserRequest {
    username: string
    password: string
    fullName: string
    email: string | null
    phone: string | null
}

export interface PageResponse<T> {
    content: T[]
    totalElements: number
    totalPages: number
    number: number
    size: number
    first: boolean
    last: boolean
    empty: boolean
}

export interface RoleResponse {
    id: string
    code: string
    name: string
    description: string | null
    isSystem: boolean
    permissions: {
        id: string
        code: string
        name: string
    }[]
}

export interface AddUserRolesRequest {
    roleIds: string[]
}
export interface UpdateUserRequest {
    fullName: string
    email: string | null
    phone: string | null
}

export interface ResetPasswordRequest {
    newPassword: string
}