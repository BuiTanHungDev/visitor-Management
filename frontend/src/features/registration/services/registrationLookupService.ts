
import axiosClient from '../../../services/api/axiosClient'
import API_ENDPOINTS from '../../../services/api/apiEndpoints'

import type {
  AvailableSoldier,
  AvailableSoldierSearchParams,
  OrganizationUnitTree,
  RelatedVisitor,
} from '../types/registration.types'

const registrationLookupService = {
  /**
   * Tìm kiếm quân nhân mà thân nhân hiện tại
   * có thể đăng ký thăm.
   */
  async getAvailableSoldiers(
    params: AvailableSoldierSearchParams = {},
  ): Promise<AvailableSoldier[]> {
    const response = await axiosClient.get<AvailableSoldier[]>(
      API_ENDPOINTS.SOLDIER.AVAILABLE_FOR_VISIT,
      {
        params,
      },
    )

    return response.data
  },

  /**
   * Lấy cây đơn vị ACTIVE.
   */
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
