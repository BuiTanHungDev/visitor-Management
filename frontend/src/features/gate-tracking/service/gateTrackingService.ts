import type {
  GateTrackingFilter,
  GateTrackingPageResponse,
  GateVisitorDetail,
  UnitReportItem,
} from '../types/gateTracking.types'

const MOCK_UNITS: UnitReportItem[] = [
  {
    organizationUnitId: 'u-1',
    organizationUnitCode: 'a1/b1/c5/d8/e95',
    organizationUnitName: 'Tiểu đội 1',
    organizationUnitPath: 'a1/b1/c5/d8/e95',
    registrationCount: 6,
    participantCount: 7,
    checkedInCount: 5,
    checkedOutCount: 2,
  },
  {
    organizationUnitId: 'u-2',
    organizationUnitCode: 'a1/b1/c9/d9/e95',
    organizationUnitName: 'Tiểu đội 1',
    organizationUnitPath: 'a1/b1/c9/d9/e95',
    registrationCount: 1,
    participantCount: 2,
    checkedInCount: 2,
    checkedOutCount: 0,
  },
  {
    organizationUnitId: 'u-3',
    organizationUnitCode: 'a1/b1/c5/d8/e96',
    organizationUnitName: 'Tiểu đội 2',
    organizationUnitPath: 'a1/b1/c5/d8/e96',
    registrationCount: 4,
    participantCount: 6,
    checkedInCount: 4,
    checkedOutCount: 4,
  },
]

const MOCK_VISITORS: GateVisitorDetail[] = [
  {
    id: 'v-1',
    registrationId: 'reg-101',
    visitorName: 'Nguyễn Văn Hùng',
    idNumber: '051072001234',
    phoneNumber: '0912345678',
    relationship: 'Bố',
    soldierName: 'Nguyễn Minh Tuấn',
    soldierRank: 'Binh nhất',
    unitId: 'u-1',
    unitCode: 'a1/b1/c5/d8/e95',
    unitName: 'Tiểu đội 1',
    unitPath: 'a1/b1/c5/d8/e95',
    visitDate: '2026-12-11',
    checkInTime: '2026-12-11T08:15:00+07:00',
    checkOutTime: null,
    status: 'INSIDE',
  },
  {
    id: 'v-2',
    registrationId: 'reg-101',
    visitorName: 'Trần Thị Lan',
    idNumber: '051175005678',
    phoneNumber: '0987654321',
    relationship: 'Mẹ',
    soldierName: 'Nguyễn Minh Tuấn',
    soldierRank: 'Binh nhất',
    unitId: 'u-1',
    unitCode: 'a1/b1/c5/d8/e95',
    unitName: 'Tiểu đội 1',
    unitPath: 'a1/b1/c5/d8/e95',
    visitDate: '2026-12-11',
    checkInTime: '2026-12-11T08:15:00+07:00',
    checkOutTime: '2026-12-11T10:05:00+07:00',
    status: 'CHECKED_OUT',
  },
  {
    id: 'v-3',
    registrationId: 'reg-102',
    visitorName: 'Lê Văn Bình',
    idNumber: '051080009988',
    phoneNumber: '0905112233',
    relationship: 'Bố',
    soldierName: 'Lê Hoàng Nam',
    soldierRank: 'Hạ sĩ',
    unitId: 'u-2',
    unitCode: 'a1/b1/c9/d9/e95',
    unitName: 'Tiểu đội 1',
    unitPath: 'a1/b1/c9/d9/e95',
    visitDate: '2026-12-10',
    checkInTime: '2026-12-10T09:00:00+07:00',
    checkOutTime: null,
    status: 'INSIDE',
  },
  {
    id: 'v-4',
    registrationId: 'reg-103',
    visitorName: 'Phạm Thị Hoa',
    idNumber: '051188004411',
    phoneNumber: '0935445566',
    relationship: 'Chị',
    soldierName: 'Phạm Đức Anh',
    soldierRank: 'Binh nhì',
    unitId: 'u-3',
    unitCode: 'a1/b1/c5/d8/e96',
    unitName: 'Tiểu đội 2',
    unitPath: 'a1/b1/c5/d8/e96',
    visitDate: '2026-12-09',
    checkInTime: '2026-12-09T13:30:00+07:00',
    checkOutTime: '2026-12-09T16:20:00+07:00',
    status: 'CHECKED_OUT',
  },
  {
    id: 'v-5',
    registrationId: 'reg-104',
    visitorName: 'Đỗ Văn Minh',
    idNumber: '051070007788',
    phoneNumber: '0978123123',
    relationship: 'Bố',
    soldierName: 'Đỗ Quốc Bảo',
    soldierRank: 'Binh nhất',
    unitId: 'u-1',
    unitCode: 'a1/b1/c5/d8/e95',
    unitName: 'Tiểu đội 1',
    unitPath: 'a1/b1/c5/d8/e95',
    visitDate: '2026-12-11',
    checkInTime: null,
    checkOutTime: null,
    status: 'EXPECTED',
  },
]

const gateTrackingService = {
  async getReport(
    filter: GateTrackingFilter,
  ): Promise<GateTrackingPageResponse> {
    await new Promise((resolve) => setTimeout(resolve, 200))

    const kw = filter.keyword?.trim().toLowerCase() ?? ''

    const filteredVisitors = MOCK_VISITORS.filter((item) => {
      if (filter.fromDate && item.visitDate < filter.fromDate) return false
      if (filter.toDate && item.visitDate > filter.toDate) return false
      if (filter.unitId && filter.unitId !== 'ALL' && item.unitId !== filter.unitId) {
        return false
      }
      if (filter.status && filter.status !== 'ALL' && item.status !== filter.status) {
        return false
      }
      if (kw) {
        const hay = [
          item.visitorName,
          item.idNumber,
          item.soldierName,
          item.unitName,
          item.unitPath,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })

    const totalItems = filteredVisitors.length
    const totalPages = Math.max(1, Math.ceil(totalItems / filter.size))
    const safePage = Math.min(Math.max(1, filter.page), totalPages)
    const start = (safePage - 1) * filter.size
    const items = filteredVisitors.slice(start, start + filter.size)

    const checkedInCount = filteredVisitors.filter(
      (v) => v.status === 'INSIDE' || v.status === 'CHECKED_OUT',
    ).length
    const checkedOutCount = filteredVisitors.filter(
      (v) => v.status === 'CHECKED_OUT',
    ).length
    const currentlyInsideCount = filteredVisitors.filter(
      (v) => v.status === 'INSIDE',
    ).length

    return {
      items,
      totalItems,
      totalPages,
      page: safePage,
      size: filter.size,
      summary: {
        totalRegistrations: MOCK_UNITS.reduce(
          (sum, u) => sum + u.registrationCount,
          0,
        ),
        totalVisitors: filteredVisitors.length,
        checkedInCount,
        checkedOutCount,
        currentlyInsideCount,
      },
      unitSummaries: MOCK_UNITS,
    }
  },
}

export default gateTrackingService