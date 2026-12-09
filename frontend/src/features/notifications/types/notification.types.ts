export interface NotificationItem {
  /**
   * ID của NotificationRecipient ở backend.
   * Dùng ID này để đánh dấu thông báo đã đọc.
   */
  id: string

  notificationId: string
  notificationCode: string

  title: string
  content: string

  notificationType: string

  referenceType: string | null
  referenceId: string | null

  metadata: Record<string, unknown> | null

  createdAt: string
  expiresAt: string | null

  readAt: string | null
  read: boolean
}

export interface UnreadCountResponse {
  unreadCount: number
}

export interface MarkAllAsReadResponse {
  updatedCount: number
}