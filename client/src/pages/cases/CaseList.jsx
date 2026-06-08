import React, { useState, useEffect, useCal"react";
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
  DatePicker,
  message,
} from "antd";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  PlusOutlined,
  SearchOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { caseAPI, courtAPI } from "../../utils/api.js";
import { CASE_STATUS, CASE_TYPES } from "../../utils/constants.js";

const { Option } = Select;
const { RangePicker } = DatePicker;

function CaseList() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [cases, setCases] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 });
  const [courts, setCourts] = useState([]);
  const [filters, setFilters] = useState({
    status: undefined,
    type: undefined,
    courtId: searchParams.get("courtId") || undefined,
    keyword: undefined,
  });
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    loadCourts();
  }, []);

  useEffect(() => {
    loadCases();
  }, [pagination.current, pagination.pageSize, filters]);

  const loadCourts = async () => {
    try {
      const data = await courtAPI.getList();
      setCourts(data);
    } catch (error) {
      console.error("Failed to load courts:", error);
    }
  };

  const loadCases = async () => {
    setLoading(true);
    try {
      const data = await caseAPI.getList({
        page: pagination.current,
        pageSize: pagination.pageSize,
        ...filters,
      });
      setCases(data.cases);
      setTotal(data.total);
    } catch (error) {
      console.error("Failed to load cases:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (values) => {
    try {
      await caseAPI.create({
        ...values,
        filingDate: values.filingDate?.format("YYYY-MM-DD"),
      });
      message.success("案件创建成功");
      setCreateModalVisible(false);
      form.resetFields();
      loadCases();
    } catch (error) {
      console.error("Failed to create case:", error);
    }
  };

  const columns = [
    {
      title: "案号",
      dataIndex: "caseNumber",
      key: "caseNumber",
      width: 180,
      render: (text) => (
        <a
          onClick={() =>
            navigate(`/cases/${cases.find((c) => c.caseNumber === text)?.id}`)
          }
        >
          {text}
        </a>
      ),
    },
    {
      title: "案件名称",
      dataIndex: "title",
      key: "title",
      ellipsis: true,
    },
    {
      title: "案由",
      dataIndex: "type",
      key: "type",
      width: 120,
      render: (type) => (
        <Tag color={CASE_TYPES[type]?.color}>{CASE_TYPES[type]?.label}</Tag>
      ),
    },
    {
      title: "状态",
      dataIndex: "status",
      key: "status",
      width: 120,
      render: (status) => (
        <Tag color={CASE_STATUS[status]?.color}>
          {CASE_STATUS[status]?.label}
        </Tag>
      ),
    },
    {
      title: "承办法庭",
      dataIndex: "courtName",
      key: "courtName",
      width: 200,
    },
    {
      title: "承办法官",
      dataIndex: "judgeName",
      key: "judgeName",
      width: 100,
    },
    {
      title: "立案日期",
      dataIndex: "filingDate",
      key: "filingDate",
      width: 120,
    },
    {
      title: "修复状态",
      dataIndex: "restorationStatus",
      key: "restorationStatus",
      width: 120,
      render: (status) =>
        status ? (
          <Tag
            color={
              status === "completed" || status === "verified"
                ? "green"
                : "orange"
            }
          >
            {status === "pending"
              ? "待履行"
              : status === "in_progress"
                ? "履行中"
                : status === "completed"
                  ? "已完成"
                  : status === "overdue"
                    ? "已逾期"
                    : "已验收"}
          </Tag>
        ) : (
          "-"
        ),
    },
    {
      title: "操作",
      key: "action",
      width: 100,
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          onClick={() => navigate(`/cases/${record.id}`)}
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
        <h2 style={{ margin: 0 }}>案件管理</h2>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setCreateModalVisible(true)}
        >
          新建案件
        </Button>
      </div>

      <div className="chart-card" style={{ marginBottom: 16 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={6}>
            <Select
              style={{ width: "100%" }}
              placeholder="案件状态"
              allowClear
              value={filters.status}
              onChange={(val) => setFilters({ ...filters, status: val })}
            >
              {Object.entries(CASE_STATUS).map(([key, val]) => (
                <Option key={key} value={key}>
                  {val.label}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Select
              style={{ width: "100%" }}
              placeholder="案由类型"
              allowClear
              value={filters.type}
              onChange={(val) => setFilters({ ...filters, type: val })}
            >
              {Object.entries(CASE_TYPES).map(([key, val]) => (
                <Option key={key} value={key}>
                  {val.label}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Select
              style={{ width: "100%" }}
              placeholder="承办法庭"
              allowClear
              value={filters.courtId}
              onChange={(val) => setFilters({ ...filters, courtId: val })}
            >
              {courts.map((court) => (
                <Option key={court.id} value={court.id}>
                  {court.name}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Input
              placeholder="搜索案号/名称/当事人"
              prefix={<SearchOutlined />}
              allowClear
              value={filters.keyword}
              onChange={(e) =>
                setFilters({ ...filters, keyword: e.target.value })
              }
              onPressEnter={() => loadCases()}
            />
          </Col>
        </Row>
      </div>

      <div className="chart-card">
        <Table
          columns={columns}
          dataSource={cases}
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
        title="新建案件"
        open={createModalVisible}
        onCancel={() => setCreateModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="caseNumber"
                label="案号"
                rules={[{ required: true, message: "请输入案号" }]}
              >
                <Input placeholder="如：(2024) 环民初字第001号" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="type"
                label="案由"
                rules={[{ required: true, message: "请选择案由" }]}
              >
                <Select placeholder="请选择案由">
                  {Object.entries(CASE_TYPES).map(([key, val]) => (
                    <Option key={key} value={key}>
                      {val.label}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="title"
            label="案件名称"
            rules={[{ required: true, message: "请输入案件名称" }]}
          >
            <Input placeholder="请输入案件名称" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="courtId"
                label="承办法庭"
                rules={[{ required: true, message: "请选择承办法庭" }]}
              >
                <Select placeholder="请选择承办法庭">
                  {courts.map((court) => (
                    <Option key={court.id} value={court.id}>
                      {court.name}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="filingDate"
                label="立案日期"
                rules={[{ required: true, message: "请选择立案日期" }]}
              >
                <DatePicker style={{ width: "100%" }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="plaintiff"
                label="原告"
                rules={[{ required: true, message: "请输入原告" }]}
              >
                <Input placeholder="请输入原告" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="defendant"
                label="被告"
                rules={[{ required: true, message: "请输入被告" }]}
              >
                <Input placeholder="请输入被告" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="amount" label="涉案金额（万元）">
            <Input type="number" placeholder="请输入涉案金额" />
          </Form.Item>
          <Form.Item name="description" label="案情描述">
            <Input.TextArea rows={3} placeholder="请输入案情描述" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                创建
              </Button>
              <Button onClick={() => setCreateModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default CaseList;12}>
              <Form.Item
                name="filingDate"
                label="立案日期"
                rules={[{ required: true, message: '请选择立案日期' }]}
              >
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="plaintiff"
                label="原告"
                rules={[{ required: true, message: '请输入原告' }]}
              >
                <Input placeholder="请输入原告" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="defendant"
                label="被告"
                rules={[{ required: true, message: '请输入被告' }]}
              >
                <Input placeholder="请输入被告" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="amount" label="涉案金额（万元）">
            <Input type="number" placeholder="请输入涉案金额" />
          </Form.Item>
          <Form.Item name="description" label="案情描述">
            <Input.TextArea rows={3} placeholder="请输入案情描述" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                创建
              </Button>
              <Button onClick={() => setCreateModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default CaseList
