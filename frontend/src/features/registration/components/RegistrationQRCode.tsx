
import { useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { Download, QrCode, CheckCircle2 } from 'lucide-react'

interface RegistrationQRCodeProps {
  qrToken: string | null
  registrationCode: string
  status: string
}

export default function RegistrationQRCode({
  qrToken,
  registrationCode,
  status,
}: RegistrationQRCodeProps) {
  const qrRef = useRef<HTMLCanvasElement>(null)
  const [downloadError, setDownloadError] = useState('')

  const handleDownload = () => {
    const canvas = qrRef.current

    if (!canvas || !qrToken) {
      setDownloadError('Không thể tạo ảnh QR. Vui lòng thử lại.')
      return
    }

    try {
      setDownloadError('')

      const imageUrl = canvas.toDataURL('image/png')

      const link = document.createElement('a')
      link.href = imageUrl
      link.download = `QR-${registrationCode}.png`

      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch {
      setDownloadError('Tải mã QR thất bại. Vui lòng thử lại.')
    }
  }

  // Chỉ hiển thị mã QR khi hồ sơ đã được Chỉ huy phê duyệt.
  if (status !== 'APPROVED' || !qrToken) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
        <QrCode className="mx-auto mb-3 h-10 w-10 text-gray-400" />

        <p className="font-medium text-gray-700">
          Chưa có mã QR
        </p>

        <p className="mt-1 text-sm text-gray-500">
          Mã QR sẽ được cấp sau khi Chỉ huy phê duyệt đăng ký.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-5 text-center">
        <div className="mb-2 flex items-center justify-center gap-2">
          <QrCode className="h-5 w-5 text-blue-600" />

          <h2 className="text-lg font-semibold text-gray-900">
            Mã QR thăm khách
          </h2>
        </div>

        <p className="text-sm text-gray-500">
          Xuất trình mã QR này tại cổng khi đến thăm.
        </p>
      </div>

      <div className="flex justify-center">
        <div className="rounded-xl border border-gray-100 bg-white p-3">
          <QRCodeCanvas
            ref={qrRef}
            value={qrToken}
            size={320}
            level="H"
            marginSize={4}
            title={`QR ${registrationCode}`}
          />
        </div>
      </div>

      <div className="mt-5 text-center">
        <div className="mb-2 flex items-center justify-center gap-1 text-sm font-medium text-green-700">
          <CheckCircle2 className="h-4 w-4" />
          Đăng ký đã được Chỉ huy phê duyệt
        </div>

        <p className="text-xs text-gray-500">
          Mã đăng ký
        </p>

        <p className="mt-1 break-all font-semibold text-gray-800">
          {registrationCode}
        </p>
      </div>

      <button
        type="button"
        onClick={handleDownload}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-medium text-white transition hover:bg-blue-700"
      >
        <Download className="h-5 w-5" />
        Tải mã QR về thiết bị
      </button>

      {downloadError && (
        <p className="mt-3 text-center text-sm text-red-600">
          {downloadError}
        </p>
      )}

      <p className="mt-3 text-center text-xs text-gray-500">
        Vui lòng lưu mã QR và xuất trình khi làm thủ tục tại cổng.
      </p>
    </div>
  )
}
