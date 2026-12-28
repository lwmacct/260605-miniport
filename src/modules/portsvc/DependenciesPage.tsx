import { PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Input } from "antd";
import { useMemo, useState, type ChangeEvent } from "react";
import { exportPortGroupsURL } from "./api/portsvcApi";
import { ConsolePage } from "./ConsolePage";
import {
  useDependencyAssetsQuery,
  useGitHubRepositoriesQuery,
  useMetaQuery,
  usePortGroupsQuery,
  useRefreshPortsvc,
} from "./model/portsvcQueries";
import { buildStats } from "./model/portsvcUtils";
import type { DependencyAssetItem } from "./model/portsvcTypes";
import { PageError, PageLoading } from "./ui/PageState";
import { DependenciesSection } from "./ui/DependenciesSection";
import { DependencyAssetModal } from "./ui/DependencyAssetModal";

export function DependenciesPage() {
  const metaQuery = useMetaQuery();
  const dependencyAssetsQuery = useDependencyAssetsQuery();
  const portGroupsQuery = usePortGroupsQuery({ sort: "port" });
  const repositoriesQuery = useGitHubRepositoriesQuery();
  const refresh = useRefreshPortsvc();
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<{ asset: DependencyAssetItem | null } | null>(null);

  const queries = [metaQuery, dependencyAssetsQuery, portGroupsQuery, repositoriesQuery];
  const loading = queries.some((item) => item.isPending);
  const error = queries.find((item) => item.isError)?.error;
  const refreshing = queries.some((item) => item.isFetching);

  const keyword = search.trim().toLowerCase();
  const assetsData = dependencyAssetsQuery.data;
  const groupsData = portGroupsQuery.data;
  const repositoriesData = repositoriesQuery.data;
  const filtered = useMemo(
    () => ({
      assets: filterBy(assetsData ?? [], keyword, (item) => [item.name, item.fullName, item.url, item.assetKind, item.assetType]),
      groups: filterBy(groupsData ?? [], keyword, (item) => [item.environmentName, item.runtimeName, item.serviceIp]),
      repositories: filterBy(repositoriesData ?? [], keyword, (item) => [item.fullName]),
    }),
    [assetsData, groupsData, keyword, repositoriesData],
  );

  const stats = buildStats({
    assets: assetsData ?? [],
    groups: groupsData ?? [],
    repositories: repositoriesData ?? [],
  });

  return (
    <ConsolePage
      title="依赖资产"
      description="维护项目依赖的仓库、组件、闭源服务与文档。"
      meta={metaQuery.data}
      refreshing={refreshing}
      onRefresh={() => void refresh()}
      exportHref={exportPortGroupsURL({ sort: "port" })}
      filters={
        <Input
          prefix={<SearchOutlined />}
          className="page-search"
          placeholder="搜索资产、仓库、运行环境"
          value={search}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setSearch(event.target.value)}
        />
      }
      actions={
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditor({ asset: null })}>
          依赖资产
        </Button>
      }
    >
      {loading ? (
        <PageLoading />
      ) : error ? (
        <PageError error={error} />
      ) : (
        <DependenciesSection
          dependencyAssets={filtered.assets}
          groups={filtered.groups}
          repositories={filtered.repositories}
          onEditAsset={(asset) => setEditor({ asset })}
          stats={stats}
        />
      )}
      {editor ? <DependencyAssetModal editing={editor.asset} onClose={() => setEditor(null)} /> : null}
    </ConsolePage>
  );
}

function filterBy<T>(items: T[], keyword: string, fields: (item: T) => (string | undefined)[]) {
  if (!keyword) {
    return items;
  }
  return items.filter((item) =>
    fields(item).some((value) => value?.toLowerCase().includes(keyword)),
  );
}
