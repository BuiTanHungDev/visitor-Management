import axiosClient from '../../../services/api/axiosClient'
import API_ENDPOINTS from '../../../services/api/apiEndpoints'

import type {
  AvailableSoldier,
  RelatedVisitor,
} from '../types/registration.types'

const registrationLookupService = {
  /**
   * Lấy danh sách quân nhân mà thân nhân
   * hiện tại có thể đăng ký thăm.
   */
  async getAvailableSoldiers(): Promise<AvailableSoldier[]> {
    const response = await axiosClient.get<AvailableSoldier[]>(
      API_ENDPOINTS.SOLDIER.AVAILABLE_FOR_VISIT,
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