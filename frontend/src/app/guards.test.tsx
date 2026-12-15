import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { ProtectedRoute } from "./guards";

vi.mock("@/features/auth/AuthProvider", () => ({
  useAuth: () => ({ user: null, loading: false }),
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (k: string) => k }) }));

describe("ProtectedRoute", () => {
  it("redirects anonymous users to /login", () => {
    render(
      <MemoryRouter initialEntries={["/student"]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/student" element={<p>secret</p>} />
          </Route>
          <Route path="/login" element={<p>login page</p>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("login page")).toBeInTheDocument();
    expect(screen.queryByText("secret")).not.toBeInTheDocument();
  });

  it("redirects unauthenticated /admin visits to the standard /login page", () => {
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/admin" element={<p>admin secret</p>} />
          </Route>
          <Route path="/login" element={<p>login page</p>} />
          <Route path="/admin/login" element={<p>admin login page</p>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("login page")).toBeInTheDocument();
    expect(screen.queryByText("admin login page")).not.toBeInTheDocument();
  });
});
