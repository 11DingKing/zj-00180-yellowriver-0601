import React, { useState, useEffect } from 'react'
import {
  Row,
  Col,
  Card,
  Table,
  Tag,
  Space,
  Button,
  Select,
  Modal,
  Form,
  Input,
  message,
  Statistic,
  Tabs,
  List,
  Timeline,
  Divider,
  Progress,
  Tooltip,
} from 'antd'
import {
  ExclamationCircleOutlined,
  WarningOutlined,
  CheckCircleOutlined,
  BellOutlined,
  ClockCircleOutlined,
  SendOutlined,
  ReloadOutlined,
  EyeOutlined,
  MessageOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { warningAPI, restorationAPI, caseAPI } from '../utils/api.js'
import {
  WARNING_TYPES,
  WARNING_LEVELS,
  RESTORATION_STATUS,
  CASE_STATUS,
} from '../utils/constants.js'

const { Option } = Select
const { TextArea } = Input

function TodoPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('warnings')
  const [warnings, setWarnings] = useState([])
  const [overdueRestorations, setOverdueRestorations] = useState([])
  const [total, setTotal] = useState(0)
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 })
  const [filters, setFilters] = useState({
    level: undefined,
  })
  const [unhandledCount, setUnhandledCount] = useState(null)
  const [handleModalVisible, setHandleModalVisible] = useState(false)
  const [urgeModalVisible, setUrgeModalVisible] = useState(false)
  const [detailModalVisible, setDetailModalVisible] = useState(false)
  const [selectedWarning, setSelectedWarning] = useState(null)
  const [selectedRestoration, setSelectedRestoration] = useState(null)
  const [warningDetail, setWarningDetail] = useState(null)
  const [form] = Form.useForm()
  const [urgeForm] = Form.useForm()

  useEffect(() => {
    loadWarnings()
    loadUnhandledCount()
    loadOverdueRestorations()
  }, [pagination.current, pagination.pageSize, filters, activeTab])

  const loadWarnings = async () => {
    setLoading(true)
    try {
      const data = await warningAPI.getList({
        page: pagination.current,
        pageSize: pagination.pageSize,
        handled: 'false',
        type: 'restoration_overdue',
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

  const loadOverdueRestorations = async () => {
    try {
      const data = await restorationAPI.getOverdueList({ page: 1, pageSize: 100 })
      setOverdueRestorations(data.restorations)
    } catch (error) {
      console.error('Failed to load overdue restorations:', error)
    }
  }

  const openHandleModal = (warning) => {
    setSelectedWarning(warning)
    setHandleModalVisible(true)
  }

  const openUrgeModal = (warning) => {
    setSelectedWarning(warning)
    setUrgeModalVisible(true)
  }

  const openDetailModal = async (warning) => {
    setLoading(true)
    try {
      const data = await warningAPI.getDetail(warning.id)
      setWarningDetail(data)
      setDetailModalVisible(true)
    } catch (error) {
      message.error('加载详情失败')
    } finally {
      setLoading(false)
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
      message.error('处理失败')
    }
  }

  const handleUrge = async (values) => {
    try {
      await warningAPI.urge(selectedWarning.id, values)
      message.success('催办成功')
      setUrgeModalVisible(false)
      urgeForm.resetFields()
      loadWarnings()
    } catch (error) {
      message.error('催办失败')
    }
  }

  const getLevelIcon = (level) => {
    switch (level) {
      case 'high':
        return <ExclamationCircleOutlined style={{ color: '#f5222d' }} />;
      case 'medium':
        return <WarningOutlined style={{ color: '#faad14' }} />;
      default:
        return <BellOutlined style={{ color: '#52c41a' }} />;
    }
  };

  const getOverdueDaysColor = (days) => {
    if (days > 90) return '#f5222d'
    if (days > 30) return '#fa8c16'
    if (days > 7) return '#faad14'
    return '#52c41a'
  }

  const warningColumns = [
    {
      title: '预警级别',
      dataIndex: 'level',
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
      title: '案号',
      dataIndex: 'caseNumber',
      width: 180,
      render: (text, record) => (
        <a onClick={() => navigate(`/cases/${record.caseId}`)}>
          {text}
        </a>
      ),
    },
    {
      title: '案件名称',
      dataIndex: 'caseTitle',
      ellipsis: true,
    },
    {
      title: '承办法庭',
      dataIndex: 'courtName',
      width: 180,
    },
    {
      title: '修复期限',
      dataIndex: 'restorationDeadline',
      width: 120,
      render: (date) => date || '-',
    },
    {
      title: '逾期天数',
      dataIndex: 'restorationDeadline',
      width: 100,
      render: (date, record) => {
        const days = dayjs().diff(dayjs(date), 'day')
        return (
          <Tag color={getOverdueDaysColor(days)}>
          {days > 0 ? `${days}天` : '即将到期'}
          </Tag>
        )
      },
      sorter: (a, b) => {
        return dayjs().diff(dayjs(a.restorationDeadline), 'day') -
          dayjs().diff(dayjs(b.restorationDeadline), 'day')
      },
    },
    {
      title: '赔偿金额',
      dataIndex: 'restorationAmount',
      width: 100,
      render: (val) => val ? `${val}万元` : '-',
    },
    {
      title: '已缴金额',
      dataIndex: 'restorationPaidAmount',
      width: 100,
      render: (val, record) => {
        const paid = val || 0
        const total = record.restorationAmount || 0
        const percent = total > 0 ? Math.round((paid / total) * 100) : 0
        return (
          <div>
            <div>{paid}万元</div>
            <Progress percent={percent} size="small" />
          </div>
        )
      },
    },
    {
      title: '催办次数',
      dataIndex: 'urgeCount',
      width: 100,
      render: (count) => (
        <Tag color={count > 0 ? 'red' : 'default'}>
          {count || 0}次
        </Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 160,
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="查看详情">
            <Button
              type="link"
              size="small"
              icon={<EyeOutlined />}
              onClick={() => openDetailModal(record)}
            />
          </Tooltip>
          <Tooltip title="催办">
            <Button
              type="link"
              size="small"
              icon={<SendOutlined />}
              onClick={() => openUrgeModal(record)}
              danger
            />
          </Tooltip>
          <Tooltip title="处理">
            <Button
              type="link"
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => openHandleModal(record)}
              type="primary"
            />
          </Tooltip>
        </Space>
      ),
    },
  ]

  const tabItems = [
    {
      key: 'warnings',
      label: (
        <Space>
          <WarningOutlined />
          逾期预警
          {unhandledCount?.overdueRestoration > 0 && (
            <Tag color="red">{unhandledCount.overdueRestoration}</Tag>
          )}
        </Space>
      ),
    },
    {
      key: 'overdue',
      label: (
        <Space>
          <ClockCircleOutlined />
          逾期修复列表
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ margin: 0 }}>承办法庭待办</h2>
        <Space>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              loadWarnings()
              loadUnhandledCount()
              loadOverdueRestorations()
            }}
          >
            刷新
          </Button>
          <Button
            type="primary"
            danger
            icon={<BellOutlined />}
            onClick={async () => {
              try {
                await warningAPI.generate()
                message.success('预警生成完成')
                loadWarnings()
                loadUnhandledCount()
              } catch (error) {
                message.error('生成失败')
              }
            }}
          >
            生成预警
          </Button>
        </Space>
      </div>

      {unhandledCount && (
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="待处理逾期预警"
                value={unhandledCount.overdueRestoration || 0}
                valueStyle={{ color: '#f5222d' }}
                prefix={<ExclamationCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="逾期修复项目"
                value={overdueRestorations.length}
                valueStyle={{ color: '#fa8c16' }}
                prefix={<ClockCircleOutlined />}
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
                title="已催办"
                value={warnings.filter(w => w.urgeCount > 0).length}
                valueStyle={{ color: '#faad14' }}
                prefix={<SendOutlined />}
              />
            </Card>
          </Col>
        </Row>
      )}

      <div className="chart-card">
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
        >
          <Tabs.TabPane key="warnings">
            <div style={{ marginBottom: 16 }}>
              <Select
                style={{ width: 150 }}
                placeholder="预警级别"
                allowClear
                value={filters.level}
                onChange={(val) => setFilters({ ...filters, level: val })}
              >
                {Object.entries(WARNING_LEVELS).map(([key, val]) => (
                  <Option key={key} value={key}>{val.label}</Option>
                ))}
              </Select>
            </div>
            <Table
              columns={warningColumns}
              dataSource={warnings}
              rowKey="id"
              loading={loading}
              scroll={{ x: 1400 }}
              pagination={{
                ...pagination,
                total,
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total) => `共 ${total} 条记录`,
                onChange: (page, pageSize) => setPagination({ current: page, pageSize }),
              }}
            />
          </Tabs.TabPane>

          <Tabs.TabPane key="overdue">
            <List
              dataSource={overdueRestorations}
              renderItem={(item) => {
                const days = Math.floor(item.overdueDays)
                return (
                  <List.Item
                    style={{ padding: '16px 0', borderBottom: '1px solid #f0f0f0' }}
                    actions={[
                      <Button
                        key="view"
                        type="link"
                        onClick={() => navigate(`/cases/${item.caseId}`)}
                      >
                        查看案件
                      </Button>,
                      <Button
                        key="restoration"
                        type="link"
                        onClick={() => navigate(`/restorations/${item.id}`)}
                      >
                        查看修复
                      </Button>,
                    ]}
                  >
                  <List.Item.Meta
                    avatar={
                      <div
                        style={{
                          width: 60,
                          height: 60,
                          borderRadius: 8,
                          background: getOverdueDaysColor(days),
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#fff',
                          fontWeight: 'bold',
                          fontSize: 18,
                        }}
                      >
                        {days}天
                      </div>
                    }
                    title={
                      <Space>
                        <a onClick={() => navigate(`/cases/${item.caseId}`)}>
                          {item.caseNumber}
                        </a>
                        <Tag color="red">逾期</Tag>
                        <Tag color={RESTORATION_STATUS[item.status]?.color}>
                          {RESTORATION_STATUS[item.status]?.label}
                        </Tag>
                      </Space>
                    }
                    description={
                      <div>
                        <div style={{ marginBottom: 4 }}>
                          <strong>{item.caseTitle}</strong>
                        </div>
                        <Space size={[16, 4]} wrap>
                          <span><b>法庭：</b>{item.courtName}</span>
                          <span><b>修复期限：</b>{item.deadline}</span>
                          <span>
                            <b>赔偿金额：</b>
                            {item.amount}万元 / 已缴{item.paidAmount || 0}万元
                          </span>
                          <span>
                            <b>完成进度：</b>
                            <Progress
                              percent={item.amount > 0 ? Math.round((item.paidAmount / item.amount) * 100) : 0}
                              size="small"
                              style={{ width: 120 }}
                            />
                          </span>
                          {item.urgeCount > 0 && (
                            <Tag color="orange">已催办{item.urgeCount}次</Tag>
                          )}
                        </Space>
                      </div>
                    }
                  />
                  </List.Item>
                )
              }}
            />
          </Tabs.TabPane>
        </Tabs>
      </div>

      <Modal
        title="处理预警"
        open={handleModalVisible}
        onCancel={() => setHandleModalVisible(false)}
        footer={null}
        width={700}
      >
        {selectedWarning && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ marginBottom: 12 }}>
              <Space>
                {getLevelIcon(selectedWarning.level)}
                <Tag color={WARNING_LEVELS[selectedWarning.level]?.color}>
                  {WARNING_LEVELS[selectedWarning.level]?.label}
                </Tag>
                <Tag color="red">修复逾期</Tag>
              </Space>
            </div>
            <Divider style={{ margin: '12px 0' }} />
            <Row gutter={16}>
              <Col span={12}>
              <div style={{ marginBottom: 8 }}>
                <strong>案号：</strong>
                <a onClick={() => navigate(`/cases/${selectedWarning.caseId}`)}>
                  {selectedWarning.caseNumber}
                </a>
              </div>
              <div style={{ marginBottom: 8 }}>
                <strong>案件名称：</strong>
                {selectedWarning.caseTitle}
              </div>
              <div style={{ marginBottom: 8 }}>
                <strong>承办法庭：</strong>
                {selectedWarning.courtName}
              </div>
            </Col>
            <Col span={12}>
              <div style={{ marginBottom: 8 }}>
                <strong>修复期限：</strong>
                {selectedWarning.restorationDeadline}
              </div>
              <div style={{ marginBottom: 8 }}>
                <strong>赔偿金额：</strong>
                {selectedWarning.restorationAmount}万元
              </div>
              <div style={{ marginBottom: 8 }}>
                <strong>已缴金额：</strong>
                {selectedWarning.restorationPaidAmount || 0}万元
              </div>
            </Col>
            </Row>
            <Divider style={{ margin: '12px 0' }} />
            <div style={{ marginBottom: 8 }}>
              <strong>预警内容：</strong>
              {selectedWarning.message}
            </div>
            <div>
              <strong>创建时间：</strong>
              {selectedWarning.createdAt}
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
            rules={[{ required: true, message: '请输入处理说明' }]}
          >
            <TextArea rows={4} placeholder="请输入处理说明" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">确认处理</Button>
              <Button onClick={() => setHandleModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="催办预警"
        open={urgeModalVisible}
        onCancel={() => setUrgeModalVisible(false)}
        footer={null}
        width={600}
      >
        {selectedWarning && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ marginBottom: 8 }}>
              <strong>案号：</strong>
              {selectedWarning.caseNumber}
            </div>
            <div style={{ marginBottom: 8 }}>
              <strong>案件名称：</strong>
              {selectedWarning.caseTitle}
            </div>
            <div>
              <strong>已催办次数：</strong>
              <Tag color="orange">{selectedWarning.urgeCount || 0}次</Tag>
            </div>
          </div>
        )}
        <Form
          form={urgeForm}
          layout="vertical"
          onFinish={handleUrge}
        >
          <Form.Item name="type" label="催办类型" initialValue="remind">
            <Select>
              <Option value="remind">普通提醒</Option>
              <Option value="urgent">紧急催办</Option>
              <Option value="supervise">挂牌督办</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="message"
            label="催办说明"
            rules={[{ required: true, message: '请输入催办说明' }]}
          >
            <TextArea rows={4} placeholder="请输入催办说明" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" danger>确认催办</Button>
              <Button onClick={() => setUrgeModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="预警详情"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={null}
        width={800}
      >
        {warningDetail && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <Space style={{ marginBottom: 12 }}>
                {getLevelIcon(warningDetail.level)}
                <Tag color={WARNING_LEVELS[warningDetail.level]?.color}>
                  {WARNING_LEVELS[warningDetail.level]?.label}
                </Tag>
                <Tag color="red">修复逾期</Tag>
              </Space>
              <h3 style={{ margin: '8px 0' }}>{warningDetail.title}</h3>
              <p style={{ color: '#666' }}>{warningDetail.message}</p>
            </div>
            <Divider />
            <Row gutter={16}>
              <Col span={12}>
                <Card title="案件信息" size="small">
                  <div style={{ marginBottom: 8 }}>
                  <strong>案号：</strong>
                  <a onClick={() => navigate(`/cases/${warningDetail.caseId}`)}>
                    {warningDetail.caseNumber}
                  </a>
                </div>
                <div style={{ marginBottom: 8 }}>
                  <strong>案件名称：</strong>{warningDetail.caseTitle}
                </div>
                <div style={{ marginBottom: 8 }}>
                  <strong>原告：</strong>{warningDetail.plaintiff}
                </div>
                <div style={{ marginBottom: 8 }}>
                  <strong>被告：</strong>{warningDetail.defendant}
                </div>
                <div style={{ marginBottom: 8 }}>
                  <strong>案件状态：</strong>
                  <Tag color={CASE_STATUS[warningDetail.caseStatus]?.color}>
                    {CASE_STATUS[warningDetail.caseStatus]?.label}
                  </Tag>
                </div>
                <div>
                  <strong>承办法官：</strong>{warningDetail.judgeName || '-'}
                </div>
              </Card>
            </Col>
            <Col span={12}>
              <Card title="修复信息" size="small">
                <div style={{ marginBottom: 8 }}>
                  <strong>修复类型：</strong>{warningDetail.restorationType}
                </div>
                <div style={{ marginBottom: 8 }}>
                  <strong>修复期限：</strong>{warningDetail.restorationDeadline}
                </div>
                <div style={{ marginBottom: 8 }}>
                  <strong>赔偿金额：</strong>{warningDetail.restorationAmount}万元
                </div>
                <div style={{ marginBottom: 8 }}>
                  <strong>已缴金额：</strong>{warningDetail.restorationPaidAmount || 0}万元
                </div>
                <div style={{ marginBottom: 8 }}>
                  <strong>完成进度：</strong>
                  <Progress
                    percent={warningDetail.restorationAmount > 0 ? Math.round((warningDetail.restorationPaidAmount || 0) / warningDetail.restorationAmount * 100) : 0}
                  />
                </div>
                <div>
                  <strong>修复状态：</strong>
                  <Tag color={RESTORATION_STATUS[warningDetail.restorationStatus]?.color}>
                    {RESTORATION_STATUS[warningDetail.restorationStatus]?.label}
                  </Tag>
                </div>
              </Card>
              </Col>
            </Row>
            <Divider />
            <Card title="催办记录" size="small">
              {warningDetail.urges && warningDetail.urges.length > 0 ? (
                <Timeline>
                  {warningDetail.urges.map((urge, idx) => (
                    <Timeline.Item key={urge.id}>
                      <Space>
                        <Tag color="orange">{urge.type === 'urgent' ? '紧急催办' : urge.type === 'supervise' ? '挂牌督办' : '普通提醒'}</Tag>
                        <span>{urge.operatorName}</span>
                        <span style={{ color: '#999' }}>{urge.createdAt}</span>
                      </Space>
                      <div style={{ marginTop: 4 }}>{urge.message}</div>
                    </Timeline.Item>
                  ))}
                </Timeline>
              ) : (
                <div style={{ color: '#999', textAlign: 'center', padding: 20 }}>
                  暂无催办记录
                </div>
              )}
            </Card>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default TodoPage
