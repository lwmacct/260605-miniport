import { PlusOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useState } from "react";
import { exportPortGroupsURL } from "./api/portsvcApi";
import { ConsolePage } from "./ConsolePage";
import { useMetaQuery, usePortGroupsQuery, useRefreshPortsvc } from "./model/portsvcQueries";
import { PageError, PageLoading } from "./ui/PageState";
import { PortGroupDrawer } from "./ui/PortGroupDrawer";
import { PortGroupsUsageSection } from "./ui/PortGroupsUsageSection";

export function PortGroupsPage() {
  const metaQuery = useMetaQuery();
  const portGroupsQuery = usePortGroupsQuery({ sort: "port" });
  const refresh = useRefreshPortsvc();
  const [editorOpen, setEditorOpen] = useState(false);

  const queries = [metaQuery, portGroupsQuery];
  const loading = queries.some((item) => item.isPending);
  const error = queries.find((item) => item.isError)?.error;
  const refreshing = queries.some((item) => item.isFetching);

  return (
    <ConsolePage
      title="端口组"
      description="按 10 个端口为一组统计 1000-5999 的端口组占用。"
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
      {loading ? (
        <PageLoading />
      ) : error ? (
        <PageError error={error} />
      ) : (
        <PortGroupsUsageSection groups={portGroupsQuery.data ?? []} onCreateGroup={() => setEditorOpen(true)} />
      )}
      {editorOpen ? <PortGroupDrawer editing={null} onClose={() => setEditorOpen(false)} /> : null}
    </ConsolePage>
  );
}
