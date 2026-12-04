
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
   * Gửi đăng ký để chuyển sang SUBMITTED.
   */
  async submit(id: string): Promise<VisitRegistration> {
    const response = await axiosClient.post<VisitRegistration>(
      API_ENDPOINTS.REGISTRATION.SUBMIT(id),
    )

    return response.data
  },

  /**
   * Lấy danh sách đăng ký của thân nhân hiện tại.
   */
  async getMyRegistrations(): Promise<VisitRegistration[]> {
    const response = await axiosClient.get<VisitRegistration[]>(
      API_ENDPOINTS.REGISTRATION.MY,
    )

    return response.data
  },

  /**
   * Lấy toàn bộ hồ sơ đăng ký dành cho ADMIN.
   * Bao gồm tất cả trạng thái hồ sơ.
   */
  async getAllRegistrations(): Promise<VisitRegistration[]> {
    const response = await axiosClient.get<VisitRegistration[]>(
      API_ENDPOINTS.REGISTRATION.ALL,
    )

    return response.data
  },

  /**
   * Lấy chi tiết đăng ký dành cho thân nhân sở hữu hồ sơ.
   */
  async getRegistrationDetail(
    id: string,
  ): Promise<VisitRegistration> {
    const response = await axiosClient.get<VisitRegistration>(
      API_ENDPOINTS.REGISTRATION.DETAIL(id),
    )

    return response.data
  },

  /**
   * Lấy danh sách hồ sơ chờ cán bộ đăng ký xử lý.
   * Backend trả về các hồ sơ SUBMITTED và UNDER_REVIEW.
   */
  async getPendingReview(): Promise<VisitRegistration[]> {
    const response = await axiosClient.get<VisitRegistration[]>(
      API_ENDPOINTS.REGISTRATION.PENDING_REVIEW,
    )

    return response.data
  },
  /**
   * Lấy danh sách hồ sơ đã xác minh, chờ chỉ huy phê duyệt.
   * Backend chỉ trả về hồ sơ VERIFIED.
   */
  async getPendingApproval(): Promise<VisitRegistration[]> {
    const response = await axiosClient.get<VisitRegistration[]>(
      API_ENDPOINTS.REGISTRATION.PENDING_APPROVAL,
    )

    return response.data
  },

  /**
   * Phê duyệt hồ sơ.
   * VERIFIED -> APPROVED.
   */
  async approveRegistration(
    id: string,
    approvalNotes?: string,
  ): Promise<VisitRegistration> {
    const response = await axiosClient.post<VisitRegistration>(
      API_ENDPOINTS.REGISTRATION.APPROVE(id),
      null,
      {
        params: approvalNotes
          ? { approvalNotes }
          : undefined,
      },
    )

    return response.data
  },

  /**
   * Từ chối hồ sơ.
   * VERIFIED -> REJECTED.
   */
  async rejectRegistration(
    id: string,
    reason: string,
  ): Promise<VisitRegistration> {
    const response = await axiosClient.post<VisitRegistration>(
      API_ENDPOINTS.REGISTRATION.REJECT(id),
      { reason },
    )

    return response.data
  },
  /**
   * Cán bộ đăng ký tiếp nhận hồ sơ.
   * SUBMITTED -> UNDER_REVIEW.
   */
  async startReview(id: string): Promise<VisitRegistration> {
    const response = await axiosClient.post<VisitRegistration>(
      API_ENDPOINTS.REGISTRATION.START_REVIEW(id),
    )

    return response.data
  },

  /**
   * Trả hồ sơ để thân nhân bổ sung, chỉnh sửa.
   * UNDER_REVIEW -> RETURNED.
   */
  async returnRegistration(
    id: string,
    reason: string,
  ): Promise<VisitRegistration> {
    const response = await axiosClient.post<VisitRegistration>(
      API_ENDPOINTS.REGISTRATION.RETURN(id),
      null,
      {
        params: { reason },
      },
    )

    return response.data
  },

  /**
   * Xác minh hồ sơ.
   * UNDER_REVIEW -> VERIFIED.
   */
  async verifyRegistration(
    id: string,
    verificationNotes?: string,
  ): Promise<VisitRegistration> {
    const response = await axiosClient.post<VisitRegistration>(
      API_ENDPOINTS.REGISTRATION.VERIFY(id),
      null,
      {
        params: verificationNotes
          ? { verificationNotes }
          : undefined,
      },
    )

    return response.data
  },

  /**
   * Lấy chi tiết hồ sơ dành cho cán bộ tiếp nhận.
   */
  async getRegistrationDetailForReview(
    id: string,
  ): Promise<VisitRegistration> {
    const response = await axiosClient.get<VisitRegistration>(
      API_ENDPOINTS.REGISTRATION.REVIEW_DETAIL(id),
    )

    return response.data
  },
}

export default registrationService
