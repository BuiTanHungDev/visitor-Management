import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  LoaderCircle,
  Users,
  Save,
  Send,
  CalendarDays,
  Search,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { useAuth } from '../../auth/context/AuthContext'

import registrationLookupService from '../services/registrationLookupService'
import registrationService from '../services/registrationService'

import type {
  AvailableSoldier,
  AvailableSoldierSearchParams,
  CreateRegistrationParticipantRequest,
  CreateVisitRegistrationRequest,
  VisitRegistration,
  OrganizationUnitTree,
} from '../types/registration.types'

// Lấy ngày hiện tại theo múi giờ địa phương.
const getToday = () => {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export default function RegistrationCreatePage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()

  const isEditMode = Boolean(id)

  const { user } = useAuth()

  const currentVisitorId = user?.visitorId ?? ''

  // Danh sách quân nhân của trang hiện tại.
  const [searchResults, setSearchResults] =
    useState<AvailableSoldier[]>([])

  // Thông tin quân nhân đã chọn được lưu riêng để không mất
  // khi chuyển trang hoặc thay đổi bộ lọc.
  const [selectedSoldierInfo, setSelectedSoldierInfo] =
    useState<AvailableSoldier | null>(null)

  // Thông tin phân trang.
  const [currentPage, setCurrentPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)

  // Cây đơn vị.
  const [unitTree, setUnitTree] =
    useState<OrganizationUnitTree[]>([])

  // Bộ lọc tìm kiếm.
  const [searchKeyword, setSearchKeyword] = useState('')
  const [rankFilter, setRankFilter] = useState('')
  const [positionFilter, setPositionFilter] = useState('')

  // Lựa chọn đơn vị theo từng cấp.
  const [selectedUnitIds, setSelectedUnitIds] =
    useState<string[]>([])

  const [searchingSoldiers, setSearchingSoldiers] =
    useState(false)

  const [loadingUnitTree, setLoadingUnitTree] =
    useState(true)

  const [unitTreeError, setUnitTreeError] = useState('')

  // Dữ liệu lựa chọn.
  const [selectedSoldierId, setSelectedSoldierId] = useState('')
  const [participants, setParticipants] = useState<
    CreateRegistrationParticipantRequest[]
  >([])

  // Thông tin lượt thăm.
  const [visitDate, setVisitDate] = useState(getToday())
  const [expectedArrivalTime, setExpectedArrivalTime] = useState('09:00')
  const [expectedDepartureTime, setExpectedDepartureTime] = useState('10:00')
  const [purpose, setPurpose] = useState('')
  const [notes, setNotes] = useState('')

  // Dữ liệu bản nháp cần chỉnh sửa.
  const [registrationToEdit, setRegistrationToEdit] =
    useState<VisitRegistration | null>(null)

  const [loadingRegistration, setLoadingRegistration] =
    useState(Boolean(id))

  // Trạng thái xử lý.
  const [loadingSoldiers, setLoadingSoldiers] = useState(true)
  const [processing, setProcessing] = useState<'draft' | 'submit' | null>(null)

  const [error, setError] = useState('')
  const [createdDraftId, setCreatedDraftId] = useState('')

  // Tải danh sách quân nhân theo trang từ Backend.
  const loadSoldiers = async (
    page: number,
    filters: AvailableSoldierSearchParams = {},
    initial = false,
    requestedPageSize = pageSize,
  ) => {
    try {
      if (initial) {
        setLoadingSoldiers(true)
      } else {
        setSearchingSoldiers(true)
      }

      setError('')

      const response =
        await registrationLookupService.getAvailableSoldiers({
          ...filters,
          page,
          size: requestedPageSize,
        })

      setSearchResults(response.content)
      setCurrentPage(response.number)
      setTotalPages(response.totalPages)
      setTotalElements(response.totalElements)
    } catch {
      setError('Không thể tải danh sách quân nhân. Vui lòng thử lại.')
    } finally {
      setLoadingSoldiers(false)
      setSearchingSoldiers(false)
    }
  }

  // Mở trang đăng ký: tải 20 quân nhân đầu tiên.
  useEffect(() => {
    void loadSoldiers(0, {}, true)
  }, [])

  // Tải cây đơn vị.
  useEffect(() => {
    const fetchUnitTree = async () => {
      try {
        setLoadingUnitTree(true)
        setUnitTreeError('')

        const data =
          await registrationLookupService.getOrganizationUnitTree()

        setUnitTree(data)
      } catch {
        setUnitTreeError(
          'Không thể tải danh sách đơn vị. Bạn vẫn có thể tìm kiếm theo tên quân nhân.',
        )
      } finally {
        setLoadingUnitTree(false)
      }
    }

    void fetchUnitTree()
  }, [])

  // Tải thông tin bản nháp khi mở trang chỉnh sửa.
  useEffect(() => {
    if (!id) return

    let cancelled = false

    const fetchRegistration = async () => {
      try {
        setLoadingRegistration(true)
        setError('')

        const data =
          await registrationService.getRegistrationDetail(id)

        if (cancelled) return

        if (data.status !== 'DRAFT' && data.status !== 'RETURNED') {
          setError(
            'Chỉ có thể chỉnh sửa đăng ký đang ở trạng thái bản nháp.',
          )
          setRegistrationToEdit(null)
          return
        }

        setRegistrationToEdit(data)

        setSelectedSoldierId(data.soldierId)
        setSelectedSoldierInfo({
          soldierId: data.soldierId,
          serviceNumber: '',
          fullName: data.soldierName,
          rankName: data.soldierRank,
          positionTitle: null,
          unitId: '',
          unitName: '',
          unitPath: '',
        })
        setVisitDate(data.visitDate)
        setExpectedArrivalTime(data.expectedArrivalTime.slice(0, 5))
        setExpectedDepartureTime(data.expectedDepartureTime.slice(0, 5))
        setPurpose(data.purpose)
        setNotes(data.notes ?? '')
        setParticipants(
          (data.participants ?? [])
            .filter((participant) => !participant.representative)
            .map((participant) => ({
              fullName: participant.fullName ?? '',
              dateOfBirth: participant.dateOfBirth ?? '',
              identityDocumentType: participant.identityDocumentType ?? 'CCCD',
              identityDocumentNumber: participant.identityDocumentNumber ?? '',
              relationshipType: participant.relationshipType ?? '',
              phone: participant.phone ?? undefined,
              notes: participant.notes ?? undefined,
            })),
        )
      } catch {
        if (!cancelled) {
          setError(
            'Không thể tải thông tin đăng ký. Vui lòng thử lại.',
          )
        }
      } finally {
        if (!cancelled) {
          setLoadingRegistration(false)
        }
      }
    }

    void fetchRegistration()

    return () => {
      cancelled = true
    }
  }, [id])

  // Nếu quân nhân đã chọn xuất hiện trong trang hiện tại,
  // đồng bộ đầy đủ thông tin từ kết quả Backend.
  useEffect(() => {
    if (!selectedSoldierId) return

    const soldier = searchResults.find(
      (item) => item.soldierId === selectedSoldierId,
    )

    if (soldier) {
      setSelectedSoldierInfo(soldier)
    }
  }, [selectedSoldierId, searchResults])

  // Lấy đơn vị đang được chọn ở cấp sâu nhất.
  const selectedUnitId =
    selectedUnitIds.length > 0
      ? selectedUnitIds[selectedUnitIds.length - 1]
      : ''

  // Tạo danh sách các cấp đơn vị để hiển thị bộ lọc.
  const unitLevels: OrganizationUnitTree[][] = []

  let currentUnits = unitTree

  for (let level = 0; level < 5; level++) {
    unitLevels.push(currentUnits)

    const selectedId = selectedUnitIds[level]

    const selectedUnit = currentUnits.find(
      (unit) => unit.unitId === selectedId,
    )

    currentUnits = selectedUnit?.children ?? []
  }

  // Nhãn các cấp đơn vị.
  const unitLevelLabels = [
    'Trung đoàn / Đơn vị',
    'Tiểu đoàn',
    'Đại đội',
    'Trung đội',
    'Tiểu đội',
  ]

  // Thay đổi đơn vị ở một cấp.
  // Các cấp bên dưới sẽ được đặt lại.
  const handleUnitChange = (level: number, unitId: string) => {
    setSelectedUnitIds((current) => {
      const next = current.slice(0, level)

      if (unitId) {
        next.push(unitId)
      }

      return next
    })
  }

  // Tìm kiếm quân nhân theo các điều kiện, luôn bắt đầu từ trang đầu.
  const handleSearchSoldiers = async () => {
    await loadSoldiers(0, {
      keyword: searchKeyword.trim() || undefined,
      rankName: rankFilter.trim() || undefined,
      positionTitle: positionFilter.trim() || undefined,
      unitId: selectedUnitId || undefined,
    })
  }

  // Xóa bộ lọc và tải lại danh sách từ trang đầu tiên.
  const handleResetSoldierFilters = async () => {
    setSearchKeyword('')
    setRankFilter('')
    setPositionFilter('')
    setSelectedUnitIds([])

    await loadSoldiers(0, {})
  }

  // Chuyển trang và giữ nguyên các điều kiện tìm kiếm hiện tại.
  const handleChangeSoldierPage = async (page: number) => {
    await loadSoldiers(page, {
      keyword: searchKeyword.trim() || undefined,
      rankName: rankFilter.trim() || undefined,
      positionTitle: positionFilter.trim() || undefined,
      unitId: selectedUnitId || undefined,
    })
  }

  // Thay đổi số bản ghi mỗi trang, giữ bộ lọc và tải lại từ trang đầu.
  const handlePageSizeChange = async (nextPageSize: number) => {
    setPageSize(nextPageSize)
    await loadSoldiers(
      0,
      {
        keyword: searchKeyword.trim() || undefined,
        rankName: rankFilter.trim() || undefined,
        positionTitle: positionFilter.trim() || undefined,
        unitId: selectedUnitId || undefined,
      },
      false,
      nextPageSize,
    )
  }

  const selectedSoldier = selectedSoldierInfo

  // Luôn giữ quân nhân đã chọn trong danh sách,
  // kể cả khi quân nhân không nằm trong trang kết quả hiện tại.
  const soldierOptions =
    selectedSoldier &&
    !searchResults.some(
      (soldier) => soldier.soldierId === selectedSoldierId,
    )
      ? [selectedSoldier, ...searchResults]
      : searchResults

  const handleAddParticipant = () => {
    setParticipants((current) => [
      ...current,
      {
        fullName: '',
        dateOfBirth: '',
        identityDocumentType: 'CCCD',
        identityDocumentNumber: '',
        relationshipType: '',
        phone: '',
        notes: '',
      },
    ])
  }

  // Cập nhật một trường của người đi cùng.
  const handleParticipantChange = (
    index: number,
    field: keyof CreateRegistrationParticipantRequest,
    value: string,
  ) => {
    setParticipants((current) =>
      current.map((participant, participantIndex) =>
        participantIndex === index
          ? { ...participant, [field]: value }
          : participant,
      ),
    )
  }

  // Xóa một người đi cùng khỏi danh sách.
  const handleRemoveParticipant = (index: number) => {
    setParticipants((current) =>
      current.filter((_, participantIndex) => participantIndex !== index),
    )
  }

  // Kiểm tra dữ liệu trước khi gửi backend.
  const validateForm = (): CreateVisitRegistrationRequest | null => {
    setError('')

    if (!currentVisitorId) {
      setError(
        'Tài khoản hiện tại chưa có hồ sơ thân nhân. Không thể thực hiện đăng ký thăm.',
      )
      return null
    }

    if (!selectedSoldierId) {
      setError('Vui lòng chọn quân nhân cần thăm.')
      return null
    }

    if (!visitDate) {
      setError('Vui lòng chọn ngày thăm.')
      return null
    }

    if (visitDate < getToday()) {
      setError('Ngày thăm không được nhỏ hơn ngày hiện tại.')
      return null
    }

    if (!expectedArrivalTime || !expectedDepartureTime) {
      setError('Vui lòng nhập đầy đủ giờ đến và giờ về.')
      return null
    }

    if (expectedArrivalTime >= expectedDepartureTime) {
      setError('Giờ về phải sau giờ đến.')
      return null
    }

    if (!purpose.trim()) {
      setError('Vui lòng nhập mục đích thăm.')
      return null
    }

    for (let index = 0; index < participants.length; index += 1) {
      const participant = participants[index]
      const personNumber = index + 1

      if (!participant.fullName.trim()) {
        setError(`Vui lòng nhập họ tên người đi cùng thứ ${personNumber}.`)
        return null
      }

      if (!participant.dateOfBirth) {
        setError(`Vui lòng nhập ngày sinh người đi cùng thứ ${personNumber}.`)
        return null
      }

      if (participant.dateOfBirth > getToday()) {
        setError(`Ngày sinh người đi cùng thứ ${personNumber} không hợp lệ.`)
        return null
      }

      if (!participant.identityDocumentType.trim()) {
        setError(`Vui lòng chọn loại giấy tờ người đi cùng thứ ${personNumber}.`)
        return null
      }

      if (!participant.identityDocumentNumber.trim()) {
        setError(`Vui lòng nhập số CCCD/giấy tờ người đi cùng thứ ${personNumber}.`)
        return null
      }

      if (!participant.relationshipType.trim()) {
        setError(`Vui lòng nhập quan hệ với quân nhân của người đi cùng thứ ${personNumber}.`)
        return null
      }
    }

    const request: CreateVisitRegistrationRequest = {
      soldierId: selectedSoldierId,
      visitDate,
      expectedArrivalTime,
      expectedDepartureTime,
      purpose: purpose.trim(),
      notes: notes.trim() || undefined,
      participants: participants.map((participant) => ({
        fullName: participant.fullName.trim(),
        dateOfBirth: participant.dateOfBirth,
        identityDocumentType: participant.identityDocumentType.trim(),
        identityDocumentNumber: participant.identityDocumentNumber.trim(),
        relationshipType: participant.relationshipType.trim(),
        phone: participant.phone?.trim() || undefined,
        notes: participant.notes?.trim() || undefined,
      })),
    }

    return request
  }

  // Lưu bản nháp hoặc cập nhật bản nháp hiện tại.
  const handleSaveDraft = async () => {
    const request = validateForm()
    if (!request) return

    try {
      setProcessing('draft')

      const registration =
        isEditMode && id
          ? await registrationService.updateDraft(id, request)
          : await registrationService.createDraft(request)

      navigate(`/registrations/${registration.id}`)
    } catch {
      setError(
        isEditMode
          ? 'Không thể cập nhật bản nháp. Vui lòng kiểm tra dữ liệu và thử lại.'
          : 'Không thể lưu bản nháp. Vui lòng kiểm tra dữ liệu và thử lại.',
      )
    } finally {
      setProcessing(null)
    }
  }

  // Cập nhật hoặc tạo bản nháp trước, sau đó gửi đăng ký.
  const handleSubmitRegistration = async () => {
    const request = validateForm()
    if (!request) return

    try {
      setProcessing('submit')
      setCreatedDraftId('')

      const draft =
        isEditMode && id
          ? await registrationService.updateDraft(id, request)
          : await registrationService.createDraft(request)

      setCreatedDraftId(draft.id)

      const submittedRegistration =
        await registrationService.submit(draft.id)

      navigate(`/registrations/${submittedRegistration.id}`)
    } catch {
      setError(
        'Không thể gửi đăng ký. Nếu bản nháp đã được lưu, bạn có thể mở bản nháp bên dưới để kiểm tra và gửi lại.',
      )
    } finally {
      setProcessing(null)
    }
  }

  const isProcessing = processing !== null
  const isFormReady =
    !isEditMode || (!loadingRegistration && registrationToEdit !== null)

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 overflow-x-hidden px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6">
      {/* Tiêu đề */}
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

      {/* Thông báo lỗi */}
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
              onChange={(event) => setSearchKeyword(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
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
              onChange={(event) => setRankFilter(event.target.value)}
              placeholder="Lọc theo cấp bậc..."
              className="w-full min-w-0 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100 sm:px-4 sm:py-3"
            />

            <input
              type="text"
              value={positionFilter}
              disabled={isProcessing || searchingSoldiers || !isFormReady}
              onChange={(event) => setPositionFilter(event.target.value)}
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
                  if (level > 0 && units.length === 0) {
                    return null
                  }

                  return (
                    <select
                      key={level}
                      value={selectedUnitIds[level] ?? ''}
                      disabled={isProcessing || searchingSoldiers || !isFormReady}
                      onChange={(event) =>
                        handleUnitChange(level, event.target.value)
                      }
                      className="w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100 sm:py-3"
                    >
                      <option value="">
                        -- {unitLevelLabels[level]} --
                      </option>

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
              <p className="mt-2 text-sm text-amber-600">
                {unitTreeError}
              </p>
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

        {/* Danh sách quân nhân */}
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
                  Không có quân nhân phù hợp với điều kiện tìm kiếm.
                  Hãy thử thay đổi từ khóa hoặc bộ lọc.
                </p>
              </div>
            ) : (
              <>
                {/* Mobile / Tablet nhỏ: dạng card */}
                <div className="divide-y divide-gray-100 md:hidden">
                  {soldierOptions.map((soldier) => {
                    const isSelected =
                      selectedSoldierId === soldier.soldierId

                    return (
                      <div
                        key={soldier.soldierId}
                        className={`space-y-3 p-3.5 ${
                          isSelected ? 'bg-blue-50' : 'bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="break-words font-semibold text-gray-900">
                              {soldier.fullName}
                            </p>
                            {soldier.serviceNumber && (
                              <p className="mt-0.5 text-xs text-gray-500">
                                QS: {soldier.serviceNumber}
                              </p>
                            )}
                          </div>

                          {isSelected && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-medium text-blue-700">
                              <CheckCircle2 size={13} />
                              Đã chọn
                            </span>
                          )}
                        </div>

                        <dl className="grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
                          <div>
                            <dt className="inline font-medium text-gray-500">
                              Cấp bậc:{' '}
                            </dt>
                            <dd className="inline text-gray-700">
                              {soldier.rankName || 'Chưa cập nhật'}
                            </dd>
                          </div>
                          <div>
                            <dt className="inline font-medium text-gray-500">
                              Chức vụ:{' '}
                            </dt>
                            <dd className="inline text-gray-700">
                              {soldier.positionTitle || 'Chưa cập nhật'}
                            </dd>
                          </div>
                          <div className="sm:col-span-2">
                            <dt className="inline font-medium text-gray-500">
                              Đơn vị:{' '}
                            </dt>
                            <dd className="inline break-words text-gray-700">
                              {soldier.unitPath ||
                                soldier.unitName ||
                                'Chưa cập nhật'}
                            </dd>
                          </div>
                        </dl>

                        <button
                          type="button"
                          disabled={isProcessing || !isFormReady}
                          onClick={() => {
                            setSelectedSoldierId(soldier.soldierId)
                            setSelectedSoldierInfo(soldier)
                          }}
                          className={
                            isSelected
                              ? 'inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg bg-blue-100 px-3 py-2 text-xs font-semibold text-blue-700'
                              : 'min-h-[40px] w-full rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50'
                          }
                        >
                          {isSelected ? (
                            <>
                              <CheckCircle2 size={14} />
                              <span>Đang được chọn</span>
                            </>
                          ) : (
                            'Chọn quân nhân'
                          )}
                        </button>
                      </div>
                    )
                  })}
                </div>

                {/* Desktop / Tablet lớn: dạng bảng */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-4 py-3">Quân nhân</th>
                        <th className="px-4 py-3">Cấp bậc</th>
                        <th className="px-4 py-3">Chức vụ</th>
                        <th className="px-4 py-3">Đơn vị</th>
                        <th className="px-4 py-3 text-center">Thao tác</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {soldierOptions.map((soldier) => {
                        const isSelected =
                          selectedSoldierId === soldier.soldierId

                        return (
                          <tr
                            key={soldier.soldierId}
                            className={
                              isSelected
                                ? 'bg-blue-50'
                                : 'hover:bg-gray-50'
                            }
                          >
                            <td className="px-4 py-3">
                              <div className="font-medium text-gray-900">
                                {soldier.fullName}
                              </div>
                              {isSelected && (
                                <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blue-700">
                                  <CheckCircle2 size={13} />
                                  Đang được chọn
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-3 text-gray-600">
                              {soldier.rankName || 'Chưa cập nhật'}
                            </td>

                            <td className="px-4 py-3 text-gray-600">
                              {soldier.positionTitle || 'Chưa cập nhật'}
                            </td>

                            <td className="px-4 py-3">
                              <div
                                className="max-w-xs whitespace-normal text-sm leading-6 text-gray-700 lg:max-w-sm"
                                title={
                                  soldier.unitPath || soldier.unitName
                                }
                              >
                                {soldier.unitPath ||
                                  soldier.unitName ||
                                  'Chưa cập nhật'}
                              </div>
                            </td>

                            <td className="px-4 py-3 text-center">
                              <button
                                type="button"
                                disabled={isProcessing || !isFormReady}
                                onClick={() => {
                                  setSelectedSoldierId(soldier.soldierId)
                                  setSelectedSoldierInfo(soldier)
                                }}
                                className={
                                  isSelected
                                    ? 'inline-flex items-center gap-1 rounded-lg bg-blue-100 px-3 py-2 text-xs font-semibold text-blue-700'
                                    : 'rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50'
                                }
                              >
                                {isSelected ? (
                                  <>
                                    <CheckCircle2 size={14} />
                                    <span>Đã chọn</span>
                                  </>
                                ) : (
                                  'Chọn quân nhân'
                                )}
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* Điều khiển phân trang */}
            {totalPages > 0 && (
              <div className="flex flex-col gap-3 border-t border-gray-200 px-3.5 py-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4 sm:py-4">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:justify-start">
                  <p className="text-xs text-gray-600 sm:text-sm">
                    Trang{' '}
                    <span className="font-semibold text-gray-900">
                      {currentPage + 1}
                    </span>
                    {' / '}
                    <span className="font-semibold text-gray-900">
                      {totalPages}
                    </span>
                    <span className="ml-1.5 text-gray-500">
                      ({totalElements})
                    </span>
                  </p>

                  <label className="flex items-center gap-1.5 text-xs text-gray-600 sm:text-sm">
                    <span>Hiển thị</span>
                    <select
                      value={pageSize}
                      disabled={
                        searchingSoldiers || isProcessing || !isFormReady
                      }
                      onChange={(event) =>
                        void handlePageSizeChange(Number(event.target.value))
                      }
                      className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100 sm:py-2 sm:text-sm"
                    >
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                    </select>
                    <span>/ trang</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                  <button
                    type="button"
                    disabled={
                      currentPage === 0 ||
                      searchingSoldiers ||
                      isProcessing ||
                      !isFormReady
                    }
                    onClick={() =>
                      void handleChangeSoldierPage(currentPage - 1)
                    }
                    className="min-h-[38px] rounded-lg border border-gray-300 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4 sm:text-sm"
                  >
                    Trang trước
                  </button>

                  <button
                    type="button"
                    disabled={
                      currentPage >= totalPages - 1 ||
                      searchingSoldiers ||
                      isProcessing ||
                      !isFormReady
                    }
                    onClick={() =>
                      void handleChangeSoldierPage(currentPage + 1)
                    }
                    className="min-h-[38px] rounded-lg border border-gray-300 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4 sm:text-sm"
                  >
                    Trang sau
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quân nhân đã chọn */}
        {selectedSoldier && (
          <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3.5 sm:p-4">
            <h3 className="break-words text-sm font-semibold text-blue-900 sm:text-base">
              {selectedSoldier.fullName}
            </h3>

            <div className="mt-2 grid grid-cols-1 gap-1.5 text-xs text-blue-800 sm:grid-cols-2 sm:gap-2 sm:text-sm">
              <p className="break-words">
                <span className="font-medium">Quân số:</span>{' '}
                {selectedSoldier.serviceNumber || 'Chưa cập nhật'}
              </p>

              <p className="break-words">
                <span className="font-medium">Cấp bậc:</span>{' '}
                {selectedSoldier.rankName || 'Chưa cập nhật'}
              </p>

              <p className="break-words sm:col-span-2">
                <span className="font-medium">Chức vụ:</span>{' '}
                {selectedSoldier.positionTitle || 'Chưa cập nhật'}
              </p>

              <p className="break-words sm:col-span-2">
                <span className="font-medium">Đơn vị:</span>{' '}
                {selectedSoldier.unitPath ||
                  selectedSoldier.unitName ||
                  'Chưa cập nhật'}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 2. Thời gian và nội dung thăm */}
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center gap-2 sm:mb-5">
          <CalendarDays size={18} className="text-blue-600" />
          <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
            2. Thời gian và nội dung thăm
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="visitDate"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Ngày thăm <span className="text-red-500">*</span>
            </label>
            <input
              id="visitDate"
              type="date"
              min={getToday()}
              value={visitDate}
              disabled={isProcessing || !isFormReady}
              onChange={(event) => setVisitDate(event.target.value)}
              className="w-full min-w-0 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
            />
          </div>

          <div>
            <label
              htmlFor="expectedArrivalTime"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Giờ đến dự kiến <span className="text-red-500">*</span>
            </label>
            <input
              id="expectedArrivalTime"
              type="time"
              value={expectedArrivalTime}
              disabled={isProcessing || !isFormReady}
              onChange={(event) => setExpectedArrivalTime(event.target.value)}
              className="w-full min-w-0 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
            />
          </div>

          <div>
            <label
              htmlFor="expectedDepartureTime"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Giờ về dự kiến <span className="text-red-500">*</span>
            </label>
            <input
              id="expectedDepartureTime"
              type="time"
              value={expectedDepartureTime}
              disabled={isProcessing || !isFormReady}
              onChange={(event) => setExpectedDepartureTime(event.target.value)}
              className="w-full min-w-0 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
            />
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="purpose"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Mục đích thăm <span className="text-red-500">*</span>
            </label>
            <input
              id="purpose"
              type="text"
              value={purpose}
              disabled={isProcessing || !isFormReady}
              onChange={(event) => setPurpose(event.target.value)}
              placeholder="Ví dụ: Thăm hỏi sức khỏe, trao đổi gia đình..."
              className="w-full min-w-0 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
            />
          </div>

          <div>
            <label
              htmlFor="notes"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Ghi chú thêm
            </label>
            <textarea
              id="notes"
              rows={3}
              value={notes}
              disabled={isProcessing || !isFormReady}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Nhập ghi chú nếu có..."
              className="w-full min-w-0 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
            />
          </div>
        </div>
      </section>

      {/* 3. Người đi cùng */}
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
              3. Người đi cùng
            </h2>
            <p className="mt-0.5 text-xs text-gray-500 sm:text-sm">
              Người đăng ký là đại diện. Thêm thân nhân đi cùng nếu có.
            </p>
          </div>

          <button
            type="button"
            disabled={isProcessing || !isFormReady}
            onClick={handleAddParticipant}
            className="min-h-[42px] w-full rounded-lg border border-blue-600 px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50 disabled:opacity-50 sm:w-auto"
          >
            + Thêm người đi cùng
          </button>
        </div>

        {participants.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-200 p-4 text-center text-sm text-gray-500">
            Chưa có người đi cùng nào được thêm.
          </p>
        ) : (
          <div className="space-y-4">
            {participants.map((participant, index) => (
              <div
                key={index}
                className="space-y-3.5 rounded-lg border border-gray-200 bg-gray-50/50 p-3.5 sm:p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-gray-800">
                    Người đi cùng #{index + 1}
                  </span>

                  <button
                    type="button"
                    disabled={isProcessing || !isFormReady}
                    onClick={() => handleRemoveParticipant(index)}
                    className="rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                  >
                    Xóa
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
                      disabled={isProcessing || !isFormReady}
                      onChange={(event) =>
                        handleParticipantChange(
                          index,
                          'fullName',
                          event.target.value,
                        )
                      }
                      placeholder="Nhập họ tên..."
                      className="w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Ngày sinh <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      max={getToday()}
                      value={participant.dateOfBirth}
                      disabled={isProcessing || !isFormReady}
                      onChange={(event) =>
                        handleParticipantChange(
                          index,
                          'dateOfBirth',
                          event.target.value,
                        )
                      }
                      className="w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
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
                      disabled={isProcessing || !isFormReady}
                      onChange={(event) =>
                        handleParticipantChange(
                          index,
                          'relationshipType',
                          event.target.value,
                        )
                      }
                      placeholder="Ví dụ: Bố, Mẹ, Vợ, Anh..."
                      className="w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Loại giấy tờ <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={participant.identityDocumentType}
                      disabled={isProcessing || !isFormReady}
                      onChange={(event) =>
                        handleParticipantChange(
                          index,
                          'identityDocumentType',
                          event.target.value,
                        )
                      }
                      className="w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                    >
                      <option value="CCCD">CCCD</option>
                      <option value="CMND">CMND</option>
                      <option value="PASSPORT">Hộ chiếu</option>
                      <option value="OTHER">Giấy tờ khác</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Số giấy tờ <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={participant.identityDocumentNumber}
                      disabled={isProcessing || !isFormReady}
                      onChange={(event) =>
                        handleParticipantChange(
                          index,
                          'identityDocumentNumber',
                          event.target.value,
                        )
                      }
                      placeholder="Nhập số CCCD / giấy tờ..."
                      className="w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Số điện thoại
                    </label>
                    <input
                      type="tel"
                      value={participant.phone ?? ''}
                      disabled={isProcessing || !isFormReady}
                      onChange={(event) =>
                        handleParticipantChange(
                          index,
                          'phone',
                          event.target.value,
                        )
                      }
                      placeholder="Nhập số điện thoại..."
                      className="w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Nút hành động */}
      <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:justify-end sm:gap-3">
        <button
          type="button"
          disabled={isProcessing || !isFormReady}
          onClick={() => void handleSaveDraft()}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:py-3"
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
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:py-3"
        >
          {processing === 'submit' ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <Send size={18} />
          )}
          <span>Gửi đăng ký</span>
        </button>
      </div>
    </div>
  )
}