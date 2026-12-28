import { Button, Form, Input, Modal, Select, Space } from "antd";
import { useEffect } from "react";
import { useHostsQuery } from "../model/portsvcQueries";
import { useDeleteHost, useSaveHost } from "../model/portsvcMutations";
import type { HostForm, HostItem } from "../model/portsvcTypes";

type HostModalProps = {
  editing: HostItem | null;
  onClose: () => void;
  onSelectHost?: (host: HostItem) => void;
};

const hostStatusOptions = [
  { value: "active", label: "运行中" },
  { value: "stopped", label: "停用" },
];

export function HostModal({ editing, onClose, onSelectHost }: HostModalProps) {
  const [form] = Form.useForm<HostForm>();
  const hostsQuery = useHostsQuery();
  const saveHost = useSaveHost();
  const deleteHost = useDeleteHost();
  const hosts = hostsQuery.data ?? [];

  useEffect(() => {
    if (editing) {
      form.setFieldsValue(editing);
      return;
    }
    form.resetFields();
    form.setFieldsValue({ status: "active" });
  }, [editing, form]);

  return (
    <Modal
      title={editing ? "编辑宿主机" : "新建宿主机"}
      open
      onCancel={onClose}
      onOk={() => form.submit()}
      confirmLoading={saveHost.isPending}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={(values: HostForm) => saveHost.mutate({ editing, host: values }, { onSuccess: () => onClose() })}
      >
        <Form.Item name="name" label="名称" rules={[{ required: true, message: "请填写宿主机名称" }]}>
          <Input placeholder="miniport-host-01" />
        </Form.Item>
        <Form.Item name="ip" label="IP">
          <Input placeholder="10.0.0.12" />
        </Form.Item>
        <Form.Item name="spec" label="规格">
          <Input placeholder="4h4g" />
        </Form.Item>
        <Form.Item name="status" label="状态" rules={[{ required: true }]}>
          <Select options={hostStatusOptions} />
        </Form.Item>
        <Form.Item name="notes" label="备注">
          <Input.TextArea rows={3} />
        </Form.Item>
        {editing ? (
          <Space>
            <Button danger onClick={() => deleteHost.mutate(editing, { onSuccess: () => onClose() })}>
              删除宿主机
            </Button>
            {hosts.length > 1 && onSelectHost ? (
              <Button onClick={() => onSelectHost(nextHost(hosts, editing))}>下一个</Button>
            ) : null}
          </Space>
        ) : null}
      </Form>
    </Modal>
  );
}

function nextHost(hosts: HostItem[], current: HostItem): HostItem {
  const index = hosts.findIndex((item) => item.id === current.id);
  return hosts[(index + 1) % hosts.length];
}
