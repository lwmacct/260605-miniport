import { PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Input, Select } from "antd";
import { useMemo, useState, type ChangeEvent } from "react";
import { exportPortGroupsURL } from "./api/portsvcApi";
import { ConsolePage } from "./ConsolePage";
import { serviceGroupStatusOptions } from "./model/portsvcConstants";
import { useDeleteServiceGroup } from "./model/portsvcMutations";
import {
  useMetaQuery,
  usePortGroupsQuery,
  useRefreshPortsvc,
  useServiceGroupsQuery,
} from "./model/portsvcQueries";
import type { ServiceGroupItem } from "./model/portsvcTypes";
import { PageError, PageLoading } from "./ui/PageState";
import { ServiceGroupDetailDrawer } from "./ui/ServiceGroupDetailDrawer";
import { ServiceGroupModal } from "./ui/ServiceGroupModal";
import { ServiceGroupsSection } from "./ui/ServiceGroupsSection";

export function ServiceGroupsPage() {
  const metaQuery = useMetaQuery();
  const serviceGroupsQuery = useServiceGroupsQuery();
  const portGroupsQuery = usePortGroupsQuery({ sort: "port" });
  const refresh = useRefreshPortsvc();
  const deleteServiceGroup = useDeleteServiceGroup();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<NonNullable<ServiceGroupItem["status"]>>();
  const [selectedGroup, setSelectedGroup] = useState<ServiceGroupItem | null>(null);
  const [editor, setEditor] = useState<{ group: ServiceGroupItem | null } | null>(null);

  const queries = [metaQuery, serviceGroupsQuery, portGroupsQuery];
  const loading = queries.some((item) => item.isPending);
  const error = queries.find((item) => item.isError)?.error;
  const refreshing = queries.some((item) => item.isFetching);

  const filteredGroups = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return (serviceGroupsQuery.data ?? []).filter((group) => {
      if (status && group.status !== status) {
        return false;
      }
      if (!keyword) {
        return true;
      }
      return [group.name, group.kind, group.description, group.notes].some((value) =>
        value.toLowerCase().includes(keyword),
      );
    });
  }, [search, serviceGroupsQuery.data, status]);

  return (
    <ConsolePage
      title="服务组"
      description="把多个运行环境编成服务组、集群或服务栈。"
      meta={metaQuery.data}
      refreshing={refreshing}
      onRefresh={() => void refresh()}
      exportHref={exportPortGroupsURL({ sort: "port" })}
      filters={
        <>
          <Input
            prefix={<SearchOutlined />}
            className="page-search"
            placeholder="搜索服务组"
            value={search}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setSearch(event.target.value)}
          />
          <Select
            allowClear
            placeholder="状态"
            style={{ width: 140 }}
            value={status}
            options={serviceGroupStatusOptions}
            onChange={setStatus}
          />
        </>
      }
      actions={
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditor({ group: null })}>
          服务组
        </Button>
      }
    >
      {loading ? (
        <PageLoading />
      ) : error ? (
        <PageError error={error} />
      ) : (
        <ServiceGroupsSection
          onEditServiceGroup={(group) => setEditor({ group })}
          onSelectServiceGroup={setSelectedGroup}
          serviceGroups={filteredGroups}
        />
      )}
      <ServiceGroupDetailDrawer
        groups={portGroupsQuery.data ?? []}
        serviceGroup={selectedGroup}
        onClose={() => setSelectedGroup(null)}
        onDelete={(group) => deleteServiceGroup.mutate(group, { onSuccess: () => setSelectedGroup(null) })}
        onEdit={(group) => {
          setSelectedGroup(null);
          setEditor({ group });
        }}
      />
      {editor ? (
        <ServiceGroupModal editing={editor.group} onClose={() => setEditor(null)} />
      ) : null}
    </ConsolePage>
  );
}
