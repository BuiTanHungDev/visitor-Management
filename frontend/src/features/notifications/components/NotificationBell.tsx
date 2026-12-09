
import { useCallback, useEffect, useState } from 'react'
import {
  Bell,
  CheckCheck,
  Clock,
  LoaderCircle,
  X,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import notificationService from '../services/notificationService'
import type { NotificationItem } from '../types/notification.types'
import { useAuth } from '../../auth/context/AuthContext'

function formatNotificationTime(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

// Những thông báo kết quả được gửi riêng cho thân nhân đăng ký.
const REGISTRANT_RESULT_TYPES = new Set([
  'VISIT_REGISTRATION_RETURNED',
  'VISIT_REGISTRATION_VERIFIED',
  'VISIT_REGISTRATION_APPROVED',
  'VISIT_REGISTRATION_REJECTED',
])

function NotificationBell() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [isMarkingAll, setIsMarkingAll] = useState(false)

  const loadNotifications = useCallback(async (showLoading = false) => {
    if (showLoading) {
      setIsLoading(true)
    }

    try {
      const [items, count] = await Promise.all([
        notificationService.getMyNotifications(),
        notificationService.getUnreadCount(),
      ])

      setNotifications(items)
      setUnreadCount(count)
    } catch (error) {
      console.error('Không thể tải thông báo:', error)
    } finally {
      if (showLoading) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    if (!user) return

    void loadNotifications(true)

    const intervalId = window.setInterval(() => {
      void loadNotifications()
    }, 30_000)

    return () => window.clearInterval(intervalId)
  }, [user, loadNotifications])

  const handleMarkAsRead = async (item: NotificationItem) => {
    if (item.read || processingId) return

    setProcessingId(item.id)

    try {
      await notificationService.markAsRead(item.id)

      setNotifications((current) =>
        current.map((notification) =>
          notification.id === item.id
            ? {
                ...notification,
                read: true,
                readAt: new Date().toISOString(),
              }
            : notification,
        ),
      )

      setUnreadCount((current) => Math.max(0, current - 1))
    } catch (error) {
      console.error('Không thể đánh dấu thông báo đã đọc:', error)
    } finally {
      setProcessingId(null)
    }
  }

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0 || isMarkingAll) return

    setIsMarkingAll(true)

    try {
      await notificationService.markAllAsRead()

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          read: true,
          readAt: item.readAt ?? new Date().toISOString(),
        })),
      )

      setUnreadCount(0)
    } catch (error) {
      console.error('Không thể đánh dấu tất cả đã đọc:', error)
    } finally {
      setIsMarkingAll(false)
    }
  }

  const handleOpenNotification = async (item: NotificationItem) => {
    if (processingId) return

    if (!item.read) {
      await handleMarkAsRead(item)
    }

    setIsOpen(false)

    if (
      item.referenceType !== 'VISIT_REGISTRATION' ||
      !item.referenceId
    ) {
      return
    }

    // Thông báo kết quả luôn mở trang chi tiết của thân nhân,
    // kể cả khi tài khoản hiện tại có quyền duyệt.
    if (REGISTRANT_RESULT_TYPES.has(item.notificationType)) {
      navigate(`/registrations/${item.referenceId}`)
      return
    }

    // Thông báo hồ sơ mới/gửi lại dành cho cán bộ xử lý.
    const canReview =
      user?.permissions?.includes('REGISTRATION_REVIEW') ||
      user?.permissions?.includes('APPROVAL_APPROVE')

    if (canReview) {
      navigate(`/registrations/review/${item.referenceId}`)
    } else {
      navigate(`/registrations/${item.referenceId}`)
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-blue-700"
        title="Thông báo"
        aria-label="Thông báo"
        aria-expanded={isOpen}
      >
        <Bell size={21} />

        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Đóng bảng thông báo"
            className="fixed inset-0 z-30 cursor-default"
            onClick={() => setIsOpen(false)}
          />

          <div className="absolute right-0 z-40 mt-3 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div>
                <h3 className="font-bold text-slate-900">
                  Thông báo
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {unreadCount} thông báo chưa đọc
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Đóng"
              >
                <X size={18} />
              </button>
            </div>

            {unreadCount > 0 && (
              <div className="flex justify-end border-b border-slate-100 px-4 py-2">
                <button
                  type="button"
                  disabled={isMarkingAll}
                  onClick={() => void handleMarkAllAsRead()}
                  className="flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-900 disabled:opacity-50"
                >
                  {isMarkingAll ? (
                    <LoaderCircle size={14} className="animate-spin" />
                  ) : (
                    <CheckCheck size={14} />
                  )}
                  Đánh dấu tất cả đã đọc
                </button>
              </div>
            )}

            <div className="max-h-[min(65vh,28rem)] overflow-y-auto">
              {isLoading ? (
                <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-slate-500">
                  <LoaderCircle size={18} className="animate-spin" />
                  Đang tải thông báo...
                </div>
              ) : notifications.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <Bell
                    size={30}
                    className="mx-auto text-slate-300"
                  />
                  <p className="mt-3 text-sm font-medium text-slate-600">
                    Bạn chưa có thông báo
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Thông báo mới sẽ xuất hiện tại đây.
                  </p>
                </div>
              ) : (
                notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleOpenNotification(item)}
                    disabled={processingId === item.id}
                    className={[
                      'flex w-full gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50',
                      item.read ? 'bg-white' : 'bg-blue-50/60',
                    ].join(' ')}
                  >
                    <div className="mt-0.5 shrink-0">
                      <span
                        className={[
                          'flex h-9 w-9 items-center justify-center rounded-full',
                          item.read
                            ? 'bg-slate-100 text-slate-500'
                            : 'bg-blue-100 text-blue-700',
                        ].join(' ')}
                      >
                        <Bell size={17} />
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={[
                            'text-sm',
                            item.read
                              ? 'font-medium text-slate-700'
                              : 'font-bold text-slate-900',
                          ].join(' ')}
                        >
                          {item.title}
                        </p>

                        {!item.read && (
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                        )}
                      </div>

                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600">
                        {item.content}
                      </p>

                      <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock size={12} />
                        {formatNotificationTime(item.createdAt)}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>

            <div className="border-t border-slate-100 px-4 py-2">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false)
                  void loadNotifications(true)
                }}
                className="w-full py-1 text-center text-xs font-medium text-blue-700 hover:text-blue-900"
              >
                Làm mới danh sách
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default NotificationBell
