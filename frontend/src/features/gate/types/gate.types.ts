
export interface RegistrationParticipant {
  participantId: string
  visitorId: string | null
  fullName: string
  dateOfBirth: string | null
  identityDocumentType: string | null
  identityDocumentNumber: string | null
  relationshipType: string | null
  phone: string | null
  representative: boolean | null
  status: string | null
  notes: string | null
}

export interface VerifyQrResponse {
  valid: boolean
  checkoutOnly: boolean
  completed: boolean
  message: string
  registrationId: string | null
  registrationCode: string | null
  visitDate: string | null
  expectedArrivalTime: string | null
  expectedDepartureTime: string | null
  soldierName: string | null
  soldierRank: string | null
  registrantName: string | null
  participants: RegistrationParticipant[]
}

export interface AttendanceResponse {
  attendanceId: string
  registrationId: string
  participantId: string
  participantName: string
  representative: boolean | null
  status: string
  checkedInAt: string | null
  checkedInBy: string | null
  checkedInByName: string | null
  unitExitConfirmedAt: string | null
  unitExitConfirmedBy: string | null
  unitExitConfirmedByName: string | null
  gateExitConfirmedAt: string | null
  gateExitConfirmedBy: string | null
  gateExitConfirmedByName: string | null
  notes: string | null
}

export interface CheckInRequest {
  participantId: string
  notes?: string
}
