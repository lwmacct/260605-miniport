import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, ConfigProvider } from "antd";
import zhCN from "antd/locale/zh_CN";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HostsPage } from "./HostsPage";
import type { HostItem } from "./model/portsvcTypes";

const api = vi.hoisted(() => ({
  loadHosts: vi.fn(),
  loadMeta: vi.fn(),
  loadPortGroups: vi.fn(),
  saveHost: vi.fn(),
}));

vi.mock("./api/portsvcApi", () => ({
  exportPortGroupsURL: () => "/api/console/port-groups/export.csv",
  loadDependencyAssets: vi.fn(),
  loadGitHubRepositories: vi.fn(),
  loadHosts: api.loadHosts,
  loadMeta: api.loadMeta,
  loadPortGroups: api.loadPortGroups,
  loadServiceGroups: vi.fn(),
  removeDependencyAsset: vi.fn(),
  removeHost: vi.fn(),
  removePortGroup: vi.fn(),
  removeServiceGroup: vi.fn(),
  saveDependencyAsset: vi.fn(),
  saveHost: api.saveHost,
  savePortGroup: vi.fn(),
  saveServiceGroup: vi.fn(),
}));

const host: HostItem = {
  id: "host-1",
  name: "miniport-host-01",
  ip: "10.0.0.12",
  spec: "4h4g",
  status: "active",
  notes: "",
  createdAt: "2026-12-28T00:00:00Z",
  updatedAt: "2026-12-28T00:00:00Z",
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ConfigProvider locale={zhCN}>
        <App>
          <HostsPage />
        </App>
      </ConfigProvider>
    </QueryClientProvider>,
  );
}

describe("HostsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.loadMeta.mockResolvedValue({ name: "Miniport", version: "0.0.0", docsPath: "/api" });
    api.loadPortGroups.mockResolvedValue([]);
    api.loadHosts.mockResolvedValue([host]);
  });

  it("renders hosts from the API", async () => {
    renderPage();

    expect(await screen.findByText("miniport-host-01")).toBeInTheDocument();
    expect(screen.getByText("10.0.0.12")).toBeInTheDocument();
    expect(api.loadHosts).toHaveBeenCalledTimes(1);
  });

  it("opens the create modal and submits a new host", async () => {
    api.saveHost.mockResolvedValue({ items: [] });
    const user = userEvent.setup();
    renderPage();

    await screen.findByText("miniport-host-01");
    await user.click(screen.getByRole("button", { name: /宿主机/ }));
    expect(await screen.findByText("新建宿主机")).toBeInTheDocument();

    await user.type(screen.getByLabelText("名称"), "miniport-host-02");
    await user.click(screen.getByRole("button", { name: "确 定" }));

    await waitFor(() => {
      expect(api.saveHost).toHaveBeenCalledWith(
        expect.objectContaining({ name: "miniport-host-02" }),
        null,
      );
    });
  });
});
