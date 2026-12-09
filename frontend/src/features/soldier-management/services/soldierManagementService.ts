
import axiosClient from '../../../services/api/axiosClient'

import type {
  ManagedSoldierPage,
  SoldierManagementQuery,
  UpdateSoldierRequest,
  CreateSoldierRequest,
  ManagedSoldier,
  SoldierManagementUnit,
  SoldierExcelImportPreviewResponse,
  SoldierExcelImportResponse,
} from '../types/soldier.types'

const BASE_URL = '/soldiers'

const soldierManagementService = {
  async getManagedSoldiers(
    query: SoldierManagementQuery,
  ): Promise<ManagedSoldierPage> {
    const response = await axiosClient.get<ManagedSoldierPage>(
      `${BASE_URL}/management`,
      { params: query },
    )

    return response.data
  },

  async createSoldier(
    request: CreateSoldierRequest,
  ): Promise<ManagedSoldier> {
    const response = await axiosClient.post<ManagedSoldier>(
      BASE_URL,
      request,
    )

    return response.data
  },

  async updateSoldier(
    soldierId: string,
    request: UpdateSoldierRequest,
  ): Promise<ManagedSoldier> {
    const response = await axiosClient.put<ManagedSoldier>(
      `${BASE_URL}/${soldierId}`,
      request,
    )

    return response.data
  },

  /**
   * Xem trước dữ liệu Excel.
   * Không ghi dữ liệu vào database.
   */
  async previewImportExcel(
    file: File,
  ): Promise<SoldierExcelImportPreviewResponse> {
    const formData = new FormData()
    formData.append('file', file)

    const response =
      await axiosClient.post<SoldierExcelImportPreviewResponse>(
        `${BASE_URL}/import-excel/preview`,
        formData,
      )

    return response.data
  },

  /**
   * Xác nhận nhập dữ liệu Excel.
   */
  async confirmImportExcel(
    file: File,
    fileHash: string,
  ): Promise<SoldierExcelImportResponse> {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('fileHash', fileHash)

    const response =
      await axiosClient.post<SoldierExcelImportResponse>(
        `${BASE_URL}/import-excel/confirm`,
        formData,
      )

    return response.data
  },

  /**
   * API import cũ, giữ lại để tương thích.
   */
  async importExcel(file: File): Promise<SoldierExcelImportResponse> {
    const formData = new FormData()
    formData.append('file', file)

    const response = await axiosClient.post<SoldierExcelImportResponse>(
      `${BASE_URL}/import-excel`,
      formData,
    )

    return response.data
  },

  async getManagedUnits(): Promise<SoldierManagementUnit[]> {
    const response = await axiosClient.get<SoldierManagementUnit[]>(
      `${BASE_URL}/management/units`,
    )

    return response.data
  },
}

export default soldierManagementService
