
import { Navigate, Route, Routes } from 'react-router-dom'

import AuthLayout from '../app/layouts/AuthLayout'
import MainLayout from '../app/layouts/MainLayout'

import LoginPage from '../features/auth/pages/LoginPage'
import RegisterPage from '../features/auth/pages/RegisterPage'

import ProfilePage from '../features/dashboard/pages/ProfilePage'
import DashboardPage from '../features/dashboard/pages/DashboardPage'

import RegistrationListPage from '../features/registration/pages/RegistrationListPage'
import RegistrationDetailPage from '../features/registration/pages/RegistrationDetailPage'
import RegistrationCreatePage from '../features/registration/pages/RegistrationCreatePage'
import RegistrationReviewListPage from '../features/registration/pages/RegistrationReviewListPage'
import RegistrationReviewDetailPage from '../features/registration/pages/RegistrationReviewDetailPage'

import UserManagementPage from '../features/user-management/pages/UserManagementPage'
import SoldierManagementPage from '../features/soldier-management/pages/SoldierManagementPage'
import OrganizationManagementPage from '../features/organization-management/pages/OrganizationManagementPage'

import ProtectedRoute from './ProtectedRoute'

function AppRouter() {
  return (
    <Routes>
      {/* Trang đăng nhập và đăng ký */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Các trang yêu cầu đăng nhập */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route
            path="/dashboard"
            element={<DashboardPage />}
          />

          {/* Quản lý đăng ký thăm */}
          <Route
            path="/registrations"
            element={<RegistrationListPage />}
          />

          <Route
            path="/registrations/create"
            element={<RegistrationCreatePage />}
          />

          <Route
            path="/registrations/:id/edit"
            element={<RegistrationCreatePage />}
          />

          <Route
            path="/registrations/:id"
            element={<RegistrationDetailPage />}
          />

          {/* Xử lý hồ sơ */}
          <Route element={<ProtectedRoute requiredPermission="REGISTRATION_REVIEW" />}>
            <Route
              path="/registrations/review"
              element={<RegistrationReviewListPage />}
            />

            <Route
              path="/registrations/review/:id"
              element={<RegistrationReviewDetailPage />}
            />
          </Route>

          {/* Quản lý tài khoản - ADMIN */}
          <Route element={<ProtectedRoute requiredRole="ADMIN" />}>
            <Route
              path="/admin/users"
              element={<UserManagementPage />}
            />
          </Route>

          {/* Quản lý quân nhân */}
          <Route element={<ProtectedRoute requiredPermission="SOLDIER_VIEW" />}>
            <Route
              path="/soldiers"
              element={<SoldierManagementPage />}
            />
          </Route>

          {/* Quản lý danh mục đơn vị */}
          <Route element={<ProtectedRoute requiredPermission="ORGANIZATION_VIEW" />}>
            <Route
              path="/organization-units"
              element={<OrganizationManagementPage />}
            />
          </Route>

          {/* Thông tin tài khoản */}
          <Route
            path="/profile"
            element={<ProfilePage />}
          />
        </Route>
      </Route>

      <Route
        path="/"
        element={<Navigate to="/dashboard" replace />}
      />

      <Route
        path="*"
        element={<Navigate to="/dashboard" replace />}
      />
    </Routes>
  )
}

export default AppRouter
