import { describe, expect, it } from "vitest";
import type { DependencyAssetItem, PortGroupItem, ServiceGroupItem } from "./portsvcTypes";
import { buildStats, portGroupLabel, splitTags } from "./portsvcUtils";

function group(overrides: Partial<PortGroupItem> = {}): PortGroupItem {
  return {
    id: "group-1",
    portPrefix: 1200,
    status: "available",
    slots: [],
    assetLinks: [],
    repositoryLinks: [],
    ...overrides,
  } as PortGroupItem;
}

describe("buildStats", () => {
  it("counts groups, hosts, assets and relations", () => {
    const stats = buildStats({
      assets: [{ id: "asset-1" } as DependencyAssetItem, { id: "asset-2" } as DependencyAssetItem],
      groups: [
        group({ status: "running", slots: [{}, {}] as PortGroupItem["slots"], assetLinks: [{}] as never }),
        group({ id: "group-2", status: "available", repositoryLinks: [{}] as never }),
      ],
      hosts: [{ id: "host-1" }],
      repositories: [],
      serviceGroups: [{ id: "sg-1" } as ServiceGroupItem],
    });

    expect(stats).toMatchObject({
      groups: 2,
      hosts: 1,
      runningGroups: 1,
      freeGroups: 1,
      slots: 2,
      dependencyAssets: 2,
      assetLinks: 1,
      repositoryLinks: 1,
      serviceGroups: 1,
    });
  });

  it("treats hosts and service groups as optional", () => {
    const stats = buildStats({ assets: [], groups: [], repositories: [] });

    expect(stats.hosts).toBe(0);
    expect(stats.serviceGroups).toBe(0);
  });
});

describe("portGroupLabel", () => {
  it("renders the port prefix", () => {
    expect(portGroupLabel({ portPrefix: 3100 })).toBe("3100");
  });

  it("renders a dash without a group", () => {
    expect(portGroupLabel(null)).toBe("-");
  });
});

describe("splitTags", () => {
  it("splits, trims and drops empty entries", () => {
    expect(splitTags("api, internal,,")).toEqual(["api", "internal"]);
  });
});
