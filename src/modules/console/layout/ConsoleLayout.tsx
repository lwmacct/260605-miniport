import { WorkbenchSectionLayout } from "@lwmacct/260627-antd-workbench";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  activeConsoleSection,
  consoleSectionGroups,
  consoleSectionPath,
  type ConsoleSectionKey,
} from "../sections";

export function ConsoleLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <WorkbenchSectionLayout
      selectedKey={activeConsoleSection(location.pathname)}
      nav={consoleSectionGroups.map((group) => ({
        type: "group" as const,
        key: group.key,
        label: group.label,
        children: [...group.sections],
      }))}
      onSelect={(key) => navigate(consoleSectionPath(key as ConsoleSectionKey))}
    >
      <Outlet />
    </WorkbenchSectionLayout>
  );
}
