
import axiosClient from '../../../services/api/axiosClient'
import API_ENDPOINTS from '../../../services/api/apiEndpoints'

import type {
  DashboardDateFilter,
  DashboardSummary,
} from '../types/dashboard.types'

const dashboardService = {
  async getSummary(
    filters: DashboardDateFilter,
  ): Promise<DashboardSummary> {
    const response = await axiosClient.get<DashboardSummary>(
      API_ENDPOINTS.DASHBOARD.SUMMARY,
      {
        params: {
          fromDate: filters.fromDate,
          toDate: filters.toDate,
        },
      },
    )

    return response.data
  },
}

export default dashboardService
