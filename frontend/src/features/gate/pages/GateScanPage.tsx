import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, ScanLine, XCircle } from 'lucide-react'
import { Html5Qrcode } from 'html5-qrcode'

import {
  GateParticipantCheckInList,
  GateQrScannerCard,
  GateRegistrationInfoCard,
} from '../components'
import gateService from '../services/gateService'
import { getErrorMessage } from '../utils/gateScanFormatters'
import type {
  AttendanceResponse,
  RegistrationParticipant,
  VerifyQrResponse,
} from '../types/gate.types'

function GateScanPage() {
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const processingRef = useRef(false)

  const [qrToken, setQrToken] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [loadingAttendance, setLoadingAttendance] = useState(false)
  const [checkingInId, setCheckingInId] = useState<string | null>(null)
  const [isCheckingOut, setIsCheckingOut] = useState(false)

  const [registration, setRegistration] = useState<VerifyQrResponse | null>(
    null,
  )
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([])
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
          void scanner
            .stop()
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
        setSuccessMessage('Toàn bộ thân nhân đã Checkout hoàn tất.')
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
      setErrorMessage(`Không thể mở camera: ${getErrorMessage(error)}`)
    }
  }

  const handleCheckIn = async (participant: RegistrationParticipant) => {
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

      setSuccessMessage(`Đã ghi nhận Check-in cho ${participant.fullName}.`)
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
    } finally {
      setCheckingInId(null)
    }
  }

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
    .filter((item): item is AttendanceResponse => item !== undefined)

  const canCheckout =
    activeParticipants.length > 0 &&
    !loadingAttendance &&
    !isCheckingOut &&
    attendance.length >= activeParticipants.length &&
    activeAttendance.length === activeParticipants.length &&
    activeAttendance.every((item) => item.status === 'CHECKED_IN')

  const handleCheckout = async () => {
    if (!registration?.registrationId || !canCheckout || isCheckingOut) {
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
    registration?.valid === true && Boolean(registration.registrationId)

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
        <GateQrScannerCard
          qrToken={qrToken}
          isScanning={isScanning}
          isVerifying={isVerifying}
          onChangeQrToken={setQrToken}
          onStartScanner={() => void startScanner()}
          onStopScanner={() => void stopScanner()}
          onSubmitToken={(token) => void handleVerifyQr(token)}
        />

        <GateRegistrationInfoCard registration={registration} />
      </div>

      {showParticipantList && (
        <GateParticipantCheckInList
          activeParticipants={activeParticipants}
          attendance={attendance}
          notes={notes}
          checkoutOnly={registration?.checkoutOnly}
          completed={registration?.completed}
          loadingAttendance={loadingAttendance}
          checkingInId={checkingInId}
          isCheckingOut={isCheckingOut}
          onRefresh={() => {
            if (registration?.registrationId) {
              void loadAttendance(registration.registrationId)
            }
          }}
          onCheckout={() => void handleCheckout()}
          onChangeNote={(participantId, value) =>
            setNotes((current) => ({
              ...current,
              [participantId]: value,
            }))
          }
          onCheckIn={(participant) => void handleCheckIn(participant)}
        />
      )}
    </div>
  )
}

export default GateScanPage