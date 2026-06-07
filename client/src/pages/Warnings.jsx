import React, { useState, useEffect } from 'react'
import { Row, Col, Table, Tag, Space, Button, Select, Modal, Form, Input, message, Card, Statistic } from 'antd'
import {
  ExclamationCircleOutlined,
  WarningOutlined,
  CheckCircleOutlined,
  BellOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { warningAPI } from '../utils/api.js'
import { WARNING_TYPES, WARNING_LEVELS } from '../utils/constants.js'

const { Option } = Select
const { TextArea } = Input

function WarningList() {
  const [loading, setLoading] = useState(false)
  const [warnings, setWarnings] = useState([])
  const [total, setTotal] = useState(0)
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 })
  const [filters, setFilters] = useState({
    handled: undefined,
    type: undefined,
    level: undefined,
  })
  const [unhandledCount, setUnhandledCount] = useState(null)
  const [handleModalVisible, setHandleModalVisible] = useState(false)
  const [selectedWarning, setSelectedWarning] = useState(null)
  const [form] = Form.useForm()

  useEffect(() => {
    loadWarnings()
    loadUnhandledCount()
  }, [pagination.current, pagination.pageSize, filters])

  const loadWarnings = async () => {
    setLoading(true)
    try {
      const data = await warningAPI.getList({
        page: pagination.current,
        pageSize: pagination.pageSize,
        ...filters,
      })
      setWarnings(data.warnings)
      setTotal(data.total)
    } catch (error) {
      console.error('Failed to load warnings:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadUnhandledCount = async () => {
    try {
      const data = await warningAPI.getUnhandledCount()
      setUnhandledCount(data)
    } catch (error) {
      console.error('Failed to load unhandled count:', error)
    }
  }

  const handleCheckOverdue = async () => {
    try {
      await warningAPI.checkOverdue()
      message.success('逾期检查完成')
      loadWarnings()
      loadUnhandledCount()
    } catch (error) {
      console.error('Failed to check overdue:', error)
    }
  }

  const handleHandle = async (values) => {
    try {
      await warningAPI.handle(selectedWarning.id, values)
      message.success('预警已处理')
      setHandleModalVisible(false)
      form.resetFields()
      loadWarnings()
      loadUnhandledCount()
    } catch (error) {
      console.error('Failed to handle warning:', error)
    }
  }

  const openHandleModal = (warning) => {
    setSelectedWarning(warning)
    setHandleModalVisible(true)
  }

  const getLevelIcon = (level) => {
    switch (level) {
      case 'high':
        return <ExclamationCircleOutlined style={{ color: '#f5222d' }} />
      case 'medium':
        return <WarningOutlined style={{ color: '#faad14' }} />
      default:
        return <BellOutlined style={{ color: '#52c41a' }} />
    }
  }

  const columns = [
    {
      title: '预警级别',
      dataIndex: 'level',
      key: 'level',
      width: 100,
      render: (level) => (
        <Space>
          {getLevelIcon(level)}
          <Tag color={WARNING_LEVELS[level]?.color}>
            {WARNING_LEVELS[level]?.label}
          </Tag>
        </Space>
      ),
    },
    {
      title: '预警类型',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (type) => (
        <Tag color={WARNING_TYPES[type]?.color}>
          {WARNING_TYPES[type]?.label}
        </Tag>
      ),
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
    },
    {
      title: '详细信息',
      dataIndex: 'message',
      key: 'message',
      ellipsis: true,
    },
    {
      title: '状态',
      dataIndex: 'handled',
      key: 'handled',
      width: 100,
      render: (handled) => (
        <Tag color={handled ? 'green' : 'red'}>
          {handled ? '已处理' : '待处理'}
        </Tag>
      ),
    },
    {
      title: '处理人',
      dataIndex: 'handlerName',
      key: 'handlerName',
      width: 100,
      render: (name) => name || '-',
    },
    {
      title: '处理时间',
      dataIndex: 'handledAt',
      key: 'handledAt',
      width: 160,
      render: (val) => val || '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Space size="small">
          {!record.handled && (
            <Button
              type="link"
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => openHandleModal(record)}
            >
              处理
            </Button>
          )}
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ margin: 0 }}>预警管理</h2>
        <Button
          type="primary"
          danger
          icon={<ExclamationCircleOutlined />}
          onClick={handleCheckOverdue}
        >
          检查逾期
        </Button>
      </div>

      {unhandledCount && (
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="待处理预警总数"
                value={unhandledCount.total}
                valueStyle={{ color: '#f5222d' }}
                prefix={<WarningOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="高级预警"
                value={unhandledCount.byLevel?.high || 0}
                valueStyle={{ color: '#f5222d' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="中级预警"
                value={unhandledCount.byLevel?.medium || 0}
                valueStyle={{ color: '#faad14' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="低级预警"
                value={unhandledCount.byLevel?.low || 0}
                valueStyle={{ color: '#52c41a' }}
              />
            </Card>
          </Col>
        </Row>
      )}

      <div className="chart-card" style={{ marginBottom: 16, padding: 16 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={8}>
            <Select
              style={{ width: '100%' }}
              placeholder="处理状态"
              allowClear
              value={filters.handled}
              onChange={(val) => setFilters({ ...filters, handled: val })}
            >
              <Option value="false">待处理</Option>
              <Option value="true">已处理</Option>
            </Select>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Select
              style={{ width: '100%' }}
              placeholder="预警类型"
              allowClear
              value={filters.type}
              onChange={(val) => setFilters({ ...filters, type: val })}
            >
              {Object.entries(WARNING_TYPES).map(([key, val]) => (
                <Option key={key} value={key}>{val.label}</Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Select
              style={{ width: '100%' }}
              placeholder="预警级别"
              allowClear
              value={filters.level}
              onChange={(val) => setFilters({ ...filters, level: val })}
            >
              {Object.entries(WARNING_LEVELS).map(([key, val]) => (
                <Option key={key} value={key}>{val.label}</Option>
              ))}
            </Select>
          </Col>
        </Row>
      </div>

      <div className="chart-card">
        <Table
          columns={columns}
          dataSource={warnings}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`,
            onChange: (page, pageSize) => setPagination({ current: page, pageSize }),
          }}
        />
      </div>

      <Modal
        title="处理预警"
        open={handleModalVisible}
        onCancel={() => setHandleModalVisible(false)}
        footer={null}
        width={600}
      >
        {selectedWarning && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ marginBottom: 8 }}>
              <Space>
                {getLevelIcon(selectedWarning.level)}
                <Tag color={WARNING_TYPES[selectedWarning.type]?.color}>
                  {WARNING_TYPES[selectedWarning.type]?.label}
                </Tag>
                <Tag color={WARNING_LEVELS[selectedWarning.level]?.color}>
                  {WARNING_LEVELS[selectedWarning.level]?.label}
                </Tag>
              </Space>
            </div>
            <div style={{ marginBottom: 8 }}>
              <strong>标题：</strong>{selectedWarning.title}
            </div>
            <div style={{ marginBottom: 8 }}>
              <strong>详情：</strong>{selectedWarning.message}
            </div>
            <div>
              <strong>创建时间：</strong>{selectedWarning.createdAt}
            </div>
          </div>
        )}
        <Form
          form={form}
          layout="vertical"
          onFinish={handleHandle}
        >
          <Form.Item
            name="remark"
            label="处理备注"
            rules={[{ required: true, message: '请输入处理备注' }]}
          >
            <TextArea
              rows={4}
              placeholder="请输入处理说明"
            />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">确认处理</Button>
              <Button onClick={() => setHandleModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default WarningList
