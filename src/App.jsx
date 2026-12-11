import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { PageLoader } from './components/UI';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import UsersPage from './pages/UsersPage';
import StudentsPage from './pages/StudentsPage';
import TeachersPage from './pages/TeachersPage';
import ClassesPage from './pages/ClassesPage';
import SubjectsPage from './pages/SubjectsPage';
import AttendancePage from './pages/AttendancePage';
import TimetablePage from './pages/TimetablePage';
import FeesPage from './pages/FeesPage';
import ExamsPage from './pages/ExamsPage';
import LibraryPage from './pages/LibraryPage';
import StaffPage from './pages/StaffPage';
import PayrollPage from './pages/PayrollPage';
import ComplaintsPage from './pages/ComplaintsPage';
import ParentsPage from './pages/ParentsPage';
import HomeworkPage from './pages/HomeworkPage';
import TransportPage from './pages/TransportPage';
import AdmissionsPage from './pages/AdmissionsPage';
import NoticesPage from './pages/NoticesPage';
import InventoryPage from './pages/InventoryPage';
import AccountsPage from './pages/AccountsPage';
import EventsPage from './pages/EventsPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';
import WebsiteCMSPage from './pages/WebsiteCMSPage';
import AuditLogsPage from './pages/AuditLogsPage';
import TeacherQRPage from './pages/TeacherQRPage';
import CredentialsDirectoryPage from './pages/CredentialsDirectoryPage';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8"><PageLoader message="Restoring your session..." /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
};

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/users" element={<ProtectedRoute><UsersPage /></ProtectedRoute>} />
          <Route path="/students" element={<ProtectedRoute><StudentsPage /></ProtectedRoute>} />
          <Route path="/teachers" element={<ProtectedRoute><TeachersPage /></ProtectedRoute>} />
          <Route path="/classes" element={<ProtectedRoute><ClassesPage /></ProtectedRoute>} />
          <Route path="/subjects" element={<ProtectedRoute><SubjectsPage /></ProtectedRoute>} />
          <Route path="/attendance" element={<ProtectedRoute><AttendancePage /></ProtectedRoute>} />
          <Route path="/timetable" element={<ProtectedRoute><TimetablePage /></ProtectedRoute>} />
          <Route path="/fees" element={<ProtectedRoute><FeesPage /></ProtectedRoute>} />
          <Route path="/exams" element={<ProtectedRoute><ExamsPage /></ProtectedRoute>} />
          <Route path="/library" element={<ProtectedRoute><LibraryPage /></ProtectedRoute>} />
          <Route path="/staff" element={<ProtectedRoute><StaffPage /></ProtectedRoute>} />
          <Route path="/payroll" element={<ProtectedRoute><PayrollPage /></ProtectedRoute>} />
          <Route path="/complaints" element={<ProtectedRoute><ComplaintsPage /></ProtectedRoute>} />
          <Route path="/parents" element={<ProtectedRoute><ParentsPage /></ProtectedRoute>} />
          <Route path="/homework" element={<ProtectedRoute><HomeworkPage /></ProtectedRoute>} />
          <Route path="/transport" element={<ProtectedRoute><TransportPage /></ProtectedRoute>} />
          <Route path="/admissions" element={<ProtectedRoute><AdmissionsPage /></ProtectedRoute>} />
          <Route path="/notices" element={<ProtectedRoute><NoticesPage /></ProtectedRoute>} />
          <Route path="/inventory" element={<ProtectedRoute><InventoryPage /></ProtectedRoute>} />
          <Route path="/accounts" element={<ProtectedRoute><AccountsPage /></ProtectedRoute>} />
          <Route path="/events" element={<ProtectedRoute><EventsPage /></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute><ReportsPage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
          <Route path="/website" element={<ProtectedRoute><WebsiteCMSPage /></ProtectedRoute>} />
          <Route path="/audit" element={<ProtectedRoute><AuditLogsPage /></ProtectedRoute>} />
          <Route path="/my-qr" element={<ProtectedRoute><TeacherQRPage /></ProtectedRoute>} />
          <Route path="/credentials-directory" element={<ProtectedRoute><CredentialsDirectoryPage /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
