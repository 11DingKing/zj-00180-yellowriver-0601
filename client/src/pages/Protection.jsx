import React, { useState, useEffect } from 'react'
import { Row, Col, Table, Tag, Space, Card, Select, List, Avatar, Button, Modal, Descriptions } from 'antd'
import { useNavigate } from 'react-router-dom'
import {
  SafetyOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
} from '@ant-design/icons'
import { protectionAPI } from '../utils/api.js'
import { PROTECTION_TYPES, PROTECTION_LEVELS, PROTECTION_STATUS } from '../utils/constants.js'

const { Option } = Select

function ProtectionList() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [objects, setObjects] = useState([])
  const [selectedObject, setSelectedObject] = useState(null)
  const [detailModalVisible, setDetailModalVisible] = useState(false)
  const [filters, setFilters] = useState({
    type: undefined,
    level: undefined,
    status: undefined,
  })

  useEffect(() => {
    loadData()
  }, [filters])

  const loadData = async () => {
    setLoading(true)
    try {
      const data = await protectionAPI.getList(filters)
      setObjects(data)
    } catch (error) {
      console.error('Failed to load protection objects:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleViewDetail = async (id) => {
    try {
      const data = await protectionAPI.getDetail(id)
      setSelectedObject(data)
      setDetailModalVisible(true)
    } catch (error) {
      console.error('Failed to load detail:', error)
    }
  }

  const columns = [
    {
      title: '保护对象',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <Space>
          <Avatar
            icon={<SafetyOutlined />}
            style={{
              backgroundColor: record.status === 'protected' ? '#52c41a'
                : record.status === 'endangered' ? '#faad14'
                : '#ff4d4f',
            }}
          />
          <a onClick={() => handleViewDetail(record.id)}>{text}</a>
        </Space>
      ),
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (type) => <Tag color={PROTECTION_TYPES[type]?.color}>{PROTECTION_TYPES[type]?.label}</Tag>,
    },
    {
      title: '级别',
      dataIndex: 'level',
      key: 'level',
      width: 100,
      render: (level) => <Tag color={PROTECTION_LEVELS[level]?.color}>{PROTECTION_LEVELS[level]?.label}</Tag>,
    },
    {
      title: '所在区域',
      dataIndex: 'region',
      key: 'region',
      width: 150,
    },
    {
      title: '面积',
      dataIndex: 'area',
      key: 'area',
      width: 100,
      render: (val) => val ? `${val} 公顷` : '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => (
        <Tag color={PROTECTION_STATUS[status]?.color}>
          {PROTECTION_STATUS[status]?.label}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_, record) => (
        <Button type="link" size="small" onClick={() => handleViewDetail(record.id)}>
          详情
        </Button>
      ),
    },
  ]

  const typeStats = Object.keys(PROTECTION_TYPES).map(type => ({
    type,
    count: objects.filter(o => o.type === type).length,
    label: PROTECTION_TYPES[type]?.label,
    color: PROTECTION_TYPES[type]?.color === 'red' ? '#ff4d4f'
      : PROTECTION_TYPES[type]?.color === 'cyan' ? '#13c2c2'
      : PROTECTION_TYPES[type]?.color === 'green' ? '#52c41a'
      : PROTECTION_TYPES[type]?.color === 'blue' ? '#1677ff'
      : '#722ed1',
  })).filter(s => s.count > 0)

  const statusStats = [
    { label: '保护良好', value: objects.filter(o => o.status === 'protected').length, color: '#52c41a' },
    { label: '受到威胁', value: objects.filter(o => o.status === 'endangered').length, color: '#faad14' },
    { label: '已遭破坏', value: objects.filter(o => o.status === 'damaged').length, color: '#ff4d4f' },
  ]

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ margin: 0 }}>保护对象台账</h2>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={8}>
          <Card className="chart-card" style={{ marginBottom: 16 }}>
            <div className="title">按类型统计</div>
            <List
              dataSource={typeStats}
              renderItem={(item) => (
                <List.Item style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                  <List.Item.Meta
                    avatar={
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          background: item.color,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#fff',
                          fontWeight: 'bold',
                          fontSize: 12,
                        }}
                      >
                        {item.count}
                      </div>
                    }
                    title={item.label}
                    description={`共 ${item.count} 处`}
                  />
                </List.Item>
              )}
            />
          </Card>

          <Card className="chart-card">
            <div className="title">保护状态分布</div>
            <Space direction="vertical" style={{ width: '100%' }}>
              {statusStats.map((item, idx) => (
                <div key={idx} style={{ padding: 12, background: `${item.color}15`, borderRadius: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: item.color, fontWeight: 500 }}>{item.label}</span>
                    <span style={{ fontSize: 24, fontWeight: 'bold', color: item.color }}>
                      {item.value}
                    </span>
                  </div>
                </div>
              ))}
            </Space>
          </Card>
        </Col>

        <Col xs={24} lg={16}>
          <div className="chart-card" style={{ marginBottom: 16 }}>
            <Row gutter={[16, 16]} align="middle">
              <Col xs={24} sm={8}>
                <Select
                  style={{ width: '100%' }}
                  placeholder="保护类型"
                  allowClear
                  value={filters.type}
                  onChange={(val) => setFilters({ ...filters, type: val })}
                >
                  {Object.entries(PROTECTION_TYPES).map(([key, val]) => (
                    <Option key={key} value={key}>{val.label}</Option>
                  ))}
                </Select>
              </Col>
              <Col xs={24} sm={8}>
                <Select
                  style={{ width: '100%' }}
                  placeholder="保护级别"
                  allowClear
                  value={filters.level}
                  onChange={(val) => setFilters({ ...filters, level: val })}
                >
                  {Object.entries(PROTECTION_LEVELS).map(([key, val]) => (
                    <Option key={key} value={key}>{val.label}</Option>
                  ))}
                </Select>
              </Col>
              <Col xs={24} sm={8}>
                <Select
                  style={{ width: '100%' }}
                  placeholder="保护状态"
                  allowClear
                  value={filters.status}
                  onChange={(val) => setFilters({ ...filters, status: val })}
                >
                  {Object.entries(PROTECTION_STATUS).map(([key, val]) => (
                    <Option key={key} value={key}>{val.label}</Option>
                  ))}
                </Select>
              </Col>
            </Row>
          </div>

          <div className="chart-card">
            <Table
              columns={columns}
              dataSource={objects}
              rowKey="id"
              loading={loading}
              pagination={{
                pageSize: 10,
                showSizeChanger: true,
                showTotal: (total) => `共 ${total} 个保护对象`,
              }}
            />
          </div>
        </Col>
      </Row>

      <Modal
        title="保护对象详情"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={null}
        width={700}
      >
        {selectedObject && (
          <div>
            <Descriptions column={2} bordered size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="名称">{selectedObject.name}</Descriptions.Item>
              <Descriptions.Item label="类型">
                <Tag color={PROTECTION_TYPES[selectedObject.type]?.color}>
                  {PROTECTION_TYPES[selectedObject.type]?.label}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="级别">
                <Tag color={PROTECTION_LEVELS[selectedObject.level]?.color}>
                  {PROTECTION_LEVELS[selectedObject.level]?.label}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={PROTECTION_STATUS[selectedObject.status]?.color}>
                  {PROTECTION_STATUS[selectedObject.status]?.label}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="所在区域">{selectedObject.region}</Descriptions.Item>
              <Descriptions.Item label="具体地址">{selectedObject.address}</Descriptions.Item>
              <Descriptions.Item label="面积">{selectedObject.area || '-'} 公顷</Descriptions.Item>
              <Descriptions.Item label="创建时间">{selectedObject.createdAt}</Descriptions.Item>
              <Descriptions.Item label="描述" span={2}>
                {selectedObject.description || '-'}
              </Descriptions.Item>
            </Descriptions>

            {selectedObject.relatedCases && selectedObject.relatedCases.length > 0 && (
              <div>
                <h4 style={{ marginBottom: 12 }}>关联案件</h4>
                <List
                  size="small"
                  dataSource={selectedObject.relatedCases}
                  renderItem={(item) => (
                    <List.Item
                      actions={[
                        <Button
                          type="link"
                          size="small"
                          icon={<FileTextOutlined />}
                          onClick={() => navigate(`/cases/${item.id}`)}
                        >
                          查看
                        </Button>,
                      ]}
                    >
                      <List.Item.Meta
                        title={
                          <Space>
                            {item.caseNumber}
                            <Tag color={CASE_STATUS[item.status]?.color} size="small">
                              {CASE_STATUS[item.status]?.label}
                            </Tag>
                          </Space>
                        }
                        description={item.title}
                      />
                    </List.Item>
                  )}
                />
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

export default ProtectionList
