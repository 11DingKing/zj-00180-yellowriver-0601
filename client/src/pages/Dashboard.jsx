import React, { useState, useEffect } from 'react'
import { Row, Col, Card, Table, Tag, Space, Button } from 'antd'
import { useNavigate } from 'react-router-dom'
import ReactECharts from 'echarts-for-react'
import {
  FileTextOutlined,
  ToolOutlined,
  SendOutlined,
  MonitorOutlined,
  SafetyOutlined,
  ReloadOutlined,
} from '@ant-design/icons'
import { dashboardAPI } from '../utils/api.js'
import { CASE_STATUS, CASE_TYPES, PROTECTION_STATUS } from '../utils/constants.js'

function Dashboard() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [overview, setOverview] = useState({})
  const [casesByCourt, setCasesByCourt] = useState([])
  const [casesByType, setCasesByType] = useState([])
  const [casesTrend, setCasesTrend] = useState([])
  const [restorationRate, setRestorationRate] = useState([])
  const [protectionStatus, setProtectionStatus] = useState([])
  const [crossRegionTransfer, setCrossRegionTransfer] = useState([])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [
        overviewData,
        byCourtData,
        byTypeData,
        trendData,
        restoRateData,
        protectionData,
        transferData,
      ] = await Promise.all([
        dashboardAPI.getOverview(),
        dashboardAPI.getCasesByCourt(),
        dashboardAPI.getCasesByType(),
        dashboardAPI.getCasesTrend(),
        dashboardAPI.getRestorationRate(),
        dashboardAPI.getProtectionStatus(),
        dashboardAPI.getCrossRegionTransfer(),
      ])
      setOverview(overviewData)
      setCasesByCourt(byCourtData)
      setCasesByType(byTypeData)
      setCasesTrend(trendData)
      setRestorationRate(restoRateData)
      setProtectionStatus(protectionData)
      setCrossRegionTransfer(transferData)
    } catch (error) {
      console.error('Failed to load dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    {
      label: '案件总数',
      value: overview.totalCases || 0,
      subValue: `待办 ${overview.pendingCases || 0}`,
      color: 'blue',
      icon: <FileTextOutlined />,
      onClick: () => navigate('/cases'),
    },
    {
      label: '修复项目',
      value: overview.totalRestorations || 0,
      subValue: `履行率 ${overview.restorationRate || 0}%`,
      color: 'green',
      icon: <ToolOutlined />,
      onClick: () => navigate('/restorations'),
    },
    {
      label: '待处理线索',
      value: overview.pendingClues || 0,
      subValue: '跨部门协作',
      color: 'orange',
      icon: <SendOutlined />,
      onClick: () => navigate('/clues'),
    },
    {
      label: '监测点',
      value: overview.monitoringPoints || 0,
      subValue: `保护对象 ${overview.protectionObjects || 0} 个`,
      color: 'cyan',
      icon: <MonitorOutlined />,
      onClick: () => navigate('/monitoring'),
    },
  ]

  const trendChart = {
    tooltip: {
      trigger: 'axis',
    },
    legend: {
      data: ['受理', '审结'],
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: casesTrend.map(d => d.month),
    },
    yAxis: {
      type: 'value',
    },
    series: [
      {
        name: '受理',
        type: 'line',
        smooth: true,
        data: casesTrend.map(d => d.filing),
        itemStyle: { color: '#1677ff' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(22, 119, 255, 0.3)' },
              { offset: 1, color: 'rgba(22, 119, 255, 0.05)' },
            ],
          },
        },
      },
      {
        name: '审结',
        type: 'line',
        smooth: true,
        data: casesTrend.map(d => d.closed),
        itemStyle: { color: '#52c41a' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(82, 196, 26, 0.3)' },
              { offset: 1, color: 'rgba(82, 196, 26, 0.05)' },
            ],
          },
        },
      },
    ],
  }

  const typeChart = {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} ({d}%)',
    },
    legend: {
      type: 'scroll',
      orient: 'horizontal',
      bottom: 0,
      textStyle: { fontSize: 11 },
    },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#fff',
          borderWidth: 2,
        },
        label: {
          show: false,
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 14,
            fontWeight: 'bold',
          },
        },
        data: casesByType.map(d => ({
          value: d.count,
          name: CASE_TYPES[d.type]?.label || d.type,
        })),
      },
    ],
  }

  const restorationChart = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow',
      },
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true,
    },
    xAxis: {
      type: 'value',
      max: 100,
      axisLabel: {
        formatter: '{value}%',
      },
    },
    yAxis: {
      type: 'category',
      data: restorationRate.map(d => d.name),
      axisLabel: {
        fontSize: 10,
        width: 100,
        overflow: 'truncate',
      },
    },
    series: [
      {
        type: 'bar',
        data: restorationRate.map(d => ({
          value: d.rate,
          itemStyle: {
            color: d.rate >= 80 ? '#52c41a' : d.rate >= 60 ? '#faad14' : '#ff4d4f',
          },
        })),
        label: {
          show: true,
          position: 'right',
          formatter: '{c}%',
        },
        barWidth: 20,
      },
    ],
  }

  const courtColumns = [
    {
      title: '法庭',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <Space>
          {text}
          <Tag color="blue" size="small">{record.region}</Tag>
        </Space>
      ),
    },
    {
      title: '案件总数',
      dataIndex: 'total',
      key: 'total',
      sorter: (a, b) => a.total - b.total,
    },
    {
      title: '待办',
      dataIndex: 'pending',
      key: 'pending',
      render: (val) => <Tag color="orange">{val}</Tag>,
    },
    {
      title: '已完成',
      dataIndex: 'completed',
      key: 'completed',
      render: (val) => <Tag color="green">{val}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button type="link" size="small" onClick={() => navigate(`/cases?courtId=${record.id}`)}>
          查看案件
        </Button>
      ),
    },
  ]

  const transferChart = {
    tooltip: {
      trigger: 'axis',
    },
    legend: {
      bottom: 0,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: crossRegionTransfer.map(d => d.month),
    },
    yAxis: {
      type: 'value',
    },
    series: Object.keys(crossRegionTransfer[0] || {})
      .filter(k => k !== 'month' && k !== 'total')
      .map((dept, idx) => ({
        name: dept,
        type: 'bar',
        stack: 'total',
        data: crossRegionTransfer.map(d => d[dept] || 0),
        itemStyle: {
          color: ['#1677ff', '#52c41a', '#faad14', '#722ed1', '#eb2f96'][idx % 5],
        },
      })),
  }

  const protectionChart = {
    tooltip: {
      trigger: 'item',
    },
    series: [
      {
        type: 'pie',
        radius: '60%',
        data: protectionStatus.map(d => ({
          value: d.count,
          name: PROTECTION_STATUS[d.status]?.label || d.status,
          itemStyle: {
            color: PROTECTION_STATUS[d.status]?.color === 'green' ? '#52c41a'
              : PROTECTION_STATUS[d.status]?.color === 'orange' ? '#faad14'
              : '#ff4d4f',
          },
        })),
        label: {
          show: true,
          formatter: '{b}: {c}',
        },
      },
    ],
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ margin: 0 }}>综合驾驶舱</h2>
        <Button icon={<ReloadOutlined />} onClick={loadData} loading={loading}>
          刷新
        </Button>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {statCards.map((card, idx) => (
          <Col xs={24} sm={12} lg={6} key={idx}>
            <div
              className={`stat-card ${card.color}`}
              onClick={card.onClick}
              style={{ cursor: 'pointer' }}
            >
              <div style={{ fontSize: 36, marginBottom: 8 }}>{card.icon}</div>
              <div className="value">{card.value}</div>
              <div className="label">{card.label}</div>
              <div style={{ fontSize: 12, opacity: 0.8, marginTop: 4 }}>{card.subValue}</div>
            </div>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <div className="chart-card">
            <div className="title">案件受理审结趋势（近12个月）</div>
            <ReactECharts option={trendChart} style={{ height: 300 }} />
          </div>
        </Col>
        <Col xs={24} lg={10}>
          <div className="chart-card">
            <div className="title">案由分布</div>
            <ReactECharts option={typeChart} style={{ height: 300 }} />
          </div>
        </Col>

        <Col xs={24} lg={14}>
          <div className="chart-card">
            <div className="title">各法庭案件统计</div>
            <Table
              columns={courtColumns}
              dataSource={casesByCourt}
              rowKey="id"
              size="small"
              pagination={false}
            />
          </div>
        </Col>
        <Col xs={24} lg={10}>
          <div className="chart-card">
            <div className="title">修复履行率（各法庭）</div>
            <ReactECharts option={restorationChart} style={{ height: 400 }} />
          </div>
        </Col>

        <Col xs={24} lg={12}>
          <div className="chart-card">
            <div className="title">跨区移送线索趋势（近6个月）</div>
            <ReactECharts option={transferChart} style={{ height: 300 }} />
          </div>
        </Col>
        <Col xs={24} lg={12}>
          <div className="chart-card">
            <div className="title">重点保护对象状态</div>
            <ReactECharts option={protectionChart} style={{ height: 300 }} />
          </div>
        </Col>
      </Row>
    </div>
  )
}

export default Dashboard
