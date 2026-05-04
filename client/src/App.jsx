/**
 * src/App.jsx — Root router
 *
 * Defines all application routes. Protected routes require
 * a valid JWT; role-specific pages check the user's role
 * before rendering.
 */
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar        from './components/Navbar';
import LoginPage          from './pages/LoginPage';
import RegisterPage       from './pages/RegisterPage';
import DashboardPage      from './pages/DashboardPage';
import CreateRequestPage  from './pages/CreateRequestPage';
import RequestDetailPage  from './pages/RequestDetailPage';
import AdminUsersPage     from './pages/AdminUsersPage';

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        {/* Public */}
        <Route path="/login"    element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Protected — any authenticated user */}
        <Route element={<ProtectedRoute />}>
          <Route path="/"           element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard"  element={<DashboardPage />} />
          <Route path="/requests/new"       element={<CreateRequestPage />} />
          <Route path="/requests/:id"       element={<RequestDetailPage />} />
        </Route>

        {/* Protected — Admin only */}
        <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
          <Route path="/admin/users" element={<AdminUsersPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </>
  );
}
