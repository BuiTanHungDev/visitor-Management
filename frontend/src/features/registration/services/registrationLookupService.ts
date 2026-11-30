
import axiosClient from '../../../services/api/axiosClient'
import API_ENDPOINTS from '../../../services/api/apiEndpoints'

import type {
  AvailableSoldierPageResponse,
  AvailableSoldierSearchParams,
  OrganizationUnitTree,
  RelatedVisitor,
} from '../types/registration.types'

const registrationLookupService = {
  /**
   * Tìm kiếm quân nhân có hỗ trợ phân trang.
   */
  async getAvailableSoldiers(
    params: AvailableSoldierSearchParams = {},
  ): Promise<AvailableSoldierPageResponse> {
    const response = await axiosClient.get<AvailableSoldierPageResponse>(
      API_ENDPOINTS.SOLDIER.AVAILABLE_FOR_VISIT,
      {
        params: {
          page: 0,
          size: 20,
          ...params,
        },
      },
    )

    return response.data
  },

  /**
   * Lấy cây đơn vị tổ chức.
   */
  async getOrganizationUnitTree(): Promise<OrganizationUnitTree[]> {
    const response = await axiosClient.get<OrganizationUnitTree[]>(
      '/organization-units/tree',
    )

    return response.data
  },

  /**
   * Lấy danh sách thân nhân có quan hệ ACTIVE
   * với quân nhân được chọn.
   */
  async getRelatedVisitors(
    soldierId: string,
  ): Promise<RelatedVisitor[]> {
    const response = await axiosClient.get<RelatedVisitor[]>(
      API_ENDPOINTS.SOLDIER.RELATED_VISITORS(soldierId),
    )

    return response.data
  },
}

export default registrationLookupService
