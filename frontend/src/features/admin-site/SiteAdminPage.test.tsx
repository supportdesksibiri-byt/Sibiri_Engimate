import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SITE_CONFIG } from "@/features/site-cms/defaults";
import { siteCmsApi } from "@/features/site-cms/api";
import SiteAdminPage from "./SiteAdminPage";

vi.mock("@/features/site-cms/api", () => ({
  siteCmsApi: {
    getAdmin: vi.fn(),
    update: vi.fn(),
    reset: vi.fn(),
  },
}));

function renderSiteAdmin() {
  return render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <SiteAdminPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

describe("SiteAdminPage", () => {
  const api = vi.mocked(siteCmsApi);

  beforeEach(() => {
    vi.clearAllMocks();
    api.getAdmin.mockResolvedValue(DEFAULT_SITE_CONFIG);
  });

  it("edits SEO metadata and publishes updated landing configuration", async () => {
    api.update.mockImplementation(async (cfg) => cfg);
    renderSiteAdmin();

    await screen.findByLabelText("Eyebrow badge");
    fireEvent.click(screen.getByRole("tab", { name: "SEO & Metadata" }));
    fireEvent.change(screen.getByLabelText("SEO page title"), {
      target: { value: "EngiMate - Best B.Tech Platform" },
    });
    expect(screen.getByText("EngiMate - Best B.Tech Platform")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Publish changes" }));

    await waitFor(() => expect(api.update).toHaveBeenCalled());
    expect(api.update.mock.calls[0]![0].seo.title).toBe("EngiMate - Best B.Tech Platform");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Landing page and SEO changes published.",
    );
  });

  it("switches to Subscriptions & Demo tab and edits plan pricing", async () => {
    renderSiteAdmin();
    await screen.findByLabelText("Eyebrow badge");
    fireEvent.click(screen.getByRole("tab", { name: "Subscriptions & Demo" }));
    expect(screen.getByLabelText("Demo title")).toHaveValue(DEFAULT_SITE_CONFIG.demo.title);
    expect(screen.getByText("Plan 2: Student Pro")).toBeInTheDocument();
  });
});
