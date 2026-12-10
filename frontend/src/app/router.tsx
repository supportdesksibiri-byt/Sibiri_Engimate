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
const StudentLayout = lazy(() => import("@/portals/student/StudentLayout"));
const StudentDashboard = lazy(() => import("@/portals/student/StudentDashboard"));
const AiChatPage = lazy(() => import("@/portals/student/AiChatPage"));
const WritingStudioPage = lazy(() => import("@/portals/student/WritingStudioPage"));
const ComingSoon = lazy(() => import("@/portals/student/ComingSoon"));
const CollegeAdminDashboard = lazy(() => import("@/portals/college-admin/CollegeAdminDashboard"));
const PlatformAdminDashboard = lazy(
  () => import("@/portals/platform-admin/PlatformAdminDashboard"),
);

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
      { path: "/contact", element: <ContactPage /> },
      { path: "/about", element: <AboutPage /> },
      { path: "/colleges", element: <CollegesPage /> },
      { path: "/pricing", element: <PricingPage /> },
      { path: "/privacy", element: <PrivacyPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <RoleRoute roles={["student", "mentor"]} />,
            children: [
              // Full-screen tools (own header, no sidebar)
              { path: "/student/ai", element: <AiChatPage /> },
              { path: "/student/studio", element: <WritingStudioPage /> },
              {
                element: <StudentLayout />,
                children: [
                  { path: "/student", element: <StudentDashboard /> },
                  ...[
                    "syllabus",
                    "exams",
                    "labs",
                    "planner",
                    "community",
                    "career",
                    "settings",
                  ].map((p) => ({ path: `/student/${p}`, element: <ComingSoon /> })),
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
              {
                element: <PortalLayout portal="Platform admin" />,
                children: [{ path: "/admin", element: <PlatformAdminDashboard /> }],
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
