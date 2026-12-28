import {
  ApiOutlined,
  AppstoreOutlined,
  ClusterOutlined,
  CloudServerOutlined,
  PartitionOutlined,
  ShareAltOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";

export type ConsoleSectionKey =
  | "dependencies"
  | "hosts"
  | "overview"
  | "port-groups"
  | "projects"
  | "service-groups";

export type ConsoleSection = {
  icon: ReactNode;
  key: ConsoleSectionKey;
  label: string;
};

export type ConsoleSectionGroup = {
  key: string;
  label: string;
  sections: readonly ConsoleSection[];
};

export const consoleSectionGroups: readonly ConsoleSectionGroup[] = [
  {
    key: "overview-group",
    label: "总览",
    sections: [{ key: "overview", label: "资源总览", icon: <AppstoreOutlined /> }],
  },
  {
    key: "resource-management",
    label: "资源管理",
    sections: [
      { key: "hosts", label: "宿主机", icon: <CloudServerOutlined /> },
      { key: "port-groups", label: "端口组", icon: <PartitionOutlined /> },
      { key: "projects", label: "运行环境", icon: <ClusterOutlined /> },
      { key: "service-groups", label: "服务组", icon: <ShareAltOutlined /> },
    ],
  },
  {
    key: "dependency-management",
    label: "依赖管理",
    sections: [{ key: "dependencies", label: "依赖资产", icon: <ApiOutlined /> }],
  },
];

export const consoleSectionKeys = new Set<ConsoleSectionKey>(
  consoleSectionGroups.flatMap((group) => group.sections.map((section) => section.key)),
);

export function consoleSectionPath(key: ConsoleSectionKey) {
  return `/console/${key}`;
}

export function activeConsoleSection(pathname: string): ConsoleSectionKey {
  const key = pathname.split("/")[2] as ConsoleSectionKey;
  if (key === ("services" as ConsoleSectionKey)) {
    return "projects";
  }
  return consoleSectionKeys.has(key) ? key : "overview";
}
