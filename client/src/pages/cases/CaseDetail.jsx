import React, { useState, useEffect } from 'react'
import { Row, Col, Card, Descriptions, Tag, Space, Button, Timeline, Modal, Select, Form, Input, message } from 'antd'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeftOutlined,
  FileTextOutlined,
  ToolOutlined,
  SendOutlined,
} from '@ant-design/icons'
import { caseAPI, restorationAPI } from '../../utils/api.js'
import { CASE_STATUS, CASE_TYPES, RESTORATION_STATUS } from '../../utils/constants.js'

const { Option } = Select

function CaseDetail() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [loading, setLoading] = useState(false)
  const [caseData, setCaseData] = useState(null)
  const [statusModalVisible, setStatusModalVisible] = useState(false)
  const [restorationModalVisible, setRestorationModalVisible] = useState(false)
  const [form] = Form.useForm()
  const [restorationForm] = Form.useForm()

  useEffect(() => {
    loadCaseDetail()
  }, [id])

  const loadCaseDetail = async () => {
    setLoading(true)
    try {
      const data = await caseAPI.getDetail(id)
      setCaseData(data)
    } catch (error) {
      console.error('Failed to load case detail:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async (values) => {
    try {
      await caseAPI.updateStatus(id, values)
      message.success('状态更新成功')
      setStatusModalVisible(false)
      form.resetFields()
      loadCaseDetail()
    } catch (error) {
      console.error('Failed to update status:', error)
    }
  }

  const handleCreateRestoration = async (values) => {
    try {
      await restorationAPI.create({
        ...values,
        caseId: id,
        deadline: values.deadline?.format('YYYY-MM-DD'),
      })
      message.success('修复记录创建成功')
      setRestorationModalVisible(false)
      restorationForm.resetFields()
      loadCaseDetail()
    } catch (error) {
      console.error('Failed to create restoration:', error)
    }
  }

  const getNextStatusOptions = (currentStatus) => {
    const flow = {
      filing: ['assigned'],
      assigned: ['hearing'],
      hearing: ['judgment'],
      judgment: ['restoration', 'closed'],
      restoration: ['completed'],
      completed: ['closed'],
    }
    return flow[currentStatus] || []
  }

  if (!caseData) {
    return <div>加载中...</div>
  }

  const progressItems = caseData.progress?.map((p, idx) => ({
    color: CASE_STATUS[p.status]?.color,
    children: (
      <div>
        <div style={{ fontWeight: 500 }}>{CASE_STATUS[p.status]?.label}</div>
        <div style={{ color: '#666', fontSize: 12 }}>{p.operatorName} · {p.createdAt}</div>
        {p.remark && <div style={{ fontSize: 12, marginTop: 4 }}>{p.remark}</div>}
      </div>
    ),
  })) || []

  const availableStatuses = getNextStatusOptions(caseData.status)

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/cases')}
          style={{ marginBottom: 16 }}
        >
          返回列表
        </Button>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ margin: 0, marginBottom: 8 }}>{caseData.title}</h2>
            <Space>
              <Tag color="blue">{caseData.caseNumber}</Tag>
              <Tag color={CASE_TYPES[caseData.type]?.color}>
                {CASE_TYPES[caseData.type]?.label}
              </Tag>
              <Tag color={CASE_STATUS[caseData.status]?.color}>
                {CASE_STATUS[caseData.status]?.label}
              </Tag>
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
            {caseData.status === 'judgment' && !caseData.restoration && (
              <Button
                icon={<ToolOutlined />}
                onClick={() => setRestorationModalVisible(true)}
              >
                创建修复方案
              </Button>
            )}
          </Space>
        </div>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <div className="chart-card" style={{ marginBottom: 16 }}>
            <div className="title">案件详情</div>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="案号">{caseData.caseNumber}</Descriptions.Item>
              <Descriptions.Item label="案由">{CASE_TYPES[caseData.type]?.label}</Descriptions.Item>
              <Descriptions.Item label="承办法庭">{caseData.courtName}</Descriptions.Item>
              <Descriptions.Item label="承办法官">{caseData.judgeName || '-'}</Descriptions.Item>
              <Descriptions.Item label="原告">{caseData.plaintiff}</Descriptions.Item>
              <Descriptions.Item label="被告">{caseData.defendant}</Descriptions.Item>
              <Descriptions.Item label="涉案金额">{caseData.amount ? `${caseData.amount} 万元` : '-'}</Descriptions.Item>
              <Descriptions.Item label="立案日期">{caseData.filingDate}</Descriptions.Item>
              <Descriptions.Item label="开庭日期">{caseData.hearingDate || '-'}</Descriptions.Item>
              <Descriptions.Item label="裁判日期">{caseData.judgmentDate || '-'}</Descriptions.Item>
              {caseData.clueId && (
                <Descriptions.Item label="关联线索">
                  <a onClick={() => navigate(`/clues/${caseData.clueId}`)}>
                    {caseData.clueTitle || `线索 #${caseData.clueId}`}
                  </a>
                </Descriptions.Item>
              )}
              <Descriptions.Item label="结案日期" span={2}>{caseData.closedDate || '-'}</Descriptions.Item>
              <Descriptions.Item label="案情描述" span={2}>
                {caseData.description || '-'}
              </Descriptions.Item>
            </Descriptions>
          </div>

          <div className="chart-card">
            <div className="title">案件办理进度</div>
            <div className="case-detail-progress">
              <Timeline
                mode="left"
                items={progressItems}
              />
            </div>
          </div>
        </Col>

        <Col xs={24} lg={8}>
          {caseData.restoration && (
            <div className="chart-card" style={{ marginBottom: 16 }}>
              <div className="title">
                <Space>
                  <ToolOutlined />
                  生态修复
                </Space>
              </div>
              <Space direction="vertical" style={{ width: '100%' }}>
                <div>
                  <div style={{ color: '#666', fontSize: 12 }}>修复类型</div>
                  <div style={{ fontWeight: 500 }}>{caseData.restoration.type}</div>
                </div>
                <div>
                  <div style={{ color: '#666', fontSize: 12 }}>修复地点</div>
                  <div>{caseData.restoration.location}</div>
                </div>
                <div>
                  <div style={{ color: '#666', fontSize: 12 }}>修复面积</div>
                  <div>{caseData.restoration.area || '-'} 亩</div>
                </div>
                <div>
                  <div style={{ color: '#666', fontSize: 12 }}>赔偿金额</div>
                  <div style={{ fontSize: 18, fontWeight: 'bold', color: '#faad14' }}>
                    ¥{caseData.restoration.amount} 万元
                  </div>
                </div>
                <div>
                  <div style={{ color: '#666', fontSize: 12 }}>已到账</div>
                  <div style={{ fontSize: 18, fontWeight: 'bold', color: '#52c41a' }}>
                    ¥{caseData.restoration.paidAmount || 0} 万元
                  </div>
                </div>
                <div>
                  <div style={{ color: '#666', fontSize: 12 }}>履行截止日期</div>
                  <div>
                    {caseData.restoration.deadline}
                    <Tag color={RESTORATION_STATUS[caseData.restoration.status]?.color} style={{ marginLeft: 8 }}>
                      {RESTORATION_STATUS[caseData.restoration.status]?.label}
                    </Tag>
                  </div>
                </div>
                <div>
                  <div style={{ color: '#666', fontSize: 12 }}>修复描述</div>
                  <div style={{ fontSize: 12 }}>{caseData.restoration.description || '-'}</div>
                </div>
                <Button
                  type="primary"
                  block
                  onClick={() => navigate(`/restorations/${caseData.restoration.id}`)}
                >
                  查看修复详情
                </Button>
              </Space>
            </div>
          )}

          <div className="chart-card">
            <div className="title">相关数据</div>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button
                block
                icon={<FileTextOutlined />}
                onClick={() => navigate(`/cases?courtId=${caseData.courtId}`)}
              >
                查看该法庭其他案件
              </Button>
              {caseData.clueId && (
                <Button
                  block
                  icon={<SendOutlined />}
                  onClick={() => navigate(`/clues/${caseData.clueId}`)}
                >
                  查看关联线索
                </Button>
              )}
            </Space>
          </div>
        </Col>
      </Row>

      <Modal
        title="更新案件状态"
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
                  {CASE_STATUS[status]?.label}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="remark"
            label="备注"
          >
            <Input.TextArea rows={3} placeholder="请输入备注信息" />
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
        title="创建生态修复方案"
        open={restorationModalVisible}
        onCancel={() => setRestorationModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form
          form={restorationForm}
          layout="vertical"
          onFinish={handleCreateRestoration}
        >
          <Form.Item
            name="type"
            label="修复类型"
            rules={[{ required: true, message: '请输入修复类型' }]}
          >
            <Input placeholder="如：植被恢复、水质治理等" />
          </Form.Item>
          <Form.Item
            name="location"
            label="修复地点"
            rules={[{ required: true, message: '请输入修复地点' }]}
          >
            <Input placeholder="请输入修复地点" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="area"
                label="修复面积（亩）"
              >
                <Input type="number" placeholder="请输入修复面积" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="amount"
                label="赔偿金额（万元）"
                rules={[{ required: true, message: '请输入赔偿金额' }]}
              >
                <Input type="number" placeholder="请输入赔偿金额" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="deadline"
            label="履行截止日期"
            rules={[{ required: true, message: '请选择截止日期' }]}
          >
            <Input type="date" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="description"
            label="修复方案描述"
          >
            <Input.TextArea rows={3} placeholder="请描述修复方案" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">创建</Button>
              <Button onClick={() => setRestorationModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default CaseDetail
