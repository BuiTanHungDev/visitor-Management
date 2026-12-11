import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  LoaderCircle,
  LogOut,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  UserRound,
  Users,
  XCircle,
} from 'lucide-react'
import { Html5Qrcode } from 'html5-qrcode'

import gateService from '../services/gateService'

import type {
  AttendanceResponse,
  RegistrationParticipant,
  VerifyQrResponse,
} from '../types/gate.types'

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; detail?: string }
      | undefined

    return (
      data?.message ||
      data?.detail ||
      error.message ||
      'Không thể kết nối đến máy chủ.'
    )
  }

  return error instanceof Error
    ? error.message
    : 'Đã xảy ra lỗi không xác định.'
}

function formatDate(value: string | null): string {
  if (!value) return '—'

  const date = new Date(`${value}T00:00:00`)

  return new Intl.DateTimeFormat('vi-VN').format(date)
}

function formatTime(value: string | null): string {
  return value ? value.substring(0, 5) : '—'
}

function formatDateTime(value: string | null): string {
  if (!value) return '—'

  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value))
}

function getAttendanceStatus(status?: string) {
  switch (status) {
    case 'CHECKED_IN':
      return {
        label: 'Đã vào cổng',
        className: 'bg-green-100 text-green-700',
      }

    case 'COMPLETED':
      return {
        label: 'Đã hoàn tất',
        className: 'bg-blue-100 text-blue-700',
      }

    case 'NOT_ARRIVED':
      return {
        label: 'Chưa đến',
        className: 'bg-amber-100 text-amber-700',
      }

    default:
      return {
        label: status || 'Chưa xác định',
        className: 'bg-slate-100 text-slate-600',
      }
  }
}

function GateScanPage() {
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const processingRef = useRef(false)

  const [qrToken, setQrToken] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [loadingAttendance, setLoadingAttendance] = useState(false)
  const [checkingInId, setCheckingInId] = useState<string | null>(null)
  const [isCheckingOut, setIsCheckingOut] = useState(false)

  const [registration, setRegistration] =
    useState<VerifyQrResponse | null>(null)

  const [attendance, setAttendance] =
    useState<AttendanceResponse[]>([])

  const [notes, setNotes] = useState<Record<string, string>>({})
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const stopScanner = async () => {
    const scanner = scannerRef.current

    if (!scanner) {
      setIsScanning(false)
      return
    }

    try {
      if (scanner.isScanning) {
        await scanner.stop()
      }

      scanner.clear()
    } catch {
      // Camera có thể đã được dừng trước đó.
    } finally {
      scannerRef.current = null
      setIsScanning(false)
    }
  }

  useEffect(() => {
    return () => {
      const scanner = scannerRef.current

      if (scanner) {
        if (scanner.isScanning) {
          void scanner.stop()
            .then(() => scanner.clear())
            .catch(() => undefined)
        } else {
          try {
            scanner.clear()
          } catch {
            // Bỏ qua lỗi dọn camera khi rời trang.
          }
        }
      }
    }
  }, [])

  const loadAttendance = async (registrationId: string) => {
    setLoadingAttendance(true)

    try {
      const result = await gateService.getAttendance(registrationId)
      setAttendance(result)
    } catch (error) {
      setAttendance([])
      setErrorMessage(getErrorMessage(error))
    } finally {
      setLoadingAttendance(false)
    }
  }

  const handleVerifyQr = async (token: string) => {
    const normalizedToken = token.trim()

    if (!normalizedToken || processingRef.current) {
      return
    }

    processingRef.current = true
    setIsVerifying(true)
    setErrorMessage('')
    setSuccessMessage('')
    setRegistration(null)
    setAttendance([])
    setNotes({})
    setQrToken(normalizedToken)

    try {
      const result = await gateService.verifyQr(normalizedToken)

      setRegistration(result)

      if (!result.valid) {
        setErrorMessage(
          result.message || 'Mã QR không hợp lệ hoặc không được chấp nhận.',
        )
        return
      }

      if (!result.registrationId) {
        setErrorMessage('Backend không trả về mã đăng ký.')
        return
      }

      await loadAttendance(result.registrationId)

      if (result.checkoutOnly) {
        setSuccessMessage(
          'QR đã hết hạn tiếp nhận. Hệ thống chỉ cho phép Checkout cả nhóm.',
        )
      } else if (result.completed) {
        setSuccessMessage(
          'Toàn bộ thân nhân đã Checkout hoàn tất.',
        )
      } else {
        setSuccessMessage('Xác minh mã QR thành công.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
    } finally {
      setIsVerifying(false)
      processingRef.current = false
    }
  }

  const startScanner = async () => {
    setErrorMessage('')
    setSuccessMessage('')

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          'Trình duyệt không hỗ trợ camera hoặc trang chưa chạy trên HTTPS/localhost.',
        )
      }

      const containerEl = document.getElementById('gate-qr-reader')
      const boxSize = containerEl
        ? Math.max(180, Math.min(250, containerEl.clientWidth - 48))
        : 220

      const scanner = new Html5Qrcode('gate-qr-reader')
      scannerRef.current = scanner

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: boxSize, height: boxSize },
          aspectRatio: 1,
        },
        (decodedText) => {
          if (processingRef.current) return

          void stopScanner()
          void handleVerifyQr(decodedText)
        },
        () => {
          // Không hiển thị lỗi khi camera chưa nhận diện được QR.
        },
      )

      setIsScanning(true)
    } catch (error) {
      scannerRef.current = null
      setIsScanning(false)
      setErrorMessage(
        `Không thể mở camera: ${getErrorMessage(error)}`,
      )
    }
  }

  const handleCheckIn = async (
    participant: RegistrationParticipant,
  ) => {
    // Tuyệt đối không cho Check-in trong chế độ Checkout-only.
    if (
      !registration?.registrationId ||
      registration.checkoutOnly ||
      registration.completed
    ) {
      return
    }

    const confirmed = window.confirm(
      `Xác nhận ${participant.fullName} đã đến cổng và được đối chiếu giấy tờ?`,
    )

    if (!confirmed) return

    setCheckingInId(participant.participantId)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      await gateService.checkIn(registration.registrationId, {
        participantId: participant.participantId,
        notes: notes[participant.participantId]?.trim() || undefined,
      })

      await loadAttendance(registration.registrationId)

      setSuccessMessage(
        `Đã ghi nhận Check-in cho ${participant.fullName}.`,
      )
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
    } finally {
      setCheckingInId(null)
    }
  }

  const getParticipantAttendance = (participantId: string) =>
    attendance.find(
      (item) => item.participantId === participantId,
    )

  const activeParticipants =
    registration?.participants?.filter(
      (participant) => participant.status === 'ACTIVE',
    ) ?? []

  const activeAttendance = activeParticipants
    .map((participant) =>
      attendance.find(
        (item) => item.participantId === participant.participantId,
      ),
    )
    .filter(
      (item): item is AttendanceResponse => item !== undefined,
    )

  const checkedInCount = activeAttendance.filter(
    (item) =>
      item.status === 'CHECKED_IN' ||
      item.status === 'COMPLETED',
  ).length

  const completedCount = activeAttendance.filter(
    (item) => item.status === 'COMPLETED',
  ).length

  const totalParticipants = activeParticipants.length

  const canCheckout =
    totalParticipants > 0 &&
    !loadingAttendance &&
    !isCheckingOut &&
    attendance.length >= totalParticipants &&
    activeAttendance.length === totalParticipants &&
    activeAttendance.every((item) => item.status === 'CHECKED_IN')

  const isCheckoutCompleted =
    registration?.completed === true ||
    (
      totalParticipants > 0 &&
      activeAttendance.length === totalParticipants &&
      activeAttendance.every((item) => item.status === 'COMPLETED')
    )

  const handleCheckout = async () => {
    if (
      !registration?.registrationId ||
      !canCheckout ||
      isCheckingOut
    ) {
      return
    }

    const confirmed = window.confirm(
      `Xác nhận Checkout toàn bộ ${activeParticipants.length} thân nhân của đăng ký ${registration.registrationCode || ''}?`,
    )

    if (!confirmed) return

    setIsCheckingOut(true)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      const result = await gateService.checkoutRegistration(
        registration.registrationId,
      )

      setAttendance(result)
      setSuccessMessage(
        `Đã Checkout thành công toàn bộ ${result.length} thân nhân.`,
      )
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
      await loadAttendance(registration.registrationId)
    } finally {
      setIsCheckingOut(false)
    }
  }

  const showParticipantList =
    registration?.valid === true &&
    Boolean(registration.registrationId)

  const verificationBoxClass = registration?.checkoutOnly
    ? 'bg-amber-50 text-amber-800'
    : registration?.completed
      ? 'bg-blue-50 text-blue-700'
      : registration?.valid
        ? 'bg-green-50 text-green-700'
        : 'bg-red-50 text-red-700'

  const verificationTitle = registration?.checkoutOnly
    ? 'QR hết hạn – chỉ được Checkout'
    : registration?.completed
      ? 'Đăng ký đã hoàn tất'
      : registration?.valid
        ? 'Mã QR hợp lệ'
        : 'Mã QR không hợp lệ'

  return (
    <div className="mx-auto max-w-6xl space-y-4 sm:space-y-6">
      <div>
        <div className="flex items-start gap-3 sm:items-center">
          <div className="shrink-0 rounded-xl bg-blue-100 p-2.5 text-blue-700 sm:p-3">
            <ScanLine size={22} className="sm:h-[25px] sm:w-[25px]" />
          </div>

          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
              Quét mã QR tại cổng
            </h1>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Xác minh đăng ký và ghi nhận thân nhân đến thăm.
            </p>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 sm:gap-3 sm:p-4 sm:text-sm">
          <XCircle size={18} className="mt-0.5 shrink-0" />
          <span className="break-words">{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="flex items-start gap-2.5 rounded-lg border border-green-200 bg-green-50 p-3.5 text-xs text-green-700 sm:gap-3 sm:p-4 sm:text-sm">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <span className="break-words">{successMessage}</span>
        </div>
      )}

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800 sm:text-base">
            <Camera size={18} className="shrink-0" />
            <span>Camera quét mã QR</span>
          </h2>

          <div
            id="gate-qr-reader"
            className="mt-3 min-h-52 overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50 sm:mt-4 sm:min-h-64"
          />

          <div className="mt-3 flex flex-wrap gap-2 sm:mt-4">
            {!isScanning ? (
              <button
                type="button"
                onClick={startScanner}
                disabled={isVerifying}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                <Camera size={17} />
                Bật camera
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void stopScanner()}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 sm:w-auto"
              >
                <CameraOff size={17} />
                Tắt camera
              </button>
            )}
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4 sm:mt-6 sm:pt-5">
            <label
              htmlFor="qr-token"
              className="mb-2 block text-xs font-medium text-slate-700 sm:text-sm"
            >
              Hoặc nhập mã QR thủ công
            </label>

            <form
              onSubmit={(event) => {
                event.preventDefault()
                void handleVerifyQr(qrToken)
              }}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <input
                id="qr-token"
                value={qrToken}
                onChange={(event) => setQrToken(event.target.value)}
                placeholder="Nhập mã token QR..."
                className="min-h-[40px] min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <button
                type="submit"
                disabled={!qrToken.trim() || isVerifying}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isVerifying ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <ShieldCheck size={17} />
                )}
                Xác minh
              </button>
            </form>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800 sm:text-base">
            <ShieldCheck size={18} className="shrink-0" />
            <span>Thông tin đăng ký</span>
          </h2>

          {!registration && (
            <div className="flex min-h-52 flex-col items-center justify-center px-3 text-center text-slate-400 sm:min-h-64">
              <ScanLine size={40} strokeWidth={1.3} />
              <p className="mt-3 text-xs sm:text-sm">
                Quét hoặc nhập mã QR để xem thông tin đăng ký.
              </p>
            </div>
          )}

          {registration && (
            <div className="mt-3 space-y-3 sm:mt-4 sm:space-y-4">
              <div
                className={`rounded-lg p-3 text-xs font-medium sm:text-sm ${verificationBoxClass}`}
              >
                {verificationTitle}
                <p className="mt-1 break-words font-normal">
                  {registration.message}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">
                    Mã đăng ký
                  </p>
                  <p className="mt-1 break-all text-sm font-semibold text-slate-800">
                    {registration.registrationCode || '—'}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">
                    Ngày thăm
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {formatDate(registration.visitDate)}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">
                    Giờ đến
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {formatTime(registration.expectedArrivalTime)}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">
                    Giờ rời dự kiến
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {formatTime(registration.expectedDepartureTime)}
                  </p>
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3 sm:pt-4">
                <div className="flex items-start gap-2 text-xs sm:items-center sm:text-sm">
                  <ShieldCheck
                    size={17}
                    className="mt-0.5 shrink-0 text-slate-400 sm:mt-0"
                  />
                  <span className="shrink-0 text-slate-500">
                    Quân nhân:
                  </span>
                  <strong className="break-words text-slate-800">
                    {registration.soldierRank
                      ? `${registration.soldierRank} `
                      : ''}
                    {registration.soldierName || '—'}
                  </strong>
                </div>

                <div className="flex items-start gap-2 text-xs sm:items-center sm:text-sm">
                  <UserRound
                    size={17}
                    className="mt-0.5 shrink-0 text-slate-400 sm:mt-0"
                  />
                  <span className="shrink-0 text-slate-500">
                    Người đăng ký:
                  </span>
                  <strong className="break-words text-slate-800">
                    {registration.registrantName || '—'}
                  </strong>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {showParticipantList && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:p-5">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800 sm:text-base">
                <Users size={18} className="shrink-0" />
                <span>Danh sách thân nhân tham gia</span>
              </h2>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                {registration.checkoutOnly
                  ? 'QR đã hết hạn. Chỉ được phép Checkout toàn bộ nhóm.'
                  : registration.completed
                    ? 'Toàn bộ thân nhân đã Checkout hoàn tất.'
                    : 'Đối chiếu giấy tờ và xác nhận từng người tại cổng.'}
              </p>
            </div>

            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  if (registration.registrationId) {
                    void loadAttendance(registration.registrationId)
                  }
                }}
                disabled={loadingAttendance || isCheckingOut}
                className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                <RefreshCw
                  size={16}
                  className={loadingAttendance ? 'animate-spin' : ''}
                />
                Làm mới
              </button>

              <button
                type="button"
                onClick={() => void handleCheckout()}
                disabled={
                  !canCheckout ||
                  checkingInId !== null ||
                  registration.completed
                }
                title={
                  isCheckoutCompleted
                    ? 'Toàn bộ thân nhân đã Checkout'
                    : canCheckout
                      ? 'Checkout toàn bộ thân nhân đã Check-in'
                      : 'Chỉ có thể Checkout khi tất cả thân nhân ACTIVE đã Check-in'
                }
                className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {isCheckingOut ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <LogOut size={16} />
                )}
                {isCheckingOut ? 'Đang Checkout...' : 'Checkout cả nhóm'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 border-b border-slate-100 bg-slate-50 p-3 sm:gap-3 sm:p-4">
            <div className="rounded-lg bg-white p-2.5 sm:bg-transparent sm:p-0">
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Tổng số người
              </p>
              <p className="mt-1 text-lg font-bold text-slate-800 sm:text-xl">
                {totalParticipants}
              </p>
            </div>

            <div className="rounded-lg bg-white p-2.5 sm:bg-transparent sm:p-0">
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Đã Check-in
              </p>
              <p className="mt-1 text-lg font-bold text-green-700 sm:text-xl">
                {checkedInCount}
              </p>
            </div>

            <div className="rounded-lg bg-white p-2.5 sm:bg-transparent sm:p-0">
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Đã Checkout
              </p>
              <p className="mt-1 text-lg font-bold text-blue-700 sm:text-xl">
                {completedCount}
              </p>
            </div>
          </div>

          <div className="border-b border-slate-100 px-4 py-3 sm:px-5">
            {isCheckoutCompleted ? (
              <p className="text-sm font-medium text-blue-700">
                Toàn bộ thân nhân ACTIVE đã Checkout hoàn tất.
              </p>
            ) : registration.checkoutOnly ? (
              <p className="text-sm font-medium text-amber-700">
                QR đã hết hạn tiếp nhận. Chỉ được Checkout cả nhóm; không thể Check-in thêm.
              </p>
            ) : canCheckout ? (
              <p className="text-sm font-medium text-green-700">
                Tất cả thân nhân ACTIVE đã Check-in. Có thể Checkout cả nhóm.
              </p>
            ) : (
              <p className="text-sm text-slate-600">
                Còn {Math.max(0, totalParticipants - checkedInCount)} thân nhân ACTIVE chưa Check-in.
              </p>
            )}
          </div>

          {loadingAttendance ? (
            <div className="flex items-center justify-center gap-2 p-8 text-xs text-slate-500 sm:p-10 sm:text-sm">
              <LoaderCircle size={18} className="animate-spin" />
              <span>Đang tải danh sách điểm danh...</span>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeParticipants.map((participant) => {
                const record = getParticipantAttendance(
                  participant.participantId,
                )

                const status = getAttendanceStatus(record?.status)

                const isCheckedIn =
                  record?.status === 'CHECKED_IN' ||
                  record?.status === 'COMPLETED'

                const isProcessing =
                  checkingInId === participant.participantId

                return (
                  <div
                    key={participant.participantId}
                    className="space-y-3 p-4 sm:p-5"
                  >
                    <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-start sm:gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="break-words text-sm font-semibold text-slate-800 sm:text-base">
                            {participant.fullName}
                          </h3>

                          {participant.representative && (
                            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                              Người đại diện
                            </span>
                          )}
                        </div>

                        <div className="mt-2 space-y-1 break-words text-xs text-slate-500 sm:text-sm">
                          <p>
                            Giấy tờ:{' '}
                            {participant.identityDocumentType || '—'}
                            {' · '}
                            {participant.identityDocumentNumber || '—'}
                          </p>
                          <p>
                            Quan hệ: {participant.relationshipType || '—'}
                            {' · '}
                            SĐT: {participant.phone || '—'}
                          </p>
                          <p>
                            Ngày sinh: {formatDate(participant.dateOfBirth)}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}
                        >
                          {status.label}
                        </span>

                        {record?.checkedInAt && (
                          <span className="flex items-center gap-1 text-xs text-slate-500">
                            <Clock size={13} className="shrink-0" />
                            <span>{formatDateTime(record.checkedInAt)}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {record?.status === 'NOT_ARRIVED' &&
                      !registration.checkoutOnly &&
                      !registration.completed && (
                        <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row">
                          <input
                            value={notes[participant.participantId] || ''}
                            onChange={(event) =>
                              setNotes((current) => ({
                                ...current,
                                [participant.participantId]:
                                  event.target.value,
                              }))
                            }
                            maxLength={500}
                            placeholder="Ghi chú đối chiếu (không bắt buộc)"
                            className="min-h-[40px] min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                          />

                          <button
                            type="button"
                            onClick={() => void handleCheckIn(participant)}
                            disabled={
                              isProcessing ||
                              checkingInId !== null ||
                              isCheckingOut ||
                              isCheckoutCompleted
                            }
                            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isProcessing ? (
                              <LoaderCircle
                                size={16}
                                className="animate-spin"
                              />
                            ) : (
                              <CheckCircle2 size={16} />
                            )}
                            Xác nhận vào cổng
                          </button>
                        </div>
                      )}

                    {isCheckedIn && (
                      <p className="break-words border-t border-slate-100 pt-3 text-xs text-green-700">
                        Đã xác nhận bởi:{' '}
                        {record?.checkedInByName || 'Cán bộ cổng'}
                      </p>
                    )}
                  </div>
                )
              })}

              {activeParticipants.length === 0 && (
                <p className="p-8 text-center text-xs text-slate-500 sm:text-sm">
                  Đăng ký chưa có người tham gia.
                </p>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

export default GateScanPage