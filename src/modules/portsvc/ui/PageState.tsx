import { Alert, Spin } from "antd";

export function PageLoading() {
  return (
    <div className="loading-state">
      <Spin />
    </div>
  );
}

export function PageError({ error }: { error: Error }) {
  return <Alert showIcon type="error" title="加载数据失败" description={error.message} />;
}
