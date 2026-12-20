import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { ROLES, ROLE_HOME } from './utils/constants';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import Spinner from './components/ui/Spinner';

// Auth
import LoginPage from './pages/auth/LoginPage';
import ChangePasswordPage from './pages/auth/ChangePasswordPage';

// Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import StudentsPage from './pages/admin/StudentsPage';
import FacultyPage from './pages/admin/FacultyPage';
import DepartmentsPage from './pages/admin/DepartmentsPage';
import SubjectsPage from './pages/admin/SubjectsPage';
import AssignmentsPage from './pages/admin/AssignmentsPage';
import AdminAttendancePage from './pages/admin/AdminAttendancePage';
import AdminAnnouncementsPage from './pages/admin/AdminAnnouncementsPage';
import AdminFeedbackPage from './pages/admin/AdminFeedbackPage';

// Faculty
import FacultyDashboard from './pages/faculty/FacultyDashboard';
import MySubjectsPage from './pages/faculty/MySubjectsPage';
import MyClassesPage from './pages/faculty/MyClassesPage';
import MarkAttendancePage from './pages/faculty/MarkAttendancePage';
import AttendanceHistoryPage from './pages/faculty/AttendanceHistoryPage';

// Student
import StudentDashboard from './pages/student/StudentDashboard';
import StudentProfilePage from './pages/student/StudentProfilePage';
import StudentAttendancePage from './pages/student/StudentAttendancePage';
import AnonymousFeedbackPage from './pages/student/AnonymousFeedbackPage';

// Shared
import AnnouncementsViewPage from './pages/shared/AnnouncementsViewPage';

function RootRedirect() {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg">
        <Spinner label="Loading SmartCampus..." />
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME[user.role] || '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />

      {/* Shared Authenticated Route */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/change-password" element={<ChangePasswordPage />} />
        </Route>
      </Route>

      {/* Admin Portal */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/students" element={<StudentsPage />} />
          <Route path="/admin/faculty" element={<FacultyPage />} />
          <Route path="/admin/departments" element={<DepartmentsPage />} />
          <Route path="/admin/subjects" element={<SubjectsPage />} />
          <Route path="/admin/assignments" element={<AssignmentsPage />} />
          <Route path="/admin/attendance" element={<AdminAttendancePage />} />
          <Route
            path="/admin/announcements"
            element={<AdminAnnouncementsPage />}
          />
          <Route path="/admin/feedback" element={<AdminFeedbackPage />} />
        </Route>
      </Route>

      {/* Faculty Portal */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.FACULTY]} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/faculty/dashboard" element={<FacultyDashboard />} />
          <Route path="/faculty/subjects" element={<MySubjectsPage />} />
          <Route path="/faculty/classes" element={<MyClassesPage />} />
          <Route path="/faculty/attendance" element={<MarkAttendancePage />} />
          <Route
            path="/faculty/attendance-history"
            element={<AttendanceHistoryPage />}
          />
          <Route
            path="/faculty/announcements"
            element={<AnnouncementsViewPage />}
          />
        </Route>
      </Route>

      {/* Student Portal */}
      <Route element={<ProtectedRoute allowedRoles={[ROLES.STUDENT]} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/student/dashboard" element={<StudentDashboard />} />
          <Route path="/student/profile" element={<StudentProfilePage />} />
          <Route
            path="/student/attendance"
            element={<StudentAttendancePage />}
          />
          <Route
            path="/student/announcements"
            element={<AnnouncementsViewPage />}
          />
          <Route
            path="/student/feedback"
            element={<AnonymousFeedbackPage />}
          />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
