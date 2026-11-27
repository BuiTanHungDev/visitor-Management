
import { Navigate, Route, Routes } from 'react-router-dom'

import AuthLayout from '../app/layouts/AuthLayout'
import MainLayout from '../app/layouts/MainLayout'

import LoginPage from '../features/auth/pages/LoginPage'
import RegisterPage from '../features/auth/pages/RegisterPage'

import DashboardPage from '../features/dashboard/pages/DashboardPage'
import ComingSoonPage from '../features/dashboard/pages/ComingSoonPage'

import RegistrationListPage from '../features/registration/pages/RegistrationListPage'
import RegistrationDetailPage from '../features/registration/pages/RegistrationDetailPage'
import RegistrationCreatePage from '../features/registration/pages/RegistrationCreatePage'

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

                    {/* Quản lý đăng ký thăm */}
                    <Route
                        path="/registrations"
                        element={<RegistrationListPage />}
                    />

                    {/* Tạo đăng ký thăm */}
                    <Route
                        path="/registrations/create"
                        element={<RegistrationCreatePage />}
                    />
                    {/* Chỉnh sửa bản nháp */}
                    <Route
                        path="/registrations/:id/edit"
                        element={<RegistrationCreatePage />}
                    />
                    {/* Chi tiết đăng ký */}
                    <Route
                        path="/registrations/:id"
                        element={<RegistrationDetailPage />}
                    />

                    {/* Hồ sơ cá nhân */}
                    <Route path="/profile" element={<ComingSoonPage />} />
                </Route>
            </Route>

            {/* Điều hướng mặc định */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
    )
}

export default AppRouter
