import { Plus, Trash2, Users } from 'lucide-react'
import type { CreateRegistrationParticipantRequest } from '../types/registration.types'

interface ParticipantsSectionProps {
  participants: CreateRegistrationParticipantRequest[]
  disabled: boolean
  onAdd: () => void
  onChange: (
    index: number,
    field: keyof CreateRegistrationParticipantRequest,
    value: string,
  ) => void
  onRemove: (index: number) => void
}

export function ParticipantsSection({
  participants,
  disabled,
  onAdd,
  onChange,
  onRemove,
}: ParticipantsSectionProps) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
            Thân nhân đi cùng ({participants.length})
          </h2>
          <p className="mt-0.5 text-xs text-gray-500 sm:text-sm">
            Thêm danh sách người đi cùng nếu có.
          </p>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={onAdd}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50"
        >
          <Plus size={16} />
          <span>Thêm người đi cùng</span>
        </button>
      </div>

      {participants.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-200 py-8 text-center text-sm text-gray-500">
          <Users size={28} className="mx-auto mb-2 text-gray-300" />
          Chưa có người đi cùng nào được thêm.
        </div>
      ) : (
        <div className="space-y-4">
          {participants.map((participant, index) => (
            <div
              key={index}
              className="rounded-lg border border-gray-200 bg-gray-50/40 p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-800">
                  Người đi cùng #{index + 1}
                </h3>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onRemove(index)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 size={15} />
                  <span>Xóa</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Họ và tên <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={participant.fullName}
                    disabled={disabled}
                    onChange={(e) => onChange(index, 'fullName', e.target.value)}
                    placeholder="Nhập họ và tên"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Ngày sinh <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={participant.dateOfBirth}
                    disabled={disabled}
                    onChange={(e) =>
                      onChange(index, 'dateOfBirth', e.target.value)
                    }
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Quan hệ với quân nhân{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={participant.relationshipType}
                    disabled={disabled}
                    onChange={(e) =>
                      onChange(index, 'relationshipType', e.target.value)
                    }
                    placeholder="Ví dụ: Bố, Mẹ, Vợ, Anh..."
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Loại giấy tờ <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={participant.identityDocumentType}
                    disabled={disabled}
                    onChange={(e) =>
                      onChange(index, 'identityDocumentType', e.target.value)
                    }
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="CCCD">CCCD</option>
                    <option value="CMND">CMND</option>
                    <option value="PASSPORT">Hộ chiếu</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Số giấy tờ <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={participant.identityDocumentNumber}
                    disabled={disabled}
                    onChange={(e) =>
                      onChange(index, 'identityDocumentNumber', e.target.value)
                    }
                    placeholder="Nhập số CCCD/giấy tờ"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Số điện thoại
                  </label>
                  <input
                    type="text"
                    value={participant.phone ?? ''}
                    disabled={disabled}
                    onChange={(e) => onChange(index, 'phone', e.target.value)}
                    placeholder="Không bắt buộc"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}