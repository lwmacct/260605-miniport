import { DownloadOutlined, ReloadOutlined } from "@ant-design/icons";
import { Button, Flex, Space, Typography } from "antd";
import type { ReactNode } from "react";
import type { Meta } from "./model/portsvcTypes";

type ConsolePageProps = {
  actions?: ReactNode;
  children: ReactNode;
  description: string;
  exportHref: string;
  filters?: ReactNode;
  meta?: Meta;
  onRefresh: () => void;
  refreshing?: boolean;
  title: string;
};

export function ConsolePage({
  actions,
  children,
  description,
  exportHref,
  filters,
  meta,
  onRefresh,
  refreshing = false,
  title,
}: ConsolePageProps) {
  return (
    <>
      <section className="app-page-head">
        <Flex align="flex-start" justify="space-between" gap={24} wrap="wrap">
          <div>
            <Typography.Title level={2} className="page-title">
              {title}
            </Typography.Title>
            <Typography.Text type="secondary">{description}</Typography.Text>
            {meta?.version ? (
              <Typography.Paragraph type="secondary" style={{ marginBottom: 0, marginTop: 8 }}>
                {meta.name} · {meta.version}
              </Typography.Paragraph>
            ) : null}
          </div>
          <Space wrap>
            {filters}
            <Button icon={<ReloadOutlined />} onClick={onRefresh} loading={refreshing}>
              刷新
            </Button>
            <Button icon={<DownloadOutlined />} href={exportHref} target="_blank">
              导出 CSV
            </Button>
            {actions}
          </Space>
        </Flex>
      </section>
      <section className="app-content">{children}</section>
    </>
  );
}
