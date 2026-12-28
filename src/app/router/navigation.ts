import { consoleSectionPath } from "@/modules/console/sections";

export const appPaths = {
  console: consoleSectionPath("overview"),
  consoleDependencies: consoleSectionPath("dependencies"),
  consoleHosts: consoleSectionPath("hosts"),
  consoleOverview: consoleSectionPath("overview"),
  consolePortGroups: consoleSectionPath("port-groups"),
  consoleProjects: consoleSectionPath("projects"),
  consoleServiceGroups: consoleSectionPath("service-groups"),
  settings: "/settings/appearance",
  settingsGitHub: "/settings/github",
} as const;

export type TopNavKey = "console" | "settings";

export function topNavFromPathname(pathname: string): TopNavKey {
  if (pathname.startsWith("/settings")) {
    return "settings";
  }
  return "console";
}
