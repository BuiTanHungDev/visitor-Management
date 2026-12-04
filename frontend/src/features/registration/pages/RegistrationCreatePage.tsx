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
  const [participants, setParticipants] = useState<CreateRegistrationParticipantRequest[]>([])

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

        if (data.status !== 'DRAFT') {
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
    await loadSoldiers(0, {
      keyword: searchKeyword.trim() || undefined,
      rankName: rankFilter.trim() || undefined,
      positionTitle: positionFilter.trim() || undefined,
      unitId: selectedUnitId || undefined,
    }, false, nextPageSize)
  }

  const selectedSoldier = selectedSoldierInfo
  // Giữ quân nhân đang chọn trong danh sách,
  // kể cả khi bộ lọc hiện tại không trả về quân nhân đó.
  // Dạng select option thôi
  // const soldierOptions =
  //   selectedSoldier &&
  //     !searchResults.some(
  //       (soldier) => soldier.soldierId === selectedSoldierId,
  //     )
  //     ? [selectedSoldier, ...searchResults]
  //     : searchResults
  // Thêm một biểu mẫu người đi cùng.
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
      // Backend tự thêm người đại diện từ tài khoản đăng nhập.
      // Mảng này chỉ chứa người đi cùng nhập thông tin trực tiếp.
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

  // Tạo bản nháp trước, sau đó gửi đăng ký.
  // Cập nhật hoặc tạo bản nháp trước, sau đó gửi đăng ký.
  const handleSubmitRegistration = async () => {
    const request = validateForm()
    if (!request) return

    try {
      setProcessing('submit')
      setCreatedDraftId('')

      // Chế độ chỉnh sửa: cập nhật bản nháp hiện tại.
      // Chế độ tạo mới: tạo bản nháp mới.
      const draft =
        isEditMode && id
          ? await registrationService.updateDraft(id, request)
          : await registrationService.createDraft(request)

      // Lưu ID để người dùng có thể mở lại bản nháp
      // nếu bước gửi đăng ký gặp lỗi.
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
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      {/* Tiêu đề */}
      <div>
        <Link
          to={isEditMode && id ? `/registrations/${id}` : '/registrations'}
          className="mb-4 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900"
        >
          <ArrowLeft size={16} />
          {isEditMode ? 'Quay lại chi tiết đăng ký' : 'Quay lại danh sách đăng ký'}
        </Link>

        <h1 className="text-2xl font-bold text-gray-900">
          {isEditMode
            ? 'Chỉnh sửa đăng ký thăm'
            : 'Đăng ký thăm quân nhân'}
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          {isEditMode
            ? 'Cập nhật thông tin lượt đăng ký thăm đang ở trạng thái bản nháp.'
            : 'Vui lòng cung cấp đầy đủ thông tin để đăng ký lượt thăm.'}
        </p>
      </div>
      {isEditMode && loadingRegistration && (
        <div className="flex items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-700">
          <LoaderCircle size={20} className="animate-spin" />
          Đang tải thông tin đăng ký...
        </div>
      )}
      {/* Thông báo lỗi */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}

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
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-lg font-semibold text-gray-900">
          1. Thông tin quân nhân
        </h2>


        <label
          htmlFor="soldierKeyword"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Tìm kiếm quân nhân
        </label>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              id="soldierKeyword"
              type="text"
              value={searchKeyword}
              disabled={isProcessing || searchingSoldiers}
              onChange={(event) => setSearchKeyword(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  void handleSearchSoldiers()
                }
              }}
              placeholder="Nhập tên hoặc mã quân nhân..."
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
            />

            <input
              type="text"
              value={rankFilter}
              disabled={isProcessing || searchingSoldiers}
              onChange={(event) => setRankFilter(event.target.value)}
              placeholder="Lọc theo cấp bậc..."
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
            />

            <input
              type="text"
              value={positionFilter}
              disabled={isProcessing || searchingSoldiers}
              onChange={(event) => setPositionFilter(event.target.value)}
              placeholder="Lọc theo chức vụ..."
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100 sm:col-span-2"
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">
              Lọc theo đơn vị
            </p>

            {loadingUnitTree ? (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <LoaderCircle size={16} className="animate-spin" />
                Đang tải cây đơn vị...
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {unitLevels.map((units, level) => {
                  if (level > 0 && units.length === 0) {
                    return null
                  }

                  return (
                    <select
                      key={level}
                      value={selectedUnitIds[level] ?? ''}
                      disabled={isProcessing || searchingSoldiers}
                      onChange={(event) =>
                        handleUnitChange(level, event.target.value)
                      }
                      className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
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

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={isProcessing || searchingSoldiers}
              onClick={() => void handleSearchSoldiers()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {searchingSoldiers ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Search size={18} />
              )}
              Tìm kiếm
            </button>

            <button
              type="button"
              disabled={isProcessing || searchingSoldiers}
              onClick={() => void handleResetSoldierFilters()}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <RotateCcw size={18} />
              Xóa bộ lọc
            </button>
          </div>
        </div>


        <div className="mt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-gray-800">
                Danh sách quân nhân
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                Chọn quân nhân muốn đăng ký thăm trong danh sách bên dưới.
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
              {totalElements} kết quả
            </span>
          </div>

          <div className="overflow-hidden rounded-lg border border-gray-200">
            {loadingSoldiers || searchingSoldiers ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                <LoaderCircle size={18} className="animate-spin" />
                Đang tìm kiếm quân nhân...
              </div>
            ) : searchResults.length === 0 ? (
              <div className="py-10 text-center">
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
              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Quân nhân</th>
                      <th className="px-4 py-3">Mã quân nhân</th>
                      <th className="px-4 py-3">Cấp bậc</th>
                      <th className="px-4 py-3">Chức vụ</th>
                      <th className="px-4 py-3">Đơn vị</th>
                      <th className="px-4 py-3 text-center">Thao tác</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {searchResults.map((soldier) => {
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
                            {soldier.serviceNumber}
                          </td>

                          <td className="px-4 py-3 text-gray-600">
                            {soldier.rankName || 'Chưa cập nhật'}
                          </td>

                          <td className="px-4 py-3 text-gray-600">
                            {soldier.positionTitle || 'Chưa cập nhật'}
                          </td>

                          <td className="px-4 py-3">
                            <div
                              className="max-w-[320px] whitespace-normal text-sm leading-6 text-gray-700"
                              title={soldier.unitPath || soldier.unitName}
                            >
                              {soldier.unitPath || soldier.unitName || 'Chưa cập nhật'}
                            </div>
                          </td>

                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              disabled={isProcessing}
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
                                  Đã chọn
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
            )}
          </div>

          {/* Điều khiển phân trang */}
          {totalPages > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-4 py-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <p className="text-sm text-gray-600">
                  Trang{' '}
                  <span className="font-semibold text-gray-900">
                    {currentPage + 1}
                  </span>
                  {' / '}
                  <span className="font-semibold text-gray-900">
                    {totalPages}
                  </span>
                  <span className="ml-2">
                    ({totalElements} quân nhân)
                  </span>
                </p>

                <label className="flex items-center gap-2 text-sm text-gray-600">
                  Hiển thị
                  <select
                    value={pageSize}
                    disabled={searchingSoldiers || isProcessing}
                    onChange={(event) =>
                      void handlePageSizeChange(Number(event.target.value))
                    }
                    className="rounded-lg border border-gray-300 bg-white px-2 py-2 text-sm text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                  / trang
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={
                    currentPage === 0 ||
                    searchingSoldiers ||
                    isProcessing
                  }
                  onClick={() =>
                    void handleChangeSoldierPage(currentPage - 1)
                  }
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Trang trước
                </button>

                <button
                  type="button"
                  disabled={
                    currentPage >= totalPages - 1 ||
                    searchingSoldiers ||
                    isProcessing
                  }
                  onClick={() =>
                    void handleChangeSoldierPage(currentPage + 1)
                  }
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Trang sau
                </button>
              </div>
            </div>
          )}
        </div>

        {selectedSoldier && (
          <div className="mt-4 rounded-lg bg-blue-50 p-4">
            <h3 className="font-semibold text-blue-900">
              {selectedSoldier.fullName}
            </h3>

            <div className="mt-2 grid gap-2 text-sm text-blue-800 sm:grid-cols-2">
              <p>
                <span className="font-medium">Quân số:</span>{' '}
                {selectedSoldier.serviceNumber}
              </p>

              <p>
                <span className="font-medium">Cấp bậc:</span>{' '}
                {selectedSoldier.rankName || 'Chưa cập nhật'}
              </p>

              <p>
                <span className="font-medium">Chức vụ:</span>{' '}
                {selectedSoldier.positionTitle || 'Chưa cập nhật'}
              </p>
              <p className="sm:col-span-2">
                <span className="font-medium">Đơn vị:</span>{' '}
                {selectedSoldier.unitPath || selectedSoldier.unitName}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 2. Người đại diện và người đi cùng */}
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-2">
          <Users size={20} className="text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-900">
            2. Thành phần thân nhân tham gia
          </h2>
        </div>

        <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-blue-900">Người đại diện</p>
            <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700">
              Tự động
            </span>
          </div>
          <p className="mt-1 text-sm text-blue-800">
            Người đại diện được lấy từ tài khoản thân nhân đang đăng nhập. Không cần nhập lại thông tin.
          </p>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-gray-900">Danh sách người đi cùng</h3>
            <p className="mt-1 text-sm text-gray-500">
              Nhập thông tin giấy tờ và cá nhân của từng người. Người đi cùng không cần có tài khoản.
            </p>
          </div>
          <button
            type="button"
            disabled={!selectedSoldierId || isProcessing}
            onClick={handleAddParticipant}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Users size={16} />
            + Thêm người đi cùng
          </button>
        </div>

        {!selectedSoldierId ? (
          <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
            Vui lòng chọn quân nhân trước khi nhập người đi cùng.
          </p>
        ) : participants.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-300 p-5 text-center text-sm text-gray-500">
            Chưa có người đi cùng. Bấm “+ Thêm người đi cùng” để nhập thông tin.
          </p>
        ) : (
          <div className="space-y-5">
            {participants.map((participant, index) => (
              <div
                key={index}
                className="rounded-xl border border-gray-200 p-4"
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h4 className="font-semibold text-gray-900">
                    Người đi cùng {index + 1}
                  </h4>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleRemoveParticipant(index)}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Xóa người này
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Họ và tên <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={150}
                      value={participant.fullName}
                      disabled={isProcessing}
                      onChange={(event) =>
                        handleParticipantChange(index, 'fullName', event.target.value)
                      }
                      placeholder="Nhập họ và tên"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Ngày sinh <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      max={getToday()}
                      value={participant.dateOfBirth}
                      disabled={isProcessing}
                      onChange={(event) =>
                        handleParticipantChange(index, 'dateOfBirth', event.target.value)
                      }
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Loại giấy tờ <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={participant.identityDocumentType}
                      disabled={isProcessing}
                      onChange={(event) =>
                        handleParticipantChange(index, 'identityDocumentType', event.target.value)
                      }
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                    >
                      <option value="CCCD">CCCD</option>
                      <option value="CMND">CMND</option>
                      <option value="PASSPORT">Hộ chiếu</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Số CCCD / giấy tờ <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={50}
                      value={participant.identityDocumentNumber}
                      disabled={isProcessing}
                      onChange={(event) =>
                        handleParticipantChange(index, 'identityDocumentNumber', event.target.value)
                      }
                      placeholder="Nhập số giấy tờ"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Quan hệ với quân nhân <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={50}
                      value={participant.relationshipType}
                      disabled={isProcessing}
                      onChange={(event) =>
                        handleParticipantChange(index, 'relationshipType', event.target.value)
                      }
                      placeholder="Ví dụ: Bố, mẹ, vợ, chồng, anh, chị..."
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Số điện thoại
                    </label>
                    <input
                      type="tel"
                      maxLength={20}
                      value={participant.phone ?? ''}
                      disabled={isProcessing}
                      onChange={(event) =>
                        handleParticipantChange(index, 'phone', event.target.value)
                      }
                      placeholder="Nhập số điện thoại (nếu có)"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Ghi chú
                    </label>
                    <textarea
                      rows={2}
                      maxLength={255}
                      value={participant.notes ?? ''}
                      disabled={isProcessing}
                      onChange={(event) =>
                        handleParticipantChange(index, 'notes', event.target.value)
                      }
                      placeholder="Thông tin bổ sung (nếu có)"
                      className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="mt-4 text-sm text-gray-600">
          Số người đi cùng: <span className="font-semibold">{participants.length}</span>
        </p>
      </section>

      {/* 3. Thời gian thăm */}
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-2">
          <CalendarDays size={20} className="text-blue-600" />

          <h2 className="text-lg font-semibold text-gray-900">
            3. Thời gian thăm
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label
              htmlFor="visitDate"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Ngày thăm <span className="text-red-500">*</span>
            </label>

            <input
              id="visitDate"
              type="date"
              min={getToday()}
              value={visitDate}
              disabled={isProcessing}
              onChange={(event) => setVisitDate(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
            />
          </div>

          <div>
            <label
              htmlFor="arrivalTime"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Giờ dự kiến đến <span className="text-red-500">*</span>
            </label>

            <input
              id="arrivalTime"
              type="time"
              value={expectedArrivalTime}
              disabled={isProcessing}
              onChange={(event) =>
                setExpectedArrivalTime(event.target.value)
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
            />
          </div>

          <div>
            <label
              htmlFor="departureTime"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Giờ dự kiến về <span className="text-red-500">*</span>
            </label>

            <input
              id="departureTime"
              type="time"
              value={expectedDepartureTime}
              disabled={isProcessing}
              onChange={(event) =>
                setExpectedDepartureTime(event.target.value)
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
            />
          </div>
        </div>
      </section>

      {/* 4. Mục đích và ghi chú */}
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-lg font-semibold text-gray-900">
          4. Nội dung đăng ký
        </h2>

        <div className="space-y-5">
          <div>
            <label
              htmlFor="purpose"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Mục đích thăm <span className="text-red-500">*</span>
            </label>

            <input
              id="purpose"
              type="text"
              value={purpose}
              disabled={isProcessing}
              onChange={(event) => setPurpose(event.target.value)}
              placeholder="Ví dụ: Thăm hỏi, động viên quân nhân..."
              maxLength={500}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
            />
          </div>

          <div>
            <label
              htmlFor="notes"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Ghi chú
            </label>

            <textarea
              id="notes"
              rows={4}
              value={notes}
              disabled={isProcessing}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Thông tin bổ sung (nếu có)..."
              className="w-full resize-y rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
            />
          </div>
        </div>
      </section>

      {/* Các nút thao tác */}
      <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
        <Link
          to={isEditMode && id ? `/registrations/${id}` : '/registrations'}
          className={`rounded-lg border border-gray-300 px-5 py-3 text-center text-sm font-medium text-gray-700 hover:bg-gray-50 ${isProcessing ? 'pointer-events-none opacity-50' : ''
            }`}
        >
          Hủy
        </Link>

        <button
          type="button"
          disabled={
            !isFormReady ||
            isProcessing ||
            loadingSoldiers
          }
          onClick={() => void handleSaveDraft()}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-600 px-5 py-3 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {processing === 'draft' ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <Save size={18} />
          )}

          {isEditMode ? 'Cập nhật bản nháp' : 'Lưu bản nháp'}
        </button>

        <button
          type="button"
          disabled={
            !isFormReady ||
            isProcessing ||
            loadingSoldiers
          }
          onClick={() => void handleSubmitRegistration()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {processing === 'submit' ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <Send size={18} />
          )}

          Gửi đăng ký
        </button>
      </div>
    </div>
  )
}
