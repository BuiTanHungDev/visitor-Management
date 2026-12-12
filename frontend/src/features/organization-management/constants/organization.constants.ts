import type {
  OrganizationUnitManagementTreeNode,
  OrganizationUnitType,
} from '../types/organization.types'

export interface UnitFormState {
  parentUnitId: string
  unitCode: string
  unitName: string
  unitType: OrganizationUnitType
  description: string
}

export interface FlattenedUnitItem {
  unit: OrganizationUnitManagementTreeNode
  level: number
}

export const TYPE_LABELS: Record<OrganizationUnitType, string> = {
  REGIMENT: 'Trung đoàn',
  BATTALION: 'Tiểu đoàn',
  COMPANY: 'Đại đội',
  PLATOON: 'Trung đội',
  SQUAD: 'Tiểu đội',
  GUN_CREW: 'Khẩu đội',
  UNIT: 'Đơn vị cũ',
}

export const EMPTY_FORM: UnitFormState = {
  parentUnitId: '',
  unitCode: '',
  unitName: '',
  unitType: 'REGIMENT',
  description: '',
}

export function flattenTree(
  nodes: OrganizationUnitManagementTreeNode[],
  level = 0,
): FlattenedUnitItem[] {
  return nodes.flatMap((unit) => [
    { unit, level },
    ...flattenTree(unit.children ?? [], level + 1),
  ])
}

export function getAllowedTypes(
  parentType: string | null,
): OrganizationUnitType[] {
  if (!parentType) return ['REGIMENT']

  switch (parentType) {
    case 'REGIMENT':
      return ['BATTALION', 'COMPANY']
    case 'BATTALION':
      return ['COMPANY', 'PLATOON']
    case 'COMPANY':
      return ['PLATOON', 'SQUAD']
    case 'PLATOON':
      return ['SQUAD', 'GUN_CREW']
    default:
      return []
  }
}

export function getErrorMessage(error: unknown): string {
  const err = error as {
    response?: { data?: { message?: string; error?: string } }
    message?: string
  }

  return (
    err.response?.data?.message ||
    err.response?.data?.error ||
    err.message ||
    'Đã xảy ra lỗi. Vui lòng thử lại.'
  )
}