
import axiosClient from '../../../services/api/axiosClient'
import type { VisitRegistration } from '../../registration/types/registration.types'

const REGISTRATION_BASE_URL = '/coordinator/registrations'
const ASSIGNMENT_BASE_URL = '/organization-assignments'

export interface OrganizationAssignment {
  id: string
  userId: string
  username: string
  fullName: string
  organizationUnitId: string
  organizationUnitCode: string
  organizationUnitName: string
  organizationUnitType: string
  status: string
  createdAt: string
  updatedAt: string
}

const coordinatorService = {
  async getRegistrations(): Promise<VisitRegistration[]> {
    const response = await axiosClient.get<VisitRegistration[]>(
      REGISTRATION_BASE_URL,
    )
    return response.data
  },

  async getRegistrationDetail(id: string): Promise<VisitRegistration> {
    const response = await axiosClient.get<VisitRegistration>(
      `${REGISTRATION_BASE_URL}/${id}`,
    )
    return response.data
  },

  async getMyAssignments(): Promise<OrganizationAssignment[]> {
    const response = await axiosClient.get<OrganizationAssignment[]>(
      `${ASSIGNMENT_BASE_URL}/me`,
    )
    return response.data
  },
}

export default coordinatorService
