
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'

import AuthLayout from '../app/layouts/AuthLayout'
import MainLayout from '../app/layouts/MainLayout'

import LoginPage from '../features/auth/pages/LoginPage'
import RegisterPage from '../features/auth/pages/RegisterPage'
import { useAuth } from '../features/auth/context/AuthContext'

import ProfilePage from '../features/dashboard/pages/ProfilePage'
import DashboardPage from '../features/dashboard/pages/DashboardPage'

import RegistrationListPage from '../features/registration/pages/RegistrationListPage'
import RegistrationDetailPage from '../features/registration/pages/RegistrationDetailPage'
import RegistrationCreatePage from '../features/registration/pages/RegistrationCreatePage'
import RegistrationReviewListPage from '../features/registration/pages/RegistrationReviewListPage'
import RegistrationReviewDetailPage from '../features/registration/pages/RegistrationReviewDetailPage'

import GateScanPage from '../features/gate/pages/GateScanPage'
import GateTrackingPage from '../features/gate-tracking/pages/GateTrackingPage'

import UserManagementPage from '../features/user-management/pages/UserManagementPage'
import SoldierManagementPage from '../features/soldier-management/pages/SoldierManagementPage'
import OrganizationManagementPage from '../features/organization-management/pages/OrganizationManagementPage'

import ProtectedRoute from './ProtectedRoute'
import CoordinatorDashboardPage from '../features/coordinator/pages/CoordinatorDashboardPage'
import CoordinatorRegistrationListPage from '../features/coordinator/pages/CoordinatorRegistrationListPage'
import CoordinatorRegistrationDetailPage from '../features/coordinator/pages/CoordinatorRegistrationDetailPage'
const DASHBOARD_ROLES = [
  'ADMIN',
  'COMMANDER',
  'COORDINATOR',
  'GATE_OFFICER',
  'DUTY_OFFICER',
]

function DashboardAccessRoute() {
  const { user } = useAuth()

  const canAccessDashboard = DASHBOARD_ROLES.some((role) =>
    user?.roles?.includes(role),
  )

  if (!canAccessDashboard) {
    return <Navigate to="/registrations" replace />
  }

  return <Outlet />
}

function AppRouter() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          {/* Dashboard chỉ dành cho tài khoản nội bộ */}
          <Route element={<DashboardAccessRoute />}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>

          <Route path="/gate-tracking" element={<GateTrackingPage />} />

          <Route path="/registrations" element={<RegistrationListPage />} />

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

          <Route
            element={<ProtectedRoute requiredPermission="GATE_VERIFY" />}
          >
            <Route path="/gate/scan" element={<GateScanPage />} />
          </Route>

          <Route element={<ProtectedRoute requiredRole="ADMIN" />}>
            <Route path="/admin/users" element={<UserManagementPage />} />
          </Route>

          <Route
            element={<ProtectedRoute requiredPermission="SOLDIER_VIEW" />}
          >
            <Route path="/soldiers" element={<SoldierManagementPage />} />
          </Route>

          <Route
            element={
              <ProtectedRoute requiredPermission="ORGANIZATION_VIEW" />
            }
          >
            <Route
              path="/organization-units"
              element={<OrganizationManagementPage />}
            />
          </Route>
          {/* Khu vực riêng dành cho COORDINATOR */}
          <Route element={<ProtectedRoute requiredRole="COORDINATOR" />}>
            <Route
              path="/coordinator"
              element={<CoordinatorDashboardPage />}
            />

            <Route
              path="/coordinator/registrations"
              element={<CoordinatorRegistrationListPage />}
            />

            <Route
              path="/coordinator/registrations/:id"
              element={<CoordinatorRegistrationDetailPage />}
            />
          </Route>
          <Route path="/profile" element={<ProfilePage />} />

        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

export default AppRouter
