
export type UserStatus = 'ACTIVE' | 'LOCKED' | 'INACTIVE'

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
