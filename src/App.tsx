import { Navigate, Route, Routes } from 'react-router-dom'

import LoginPage from './features/auth/pages/LoginPage'
import LoginErrorPage from './features/auth/pages/LoginErrorPage'
import ForgotPasswordPage from './features/auth/pages/ForgotPasswordPage'
import SetPasswordPage from './features/auth/pages/SetPasswordPage'
import CheckEmailPage from './features/auth/pages/CheckEmailPage'
import EmailVerificationResultPage from './features/auth/pages/EmailVerificationResultPage'
import ResetPasswordSuccessPage from './features/auth/pages/ResetPasswordSuccessPage'
import LogoutPage from './features/auth/pages/LogoutPage'

import ProtectedRoute from './routes/guards/ProtectedRoute'
import GuestRoute from './routes/guards/GuestRoute'

import DashboardLayout from './features/dashboard/layouts/DashboardLayout'
import DashboardPage from './features/dashboard/pages/DashboardPage'

import VesselsPage from './features/data-list/pages/VesselsPage'
import BerthsPage from './features/data-list/pages/BerthsPage'
import ContainersPage from './features/data-list/pages/ContainersPage'

import EmployeesPage from './features/employees/pages/EmployeesPage'
import IncomingNotificationsPage from './features/notifications/pages/IncomingNotificationsPage'
import OutgoingNotificationsPage from './features/notifications/pages/OutgoingNotificationsPage'

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to="/dashboard" replace />}
      />

      {/* Guest-only routes */}
      <Route
        path="/login"
        element={
          <GuestRoute redirectTo="/dashboard">
            <LoginPage />
          </GuestRoute>
        }
      />
      <Route
        path="/login-error"
        element={
          <GuestRoute redirectTo="/dashboard">
            <LoginErrorPage />
          </GuestRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <GuestRoute redirectTo="/dashboard">
            <ForgotPasswordPage />
          </GuestRoute>
        }
      />
      <Route
        path="/set-password"
        element={
          <GuestRoute redirectTo="/dashboard">
            <SetPasswordPage />
          </GuestRoute>
        }
      />
      <Route
        path="/check-email"
        element={
          <GuestRoute redirectTo="/dashboard">
            <CheckEmailPage />
          </GuestRoute>
        }
      />
      <Route
        path="/verify-email"
        element={
          <GuestRoute redirectTo="/dashboard">
            <EmailVerificationResultPage />
          </GuestRoute>
        }
      />
      <Route
        path="/reset-password-success"
        element={
          <GuestRoute redirectTo="/dashboard">
            <ResetPasswordSuccessPage />
          </GuestRoute>
        }
      />

      {/* Authenticated application routes */}
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />

        {/* MA routes */}
        <Route path="/vessels" element={<VesselsPage />} />
        <Route path="/berths" element={<BerthsPage />} />
        <Route path="/containers" element={<ContainersPage />} />

        {/* AH routes */}
        <Route path="/employees" element={<EmployeesPage />} />
        <Route
          path="/notifications"
          element={<Navigate to="/notifications/incoming" replace />}
        />
        <Route
          path="/notifications/incoming"
          element={<IncomingNotificationsPage />}
        />
        <Route
          path="/notifications/outgoing"
          element={<OutgoingNotificationsPage />}
        />
      </Route>

      {/* Development-only preview routes */}
      {import.meta.env.DEV && (
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard-preview" element={<DashboardPage />} />
          <Route path="/employees-preview" element={<EmployeesPage />} />
          <Route
            path="/notifications/incoming-preview"
            element={<IncomingNotificationsPage />}
          />
          <Route
            path="/notifications/outgoing-preview"
            element={<OutgoingNotificationsPage />}
          />
        </Route>
      )}

      <Route
        path="/logout"
        element={
          <ProtectedRoute>
            <LogoutPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="*"
        element={<Navigate to="/dashboard" replace />}
      />
    </Routes>
  )
}

export default App