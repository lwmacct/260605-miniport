import { Navigate, type RouteObject } from "react-router-dom";
import { DependenciesPage } from "./DependenciesPage";
import { HostsPage } from "./HostsPage";
import { OverviewPage } from "./OverviewPage";
import { PortGroupsPage } from "./PortGroupsPage";
import { ProjectsPage } from "./ProjectsPage";
import { ServiceGroupsPage } from "./ServiceGroupsPage";

export const portsvcConsoleRoutes: RouteObject[] = [
  { index: true, element: <Navigate to="overview" replace /> },
  { path: "overview", element: <OverviewPage /> },
  { path: "hosts", element: <HostsPage /> },
  { path: "port-groups", element: <PortGroupsPage /> },
  { path: "projects", element: <ProjectsPage /> },
  { path: "service-groups", element: <ServiceGroupsPage /> },
  { path: "dependencies", element: <DependenciesPage /> },
  { path: "services", element: <Navigate to="../projects" replace /> },
];
