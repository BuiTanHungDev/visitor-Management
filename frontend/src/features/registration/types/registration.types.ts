
export type RegistrationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'RETURNED'
  | 'VERIFIED'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'

export type RegistrationChannel = 'ONLINE' | 'MANUAL'

export type ParticipantStatus = 'ACTIVE' | 'CANCELLED'

export interface RegistrationParticipant {
  participantId: string
  visitorId: string | null
  fullName: string
  dateOfBirth: string | null
  identityDocumentType: string | null
  identityDocumentNumber: string | null
  relationshipType: string | null
  phone: string | null
  representative: boolean
  status: ParticipantStatus | string
  notes: string | null
}

export interface VisitRegistration {
  id: string
  registrationCode: string

  soldierId: string
  soldierName: string
  soldierRank: string | null

  registrantVisitorId: string
  registrantName: string

  registrationChannel: RegistrationChannel | string

  visitDate: string
  expectedArrivalTime: string
  expectedDepartureTime: string

  purpose: string
  notes: string | null

  status: RegistrationStatus | string

  qrToken: string | null

  participants: RegistrationParticipant[]

  // Nhật ký cán bộ tiếp nhận hồ sơ.
  reviewedByUserId?: string | null
  reviewedAt?: string | null

  // Nhật ký trả hồ sơ.
  returnedByUserId?: string | null
  returnedAt?: string | null
  returnReason?: string | null

  // Nhật ký xác minh.
  verifiedByUserId?: string | null
  verifiedAt?: string | null
  verificationNotes?: string | null

  // Nhật ký phê duyệt.
  approvedByUserId?: string | null
  approvedAt?: string | null
  approvalNotes?: string | null

  // Nhật ký từ chối.
  rejectedByUserId?: string | null
  rejectedAt?: string | null
  rejectionReason?: string | null

  createdAt: string
  updatedAt: string

  // Đơn vị trực tiếp của quân nhân.
  soldierUnitName?: string | null

  // Đường dẫn đầy đủ từ đơn vị cấp trên đến đơn vị trực tiếp.
  soldierUnitFullPath?: string | null

  attendances?: VisitAttendance[]
}

export interface CreateRegistrationParticipantRequest {
  fullName: string
  dateOfBirth: string
  identityDocumentType: string
  identityDocumentNumber: string
  relationshipType: string
  phone?: string
  notes?: string
}

export interface CreateVisitRegistrationRequest {
  soldierId: string
  visitDate: string
  expectedArrivalTime: string
  expectedDepartureTime: string
  purpose: string
  notes?: string
  participants: CreateRegistrationParticipantRequest[]
}

export interface AvailableSoldier {
  soldierId: string
  serviceNumber: string
  fullName: string
  rankName: string | null
  positionTitle: string | null
  unitId: string
  unitName: string
  unitPath: string
}

/**
 * Kết quả phân trang danh sách quân nhân.
 * Tương ứng với cấu trúc Page của Spring Data.
 */
export interface AvailableSoldierPageResponse {
  content: AvailableSoldier[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export interface RelatedVisitor {
  visitorId: string
  fullName: string
  phone: string | null
  relationshipType: string
  note: string | null
}

export interface AvailableSoldierSearchParams {
  keyword?: string
  rankName?: string
  positionTitle?: string
  unitId?: string
  page?: number
  size?: number
}

export interface OrganizationUnitTree {
  unitId: string
  unitCode: string
  unitName: string
  unitType: string
  children: OrganizationUnitTree[]
}

export interface VisitAttendance {
  attendanceId: string
  participantId: string
  participantName: string
  representative: boolean | null
  status: string

  // Xác nhận vào cổng
  checkedInAt: string | null
  checkedInBy: string | null
  checkedInByName: string | null

  // Xác nhận ra cổng
  gateExitConfirmedAt: string | null
  gateExitConfirmedBy: string | null
  gateExitConfirmedByName: string | null

  notes: string | null
}
