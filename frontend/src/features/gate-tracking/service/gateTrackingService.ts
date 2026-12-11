
import axiosClient from '../../../services/api/axiosClient'

import type {
  GateTrackingFilter,
  GateTrackingPageResponse,
} from '../types/gateTracking.types'

const gateTrackingService = {
  /**
   * Lấy báo cáo theo dõi thân nhân ra/vào cổng từ Backend.
   *
   * Frontend sử dụng page bắt đầu từ 1.
   * Backend Spring Data sử dụng page bắt đầu từ 0.
   */
  async getReport(
    filter: GateTrackingFilter,
  ): Promise<GateTrackingPageResponse> {
    const response = await axiosClient.get<GateTrackingPageResponse>(
      '/gate/tracking',
      {
        params: {
          fromDate: filter.fromDate,
          toDate: filter.toDate,
          unitId:
            filter.unitId && filter.unitId !== 'ALL'
              ? filter.unitId
              : undefined,
          status: filter.status ?? 'ALL',
          keyword: filter.keyword?.trim() || undefined,
          page: Math.max(0, filter.page - 1),
          size: filter.size,
        },
      },
    )

    const result = response.data

    return {
      ...result,

      // Chuyển page từ Backend (0-based) sang Frontend (1-based).
      page: result.page + 1,

      // Bảo đảm giao diện luôn có ít nhất một trang.
      totalPages: Math.max(1, result.totalPages),

      unitSummaries: result.unitSummaries ?? [],
    }
  },
}

export default gateTrackingService
