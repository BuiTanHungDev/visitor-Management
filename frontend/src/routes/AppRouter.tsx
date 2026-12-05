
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
          <Route path="/dashboard" element={<DashboardPage />} />

          {/* Quản lý đăng ký thăm dành cho thân nhân */}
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

          {/* Hồ sơ chờ xử lý dành cho cán bộ có quyền */}
          <Route
            element={
              <ProtectedRoute requiredPermission="REGISTRATION_REVIEW" />
            }
          >
            <Route
              path="/registrations/review"
              element={<RegistrationReviewListPage />}
            />

            <Route
              path="/registrations/review/:id"
              element={<RegistrationReviewDetailPage />}
            />
          </Route>

          {/* Thông tin tài khoản */}
          <Route
            path="/profile"
            element={<ProfilePage />}
          />
        </Route>
      </Route>

      {/* Điều hướng mặc định */}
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
