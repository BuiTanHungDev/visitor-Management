
import axiosClient from '../../../services/api/axiosClient'
import API_ENDPOINTS from '../../../services/api/apiEndpoints'

import type {
  AttendanceResponse,
  CheckInRequest,
  VerifyQrResponse,
} from '../types/gate.types'

const gateService = {
  /**
   * Xác minh mã QR đăng ký thăm.
   */
  async verifyQr(qrToken: string): Promise<VerifyQrResponse> {
    const response = await axiosClient.post<VerifyQrResponse>(
      API_ENDPOINTS.GATE.VERIFY_QR,
      { qrToken },
    )

    return response.data
  },

  /**
   * Lấy danh sách điểm danh của đăng ký.
   */
  async getAttendance(
    registrationId: string,
  ): Promise<AttendanceResponse[]> {
    const response = await axiosClient.get<AttendanceResponse[]>(
      API_ENDPOINTS.GATE.ATTENDANCE(registrationId),
    )

    return response.data
  },

  /**
   * Check-in một người tham gia.
   */
  async checkIn(
    registrationId: string,
    request: CheckInRequest,
  ): Promise<AttendanceResponse> {
    const response = await axiosClient.post<AttendanceResponse>(
      API_ENDPOINTS.GATE.CHECK_IN(registrationId),
      request,
    )

    return response.data
  },
  /**
 * Checkout toàn bộ thân nhân của một đăng ký.
 */
  async checkoutRegistration(
    registrationId: string,
  ): Promise<AttendanceResponse[]> {
    const response = await axiosClient.post<AttendanceResponse[]>(
      API_ENDPOINTS.GATE.CHECKOUT(registrationId),
    )

    return response.data
  },
}

export default gateService
