import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import {
  loadDependencyAssets,
  loadGitHubRepositories,
  loadHosts,
  loadMeta,
  loadPortGroups,
  loadServiceGroups,
} from "../api/portsvcApi";
import type { PortsvcQuery } from "./portsvcTypes";

export const portsvcKeys = {
  all: ["portsvc"] as const,
  hosts: ["portsvc", "hosts"] as const,
  dependencyAssets: ["portsvc", "dependencyAssets"] as const,
  repositories: ["portsvc", "repositories"] as const,
  meta: ["portsvc", "meta"] as const,
  portGroups: (query: PortsvcQuery) => ["portsvc", "portGroups", query] as const,
  serviceGroups: ["portsvc", "serviceGroups"] as const,
};

export function useMetaQuery() {
  return useQuery({ queryKey: portsvcKeys.meta, queryFn: loadMeta });
}

export function useHostsQuery() {
  return useQuery({ queryKey: portsvcKeys.hosts, queryFn: loadHosts });
}

export function useDependencyAssetsQuery() {
  return useQuery({ queryKey: portsvcKeys.dependencyAssets, queryFn: loadDependencyAssets });
}

export function useGitHubRepositoriesQuery() {
  return useQuery({ queryKey: portsvcKeys.repositories, queryFn: loadGitHubRepositories });
}

export function useServiceGroupsQuery() {
  return useQuery({ queryKey: portsvcKeys.serviceGroups, queryFn: loadServiceGroups });
}

export function usePortGroupsQuery(query: PortsvcQuery) {
  return useQuery({
    queryKey: portsvcKeys.portGroups(query),
    queryFn: () => loadPortGroups(query),
    placeholderData: keepPreviousData,
  });
}

export function useRefreshPortsvc() {
  const queryClient = useQueryClient();
  return useCallback(() => queryClient.invalidateQueries({ queryKey: portsvcKeys.all }), [queryClient]);
}
