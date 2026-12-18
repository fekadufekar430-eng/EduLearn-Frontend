import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from '../components/layout/PublicLayout';
import DashboardLayout from '../components/layout/DashboardLayout';
import ProtectedRoute from './ProtectedRoute';
import GuestRoute from './GuestRoute';

// Public Pages
const HomePage = lazy(() => import('../pages/public/HomePage'));
const CoursesPage = lazy(() => import('../pages/public/CoursesPage'));
const CourseDetailsPage = lazy(() => import('../pages/public/CourseDetailsPage'));
const CategoriesPage = lazy(() => import('../pages/public/CategoriesPage'));
const AboutUsPage = lazy(() => import('../pages/public/AboutUsPage'));
const ResourcesPage = lazy(() => import('../pages/public/ResourcesPage'));
const VerifyCertificatePage = lazy(() => import('../pages/public/VerifyCertificatePage'));

// Auth Pages
const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'));
const VerifyEmailPage = lazy(() => import('../pages/auth/VerifyEmailPage'));
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage'));

// Interactive Learning Pages
const CodePlaygroundPage = lazy(() => import('../pages/learning/CodePlaygroundPage'));
const TutorialWorkspacePage = lazy(() => import('../pages/learning/TutorialWorkspacePage'));
const ExerciseRunner = lazy(() => import('../pages/learning/ExerciseRunner'));
const QuizRunnerPage = lazy(() => import('../pages/learning/QuizRunnerPage'));

// Student Dashboard Pages
const StudentDashboardPage = lazy(() => import('../pages/student/StudentDashboardPage'));
const StudentCoursesPage = lazy(() => import('../pages/student/StudentCoursesPage'));
const StudentQuizzesPage = lazy(() => import('../pages/student/StudentQuizzesPage'));
const StudentCertificatesPage = lazy(() => import('../pages/student/StudentCertificatesPage'));
const StudentProfilePage = lazy(() => import('../pages/student/StudentProfilePage'));
const StudentSettingsPage = lazy(() => import('../pages/student/StudentSettingsPage'));

// Instructor Dashboard Pages
const InstructorDashboardPage = lazy(() => import('../pages/instructor/InstructorDashboardPage'));
const InstructorCoursesPage = lazy(() => import('../pages/instructor/InstructorCoursesPage'));
const InstructorAddCoursePage = lazy(() => import('../pages/instructor/InstructorAddCoursePage'));
const InstructorStudentsPage = lazy(() => import('../pages/instructor/InstructorStudentsPage'));
const InstructorAnalyticsPage = lazy(() => import('../pages/instructor/InstructorAnalyticsPage'));
const InstructorContentManagerPage = lazy(() =>
  import('../pages/instructor/InstructorContentManagerPage')
);
const InstructorProfilePage = lazy(() => import('../pages/instructor/InstructorProfilePage'));
const InstructorSettingsPage = lazy(() => import('../pages/instructor/InstructorSettingsPage'));

// Admin Dashboard Pages
const AdminDashboardPage = lazy(() => import('../pages/admin/AdminDashboardPage'));
const AdminUsersPage = lazy(() => import('../pages/admin/AdminUsersPage'));
const AdminReviewsPage = lazy(() => import('../pages/admin/AdminReviewsPage'));
const AdminReportsPage = lazy(() => import('../pages/admin/AdminReportsPage'));
const AdminCoursesPage = lazy(() => import('../pages/admin/AdminCoursesPage'));
const AdminCategoriesPage = lazy(() => import('../pages/admin/AdminCategoriesPage'));
const AdminCertificatesPage = lazy(() => import('../pages/admin/AdminCertificatesPage'));
const AdminProfilePage = lazy(() => import('../pages/admin/AdminProfilePage'));
const AdminSettingsPage = lazy(() => import('../pages/admin/AdminSettingsPage'));

function RouteLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-brand-600" />
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        {/* Public & Auth Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/:courseId" element={<CourseDetailsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/about" element={<AboutUsPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/verify" element={<VerifyCertificatePage />} />
          <Route path="/verify/:code" element={<VerifyCertificatePage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/signed-out" element={<Navigate to="/" replace />} />

          {/* Guest-Only Auth Pages */}
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ForgotPasswordPage />} />
          </Route>
        </Route>

        {/* Interactive Learning Routes */}
        <Route path="/playground" element={<CodePlaygroundPage />} />
        <Route path="/learn/:courseId/lesson/:lessonId" element={<TutorialWorkspacePage />} />
        <Route path="/exercise/:exerciseId" element={<ExerciseRunner />} />
        <Route path="/quiz/:quizId" element={<QuizRunnerPage />} />

        {/* Student Dashboard & Admin Preview Routes */}
        <Route element={<ProtectedRoute allowedRoles={['student', 'admin']} />}>
          <Route path="/student" element={<DashboardLayout role="student" />}>
            <Route index element={<StudentDashboardPage />} />
            <Route path="courses" element={<StudentCoursesPage />} />
            <Route path="quizzes" element={<StudentQuizzesPage />} />
            <Route path="certificates" element={<StudentCertificatesPage />} />
            <Route path="profile" element={<StudentProfilePage />} />
            <Route path="settings" element={<StudentSettingsPage />} />
          </Route>
        </Route>

        {/* Instructor Dashboard & Course Oversight Routes */}
        <Route element={<ProtectedRoute allowedRoles={['instructor', 'admin']} />}>
          <Route path="/instructor" element={<DashboardLayout role="instructor" />}>
            <Route index element={<InstructorDashboardPage />} />
            <Route path="courses" element={<InstructorCoursesPage />} />
            <Route path="courses/new" element={<InstructorAddCoursePage />} />
            <Route path="students" element={<InstructorStudentsPage />} />
            <Route path="analytics" element={<InstructorAnalyticsPage />} />
            <Route path="content" element={<InstructorContentManagerPage />} />
            <Route path="profile" element={<InstructorProfilePage />} />
            <Route path="settings" element={<InstructorSettingsPage />} />
          </Route>
        </Route>

        {/* Admin Governance Routes */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<DashboardLayout role="admin" />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="reviews" element={<AdminReviewsPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="courses" element={<AdminCoursesPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="certificates" element={<AdminCertificatesPage />} />
            <Route path="profile" element={<AdminProfilePage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}