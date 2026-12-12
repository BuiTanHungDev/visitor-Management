import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  LoaderCircle,
  RotateCcw,
  Save,
  Search,
  Send,
  Users,
} from 'lucide-react'
import { ParticipantsSection } from '../components/ParticipantsSection'
import { UNIT_LEVEL_LABELS } from '../constants/registration.constants'
import { useRegistrationCreate } from '../hooks/useRegistrationCreate'

export default function RegistrationCreatePage() {
  const { id } = useParams<{ id: string }>()

  const {
    isEditMode,
    isProcessing,
    isFormReady,
    loadingRegistration,
    loadingSoldiers,
    searchingSoldiers,
    loadingUnitTree,
    unitTreeError,
    processing,
    error,
    createdDraftId,
    searchKeyword,
    rankFilter,
    positionFilter,
    selectedUnitIds,
    unitLevels,
    soldierOptions,
    selectedSoldierId,
    totalElements,
    currentPage,
    totalPages,
    pageSize,
    participants,
    visitDate,
    expectedArrivalTime,
    expectedDepartureTime,
    purpose,
    notes,
    setSearchKeyword,
    setRankFilter,
    setPositionFilter,
    setSelectedSoldierId,
    setSelectedSoldierInfo,
    setVisitDate,
    setExpectedArrivalTime,
    setExpectedDepartureTime,
    setPurpose,
    setNotes,
    handleUnitChange,
    handleSearchSoldiers,
    handleResetSoldierFilters,
    handleChangeSoldierPage,
    handlePageSizeChange,
    handleAddParticipant,
    handleParticipantChange,
    handleRemoveParticipant,
    handleSaveDraft,
    handleSubmitRegistration,
  } = useRegistrationCreate(id)

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 overflow-x-hidden px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6">
      <div>
        <Link
          to={isEditMode && id ? `/registrations/${id}` : '/registrations'}
          className="mb-3 inline-flex items-center gap-2 py-1 text-sm text-gray-500 hover:text-gray-900 sm:mb-4"
        >
          <ArrowLeft size={16} />
          <span>
            {isEditMode
              ? 'Quay lại chi tiết đăng ký'
              : 'Quay lại danh sách đăng ký'}
          </span>
        </Link>

        <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">
          {isEditMode
            ? 'Chỉnh sửa đăng ký thăm'
            : 'Đăng ký thăm quân nhân'}
        </h1>

        <p className="mt-1.5 text-sm text-gray-500 sm:mt-2">
          {isEditMode
            ? 'Cập nhật thông tin lượt đăng ký thăm đang ở trạng thái bản nháp.'
            : 'Vui lòng cung cấp đầy đủ thông tin để đăng ký lượt thăm.'}
        </p>
      </div>

      {isEditMode && loadingRegistration && (
        <div className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3.5 text-sm text-blue-700 sm:p-4">
          <LoaderCircle size={20} className="shrink-0 animate-spin" />
          <span>Đang tải thông tin đăng ký...</span>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 sm:p-4">
          <p className="break-words">{error}</p>
          {createdDraftId && (
            <p className="mt-2">
              <Link
                to={`/registrations/${createdDraftId}`}
                className="font-semibold underline"
              >
                Mở bản nháp vừa tạo
              </Link>
            </p>
          )}
        </div>
      )}

      {/* 1. Thông tin quân nhân */}
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-4 text-base font-semibold text-gray-900 sm:mb-5 sm:text-lg">
          1. Thông tin quân nhân
        </h2>

        <label
          htmlFor="soldierKeyword"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Tìm kiếm quân nhân
        </label>

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              id="soldierKeyword"
              type="text"
              value={searchKeyword}
              disabled={isProcessing || searchingSoldiers || !isFormReady}
              onChange={(e) => setSearchKeyword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void handleSearchSoldiers()
                }
              }}
              placeholder="Nhập tên hoặc mã quân nhân..."
              className="w-full min-w-0 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100 sm:px-4 sm:py-3"
            />

            <input
              type="text"
              value={rankFilter}
              disabled={isProcessing || searchingSoldiers || !isFormReady}
              onChange={(e) => setRankFilter(e.target.value)}
              placeholder="Lọc theo cấp bậc..."
              className="w-full min-w-0 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100 sm:px-4 sm:py-3"
            />

            <input
              type="text"
              value={positionFilter}
              disabled={isProcessing || searchingSoldiers || !isFormReady}
              onChange={(e) => setPositionFilter(e.target.value)}
              placeholder="Lọc theo chức vụ..."
              className="w-full min-w-0 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100 sm:col-span-2 sm:px-4 sm:py-3"
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">
              Lọc theo đơn vị
            </p>

            {loadingUnitTree ? (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <LoaderCircle size={16} className="animate-spin" />
                <span>Đang tải cây đơn vị...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {unitLevels.map((units, level) => {
                  if (level > 0 && units.length === 0) return null

                  return (
                    <select
                      key={level}
                      value={selectedUnitIds[level] ?? ''}
                      disabled={isProcessing || searchingSoldiers || !isFormReady}
                      onChange={(e) => handleUnitChange(level, e.target.value)}
                      className="w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100 sm:py-3"
                    >
                      <option value="">-- {UNIT_LEVEL_LABELS[level]} --</option>
                      {units.map((unit) => (
                        <option key={unit.unitId} value={unit.unitId}>
                          {unit.unitName}
                        </option>
                      ))}
                    </select>
                  )
                })}
              </div>
            )}

            {unitTreeError && (
              <p className="mt-2 text-sm text-amber-600">{unitTreeError}</p>
            )}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3">
            <button
              type="button"
              disabled={isProcessing || searchingSoldiers || !isFormReady}
              onClick={() => void handleSearchSoldiers()}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:py-3"
            >
              {searchingSoldiers ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Search size={18} />
              )}
              <span>Tìm kiếm</span>
            </button>

            <button
              type="button"
              disabled={isProcessing || searchingSoldiers || !isFormReady}
              onClick={() => void handleResetSoldierFilters()}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 sm:w-auto sm:py-3"
            >
              <RotateCcw size={18} />
              <span>Xóa bộ lọc</span>
            </button>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-gray-800">
                Danh sách quân nhân
              </h3>
              <p className="mt-0.5 text-xs text-gray-500">
                Chọn quân nhân muốn đăng ký thăm trong danh sách bên dưới.
              </p>
            </div>

            <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
              {totalElements} kết quả
            </span>
          </div>

          <div className="overflow-hidden rounded-lg border border-gray-200">
            {loadingSoldiers || searchingSoldiers ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                <LoaderCircle size={18} className="animate-spin" />
                <span>Đang tìm kiếm quân nhân...</span>
              </div>
            ) : soldierOptions.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Users className="mx-auto mb-3 text-gray-300" size={36} />
                <p className="font-medium text-gray-700">
                  Không tìm thấy quân nhân
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Không có quân nhân phù hợp với điều kiện tìm kiếm. Hãy thử thay
                  đổi từ khóa hoặc bộ lọc.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {soldierOptions.map((soldier) => {
                  const isSelected = selectedSoldierId === soldier.soldierId

                  return (
                    <div
                      key={soldier.soldierId}
                      className={`flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center ${
                        isSelected ? 'bg-blue-50' : 'bg-white hover:bg-gray-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-gray-900">
                            {soldier.fullName}
                          </p>
                          {soldier.rankName && (
                            <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
                              {soldier.rankName}
                            </span>
                          )}
                          {isSelected && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                              <CheckCircle2 size={13} />
                              Đã chọn
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-gray-600">
                          {soldier.positionTitle
                            ? `${soldier.positionTitle} • `
                            : ''}
                          {soldier.unitPath ||
                            soldier.unitName ||
                            'Chưa cập nhật đơn vị'}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isProcessing || !isFormReady}
                        onClick={() => {
                          setSelectedSoldierId(soldier.soldierId)
                          setSelectedSoldierInfo(soldier)
                        }}
                        className={
                          isSelected
                            ? 'inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-100 px-3.5 py-2 text-xs font-semibold text-blue-700'
                            : 'min-h-[38px] shrink-0 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50'
                        }
                      >
                        {isSelected ? 'Đang được chọn' : 'Chọn quân nhân'}
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600 sm:text-sm">
              <div className="flex items-center gap-2">
                <span>
                  Trang {currentPage + 1} / {totalPages}
                </span>
                <select
                  value={pageSize}
                  disabled={isProcessing || searchingSoldiers}
                  onChange={(e) => void handlePageSizeChange(Number(e.target.value))}
                  className="rounded border border-gray-300 bg-white px-2 py-1 text-xs"
                >
                  <option value={10}>10 / trang</option>
                  <option value={20}>20 / trang</option>
                  <option value={50}>50 / trang</option>
                </select>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 0 || isProcessing || searchingSoldiers}
                  onClick={() => void handleChangeSoldierPage(currentPage - 1)}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 font-medium hover:bg-gray-50 disabled:opacity-40"
                >
                  Trước
                </button>
                <button
                  type="button"
                  disabled={
                    currentPage >= totalPages - 1 ||
                    isProcessing ||
                    searchingSoldiers
                  }
                  onClick={() => void handleChangeSoldierPage(currentPage + 1)}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 font-medium hover:bg-gray-50 disabled:opacity-40"
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. Thông tin lượt thăm */}
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-gray-900 sm:text-lg">
          <CalendarDays size={20} className="text-blue-600" />
          <span>2. Thông tin lượt thăm</span>
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Ngày thăm <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={visitDate}
              disabled={isProcessing || !isFormReady}
              onChange={(e) => setVisitDate(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 disabled:bg-gray-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Giờ dự kiến đến <span className="text-red-500">*</span>
            </label>
            <input
              type="time"
              value={expectedArrivalTime}
              disabled={isProcessing || !isFormReady}
              onChange={(e) => setExpectedArrivalTime(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 disabled:bg-gray-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Giờ dự kiến về <span className="text-red-500">*</span>
            </label>
            <input
              type="time"
              value={expectedDepartureTime}
              disabled={isProcessing || !isFormReady}
              onChange={(e) => setExpectedDepartureTime(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 disabled:bg-gray-100"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Mục đích thăm <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={purpose}
              disabled={isProcessing || !isFormReady}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Nhập mục đích thăm"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 disabled:bg-gray-100"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Ghi chú
            </label>
            <textarea
              rows={3}
              value={notes}
              disabled={isProcessing || !isFormReady}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ghi chú thêm (không bắt buộc)"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 disabled:bg-gray-100"
            />
          </div>
        </div>
      </section>

      {/* 3. Thân nhân đi cùng */}
      <ParticipantsSection
        participants={participants}
        disabled={isProcessing || !isFormReady}
        onAdd={handleAddParticipant}
        onChange={handleParticipantChange}
        onRemove={handleRemoveParticipant}
      />

      {/* Nút lưu / gửi */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          disabled={isProcessing || !isFormReady}
          onClick={() => void handleSaveDraft()}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 sm:w-auto"
        >
          {processing === 'draft' ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <Save size={18} />
          )}
          <span>{isEditMode ? 'Lưu cập nhật nháp' : 'Lưu bản nháp'}</span>
        </button>

        <button
          type="button"
          disabled={isProcessing || !isFormReady}
          onClick={() => void handleSubmitRegistration()}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 sm:w-auto"
        >
          {processing === 'submit' ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <Send size={18} />
          )}
          <span>{isEditMode ? 'Lưu và gửi lại' : 'Gửi đăng ký'}</span>
        </button>
      </div>
    </div>
  )
}