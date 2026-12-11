export type DashboardScope =
  | 'REGIMENT'
  | 'ASSIGNED_UNITS'
  | 'GATE'
  | 'PERSONAL'

export interface DashboardSummary {
  scope: DashboardScope
  fromDate: string
  toDate: string

  totalRegistrations: number
  totalParticipants: number
  checkedInCount: number
  checkedOutCount: number
  currentlyInsideCount: number

  registrationStatuses: RegistrationStatusStat[]
  organizationUnits: OrganizationUnitStat[]
  dailyRegistrations: DailyRegistrationStat[]
}

export interface RegistrationStatusStat {
  status: string
  count: number
}

export interface OrganizationUnitStat {
  organizationUnitId: string
  organizationUnitCode: string
  organizationUnitName: string
  organizationUnitType: string

  // Đường dẫn đầy đủ từ đơn vị cấp trên đến đơn vị trực tiếp quản lý quân nhân
  organizationUnitPath: string

  registrationCount: number
  participantCount: number
  checkedInCount: number
  checkedOutCount: number
}

export interface DailyRegistrationStat {
  date: string
  registrationCount: number
  participantCount: number
}

export interface DashboardDateFilter {
  fromDate: string
  toDate: string
}
export type GateVisitStatus = 'INSIDE' | 'CHECKED_OUT' | 'EXPECTED'

export interface GateVisitorLog {
  id: string
  visitorName: string
  idNumber?: string
  relationship?: string
  soldierName: string
  unitCode: string
  unitName: string
  checkInTime?: string | null
  checkOutTime?: string | null
  status: GateVisitStatus
}

