export interface ManagedSoldier {
  soldierId: string
  serviceNumber: string | null
  fullName: string
  rankName: string | null
  positionTitle: string | null
  unitId: string
  unitName: string
  unitPath: string
}

export interface ManagedSoldierPage {
  content: ManagedSoldier[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export interface SoldierManagementQuery {
  keyword?: string
  rankName?: string
  positionTitle?: string
  unitId?: string
  status?: string
  page?: number
  size?: number
}

export interface UpdateSoldierRequest {
  fullName: string
  rankName?: string | null
  positionTitle?: string | null
  joinedAt?: string | null
  unitId: string
}

export interface SoldierManagementUnit {
  unitId: string
  parentUnitId: string | null
  unitCode: string | null
  unitName: string
  unitType: string
  status: string
}

export interface CreateSoldierRequest {
  fullName: string
  rankName?: string | null
  positionTitle?: string | null
  joinedAt?: string | null
  unitId: string
}

export interface SoldierExcelImportFamilyMemberPreview {
  relationshipType: string
  fullName: string
  phoneNumbers: string[]
}

export interface SoldierExcelImportValidRow {
  rowNumber: number
  fullName: string
  rankName: string | null
  positionTitle: string | null
  unitPath: string
  unitName: string
  familyMembers: SoldierExcelImportFamilyMemberPreview[]
}

export interface SoldierExcelImportRowError {
  rowNumber: number
  fullName: string | null
  reason: string
}

export interface SoldierExcelImportPreviewResponse {
  fileHash: string
  totalRows: number
  validCount: number
  failedCount: number
  validRows: SoldierExcelImportValidRow[]
  errors: SoldierExcelImportRowError[]
}

export interface SoldierExcelImportResponse {
  totalRows: number
  successCount: number
  failedCount: number
  errors: SoldierExcelImportRowError[]
}
export interface SoldierExcelImportValidRow {
  rowNumber: number
  fullName: string
  rankName: string | null
  positionTitle: string | null
  unitPath: string
  unitName: string
}
export interface ManagedSoldier {
  soldierId: string
  fullName: string
  rankName: string | null
  positionTitle: string | null
  unitId: string
  unitName: string
  status?: string // hoặc 'ACTIVE' | 'INACTIVE' | string
}