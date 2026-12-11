import axiosClient from '../../../services/api/axiosClient' // chỉnh lại đường dẫn axiosClient của bạn nếu khác
import type {
  GateTrackingFilter,
  GateTrackingPageResponse,
} from '../types/gateTracking.types'

const gateTrackingService = {
  async getReport(
    filter: GateTrackingFilter,
  ): Promise<GateTrackingPageResponse> {
    const params: Record<string, string | number> = {
      fromDate: filter.fromDate,
      toDate: filter.toDate,
      page: filter.page,
      size: filter.size,
    }

    if (filter.unitId && filter.unitId !== 'ALL') {
      params.unitId = filter.unitId
    }
    if (filter.status && filter.status !== 'ALL') {
      params.status = filter.status
    }
    if (filter.keyword?.trim()) {
      params.keyword = filter.keyword.trim()
    }

    const response = await axiosClient.get<GateTrackingPageResponse>(
      '/gate-tracking/visitors',
      { params },
    )
    return response.data
  },
}

export default gateTrackingService