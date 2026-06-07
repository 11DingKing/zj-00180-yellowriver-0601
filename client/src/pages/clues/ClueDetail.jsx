import React, { useState, useEffect } from 'react'
import { Row, Col, Card, Descriptions, Tag, Space, Button, Modal, Select, Form, Input, message } from 'antd'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeftOutlined,
  SendOutlined,
  FileTextOutlined,
} from '@ant-design/icons'
import { clueAPI, caseAPI } from '../../utils/api.js'
import { CLUE_STATUS } from '../../utils/constants.js'

const { Option } = Select
const { TextArea } = Input

function ClueDetail() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [loading, setLoading] = useState(false)
  const [clueData, setClueData] = useState(null)
  const [statusModalVisible, setStatusModalVisible] = useState(false)
  const [fileCaseModalVisible, setFileCaseModalVisible] = useState(false)
  const [form] = Form.useForm()
  const [caseForm] = Form.useForm()

  useEffect(() => {
    loadClueDetail()
  }, [id])

  const loadClueDetail = async () => {
    setLoading(true)
    try {
      const data = await clueAPI.getDetail(id)
      setClueData(data)
    } catch (error) {
      console.error('Failed to load clue detail:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async (values) => {
    try {
      await clueAPI.updateStatus(id, values)
      message.success('状态更新成功')
      setStatusModalVisible(false)
      form.resetFields()
      loadClueDetail()
    } catch (error) {
      console.error('Failed to update status:', error)
    }
  }

  const handleFileCase = async (values) => {
    try {
      const res = await caseAPI.create({
        ...values,
        clueId: id,
        filingDate: values.filingDate,
      })
      message.success('立案成功')
      setFileCaseModalVisible(false)
      caseForm.resetFields()
      navigate(`/cases/${res.id}`)
    } catch (error) {
      console.error('Failed to file case:', error)
    }
  }

  const getNextStatusOptions = (currentStatus) => {
    const flow = {
      pending: ['reviewing', 'rejected'],
      reviewing: ['transferred', 'rejected', 'filed'],
      transferred: ['filed', 'rejected'],
      filed: [],
      rejected: [],
    }
    return flow[currentStatus] || []
  }

  if (!clueData) {
    return <div>加载中...</div>
  }

  const availableStatuses = getNextStatusOptions(clueData.status)

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/clues')}
          style={{ marginBottom: 16 }}
        >
          返回列表
        </Button>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ margin: 0, marginBottom: 8 }}>{clueData.title}</h2>
            <Space>
              <Tag color={CLUE_STATUS[clueData.status]?.color}>
                {CLUE_STATUS[clueData.status]?.label}
              </Tag>
              <Tag color="blue">{clueData.source}</Tag>
            </Space>
          </div>
          <Space>
            {availableStatuses.length > 0 && (
              <Button
                type="primary"
                onClick={() => setStatusModalVisible(true)}
              >
                更新状态
              </Button>
            )}
            {clueData.status === 'reviewing' && (
              <Button
                icon={<FileTextOutlined />}
                onClick={() => setFileCaseModalVisible(true)}
              >
                登记立案
              </Button>
            )}
          </Space>
        </div>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <div className="chart-card" style={{ marginBottom: 16 }}>
            <div className="title">线索详情</div>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="来源">{clueData.source}</Descriptions.Item>
              <Descriptions.Item label="提交部门">{clueData.sourceDepartment}</Descriptions.Item>
              <Descriptions.Item label="提交人">{clueData.submitterName || '-'}</Descriptions.Item>
              <Descriptions.Item label="处理人">{clueData.handlerName || '-'}</Descriptions.Item>
              <Descriptions.Item label="提交时间">{clueData.submittedAt}</Descriptions.Item>
              <Descriptions.Item label="处理时间">{clueData.handledAt || '-'}</Descriptions.Item>
              {clueData.caseId && (
                <Descriptions.Item label="关联案件" span={2}>
                  <a onClick={() => navigate(`/cases/${clueData.caseId}`)}>
                    {clueData.caseNumber} - {clueData.caseTitle}
                  </a>
                </Descriptions.Item>
              )}
              <Descriptions.Item label="线索详情" span={2}>
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                  {clueData.description}
                </div>
              </Descriptions.Item>
            </Descriptions>
          </div>
        </Col>

        <Col xs={24} lg={8}>
          <div className="chart-card">
            <div className="title">操作记录</div>
            <Space direction="vertical" style={{ width: '100%' }}>
              <div style={{ padding: '12px 0', borderBottom: '1px solid #f0f0f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 500 }}>线索提交</span>
                  <Tag color="blue">pending</Tag>
                </div>
                <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                  {clueData.submitterName || '提交人'} · {clueData.submittedAt}
                </div>
              </div>
              {clueData.handlerName && (
                <div style={{ padding: '12px 0', borderBottom: '1px solid #f0f0f0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontWeight: 500 }}>
                      {CLUE_STATUS[clueData.status]?.label}
                    </span>
                    <Tag color={CLUE_STATUS[clueData.status]?.color}>
                      {clueData.status}
                    </Tag>
                  </div>
                  <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                    {clueData.handlerName} · {clueData.handledAt}
                  </div>
                </div>
              )}
            </Space>
          </div>
        </Col>
      </Row>

      <Modal
        title="更新线索状态"
        open={statusModalVisible}
        onCancel={() => setStatusModalVisible(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleStatusUpdate}
        >
          <Form.Item
            name="status"
            label="目标状态"
            rules={[{ required: true, message: '请选择状态' }]}
          >
            <Select placeholder="请选择要更新的状态">
              {availableStatuses.map(status => (
                <Option key={status} value={status}>
                  {CLUE_STATUS[status]?.label}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="remark"
            label="备注"
          >
            <TextArea rows={3} placeholder="请输入备注信息" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">确认更新</Button>
              <Button onClick={() => setStatusModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="登记立案"
        open={fileCaseModalVisible}
        onCancel={() => setFileCaseModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={caseForm}
          layout="vertical"
          onFinish={handleFileCase}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="caseNumber"
                label="案号"
                rules={[{ required: true, message: '请输入案号' }]}
              >
                <Input placeholder="如：(2024) 环民初字第001号" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="courtId"
                label="承办法庭"
                rules={[{ required: true, message: '请选择承办法庭' }]}
              >
                <Select placeholder="请选择承办法庭">
                  <Option value="1">黄河流域第一巡回法庭（青海）</Option>
                  <Option value="6">黄河流域第六巡回法庭（陕西）</Option>
                  <Option value="7">黄河流域第七巡回法庭（河南）</Option>
                  <Option value="8">黄河流域第八巡回法庭（山东）</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="title"
            label="案件名称"
            rules={[{ required: true, message: '请输入案件名称' }]}
            initialValue={clueData.title}
          >
            <Input placeholder="请输入案件名称" />
          </Form.Item>
          <Form.Item
            name="type"
            label="案由"
            rules={[{ required: true, message: '请选择案由' }]}
          >
            <Select placeholder="请选择案由">
              <Option value="water_pollution">水污染</Option>
              <Option value="soil_pollution">土壤污染</Option>
              <Option value="illegal_mining">非法采矿</Option>
              <Option value="deforestation">滥伐林木</Option>
              <Option value="wildlife_protection">野生动物保护</Option>
              <Option value="wetland_destruction">湿地破坏</Option>
              <Option value="other">其他</Option>
            </Select>
          </Form.Item>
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
          <Form.Item
            name="filingDate"
            label="立案日期"
            rules={[{ required: true, message: '请选择立案日期' }]}
          >
            <Input type="date" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="description"
            label="案情描述"
            initialValue={clueData.description}
          >
            <TextArea rows={3} placeholder="请输入案情描述" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">立案</Button>
              <Button onClick={() => setFileCaseModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ClueDetail
