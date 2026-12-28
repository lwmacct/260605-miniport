import { PlusOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useState } from "react";
import { exportPortGroupsURL } from "./api/portsvcApi";
import { ConsolePage } from "./ConsolePage";
import { useHostsQuery, useMetaQuery, usePortGroupsQuery, useRefreshPortsvc } from "./model/portsvcQueries";
import type { HostItem } from "./model/portsvcTypes";
import { HostsSection } from "./ui/HostsSection";
import { HostModal } from "./ui/HostModal";
import { PageError, PageLoading } from "./ui/PageState";

export function HostsPage() {
  const metaQuery = useMetaQuery();
  const hostsQuery = useHostsQuery();
  const portGroupsQuery = usePortGroupsQuery({ sort: "port" });
  const refresh = useRefreshPortsvc();
  const [editor, setEditor] = useState<{ host: HostItem | null } | null>(null);

  const queries = [metaQuery, hostsQuery, portGroupsQuery];
  const loading = queries.some((item) => item.isPending);
  const error = queries.find((item) => item.isError)?.error;
  const refreshing = queries.some((item) => item.isFetching);

  return (
    <ConsolePage
      title="宿主机"
      description="管理承载 DIND 容器或直跑服务的宿主机。"
      meta={metaQuery.data}
      refreshing={refreshing}
      onRefresh={() => void refresh()}
      exportHref={exportPortGroupsURL({ sort: "port" })}
      actions={
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditor({ host: null })}>
          宿主机
        </Button>
      }
    >
      {loading ? (
        <PageLoading />
      ) : error ? (
        <PageError error={error} />
      ) : (
        <HostsSection
          groups={portGroupsQuery.data ?? []}
          hosts={hostsQuery.data ?? []}
          onEditHost={(host) => setEditor({ host })}
        />
      )}
      {editor ? (
        <HostModal
          editing={editor.host}
          onClose={() => setEditor(null)}
          onSelectHost={(host) => setEditor({ host })}
        />
      ) : null}
    </ConsolePage>
  );
}
