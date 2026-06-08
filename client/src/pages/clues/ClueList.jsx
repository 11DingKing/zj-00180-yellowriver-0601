import React, { useState, useCallback } fro"react";
import {
  Row,
  Col,
  Table,
  Tag,
  Space,
  Button,
  Input,
  Select,
  Modal,
  Form,
  message,
} from "antd";
import { useNavigate } from "react-router-dom";
import {
  PlusOutlined,
  SearchOutlined,
  SendOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import { clueAPI } from "../../utils/api.js";
import { CLUE_STATUS } from "../../utils/constants.js";

const { Option } = Select;
const { TextArea } = Input;

function ClueList() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [clues, setClues] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 });
  const [filters, setFilters] = useState({
    status: undefined,
    source: undefined,
  });
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    loadClues();
  }, [pagination.current, pagination.pageSize, filters]);

  const loadClues = async () => {
    setLoading(true);
    try {
      const data = await clueAPI.getList({
        page: pagination.current,
        pageSize: pagination.pageSize,
        ...filters,
      });
      setClues(data.clues);
      setTotal(data.total);
    } catch (error) {
      console.error("Failed to load clues:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (values) => {
    try {
      await clueAPI.create(values);
      message.success("线索提交成功");
      setCreateModalVisible(false);
      form.resetFields();
      loadClues();
    } catch (error) {
      console.error("Failed to create clue:", error);
    }
  };

  const columns = [
    {
      title: "线索标题",
      dataIndex: "title",
      key: "title",
      ellipsis: true,
      render: (text, record) => (
        <a onClick={() => navigate(`/clues/${record.id}`)}>{text}</a>
      ),
    },
    {
      title: "来源",
      dataIndex: "source",
      key: "source",
      width: 120,
    },
    {
      title: "提交部门",
      dataIndex: "sourceDepartment",
      key: "sourceDepartment",
      width: 150,
    },
    {
      title: "提交人",
      dataIndex: "submitterName",
      key: "submitterName",
      width: 100,
    },
    {
      title: "状态",
      dataIndex: "status",
      key: "status",
      width: 120,
      render: (status) => (
        <Tag color={CLUE_STATUS[status]?.color}>
          {CLUE_STATUS[status]?.label}
        </Tag>
      ),
    },
    {
      title: "关联案件",
      dataIndex: "caseNumber",
      key: "caseNumber",
      width: 180,
      render: (text, record) =>
        text ? (
          <a onClick={() => navigate(`/cases/${record.caseId}`)}>{text}</a>
        ) : (
          "-"
        ),
    },
    {
      title: "提交时间",
      dataIndex: "submittedAt",
      key: "submittedAt",
      width: 160,
    },
    {
      title: "操作",
      key: "action",
      width: 100,
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          onClick={() => navigate(`/clues/${record.id}`)}
        >
          详情
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
        }}
      >
        <h2 style={{ margin: 0 }}>线索协作</h2>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setCreateModalVisible(true)}
        >
          提交线索
        </Button>
      </div>

      <div className="chart-card" style={{ marginBottom: 16 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={8}>
            <Select
              style={{ width: "100%" }}
              placeholder="线索状态"
              allowClear
              value={filters.status}
              onChange={(val) => setFilters({ ...filters, status: val })}
            >
              {Object.entries(CLUE_STATUS).map(([key, val]) => (
                <Option key={key} value={key}>
                  {val.label}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Select
              style={{ width: "100%" }}
              placeholder="线索来源"
              allowClear
              value={filters.source}
              onChange={(val) => setFilters({ ...filters, source: val })}
            >
              <Option value="environmental">生态环境部门</Option>
              <Option value="water_resources">水利部门</Option>
              <Option value="forestry">林业部门</Option>
              <Option value="agriculture">农业农村部门</Option>
              <Option value="public">公众举报</Option>
              <Option value="other">其他</Option>
            </Select>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Input
              placeholder="搜索线索标题"
              prefix={<SearchOutlined />}
              allowClear
              onPressEnter={() => loadClues()}
            />
          </Col>
        </Row>
      </div>

      <div className="chart-card">
        <Table
          columns={columns}
          dataSource={clues}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`,
            onChange: (page, pageSize) =>
              setPagination({ current: page, pageSize }),
          }}
        />
      </div>

      <Modal
        title="提交线索"
        open={createModalVisible}
        onCancel={() => setCreateModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item
            name="title"
            label="线索标题"
            rules={[{ required: true, message: "请输入线索标题" }]}
          >
            <Input placeholder="请简要描述线索内容" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="source"
                label="线索来源"
                rules={[{ required: true, message: "请选择来源" }]}
              >
                <Select placeholder="请选择来源">
                  <Option value="environmental">生态环境部门</Option>
                  <Option value="water_resources">水利部门</Option>
                  <Option value="forestry">林业部门</Option>
                  <Option value="agriculture">农业农村部门</Option>
                  <Option value="public">公众举报</Option>
                  <Option value="other">其他</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="sourceDepartment"
                label="提交部门"
                rules={[{ required: true, message: "请输入部门名称" }]}
              >
                <Input placeholder="请输入部门名称" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="description"
            label="线索详情"
            rules={[{ required: true, message: "请输入线索详情" }]}
          >
            <TextArea
              rows={4}
              placeholder="请详细描述线索内容，包括时间、地点、涉及人员等信息"
            />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                提交
              </Button>
              <Button onClick={() => setCreateModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default ClueList;on value="other">其他</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="sourceDepartment"
                label="提交部门"
                rules={[{ required: true, message: '请输入部门名称' }]}
              >
                <Input placeholder="请输入部门名称" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="description"
            label="线索详情"
            rules={[{ required: true, message: '请输入线索详情' }]}
          >
            <TextArea
              rows={4}
              placeholder="请详细描述线索内容，包括时间、地点、涉及人员等信息"
            />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                提交
              </Button>
              <Button onClick={() => setCreateModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ClueList
