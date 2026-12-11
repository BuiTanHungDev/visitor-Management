export type ReportPeriodMode = 'DAY' | 'MONTH' | 'YEAR' | 'RANGE'

export type GateVisitStatus = 'INSIDE' | 'CHECKED_OUT' | 'EXPECTED'

export type ReportTab = 'VISITORS' | 'UNITS'

export interface GateVisitorDetail {
  id: string
  registrationId?: string
  visitorName: string
  idNumber?: string
  phoneNumber?: string
  relationship?: string
  soldierName: string
  soldierRank?: string
  unitId: string
  unitCode: string
  unitName: string
  unitPath?: string
  visitDate: string
  checkInTime?: string | null
  checkOutTime?: string | null
  checkedInBy?: string
  checkedOutBy?: string
  note?: string
  status: GateVisitStatus
}

export interface UnitReportItem {
  organizationUnitId: string
  organizationUnitCode: string
  organizationUnitName: string
  organizationUnitPath?: string
  registrationCount: number
  participantCount: number
  checkedInCount: number
  checkedOutCount: number
}

export interface GateTrackingFilter {
  fromDate: string
  toDate: string
  unitId?: string
  status?: 'ALL' | GateVisitStatus
  keyword?: string
  page: number
  size: number
}

export interface GateTrackingPageResponse {
  items: GateVisitorDetail[]
  totalItems: number
  totalPages: number
  page: number
  size: number
  summary: {
    totalRegistrations: number
    totalVisitors: number
    checkedInCount: number
    checkedOutCount: number
    currentlyInsideCount: number
  }
  unitSummaries?: UnitReportItem[]
}