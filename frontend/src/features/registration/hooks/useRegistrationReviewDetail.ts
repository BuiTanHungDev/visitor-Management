import { useCallback, useEffect, useState } from 'react'
import type { ModalActionType } from '../components/ReviewActionModal'
import registrationService from '../services/registrationService'
import type { VisitRegistration } from '../types/registration.types'

type ActionType = 'review' | ModalActionType | null

export function useRegistrationReviewDetail(id?: string) {
  const [registration, setRegistration] = useState<VisitRegistration | null>(
    null,
  )
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<ActionType>(null)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [activeModal, setActiveModal] = useState<ModalActionType | null>(null)
  const [actionNote, setActionNote] = useState('')

  const loadRegistration = useCallback(async () => {
    if (!id) {
      setError('Không tìm thấy mã đăng ký.')
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError('')
      const data = await registrationService.getRegistrationDetailForReview(id)
      setRegistration(data)
    } catch {
      setError('Không thể tải thông tin hồ sơ. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void loadRegistration()
  }, [loadRegistration])

  const openActionModal = (action: ModalActionType) => {
    setActionNote('')
    setActionError('')
    setActiveModal(action)
  }

  const closeActionModal = () => {
    if (actionLoading) return
    setActiveModal(null)
    setActionNote('')
    setActionError('')
  }

  const handleStartReview = async () => {
    if (!id || !registration || registration.status !== 'SUBMITTED') return
    try {
      setActionLoading('review')
      setActionError('')
      const updated = await registrationService.startReview(id)
      setRegistration(updated)
    } catch {
      setActionError('Tiếp nhận hồ sơ không thành công. Vui lòng thử lại.')
    } finally {
      setActionLoading(null)
    }
  }

  const handleConfirmModal = async () => {
    if (!id || !registration || !activeModal) return

    const trimmedNote = actionNote.trim()
    if (
      (activeModal === 'return' || activeModal === 'reject') &&
      !trimmedNote
    ) {
      setActionError(
        activeModal === 'return'
          ? 'Vui lòng nhập lý do trả hồ sơ.'
          : 'Vui lòng nhập lý do từ chối hồ sơ.',
      )
      return
    }

    try {
      setActionLoading(activeModal)
      setActionError('')

      let updated: VisitRegistration
      switch (activeModal) {
        case 'return':
          updated = await registrationService.returnRegistration(id, trimmedNote)
          break
        case 'verify':
          updated = await registrationService.verifyRegistration(
            id,
            trimmedNote || undefined,
          )
          break
        case 'approve':
          updated = await registrationService.approveRegistration(
            id,
            trimmedNote || undefined,
          )
          break
        case 'reject':
          updated = await registrationService.rejectRegistration(id, trimmedNote)
          break
      }

      setRegistration(updated)
      setActiveModal(null)
      setActionNote('')
    } catch {
      setActionError('Thao tác không thành công. Vui lòng kiểm tra và thử lại.')
    } finally {
      setActionLoading(null)
    }
  }

  return {
    registration,
    loading,
    actionLoading,
    isBusy: actionLoading !== null,
    error,
    actionError,
    activeModal,
    actionNote,
    setActionNote: (value: string) => {
      setActionNote(value)
      if (actionError) setActionError('')
    },
    loadRegistration,
    openActionModal,
    closeActionModal,
    handleStartReview,
    handleConfirmModal,
  }
}