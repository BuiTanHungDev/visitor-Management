import axiosClient from '../../../services/api/axiosClient'
import API_ENDPOINTS from '../../../services/api/apiEndpoints'

import type {
  NotificationItem,
  UnreadCountResponse,
  MarkAllAsReadResponse,
} from '../types/notification.types'

const notificationService = {
  /**
   * Lấy danh sách thông báo của tài khoản đang đăng nhập.
   */
  async getMyNotifications(): Promise<NotificationItem[]> {
    const response = await axiosClient.get<NotificationItem[]>(
      API_ENDPOINTS.NOTIFICATION.BASE,
    )

    return response.data
  },

  /**
   * Lấy tổng số thông báo chưa đọc.
   */
  async getUnreadCount(): Promise<number> {
    const response = await axiosClient.get<UnreadCountResponse>(
      API_ENDPOINTS.NOTIFICATION.UNREAD_COUNT,
    )

    return response.data.unreadCount
  },

  /**
   * Đánh dấu một thông báo đã đọc.
   *
   * recipientId chính là trường id trong NotificationItem.
   */
  async markAsRead(id: string): Promise<void> {
    await axiosClient.patch(
      API_ENDPOINTS.NOTIFICATION.MARK_AS_READ(id),
    )
  },

  /**
   * Đánh dấu tất cả thông báo đã đọc.
   */
  async markAllAsRead(): Promise<MarkAllAsReadResponse> {
    const response = await axiosClient.patch<MarkAllAsReadResponse>(
      API_ENDPOINTS.NOTIFICATION.MARK_ALL_AS_READ,
    )

    return response.data
  },
}

export default notificationService