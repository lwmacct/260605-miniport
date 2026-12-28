import { Button, Form, Input, Modal, Select, Space } from "antd";
import { useEffect } from "react";
import {
  assetKindOptions,
  assetProviderOptions,
  assetTypeOptions,
  controllabilityOptions,
  visibilityOptions,
} from "../model/portsvcConstants";
import { useDeleteDependencyAsset, useSaveDependencyAsset } from "../model/portsvcMutations";
import type { DependencyAssetItem } from "../model/portsvcTypes";

type DependencyAssetModalProps = {
  editing: DependencyAssetItem | null;
  onClose: () => void;
};

export function DependencyAssetModal({ editing, onClose }: DependencyAssetModalProps) {
  const [form] = Form.useForm<Partial<DependencyAssetItem>>();
  const saveAsset = useSaveDependencyAsset();
  const deleteAsset = useDeleteDependencyAsset();

  useEffect(() => {
    if (editing) {
      form.setFieldsValue(editing);
      return;
    }
    form.resetFields();
    form.setFieldsValue({
      assetKind: "component",
      assetType: "middleware",
      controllability: "unknown",
      provider: "manual",
      status: "active",
      visibility: "unknown",
    });
  }, [editing, form]);

  return (
    <Modal
      title={editing ? "编辑依赖资产" : "新建依赖资产"}
      open
      onCancel={onClose}
      onOk={() => form.submit()}
      confirmLoading={saveAsset.isPending}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={(values: Partial<DependencyAssetItem>) =>
          saveAsset.mutate({ asset: values, editing }, { onSuccess: () => onClose() })
        }
      >
        <Form.Item name="name" label="名称" rules={[{ required: true, message: "请填写资产名称" }]}>
          <Input placeholder="miniport / Redis / 闭源支付服务" />
        </Form.Item>
        <Space.Compact block>
          <Form.Item name="assetKind" label="资产类别" rules={[{ required: true }]} style={{ width: "50%" }}>
            <Select options={assetKindOptions} />
          </Form.Item>
          <Form.Item name="assetType" label="资产类型" rules={[{ required: true }]} style={{ width: "50%" }}>
            <Select options={assetTypeOptions} />
          </Form.Item>
        </Space.Compact>
        <Space.Compact block>
          <Form.Item name="provider" label="Provider" rules={[{ required: true }]} style={{ width: "50%" }}>
            <Select options={assetProviderOptions} />
          </Form.Item>
          <Form.Item name="visibility" label="可见性" rules={[{ required: true }]} style={{ width: "50%" }}>
            <Select options={visibilityOptions} />
          </Form.Item>
        </Space.Compact>
        <Form.Item name="controllability" label="可控性" rules={[{ required: true }]}>
          <Select options={controllabilityOptions} />
        </Form.Item>
        <Form.Item name="url" label="URL">
          <Input placeholder="Git URL / 服务地址 / 文档地址" />
        </Form.Item>
        <Form.Item name="fullName" label="仓库全名">
          <Input placeholder="org/repo" />
        </Form.Item>
        <Form.Item name="description" label="描述">
          <Input.TextArea rows={2} />
        </Form.Item>
        <Form.Item name="notes" label="备注">
          <Input.TextArea rows={3} />
        </Form.Item>
        {editing ? (
          <Button danger onClick={() => deleteAsset.mutate(editing, { onSuccess: () => onClose() })}>
            删除依赖资产
          </Button>
        ) : null}
      </Form>
    </Modal>
  );
}
