export type OrganizationUnitType =
  | 'REGIMENT'
  | 'BATTALION'
  | 'COMPANY'
  | 'PLATOON'
  | 'SQUAD'
  | 'GUN_CREW'
  | 'UNIT'

export type OrganizationUnitStatus = 'ACTIVE' | 'INACTIVE'

/**
 * Một nút trong cây quản lý đơn vị.
 */
export interface OrganizationUnitManagementTreeNode {
  unitId: string
  parentUnitId: string | null
  unitCode: string
  unitName: string
  unitType: OrganizationUnitType
  description: string | null
  status: OrganizationUnitStatus
  children: OrganizationUnitManagementTreeNode[]
}

/**
 * Dữ liệu gửi lên khi tạo hoặc cập nhật đơn vị.
 */
export interface OrganizationUnitRequest {
  parentUnitId: string | null
  unitCode: string
  unitName: string
  unitType: OrganizationUnitType
  description: string | null
}

/**
 * Kết quả trả về sau thao tác tạo/cập nhật/trạng thái.
 */
export interface OrganizationUnitMutationResponse {
  message: string
  unitId: string
  parentUnitId: string | null
  unitCode: string
  unitName: string
  unitType: OrganizationUnitType
  description: string | null
  status: OrganizationUnitStatus
}