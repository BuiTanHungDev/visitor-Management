import axiosClient from '../../../services/api/axiosClient'
import API_ENDPOINTS from '../../../services/api/apiEndpoints'

import type {
  OrganizationUnitManagementTreeNode,
  OrganizationUnitMutationResponse,
  OrganizationUnitRequest,
} from '../types/organization.types'

const organizationManagementService = {
  /**
   * Lấy cây đơn vị phục vụ quản lý.
   * Bao gồm cả ACTIVE và INACTIVE.
   */
  async getManagementTree(): Promise<OrganizationUnitManagementTreeNode[]> {
    const response = await axiosClient.get<
      OrganizationUnitManagementTreeNode[]
    >(API_ENDPOINTS.ORGANIZATION_UNIT.MANAGEMENT_TREE)

    return response.data
  },

  /**
   * Tạo đơn vị mới.
   */
  async create(
    request: OrganizationUnitRequest,
  ): Promise<OrganizationUnitMutationResponse> {
    const response = await axiosClient.post<OrganizationUnitMutationResponse>(
      API_ENDPOINTS.ORGANIZATION_UNIT.CREATE,
      request,
    )

    return response.data
  },

  /**
   * Cập nhật thông tin hoặc chuyển đơn vị.
   */
  async update(
    id: string,
    request: OrganizationUnitRequest,
  ): Promise<OrganizationUnitMutationResponse> {
    const response = await axiosClient.put<OrganizationUnitMutationResponse>(
      API_ENDPOINTS.ORGANIZATION_UNIT.UPDATE(id),
      request,
    )

    return response.data
  },

  /**
   * Kích hoạt đơn vị.
   */
  async activate(id: string): Promise<OrganizationUnitMutationResponse> {
    const response = await axiosClient.patch<OrganizationUnitMutationResponse>(
      API_ENDPOINTS.ORGANIZATION_UNIT.ACTIVATE(id),
    )

    return response.data
  },

  /**
   * Ngừng hoạt động đơn vị.
   */
  async deactivate(id: string): Promise<OrganizationUnitMutationResponse> {
    const response = await axiosClient.patch<OrganizationUnitMutationResponse>(
      API_ENDPOINTS.ORGANIZATION_UNIT.DEACTIVATE(id),
    )

    return response.data
  },

  /**
   * Xóa vật lý đơn vị.
   * Backend sẽ từ chối nếu đơn vị còn dữ liệu tham chiếu.
   */
  async delete(id: string): Promise<void> {
    await axiosClient.delete<void>(
      API_ENDPOINTS.ORGANIZATION_UNIT.DELETE(id),
    )
  },
}

export default organizationManagementService