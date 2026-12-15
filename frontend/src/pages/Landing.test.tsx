import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BRANCH_COUNT, FEATURE_COUNT, MODULES } from "@/content/product";
import { ThemeProvider } from "@/lib/theme";
import Landing from "./Landing";

vi.mock("@/features/auth/AuthProvider", () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

const renderLanding = () =>
  render(
    <ThemeProvider>
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    </ThemeProvider>,
  );

describe("Landing page", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  it("is branded EngiMate and shows only the log-in action in header and hero", () => {
    renderLanding();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/B\.Tech journey/);
    expect(document.body.textContent).not.toMatch(/EngiMeet/);
    expect(document.body.textContent).not.toMatch(/teacher/i);
    expect(screen.queryByRole("link", { name: /get started free/i })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /log in/i })[0]).toHaveAttribute("href", "/login");
  });

  it("ticks weekly-coach actions", () => {
    renderLanding();
    expect(screen.getByText("2 / 5 done")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Submit BEE lab record/ }));
    expect(screen.getByText("3 / 5 done")).toBeInTheDocument();
  });

  it("toggles and persists dark mode", () => {
    renderLanding();
    fireEvent.click(screen.getByRole("switch", { name: /dark mode/i }));
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("em_theme")).toBe("dark");
    fireEvent.click(screen.getByRole("switch", { name: /dark mode/i }));
    expect(document.documentElement).not.toHaveClass("dark");
  });

  it("matches the published product totals", () => {
    expect(FEATURE_COUNT).toBe(79);
    expect(MODULES).toHaveLength(12);
    expect(BRANCH_COUNT).toBe(30);
  });

  it("switches branch family and module", () => {
    renderLanding();
    fireEvent.click(screen.getByRole("button", { name: "Civil & Earth" }));
    expect(screen.getByText("Mining")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Labs & practicals/ }));
    expect(screen.getByText("Lab record helper")).toBeInTheDocument();
  });

  it("opens and closes the mobile menu", () => {
    renderLanding();
    const menu = screen.getByRole("button", { name: "Menu" });
    fireEvent.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "false");
  });

  it("orbits every module and shows all of its features", () => {
    renderLanding();
    const orbit = screen.getByRole("group", {
      name: `EngiMate: ${MODULES.length} modules, ${FEATURE_COUNT} features`,
    });
    const seen = new Set<string>();
    for (const m of MODULES) {
      fireEvent.click(within(orbit).getByRole("button", { name: m.short }));
      const items = within(orbit).getAllByRole("listitem");
      expect(items).toHaveLength(m.features.length);
      items.forEach((li) => seen.add(li.textContent!));
    }
    expect(seen.size).toBe(FEATURE_COUNT);
  });

  it("runs the interactive free demo, Zoho-style billing toggle, and injects SEO JSON-LD", () => {
    document.head.innerHTML = `<meta name="description" content="" />`;
    renderLanding();

    // Interactive free demo tabs
    expect(screen.getByText("Free interactive preview · No card required")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "75% Attendance" }));
    expect(screen.getByText(/Current attendance/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Exam PYQs" }));
    expect(screen.getByText("Programming for Problem Solving")).toBeInTheDocument();

    // Zoho-style subscription billing toggle & comparison matrix
    fireEvent.click(screen.getByRole("button", { name: "Monthly" }));
    expect(screen.getByText("₹149")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Annual/i }));
    expect(screen.getByText("₹119")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Compare all plan features/i }));
    expect(screen.getByRole("table")).toBeInTheDocument();

    // SEO metadata & JSON-LD structured data
    const jsonLd = document.getElementById("engimate-jsonld");
    expect(jsonLd?.textContent).toContain("SoftwareApplication");
    expect(jsonLd?.textContent).toContain("FAQPage");
    expect(
      document.head.querySelector('meta[name="keywords"]')?.getAttribute("content"),
    ).toContain("EngiMate");
  });
});
