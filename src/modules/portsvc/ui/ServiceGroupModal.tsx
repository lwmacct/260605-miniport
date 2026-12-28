import { PlusOutlined } from "@ant-design/icons";
import { Button, Form, Input, Modal, Select, Space } from "antd";
import type { FormListFieldData, FormListOperation } from "antd/es/form";
import { useEffect } from "react";
import { serviceGroupKindOptions, serviceGroupStatusOptions } from "../model/portsvcConstants";
import { useDeleteServiceGroup, useSaveServiceGroup } from "../model/portsvcMutations";
import { usePortGroupsQuery } from "../model/portsvcQueries";
import type { ServiceGroupForm, ServiceGroupItem } from "../model/portsvcTypes";

type ServiceGroupModalProps = {
  editing: ServiceGroupItem | null;
  onClose: () => void;
};

export function ServiceGroupModal({ editing, onClose }: ServiceGroupModalProps) {
  const [form] = Form.useForm<ServiceGroupForm>();
  const portGroupsQuery = usePortGroupsQuery({ sort: "port" });
  const saveServiceGroup = useSaveServiceGroup();
  const deleteServiceGroup = useDeleteServiceGroup();
  const groups = portGroupsQuery.data ?? [];

  useEffect(() => {
    if (editing) {
      form.setFieldsValue({ ...editing, portGroups: editing.portGroups });
      return;
    }
    form.resetFields();
    form.setFieldsValue({ kind: "service", portGroups: [], status: "active" });
  }, [editing, form]);

  return (
    <Modal
      title={editing ? "编辑服务组" : "新建服务组"}
      open
      onCancel={onClose}
      onOk={() => form.submit()}
      confirmLoading={saveServiceGroup.isPending}
      width={860}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={(values: ServiceGroupForm) =>
          saveServiceGroup.mutate({ editing, group: values }, { onSuccess: () => onClose() })
        }
      >
        <Form.Item name="name" label="名称" rules={[{ required: true, message: "请填写服务组名称" }]}>
          <Input placeholder="etcd 集群 / kafka 集群" />
        </Form.Item>
        <Space.Compact block>
          <Form.Item name="kind" label="类型" rules={[{ required: true }]} style={{ width: "50%" }}>
            <Select options={serviceGroupKindOptions} />
          </Form.Item>
          <Form.Item name="status" label="状态" rules={[{ required: true }]} style={{ width: "50%" }}>
            <Select options={serviceGroupStatusOptions} />
          </Form.Item>
        </Space.Compact>
        <Form.Item name="description" label="说明">
          <Input.TextArea rows={2} />
        </Form.Item>
        <Form.List name="portGroups">
          {(fields: FormListFieldData[], { add, remove }: FormListOperation) => (
            <Space orientation="vertical" className="content-stack">
              <Button icon={<PlusOutlined />} onClick={() => add({ role: "" })}>
                添加运行环境
              </Button>
              {fields.map((field: FormListFieldData) => (
                <Space.Compact key={field.key} block>
                  <Form.Item name={[field.name, "portGroupId"]} rules={[{ required: true }]} style={{ width: "48%" }}>
                    <Select
                      showSearch
                      placeholder="选择运行环境"
                      optionFilterProp="label"
                      options={groups.map((group) => ({
                        value: group.id,
                        label: `${group.portPrefix} · ${group.environmentName || group.serviceIp || group.runtimeMode}`,
                      }))}
                    />
                  </Form.Item>
                  <Form.Item name={[field.name, "role"]} style={{ width: "22%" }}>
                    <Input placeholder="角色" />
                  </Form.Item>
                  <Form.Item name={[field.name, "notes"]} style={{ width: "22%" }}>
                    <Input placeholder="备注" />
                  </Form.Item>
                  <Button danger onClick={() => remove(field.name)}>
                    删除
                  </Button>
                </Space.Compact>
              ))}
            </Space>
          )}
        </Form.List>
        <Form.Item name="notes" label="备注" style={{ marginTop: 16 }}>
          <Input.TextArea rows={3} />
        </Form.Item>
        {editing ? (
          <Button danger onClick={() => deleteServiceGroup.mutate(editing, { onSuccess: () => onClose() })}>
            删除服务组
          </Button>
        ) : null}
      </Form>
    </Modal>
  );
}
