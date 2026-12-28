import { PlusOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useMemo, useState } from "react";
import { exportPortGroupsURL } from "./api/portsvcApi";
import { ConsolePage } from "./ConsolePage";
import {
  useDependencyAssetsQuery,
  useGitHubRepositoriesQuery,
  useHostsQuery,
  useMetaQuery,
  usePortGroupsQuery,
  useRefreshPortsvc,
  useServiceGroupsQuery,
} from "./model/portsvcQueries";
import { buildStats } from "./model/portsvcUtils";
import { OverviewSection } from "./ui/OverviewSection";
import { PageError, PageLoading } from "./ui/PageState";
import { PortGroupDrawer } from "./ui/PortGroupDrawer";

export function OverviewPage() {
  const metaQuery = useMetaQuery();
  const hostsQuery = useHostsQuery();
  const portGroupsQuery = usePortGroupsQuery({ sort: "port" });
  const dependencyAssetsQuery = useDependencyAssetsQuery();
  const serviceGroupsQuery = useServiceGroupsQuery();
  const repositoriesQuery = useGitHubRepositoriesQuery();
  const refresh = useRefreshPortsvc();
  const [editorOpen, setEditorOpen] = useState(false);

  const queries = [metaQuery, hostsQuery, portGroupsQuery, dependencyAssetsQuery, serviceGroupsQuery, repositoriesQuery];
  const loading = queries.some((item) => item.isPending);
  const error = queries.find((item) => item.isError)?.error;
  const refreshing = queries.some((item) => item.isFetching);

  const stats = useMemo(
    () =>
      buildStats({
        assets: dependencyAssetsQuery.data ?? [],
        groups: portGroupsQuery.data ?? [],
        hosts: hostsQuery.data ?? [],
        repositories: repositoriesQuery.data ?? [],
        serviceGroups: serviceGroupsQuery.data ?? [],
      }),
    [dependencyAssetsQuery.data, hostsQuery.data, portGroupsQuery.data, repositoriesQuery.data, serviceGroupsQuery.data],
  );

  return (
    <ConsolePage
      title="资源总览"
      description="汇总宿主机、端口组、运行环境、服务组和依赖资产数量。"
      meta={metaQuery.data}
      refreshing={refreshing}
      onRefresh={() => void refresh()}
      exportHref={exportPortGroupsURL({ sort: "port" })}
      actions={
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditorOpen(true)}>
          端口组
        </Button>
      }
    >
      {loading ? <PageLoading /> : error ? <PageError error={error} /> : <OverviewSection onCreateGroup={() => setEditorOpen(true)} stats={stats} />}
      {editorOpen ? <PortGroupDrawer editing={null} onClose={() => setEditorOpen(false)} /> : null}
    </ConsolePage>
  );
}
