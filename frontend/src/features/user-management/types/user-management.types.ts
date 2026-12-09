
export interface UserResponse {
    id: string
    username: string | null
    fullName: string
    email: string | null
    phone: string | null
    status: string
    lastLoginAt: string | null
    createdAt: string
    updatedAt: string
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

export interface UserRoleResponse {
    roleId: string
    roleCode: string
    roleName: string
    assignedAt: string
}

export interface AddUserRolesRequest {
    roleIds: string[]
}
export interface UserResponse {
    id: string
    username: string | null
    fullName: string
    email: string | null
    phone: string | null
    status: string
    lastLoginAt: string | null
    createdAt: string
    updatedAt: string
    roleCodes: string[]
}