import React, { useState, useCallback } fro"react";
import {
  Row,
  Col,
  Table,
  Tag,
  Space,
  Button,
  Select,
  Progress,
  message,
  Modal,
  Form,
  Input,
  InputNumber,
} from "antd";
import { useNavigate } from "react-router-dom";
import {
  ToolOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { restorationAPI, warningAPI } from "../../utils/api.js";
import { RESTORATION_STATUS } from "../../utils/constants.js";

const { Option } = Select;

function RestorationList() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [restorations, setRestorations] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 });
  const [filters, setFilters] = useState({
    status: undefined,
    overdue: undefined,
  });
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [selectedRestoration, setSelectedRestoration] = useState(null);
  const [form] = Form.useForm();

  useEffect(() => {
    loadRestorations();
  }, [pagination.current, pagination.pageSize, filters]);

  const loadRestorations = async () => {
    setLoading(true);
    try {
      const data = await restorationAPI.getList({
        page: pagination.current,
        pageSize: pagination.pageSize,
        ...filters,
      });
      setRestorations(data.restorations);
      setTotal(data.total);
    } catch (error) {
      console.error("Failed to load restorations:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOverdue = async () => {
    try {
      await warningAPI.checkOverdue();
      message.success("逾期检查完成");
      loadRestorations();
    } catch (error) {
      console.error("Failed to check overdue:", error);
    }
  };

  const handlePayment = async (values) => {
    try {
      await restorationAPI.updatePayment(selectedRestoration.id, values);
      message.success("赔偿金额登记成功");
      setPaymentModalVisible(false);
      form.resetFields();
      loadRestorations();
    } catch (error) {
      console.error("Failed to update payment:", error);
    }
  };

  const handleVerify = async (id) => {
    Modal.confirm({
      title: "确认验收",
      content: "确认该生态修复项目已完成并通过验收？",
      onOk: async () => {
        try {
          await restorationAPI.verify(id);
          message.success("验收通过");
          loadRestorations();
        } catch (error) {
          console.error("Failed to verify:", error);
        }
      },
    });
  };

  const isOverdue = (deadline, status) => {
    return (
      dayjs(deadline).isBefore(dayjs(), "day") &&
      !["completed", "verified"].includes(status)
    );
  };

  const columns = [
    {
      title: "案件",
      dataIndex: "caseNumber",
      key: "caseNumber",
      width: 180,
      render: (text, record) => (
        <a onClick={() => navigate(`/restorations/${record.id}`)}>{text}</a>
      ),
    },
    {
      title: "案件名称",
      dataIndex: "caseTitle",
      key: "caseTitle",
      ellipsis: true,
    },
    {
      title: "修复类型",
      dataIndex: "type",
      key: "type",
      width: 120,
    },
    {
      title: "修复地点",
      dataIndex: "location",
      key: "location",
      width: 150,
    },
    {
      title: "赔偿金额",
      dataIndex: "amount",
      key: "amount",
      width: 120,
      render: (val) => `¥${val}万`,
    },
    {
      title: "履行进度",
      key: "progress",
      width: 180,
      render: (_, record) => {
        const percent =
          record.amount > 0
            ? Math.round((record.paidAmount / record.amount) * 100)
            : 0;
        return (
          <Progress
            percent={percent}
            size="small"
            strokeColor={percent >= 100 ? "#52c41a" : "#faad14"}
          />
        );
      },
    },
    {
      title: "截止日期",
      dataIndex: "deadline",
      key: "deadline",
      width: 120,
      render: (val, record) => (
        <Space>
          {val}
          {isOverdue(val, record.status) && (
            <Tag color="red" icon={<ExclamationCircleOutlined />}>
              已逾期
            </Tag>
          )}
        </Space>
      ),
    },
    {
      title: "状态",
      dataIndex: "status",
      key: "status",
      width: 100,
      render: (status) => (
        <Tag color={RESTORATION_STATUS[status]?.color}>
          {RESTORATION_STATUS[status]?.label}
        </Tag>
      ),
    },
    {
      title: "操作",
      key: "action",
      width: 200,
      render: (_, record) => (
        <Space size="small">
          {record.status !== "verified" &&
            record.paidAmount < record.amount && (
              <Button
                type="link"
                size="small"
                onClick={() => {
                  setSelectedRestoration(record);
                  setPaymentModalVisible(true);
                }}
              >
                登记赔偿
              </Button>
            )}
          {record.status === "completed" && (
            <Button
              type="link"
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => handleVerify(record.id)}
            >
              验收
            </Button>
          )}
          <Button
            type="link"
            size="small"
            onClick={() => navigate(`/restorations/${record.id}`)}
          >
            详情
          </Button>
        </Space>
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
        <h2 style={{ margin: 0 }}>生态修复</h2>
        <Button
          icon={<ExclamationCircleOutlined />}
          onClick={handleCheckOverdue}
          danger
        >
          检查逾期
        </Button>
      </div>

      <div className="chart-card" style={{ marginBottom: 16 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={8}>
            <Select
              style={{ width: "100%" }}
              placeholder="修复状态"
              allowClear
              value={filters.status}
              onChange={(val) => setFilters({ ...filters, status: val })}
            >
              {Object.entries(RESTORATION_STATUS).map(([key, val]) => (
                <Option key={key} value={key}>
                  {val.label}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Select
              style={{ width: "100%" }}
              placeholder="是否逾期"
              allowClear
              value={filters.overdue}
              onChange={(val) => setFilters({ ...filters, overdue: val })}
            >
              <Option value="true">已逾期</Option>
              <Option value="false">未逾期</Option>
            </Select>
          </Col>
        </Row>
      </div>

      <div className="chart-card">
        <Table
          columns={columns}
          dataSource={restorations}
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
        title="登记赔偿金额"
        open={paymentModalVisible}
        onCancel={() => setPaymentModalVisible(false)}
        footer={null}
      >
        {selectedRestoration && (
          <div style={{ marginBottom: 16 }}>
            <div>案件: {selectedRestoration.caseNumber}</div>
            <div>应赔偿: ¥{selectedRestoration.amount} 万元</div>
            <div>已到账: ¥{selectedRestoration.paidAmount || 0} 万元</div>
            <div>
              待缴纳: ¥
              {selectedRestoration.amount -
                (selectedRestoration.paidAmount || 0)}{" "}
              万元
            </div>
          </div>
        )}
        <Form form={form} layout="vertical" onFinish={handlePayment}>
          <Form.Item
            name="paidAmount"
            label="本次到账金额（万元）"
            rules={[{ required: true, message: "请输入金额" }]}
          >
            <InputNumber
              style={{ width: "100%" }}
              min={0}
              step={0.01}
              placeholder="请输入到账金额"
            />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                确认
              </Button>
              <Button onClick={() => setPaymentModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default RestorationList;& (
          <div style={{ marginBottom: 16 }}>
            <div>案件: {selectedRestoration.caseNumber}</div>
            <div>
              应赔偿: ¥{selectedRestoration.amount} 万元
            </div>
            <div>
              已到账: ¥{selectedRestoration.paidAmount || 0} 万元
            </div>
            <div>
              待缴纳: ¥
              {selectedRestoration.amount -
                (selectedRestoration.paidAmount || 0)}{' '}
              万元
            </div>
          </div>
        )}
        <Form form={form} layout="vertical" onFinish={handlePayment}>
          <Form.Item
            name="paidAmount"
            label="本次到账金额（万元）"
            rules={[{ required: true, message: '请输入金额' }]}
          >
            <InputNumber
              style={{ width: '100%' }}
              min={0}
              step={0.01}
              placeholder="请输入到账金额"
            />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                确认
              </Button>
              <Button onClick={() => setPaymentModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default RestorationList
