import { PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Input, Select, Space } from "antd";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { exportPortGroupsURL } from "./api/portsvcApi";
import { ConsolePage } from "./ConsolePage";
import { portGroupSortOptions, statusOptions } from "./model/portsvcConstants";
import { useDeletePortGroup } from "./model/portsvcMutations";
import {
  useMetaQuery,
  usePortGroupsQuery,
  useRefreshPortsvc,
  useServiceGroupsQuery,
} from "./model/portsvcQueries";
import type { PortGroupItem, PortsvcQuery } from "./model/portsvcTypes";
import { PageError, PageLoading } from "./ui/PageState";
import { PortGroupDrawer } from "./ui/PortGroupDrawer";
import { ProjectServicesSection } from "./ui/ProjectServicesSection";
import { ServiceDetailDrawer } from "./ui/ServiceDetailDrawer";

const portSegmentOptions = [1000, 2000, 3000, 4000, 5000] as const;

export function ProjectsPage() {
  const metaQuery = useMetaQuery();
  const serviceGroupsQuery = useServiceGroupsQuery();
  const refresh = useRefreshPortsvc();
  const deleteGroup = useDeletePortGroup();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<NonNullable<PortsvcQuery["status"]>>();
  const [sort, setSort] = useState<NonNullable<PortsvcQuery["sort"]>>("port");
  const [portSegment, setPortSegment] = useState<number>();
  const [selectedGroup, setSelectedGroup] = useState<PortGroupItem | null>(null);
  const [editor, setEditor] = useState<{ group: PortGroupItem | null } | null>(null);

  useEffect(() => {
    const delay = search.trim() ? 300 : 0;
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), delay);
    return () => window.clearTimeout(timer);
  }, [search]);

  const query = useMemo<PortsvcQuery>(
    () => ({ q: debouncedSearch, sort, status }),
    [debouncedSearch, sort, status],
  );
  const portGroupsQuery = usePortGroupsQuery(query);

  const queries = [metaQuery, portGroupsQuery, serviceGroupsQuery];
  const loading = queries.some((item) => item.isPending);
  const error = queries.find((item) => item.isError)?.error;
  const refreshing = queries.some((item) => item.isFetching);

  const groupsData = portGroupsQuery.data;
  const projectGroups = useMemo(() => {
    const groups = groupsData ?? [];
    if (!portSegment) {
      return groups;
    }
    const segmentEnd = portSegment + 999;
    return groups.filter((group) => group.portPrefix >= portSegment && group.portPrefix <= segmentEnd);
  }, [groupsData, portSegment]);

  return (
    <ConsolePage
      title="运行环境"
      description="按 10 端口组查看服务组件、服务 IP 和 DIND/宿主机归属。"
      meta={metaQuery.data}
      refreshing={refreshing}
      onRefresh={() => void refresh()}
      exportHref={exportPortGroupsURL(query)}
      filters={
        <>
          <Input
            prefix={<SearchOutlined />}
            className="page-search"
            placeholder="搜索运行环境、服务 IP、宿主机、仓库"
            value={search}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setSearch(event.target.value)}
          />
          <Select
            allowClear
            placeholder="状态"
            style={{ width: 140 }}
            value={status}
            options={statusOptions}
            onChange={setStatus}
          />
          <Select style={{ width: 150 }} value={sort} options={portGroupSortOptions} onChange={setSort} />
          <Space.Compact>
            {portSegmentOptions.map((segment) => (
              <Button
                key={segment}
                type={portSegment === segment ? "primary" : "default"}
                onClick={() => setPortSegment((current) => (current === segment ? undefined : segment))}
              >
                {segment}
              </Button>
            ))}
          </Space.Compact>
        </>
      }
      actions={
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditor({ group: null })}>
          运行环境
        </Button>
      }
    >
      {loading ? (
        <PageLoading />
      ) : error ? (
        <PageError error={error} />
      ) : (
        <ProjectServicesSection
          groups={projectGroups}
          onDeleteGroup={(group) => deleteGroup.mutate(group)}
          onEditGroup={(group) => setEditor({ group })}
          onSelectGroup={setSelectedGroup}
          serviceGroups={serviceGroupsQuery.data ?? []}
        />
      )}
      <ServiceDetailDrawer
        group={selectedGroup}
        serviceGroups={serviceGroupsQuery.data ?? []}
        onClose={() => setSelectedGroup(null)}
        onDelete={(group) => deleteGroup.mutate(group, { onSuccess: () => setSelectedGroup(null) })}
        onEdit={(group) => {
          setSelectedGroup(null);
          setEditor({ group });
        }}
      />
      {editor ? (
        <PortGroupDrawer editing={editor.group} onClose={() => setEditor(null)} />
      ) : null}
    </ConsolePage>
  );
}
