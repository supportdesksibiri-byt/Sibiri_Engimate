import { lazy, Suspense } from "react";
import { createBrowserRouter, Outlet, RouterProvider } from "react-router-dom";
import { ProtectedRoute, RoleRoute } from "./guards";
import PortalLayout from "./layouts/PortalLayout";

// Route-level code splitting keeps the initial bundle small for 4G students.
const Landing = lazy(() => import("@/pages/Landing"));
const ContactPage = lazy(() => import("@/features/contact/ContactPage"));
const AboutPage = lazy(() => import("@/pages/site/AboutPage"));
const CollegesPage = lazy(() => import("@/pages/site/CollegesPage"));
const PricingPage = lazy(() => import("@/pages/site/PricingPage"));
const PrivacyPage = lazy(() => import("@/pages/site/PrivacyPage"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const LoginPage = lazy(() => import("@/features/auth/LoginPage"));
const RegisterPage = lazy(() => import("@/features/auth/RegisterPage"));
const VerifyOtpPage = lazy(() => import("@/features/auth/VerifyOtpPage"));
const ForgotPasswordPage = lazy(() => import("@/features/auth/ForgotPasswordPage"));
const StudentLayout = lazy(() => import("@/portals/student/StudentLayout"));
const StudentDashboard = lazy(() => import("@/portals/student/StudentDashboard"));
const LabsPage = lazy(() => import("@/features/labs/LabsPage"));
const CareerPage = lazy(() => import("@/features/career/CareerPage"));
const SettingsPage = lazy(() => import("@/features/settings/SettingsPage"));
const AiChatPage = lazy(() => import("@/portals/student/AiChatPage"));
const WritingPage = lazy(() => import("@/features/writing/WritingPage"));
const PlannerPage = lazy(() => import("@/features/planner/PlannerPage"));
const AssignmentsPage = lazy(() => import("@/features/assignments/AssignmentsPage"));
const SyllabusPage = lazy(() => import("@/features/syllabus/SyllabusPage"));
const ExamsPage = lazy(() => import("@/features/exams/ExamsPage"));
const GradesPage = lazy(() => import("@/features/grades/GradesPage"));
const SyllabusAdminPage = lazy(() => import("@/features/admin-syllabus/SyllabusAdminPage"));
const QuestionsAdminPage = lazy(() => import("@/features/admin-questions/QuestionsAdminPage"));
const UsersAdminPage = lazy(() => import("@/features/admin-users/UsersAdminPage"));
const SiteAdminPage = lazy(() => import("@/features/admin-site/SiteAdminPage"));
const FirstYearAdminPage = lazy(() => import("@/features/admin-guide/FirstYearAdminPage"));
const FilesPage = lazy(() => import("@/features/files/FilesPage"));
const GuidePage = lazy(() => import("@/features/guide/GuidePage"));
const MindMapsPage = lazy(() => import("@/features/mindmaps/MindMapsPage"));
const EnglishPage = lazy(() => import("@/features/english/EnglishPage"));
const TeacherDashboard = lazy(() => import("@/portals/teacher/TeacherDashboard"));
const CommunityPage = lazy(() => import("@/features/community/CommunityPage"));
const CommunityAdminPage = lazy(() => import("@/features/admin-community/CommunityAdminPage"));
const ExamModePage = lazy(() => import("@/features/exams/ExamModePage"));
const MockTestPage = lazy(() => import("@/features/exams/MockTestPage"));
const RepeatedPage = lazy(() => import("@/features/exams/RepeatedPage"));
const FormulaPage = lazy(() => import("@/features/study/FormulaPage"));
const BridgePage = lazy(() => import("@/features/study/BridgePage"));
const CoachPage = lazy(() => import("@/features/coach/CoachPage"));
const SearchPage = lazy(() => import("@/features/search/SearchPage"));
const NotificationsPage = lazy(() => import("@/features/notifications/NotificationsPage"));
const BranchGuidePage = lazy(() => import("@/features/career/BranchGuidePage"));
const SkillsPage = lazy(() => import("@/features/career/SkillsPage"));
const ReportPage = lazy(() => import("@/features/writing/ReportPage"));
const SlidesPage = lazy(() => import("@/features/writing/SlidesPage"));
const VoiceNotesPage = lazy(() => import("@/features/files/VoiceNotesPage"));
const SetupPage = lazy(() => import("@/features/setup/SetupPage"));
const LibraryPage = lazy(() => import("@/features/library/LibraryPage"));
const PreviewPage = lazy(() => import("@/features/preview/PreviewPage"));
const CollegeAdminDashboard = lazy(() => import("@/portals/college-admin/CollegeAdminDashboard"));
const AdminLayout = lazy(() => import("@/portals/platform-admin/AdminLayout"));
const PlatformAdminDashboard = lazy(
  () => import("@/portals/platform-admin/PlatformAdminDashboard"),
);

const studentWorkspacePages = (base: string) => [
  { path: base, element: <StudentDashboard /> },
  { path: `${base}/syllabus`, element: <SyllabusPage /> },
  { path: `${base}/exams`, element: <ExamsPage /> },
  { path: `${base}/grades`, element: <GradesPage /> },
  { path: `${base}/guide`, element: <GuidePage /> },
  { path: `${base}/mindmaps`, element: <MindMapsPage /> },
  { path: `${base}/english`, element: <EnglishPage /> },
  { path: `${base}/studio`, element: <WritingPage /> },
  { path: `${base}/planner`, element: <PlannerPage /> },
  { path: `${base}/assignments`, element: <AssignmentsPage /> },
  { path: `${base}/files`, element: <FilesPage /> },
  { path: `${base}/labs`, element: <LabsPage /> },
  { path: `${base}/settings`, element: <SettingsPage /> },
  { path: `${base}/career`, element: <CareerPage /> },
  { path: `${base}/community`, element: <CommunityPage /> },
  { path: `${base}/week`, element: <CoachPage /> },
  { path: `${base}/search`, element: <SearchPage /> },
  { path: `${base}/notifications`, element: <NotificationsPage /> },
  { path: `${base}/setup`, element: <SetupPage /> },
  { path: `${base}/syllabus/formulas`, element: <FormulaPage /> },
  { path: `${base}/syllabus/bridge`, element: <BridgePage /> },
  { path: `${base}/exams/mode`, element: <ExamModePage /> },
  { path: `${base}/exams/mock`, element: <MockTestPage /> },
  { path: `${base}/exams/repeated`, element: <RepeatedPage /> },
  { path: `${base}/files/voice`, element: <VoiceNotesPage /> },
  { path: `${base}/studio/report`, element: <ReportPage /> },
  { path: `${base}/studio/slides`, element: <SlidesPage /> },
  { path: `${base}/career/skills`, element: <SkillsPage /> },
  { path: `${base}/career/branches`, element: <BranchGuidePage /> },
  { path: `${base}/library`, element: <LibraryPage key="standards" kind="standards" /> },
  {
    path: `${base}/library/certifications`,
    element: <LibraryPage key="certifications" kind="certifications" />,
  },
  {
    path: `${base}/library/competitions`,
    element: <LibraryPage key="competitions" kind="competitions" />,
  },
  { path: `${base}/library/ideas`, element: <LibraryPage key="ideas" kind="ideas" /> },
  { path: `${base}/library/books`, element: <LibraryPage key="books" kind="books" /> },
  { path: `${base}/library/software`, element: <LibraryPage key="software" kind="software" /> },
  { path: `${base}/syllabus/material`, element: <PreviewPage key="material" id="material" /> },
  { path: `${base}/labs/manual`, element: <PreviewPage key="manual" id="manual" /> },
  { path: `${base}/labs/code`, element: <PreviewPage key="playground" id="playground" /> },
  { path: `${base}/files/convert`, element: <PreviewPage key="converter" id="converter" /> },
  { path: `${base}/studio/helper`, element: <PreviewPage key="helper" id="helper" /> },
  { path: `${base}/career/news`, element: <PreviewPage key="news" id="news" /> },
  { path: `${base}/community/notes`, element: <PreviewPage key="notes" id="notes" /> },
  { path: `${base}/desktop`, element: <PreviewPage key="desktop" id="desktop" /> },
];

const router = createBrowserRouter([
  {
    element: (
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
    ),
    children: [
      { path: "/", element: <Landing /> },
      { path: "/login", element: <LoginPage /> },
      { path: "/admin/login", element: <LoginPage key="admin" admin /> },
      { path: "/register", element: <RegisterPage /> },
      { path: "/verify", element: <VerifyOtpPage /> },
      { path: "/forgot-password", element: <ForgotPasswordPage /> },
      { path: "/admin/forgot-password", element: <ForgotPasswordPage key="admin" admin /> },
      { path: "/contact", element: <ContactPage /> },
      { path: "/about", element: <AboutPage /> },
      { path: "/colleges", element: <CollegesPage /> },
      { path: "/pricing", element: <PricingPage /> },
      { path: "/privacy", element: <PrivacyPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <RoleRoute roles={["student", "mentor", "platformAdmin"]} />,
            children: [
              // Full-screen tools (own header, no sidebar)
              { path: "/student/ai", element: <AiChatPage /> },
              {
                element: <StudentLayout />,
                children: studentWorkspacePages("/student"),
              },
            ],
          },
          {
            element: <RoleRoute roles={["teacher"]} />,
            children: [
              {
                element: <PortalLayout portal="Teacher" />,
                children: [
                  { path: "/teacher", element: <TeacherDashboard /> },
                  { path: "/teacher/community", element: <CommunityPage /> },
                ],
              },
            ],
          },
          {
            element: <RoleRoute roles={["collegeAdmin"]} />,
            children: [
              {
                element: <PortalLayout portal="College admin" />,
                children: [{ path: "/college", element: <CollegeAdminDashboard /> }],
              },
            ],
          },
          {
            element: <RoleRoute roles={["platformAdmin"]} />,
            children: [
              { path: "/admin/workspace/ai", element: <AiChatPage /> },
              {
                element: <AdminLayout />,
                children: [
                  { path: "/admin", element: <PlatformAdminDashboard /> },
                  { path: "/admin/syllabus", element: <SyllabusAdminPage /> },
                  { path: "/admin/questions", element: <QuestionsAdminPage /> },
                  { path: "/admin/users", element: <UsersAdminPage /> },
                  { path: "/admin/first-year", element: <FirstYearAdminPage /> },
                  { path: "/admin/community", element: <CommunityAdminPage /> },
                  { path: "/admin/site", element: <SiteAdminPage /> },
                  { path: "/admin/packs", element: <PreviewPage key="packs" id="packs" /> },
                  ...studentWorkspacePages("/admin/workspace"),
                ],
              },
            ],
          },
        ],
      },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

export const AppRouter = () => <RouterProvider router={router} />;
