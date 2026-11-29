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
  RelatedVisitor,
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

  // Danh sách quân nhân và thân nhân.
  const [soldiers, setSoldiers] = useState<AvailableSoldier[]>([])
  const [visitors, setVisitors] = useState<RelatedVisitor[]>([])
  // Kết quả tìm kiếm quân nhân.
  const [searchResults, setSearchResults] =
    useState<AvailableSoldier[]>([])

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
  const [selectedVisitorIds, setSelectedVisitorIds] = useState<string[]>([])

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
  const [loadingVisitors, setLoadingVisitors] = useState(false)
  const [processing, setProcessing] = useState<'draft' | 'submit' | null>(null)

  const [error, setError] = useState('')
  const [createdDraftId, setCreatedDraftId] = useState('')

  // Lấy danh sách quân nhân khi mở trang.
  useEffect(() => {
    const fetchSoldiers = async () => {
      try {
        setLoadingSoldiers(true)
        setError('')

        const data = await registrationLookupService.getAvailableSoldiers()
        setSoldiers(data)
        setSearchResults(data)
      } catch {
        setError('Không thể tải danh sách quân nhân. Vui lòng thử lại.')
      } finally {
        setLoadingSoldiers(false)
      }
    }

    void fetchSoldiers()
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
        setVisitDate(data.visitDate)
        setExpectedArrivalTime(data.expectedArrivalTime.slice(0, 5))
        setExpectedDepartureTime(data.expectedDepartureTime.slice(0, 5))
        setPurpose(data.purpose)
        setNotes(data.notes ?? '')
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
  // Lấy danh sách thân nhân khi chọn quân nhân.
  useEffect(() => {
    if (!selectedSoldierId) {
      setVisitors([])
      setSelectedVisitorIds([])
      return
    }

    let cancelled = false

    const fetchVisitors = async () => {
      try {
        setLoadingVisitors(true)
        setError('')
        setVisitors([])
        setSelectedVisitorIds([])

        const data =
          await registrationLookupService.getRelatedVisitors(
            selectedSoldierId,
          )

        if (cancelled) return

        setVisitors(data)

        // Tự động chọn người đang đăng nhập làm người đại diện.
        if (currentVisitorId) {
          const currentVisitorExists = data.some(
            (visitor) => visitor.visitorId === currentVisitorId,
          )

          if (currentVisitorExists) {
            setSelectedVisitorIds([currentVisitorId])
          } else {
            setError(
              'Hồ sơ thân nhân đang đăng nhập không nằm trong danh sách quan hệ hợp lệ với quân nhân này. Vui lòng liên hệ quản trị viên.',
            )
          }
        }
      } catch {
        if (!cancelled) {
          setError('Không thể tải danh sách thân nhân. Vui lòng thử lại.')
        }
      } finally {
        if (!cancelled) {
          setLoadingVisitors(false)
        }
      }
    }

    void fetchVisitors()

    return () => {
      cancelled = true
    }
  }, [selectedSoldierId, currentVisitorId])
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

  // Tìm kiếm quân nhân theo các điều kiện.
  const handleSearchSoldiers = async () => {
    try {
      setSearchingSoldiers(true)
      setError('')

      const data =
        await registrationLookupService.getAvailableSoldiers({
          keyword: searchKeyword.trim() || undefined,
          rankName: rankFilter.trim() || undefined,
          positionTitle: positionFilter.trim() || undefined,
          unitId: selectedUnitId || undefined,
        })

      setSearchResults(data)
    } catch {
      setError('Không thể tìm kiếm quân nhân. Vui lòng thử lại.')
    } finally {
      setSearchingSoldiers(false)
    }
  }

  // Xóa bộ lọc và tải lại danh sách.
  const handleResetSoldierFilters = async () => {
    setSearchKeyword('')
    setRankFilter('')
    setPositionFilter('')
    setSelectedUnitIds([])

    try {
      setSearchingSoldiers(true)
      setError('')

      const data =
        await registrationLookupService.getAvailableSoldiers()

      setSearchResults(data)
    } catch {
      setError('Không thể tải lại danh sách quân nhân.')
    } finally {
      setSearchingSoldiers(false)
    }
  }
  const selectedSoldier = soldiers.find(

    (soldier) => soldier.soldierId === selectedSoldierId,
  )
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
  const currentVisitor = visitors.find(
    (visitor) => visitor.visitorId === currentVisitorId,
  )

  // Chọn hoặc bỏ chọn thân nhân.
  const handleVisitorChange = (visitorId: string) => {
    // Không cho phép bỏ chọn người đại diện.
    if (visitorId === currentVisitorId) return

    setSelectedVisitorIds((current) =>
      current.includes(visitorId)
        ? current.filter((id) => id !== visitorId)
        : [...current, visitorId],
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

    if (selectedVisitorIds.length === 0) {
      setError('Vui lòng chọn ít nhất một thân nhân tham gia.')
      return null
    }

    if (!selectedVisitorIds.includes(currentVisitorId)) {
      setError('Người đăng nhập phải là người đại diện đăng ký.')
      return null
    }

    if (!currentVisitor) {
      setError(
        'Không tìm thấy hồ sơ thân nhân của người đăng nhập trong danh sách.',
      )
      return null
    }

    const request: CreateVisitRegistrationRequest = {
      soldierId: selectedSoldierId,
      visitDate,
      expectedArrivalTime,
      expectedDepartureTime,
      purpose: purpose.trim(),
      notes: notes.trim() || undefined,
      participants: selectedVisitorIds.map((visitorId) => ({
        visitorId,
        representative: visitorId === currentVisitorId,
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
              {searchResults.length} kết quả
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

                          <td className="px-4 py-3 text-gray-600">
                            {soldier.unitName || 'Chưa cập nhật'}
                          </td>

                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              disabled={isProcessing}
                              onClick={() =>
                                setSelectedSoldierId(soldier.soldierId)
                              }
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

      {/* 2. Thân nhân tham gia */}
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-2">
          <Users size={20} className="text-blue-600" />

          <h2 className="text-lg font-semibold text-gray-900">
            2. Thân nhân tham gia thăm
          </h2>
        </div>

        {!selectedSoldierId ? (
          <p className="text-sm text-gray-500">
            Vui lòng chọn quân nhân trước.
          </p>
        ) : loadingVisitors ? (
          <div className="flex items-center gap-2 py-3 text-sm text-gray-500">
            <LoaderCircle size={18} className="animate-spin" />
            Đang tải danh sách thân nhân...
          </div>
        ) : visitors.length === 0 ? (
          <p className="text-sm text-gray-500">
            Không có thân nhân nào có quan hệ hợp lệ.
          </p>
        ) : (
          <div className="space-y-3">
            {visitors.map((visitor) => {
              const isRepresentative =
                visitor.visitorId === currentVisitorId

              return (
                <label
                  key={visitor.visitorId}
                  className={`flex items-start gap-3 rounded-lg border p-4 transition ${isRepresentative
                    ? 'border-blue-300 bg-blue-50'
                    : 'border-gray-200 hover:bg-gray-50'
                    }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedVisitorIds.includes(visitor.visitorId)}
                    disabled={isRepresentative || isProcessing}
                    onChange={() => handleVisitorChange(visitor.visitorId)}
                    className="mt-1 h-4 w-4 accent-blue-600"
                  />

                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-gray-900">
                        {visitor.fullName}
                      </p>

                      {isRepresentative && (
                        <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700">
                          Người đại diện
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-sm text-gray-500">
                      Quan hệ: {visitor.relationshipType}
                    </p>

                    <p className="text-sm text-gray-500">
                      Số điện thoại: {visitor.phone || 'Chưa cập nhật'}
                    </p>

                    {visitor.note && (
                      <p className="mt-1 text-sm text-gray-500">
                        Ghi chú: {visitor.note}
                      </p>
                    )}
                  </div>
                </label>
              )
            })}
          </div>
        )}

        {visitors.length > 0 && (
          <p className="mt-4 text-sm text-gray-600">
            Đã chọn {selectedVisitorIds.length}/{visitors.length} thân nhân.
          </p>
        )}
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
            loadingSoldiers ||
            loadingVisitors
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
            loadingSoldiers ||
            loadingVisitors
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
