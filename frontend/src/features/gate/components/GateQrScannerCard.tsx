import type { FormEvent } from 'react'
import {
  Camera,
  CameraOff,
  LoaderCircle,
  ShieldCheck,
} from 'lucide-react'

export interface GateQrScannerCardProps {
  qrToken: string
  isScanning: boolean
  isVerifying: boolean
  onChangeQrToken: (value: string) => void
  onStartScanner: () => void
  onStopScanner: () => void
  onSubmitToken: (token: string) => void
}

export function GateQrScannerCard({
  qrToken,
  isScanning,
  isVerifying,
  onChangeQrToken,
  onStartScanner,
  onStopScanner,
  onSubmitToken,
}: GateQrScannerCardProps) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSubmitToken(qrToken)
  }

  return (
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
            onClick={onStartScanner}
            disabled={isVerifying}
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <Camera size={17} />
            Bật camera
          </button>
        ) : (
          <button
            type="button"
            onClick={onStopScanner}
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
          onSubmit={handleSubmit}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <input
            id="qr-token"
            value={qrToken}
            onChange={(event) => onChangeQrToken(event.target.value)}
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
  )
}