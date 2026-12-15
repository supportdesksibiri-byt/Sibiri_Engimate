import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { ThemeProvider } from "@/lib/theme";
import { STUDENT_NAV } from "@/portals/student/nav";
import AdminLayout from "./AdminLayout";
import PlatformAdminDashboard from "./PlatformAdminDashboard";
import { adminOverviewApi } from "./api";

const logout = vi.fn();

vi.mock("@/features/auth/AuthProvider", () => ({
  useAuth: () => ({
    user: {
      id: "a1",
      name: "EngiMate Admin",
      email: "admin@engimate.local",
      role: "platformAdmin",
      isVerified: true,
      language: "en",
      onboardingDone: true,
    },
    loading: false,
    logout,
  }),
}));

vi.mock("./api", () => ({
  adminOverviewApi: {
    get: vi.fn(),
  },
}));

const sampleOverview = {
  users: {
    total: 42,
    students: 35,
    teachers: 5,
    mentors: 2,
    pendingApprovals: 3,
    blocked: 1,
  },
  content: {
    universities: 2,
    regulations: 4,
    subjects: 18,
    questions: 120,
    guides: 6,
    publishedGuides: 5,
    glossary: 24,
    checklist: 10,
  },
  community: {
    questions: 14,
    reportedQuestions: 1,
    reportedAnswers: 1,
    totalReports: 2,
  },
  recentActivity: [
    {
      _id: "log1",
      action: "user.approve",
      targetType: "user",
      targetId: "u1",
      at: "2026-12-10T10:00:00Z",
      actorName: "EngiMate Admin",
    },
  ],
};

function renderAdmin(path = "/admin") {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ThemeProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<PlatformAdminDashboard />} />
              <Route path="/admin/users" element={<p>users page</p>} />
              <Route path="/admin/workspace/syllabus" element={<p>workspace syllabus</p>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe("Admin side panel & dashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(adminOverviewApi.get).mockResolvedValue(sampleOverview);
  });

  it("renders the side panel navigation, live queue badges, overview metrics, and every student feature", async () => {
    renderAdmin();

    const nav = screen.getByRole("navigation", { name: "Admin navigation" });
    expect(nav).toHaveTextContent("Dashboard");
    expect(nav).toHaveTextContent("Syllabus");
    expect(nav).toHaveTextContent("Question papers");
    expect(nav).toHaveTextContent("First-year guide");
    expect(nav).toHaveTextContent("Users & approvals");
    expect(nav).toHaveTextContent("Community reports");
    expect(nav).toHaveTextContent("Landing & SEO");

    for (const item of STUDENT_NAV) {
      const label = item.to === "/student" ? "Student home" : item.label;
      expect(nav).toHaveTextContent(label);
    }

    expect(await screen.findByText("42")).toBeInTheDocument();
    expect(screen.getByText("Approved faculty account")).toBeInTheDocument();
    expect(screen.getByText("3 approvals · 2 reports awaiting review.")).toBeInTheDocument();
  });

  it("renders student sub-tabs inside AdminLayout for multi-tab student sections", async () => {
    renderAdmin("/admin/workspace/syllabus");

    expect(await screen.findByText("workspace syllabus")).toBeInTheDocument();
    const sectionNav = screen.getByRole("navigation", { name: "Section pages" });
    expect(sectionNav).toHaveTextContent("Study material");
    expect(sectionNav).toHaveTextContent("Formula sheets");
    expect(sectionNav).toHaveTextContent("Bridge course");
  });

  it("opens and closes the mobile side panel drawer", async () => {
    renderAdmin();
    await screen.findByText("42");

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(screen.getAllByRole("navigation", { name: "Admin navigation" })).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(screen.getAllByRole("navigation", { name: "Admin navigation" })).toHaveLength(1);
  });
});
