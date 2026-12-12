import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/context/AuthContext'
import registrationLookupService from '../services/registrationLookupService'
import registrationService from '../services/registrationService'
import type {
  AvailableSoldier,
  AvailableSoldierSearchParams,
  CreateRegistrationParticipantRequest,
  CreateVisitRegistrationRequest,
  OrganizationUnitTree,
  VisitRegistration,
} from '../types/registration.types'

const getToday = () => {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function useRegistrationCreate(id?: string) {
  const navigate = useNavigate()
  const { user } = useAuth()

  const isEditMode = Boolean(id)
  const currentVisitorId = user?.visitorId ?? ''

  const [searchResults, setSearchResults] = useState<AvailableSoldier[]>([])
  const [selectedSoldierInfo, setSelectedSoldierInfo] =
    useState<AvailableSoldier | null>(null)

  const [currentPage, setCurrentPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)

  const [unitTree, setUnitTree] = useState<OrganizationUnitTree[]>([])
  const [searchKeyword, setSearchKeyword] = useState('')
  const [rankFilter, setRankFilter] = useState('')
  const [positionFilter, setPositionFilter] = useState('')
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([])

  const [searchingSoldiers, setSearchingSoldiers] = useState(false)
  const [loadingUnitTree, setLoadingUnitTree] = useState(true)
  const [unitTreeError, setUnitTreeError] = useState('')

  const [selectedSoldierId, setSelectedSoldierId] = useState('')
  const [participants, setParticipants] = useState<
    CreateRegistrationParticipantRequest[]
  >([])

  const [visitDate, setVisitDate] = useState(getToday())
  const [expectedArrivalTime, setExpectedArrivalTime] = useState('09:00')
  const [expectedDepartureTime, setExpectedDepartureTime] = useState('10:00')
  const [purpose, setPurpose] = useState('')
  const [notes, setNotes] = useState('')

  const [registrationToEdit, setRegistrationToEdit] =
    useState<VisitRegistration | null>(null)
  const [loadingRegistration, setLoadingRegistration] = useState(Boolean(id))

  const [loadingSoldiers, setLoadingSoldiers] = useState(true)
  const [processing, setProcessing] = useState<'draft' | 'submit' | null>(null)
  const [error, setError] = useState('')
  const [createdDraftId, setCreatedDraftId] = useState('')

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

  useEffect(() => {
    void loadSoldiers(0, {}, true)
  }, [])

  useEffect(() => {
    const fetchUnitTree = async () => {
      try {
        setLoadingUnitTree(true)
        setUnitTreeError('')
        const data = await registrationLookupService.getOrganizationUnitTree()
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

  useEffect(() => {
    if (!id) return

    let cancelled = false

    const fetchRegistration = async () => {
      try {
        setLoadingRegistration(true)
        setError('')
        const data = await registrationService.getRegistrationDetail(id)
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
          setError('Không thể tải thông tin đăng ký. Vui lòng thử lại.')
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

  useEffect(() => {
    if (!selectedSoldierId) return
    const soldier = searchResults.find(
      (item) => item.soldierId === selectedSoldierId,
    )
    if (soldier) {
      setSelectedSoldierInfo(soldier)
    }
  }, [selectedSoldierId, searchResults])

  const selectedUnitId =
    selectedUnitIds.length > 0
      ? selectedUnitIds[selectedUnitIds.length - 1]
      : ''

  const unitLevels: OrganizationUnitTree[][] = []
  let currentUnits = unitTree
  for (let level = 0; level < 5; level++) {
    unitLevels.push(currentUnits)
    const selectedId = selectedUnitIds[level]
    const selectedUnit = currentUnits.find((unit) => unit.unitId === selectedId)
    currentUnits = selectedUnit?.children ?? []
  }

  const handleUnitChange = (level: number, unitId: string) => {
    setSelectedUnitIds((current) => {
      const next = current.slice(0, level)
      if (unitId) {
        next.push(unitId)
      }
      return next
    })
  }

  const buildFilters = (): AvailableSoldierSearchParams => ({
    keyword: searchKeyword.trim() || undefined,
    rankName: rankFilter.trim() || undefined,
    positionTitle: positionFilter.trim() || undefined,
    unitId: selectedUnitId || undefined,
  })

  const handleSearchSoldiers = async () => {
    await loadSoldiers(0, buildFilters())
  }

  const handleResetSoldierFilters = async () => {
    setSearchKeyword('')
    setRankFilter('')
    setPositionFilter('')
    setSelectedUnitIds([])
    await loadSoldiers(0, {})
  }

  const handleChangeSoldierPage = async (page: number) => {
    await loadSoldiers(page, buildFilters())
  }

  const handlePageSizeChange = async (nextPageSize: number) => {
    setPageSize(nextPageSize)
    await loadSoldiers(0, buildFilters(), false, nextPageSize)
  }

  const soldierOptions =
    selectedSoldierInfo &&
    !searchResults.some((soldier) => soldier.soldierId === selectedSoldierId)
      ? [selectedSoldierInfo, ...searchResults]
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

  const handleRemoveParticipant = (index: number) => {
    setParticipants((current) =>
      current.filter((_, participantIndex) => participantIndex !== index),
    )
  }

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
        setError(
          `Vui lòng chọn loại giấy tờ người đi cùng thứ ${personNumber}.`,
        )
        return null
      }

      if (!participant.identityDocumentNumber.trim()) {
        setError(
          `Vui lòng nhập số CCCD/giấy tờ người đi cùng thứ ${personNumber}.`,
        )
        return null
      }

      if (!participant.relationshipType.trim()) {
        setError(
          `Vui lòng nhập quan hệ với quân nhân của người đi cùng thứ ${personNumber}.`,
        )
        return null
      }
    }

    return {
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
  }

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

      const submittedRegistration = await registrationService.submit(draft.id)
      navigate(`/registrations/${submittedRegistration.id}`)
    } catch {
      setError(
        'Không thể gửi đăng ký. Nếu bản nháp đã được lưu, bạn có thể mở bản nháp bên dưới để kiểm tra và gửi lại.',
      )
    } finally {
      setProcessing(null)
    }
  }

  return {
    isEditMode,
    isProcessing: processing !== null,
    isFormReady:
      !isEditMode || (!loadingRegistration && registrationToEdit !== null),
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
  }
}