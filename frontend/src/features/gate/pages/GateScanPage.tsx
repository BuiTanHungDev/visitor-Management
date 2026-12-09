
import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  LoaderCircle,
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
      setSuccessMessage('Xác minh mã QR thành công.')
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

      const scanner = new Html5Qrcode('gate-qr-reader')
      scannerRef.current = scanner

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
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
    if (!registration?.registrationId) return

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
        `Đã ghi nhận check-in cho ${participant.fullName}.`,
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

  const checkedInCount = attendance.filter(
    (item) =>
      item.status === 'CHECKED_IN' ||
      item.status === 'COMPLETED',
  ).length

  const totalParticipants = registration?.participants?.length ?? 0

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
            <ScanLine size={25} />
          </div>

          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Quét mã QR tại cổng
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Xác minh đăng ký và ghi nhận thân nhân đến thăm.
            </p>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <XCircle size={19} className="mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 font-semibold text-slate-800">
            <Camera size={19} />
            Camera quét mã QR
          </h2>

          <div
            id="gate-qr-reader"
            className="mt-4 min-h-64 overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50"
          />

          <div className="mt-4 flex flex-wrap gap-2">
            {!isScanning ? (
              <button
                type="button"
                onClick={startScanner}
                disabled={isVerifying}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Camera size={17} />
                Bật camera
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void stopScanner()}
                className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <CameraOff size={17} />
                Tắt camera
              </button>
            )}
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <label
              htmlFor="qr-token"
              className="mb-2 block text-sm font-medium text-slate-700"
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
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <button
                type="submit"
                disabled={!qrToken.trim() || isVerifying}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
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

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 font-semibold text-slate-800">
            <ShieldCheck size={19} />
            Thông tin đăng ký
          </h2>

          {!registration && (
            <div className="flex min-h-64 flex-col items-center justify-center text-center text-slate-400">
              <ScanLine size={42} strokeWidth={1.3} />
              <p className="mt-3 text-sm">
                Quét hoặc nhập mã QR để xem thông tin đăng ký.
              </p>
            </div>
          )}

          {registration && (
            <div className="mt-4 space-y-4">
              <div
                className={`rounded-lg p-3 text-sm font-medium ${
                  registration.valid
                    ? 'bg-green-50 text-green-700'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                {registration.valid
                  ? 'Mã QR hợp lệ'
                  : 'Mã QR không hợp lệ'}
                <p className="mt-1 font-normal">
                  {registration.message}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">
                    Mã đăng ký
                  </p>
                  <p className="mt-1 break-all font-semibold text-slate-800">
                    {registration.registrationCode || '—'}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">
                    Ngày thăm
                  </p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {formatDate(registration.visitDate)}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">
                    Giờ đến
                  </p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {formatTime(registration.expectedArrivalTime)}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">
                    Giờ rời dự kiến
                  </p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {formatTime(registration.expectedDepartureTime)}
                  </p>
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-4">
                <div className="flex items-center gap-2 text-sm">
                  <ShieldCheck size={17} className="text-slate-400" />
                  <span className="text-slate-500">Quân nhân:</span>
                  <strong className="text-slate-800">
                    {registration.soldierRank
                      ? `${registration.soldierRank} `
                      : ''}
                    {registration.soldierName || '—'}
                  </strong>
                </div>

                <div className="flex items-center gap-2 text-sm">
                  <UserRound size={17} className="text-slate-400" />
                  <span className="text-slate-500">Người đăng ký:</span>
                  <strong className="text-slate-800">
                    {registration.registrantName || '—'}
                  </strong>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {registration?.valid && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="flex items-center gap-2 font-semibold text-slate-800">
                <Users size={19} />
                Danh sách thân nhân tham gia
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Đối chiếu giấy tờ và xác nhận từng người tại cổng.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (registration.registrationId) {
                  void loadAttendance(registration.registrationId)
                }
              }}
              disabled={loadingAttendance}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loadingAttendance ? 'animate-spin' : ''}
              />
              Làm mới
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 border-b border-slate-100 bg-slate-50 p-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">Tổng số người</p>
              <p className="mt-1 text-xl font-bold text-slate-800">
                {totalParticipants}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Đã check-in</p>
              <p className="mt-1 text-xl font-bold text-green-700">
                {checkedInCount}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Chưa check-in</p>
              <p className="mt-1 text-xl font-bold text-amber-600">
                {Math.max(0, totalParticipants - checkedInCount)}
              </p>
            </div>
          </div>

          {loadingAttendance ? (
            <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
              <LoaderCircle size={18} className="animate-spin" />
              Đang tải danh sách điểm danh...
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {registration.participants.map((participant) => {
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
                    className="space-y-3 p-5"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-slate-800">
                            {participant.fullName}
                          </h3>

                          {participant.representative && (
                            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                              Người đại diện
                            </span>
                          )}
                        </div>

                        <div className="mt-2 space-y-1 text-sm text-slate-500">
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

                      <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}
                        >
                          {status.label}
                        </span>

                        {record?.checkedInAt && (
                          <span className="flex items-center gap-1 text-xs text-slate-500">
                            <Clock size={13} />
                            {formatDateTime(record.checkedInAt)}
                          </span>
                        )}
                      </div>
                    </div>

                    {record?.status === 'NOT_ARRIVED' && (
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
                          className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                        />

                        <button
                          type="button"
                          onClick={() => void handleCheckIn(participant)}
                          disabled={isProcessing || checkingInId !== null}
                          className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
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
                      <p className="border-t border-slate-100 pt-3 text-xs text-green-700">
                        Đã xác nhận bởi:{' '}
                        {record?.checkedInByName || 'Cán bộ cổng'}
                      </p>
                    )}
                  </div>
                )
              })}

              {registration.participants.length === 0 && (
                <p className="p-8 text-center text-sm text-slate-500">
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
