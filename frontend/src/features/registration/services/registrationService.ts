
import axiosClient from '../../../services/api/axiosClient'
import API_ENDPOINTS from '../../../services/api/apiEndpoints'

import type {
  VisitRegistration,
  CreateVisitRegistrationRequest,
} from '../types/registration.types'

const registrationService = {
  /**
   * Tạo đăng ký thăm ở trạng thái DRAFT.
   */
  async createDraft(
    request: CreateVisitRegistrationRequest,
  ): Promise<VisitRegistration> {
    const response = await axiosClient.post<VisitRegistration>(
      API_ENDPOINTS.REGISTRATION.BASE,
      request,
    )

    return response.data
  },
  /**
 * Cập nhật đăng ký thăm ở trạng thái DRAFT.
 */
  async updateDraft(
    id: string,
    request: CreateVisitRegistrationRequest,
  ): Promise<VisitRegistration> {
    const response = await axiosClient.put<VisitRegistration>(
      API_ENDPOINTS.REGISTRATION.DETAIL(id),
      request,
    )

    return response.data
  },
  /**
   * Gửi đăng ký và nhận QR Token.
   */
  async submit(id: string): Promise<VisitRegistration> {
    const response = await axiosClient.post<VisitRegistration>(
      API_ENDPOINTS.REGISTRATION.SUBMIT(id),
    )

    return response.data
  },

  /**
   * Lấy danh sách đăng ký của user hiện tại.
   */
  async getMyRegistrations(): Promise<VisitRegistration[]> {
    const response = await axiosClient.get<VisitRegistration[]>(
      API_ENDPOINTS.REGISTRATION.MY,
    )

    return response.data
  },

  /**
   * Lấy chi tiết một đăng ký của user hiện tại.
   */
  async getRegistrationDetail(
    id: string,
  ): Promise<VisitRegistration> {
    const response = await axiosClient.get<VisitRegistration>(
      API_ENDPOINTS.REGISTRATION.DETAIL(id),
    )

    return response.data
  },

}

export default registrationService
