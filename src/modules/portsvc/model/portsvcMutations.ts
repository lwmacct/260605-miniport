import { useMutation, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import {
  removeDependencyAsset,
  removeHost,
  removePortGroup,
  removeServiceGroup,
  saveDependencyAsset,
  saveHost,
  savePortGroup,
  saveServiceGroup,
} from "../api/portsvcApi";
import { portsvcKeys } from "./portsvcQueries";
import type {
  DependencyAssetItem,
  HostForm,
  HostItem,
  PortGroupForm,
  PortGroupItem,
  ServiceGroupForm,
  ServiceGroupItem,
} from "./portsvcTypes";

type ActionConfig<TVariables> = {
  failureMessage: string;
  mutationFn: (variables: TVariables) => Promise<unknown>;
  successMessage: string;
};

function usePortsvcAction<TVariables>(config: ActionConfig<TVariables>) {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: config.mutationFn,
    onSuccess: () => {
      message.success(config.successMessage);
      void queryClient.invalidateQueries({ queryKey: portsvcKeys.all });
    },
    onError: (error: unknown) => {
      message.error(error instanceof Error ? error.message : config.failureMessage);
    },
  });
}

export function useSavePortGroup() {
  return usePortsvcAction({
    failureMessage: "保存失败",
    mutationFn: (input: { editing: PortGroupItem | null; group: PortGroupForm }) =>
      savePortGroup(input.group, input.editing),
    successMessage: "端口组已保存",
  });
}

export function useDeletePortGroup() {
  return usePortsvcAction({
    failureMessage: "删除失败",
    mutationFn: (group: PortGroupItem) => removePortGroup(group),
    successMessage: "端口组已删除",
  });
}

export function useSaveHost() {
  return usePortsvcAction({
    failureMessage: "保存失败",
    mutationFn: (input: { editing: HostItem | null; host: HostForm }) => saveHost(input.host, input.editing),
    successMessage: "宿主机已保存",
  });
}

export function useDeleteHost() {
  return usePortsvcAction({
    failureMessage: "删除失败",
    mutationFn: (host: HostItem) => removeHost(host),
    successMessage: "宿主机已删除",
  });
}

export function useSaveDependencyAsset() {
  return usePortsvcAction({
    failureMessage: "保存失败",
    mutationFn: (input: { asset: Partial<DependencyAssetItem>; editing: DependencyAssetItem | null }) =>
      saveDependencyAsset(input.asset, input.editing),
    successMessage: "依赖资产已保存",
  });
}

export function useDeleteDependencyAsset() {
  return usePortsvcAction({
    failureMessage: "删除失败",
    mutationFn: (asset: DependencyAssetItem) => removeDependencyAsset(asset),
    successMessage: "依赖资产已删除",
  });
}

export function useSaveServiceGroup() {
  return usePortsvcAction({
    failureMessage: "保存失败",
    mutationFn: (input: { editing: ServiceGroupItem | null; group: ServiceGroupForm }) =>
      saveServiceGroup(input.group, input.editing),
    successMessage: "服务组已保存",
  });
}

export function useDeleteServiceGroup() {
  return usePortsvcAction({
    failureMessage: "删除失败",
    mutationFn: (group: ServiceGroupItem) => removeServiceGroup(group),
    successMessage: "服务组已删除",
  });
}
