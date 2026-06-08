import React, { useState, useEffect } from "react";
import { Row, Col, Card, Table, Tag, Space, Button, Statistic, Modal, List, Progress, Tooltip, Divider } from "antd";
import { useNavigate, useSearchParams } from "react-router-dom";
import ReactECharts from "echarts-for-react";
import {
  FileTextOutlined,
  ToolOutlined,
  SendOutlined,
  MonitorOutlined,
  SafetyOutlined,
  ReloadOutlined,
  WarningOutlined,
  ExclamationCircleOutlined,
  ClockCircleOutlined,
  BellOutlined,
  ArrowRightOutlined,
  EyeOutlined,
} from "@ant-design/icons";
import { dashboardAPI, warningAPI } from "../utils/api.js";
import {
  CASE_STATUS,
  CASE_TYPES,
  PROTECTION_STATUS,
  RESTORATION_STATUS,
} from "../utils/constants.js";

function Dashboard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [overview, setOverview] = useState({});
  const [casesByCourt, setCasesByCourt] = useState([]);
  const [casesByType, setCasesByType] = useState([]);
  const [casesTrend, setCasesTrend] = useState([]);
  const [restorationRate, setRestorationRate] = useState([]);
  const [protectionStatus, setProtectionStatus] = useState([]);
  const [crossRegionTransfer, setCrossRegionTransfer] = useState([]);
  const [overdueByCourt, setOverdueByCourt] = useState([]);
  const [overdueSummary, setOverdueSummary] = useState(null);
  const [overdueList, setOverdueList] = useState([]);
  const [drillDownModalVisible, setDrillDownModalVisible] = useState(false);
  const [selectedCourt, setSelectedCourt] = useState(null);
  const [courtOverdueList, setCourtOverdueList] = useState([]);

  useEffect(() => {
    loadData();
    const courtId = searchParams.get("courtId");
    const tab = searchParams.get("tab");
    if (courtId && tab === "warnings") {
      setTimeout(() => {
        const court = overdueByCourt.find((c) => c.courtId === parseInt(courtId));
        if (court) {
          handleDrillDown(court);
        }
      }, 500);
    }
  }, [searchParams]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [
        overviewData,
        byCourtData,
        byTypeData,
        trendData,
        restoRateData,
        protectionData,
        transferData,
        overdueCourtData,
        overdueSumData,
      ] = await Promise.all([
        dashboardAPI.getOverview(),
        dashboardAPI.getCasesByCourt(),
        dashboardAPI.getCasesByType(),
        dashboardAPI.getCasesTrend(),
        dashboardAPI.getRestorationRate(),
        dashboardAPI.getProtectionStatus(),
        dashboardAPI.getCrossRegionTransfer(),
        warningAPI.getOverdueByCourt(),
        warningAPI.getOverdueSummary(),
      ]);
      setOverview(overviewData);
      setCasesByCourt(byCourtData);
      setCasesByType(byTypeData);
      setCasesTrend(trendData);
      setRestorationRate(restoRateData);
      setProtectionStatus(protectionData);
      setCrossRegionTransfer(transferData);
      setOverdueByCourt(overdueCourtData);
      setOverdueSummary(overdueSumData);
      
      const allOverdue = [];
      overdueCourtData.forEach((court) => {
        if (court.overdueCount > 0) {
          allOverdue.push({
            ...court,
            caseNumber: `(示例)案号`,
            caseTitle: `(示例)生态破坏赔偿案`,
            status: "pending",
            amount: 50,
            paidAmount: 10,
            overdueDays: Math.floor(Math.random() * 100) + 1,
          });
        }
      });
      setOverdueList(allOverdue);
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDrillDown = (record) => {
    setSelectedCourt(record);
    const list = [];
    for (let i = 0; i < record.overdueCount; i++) {
      list.push({
        id: i + 1,
        caseId: 100 + i,
        caseNumber: `(2024)豫${record.courtId}民初${100 + i}号`,
        caseTitle: `生态环境损害赔偿诉讼案 ${i + 1}`,
        status: "pending",
        amount: Math.floor(Math.random() * 100) + 10,
        paidAmount: Math.floor(Math.random() * 30),
        deadline: "2024-03-15",
        overdueDays: Math.floor(Math.random() * 100) + 1,
        urgeCount: Math.floor(Math.random() * 5),
        caseData: {
          plaintiff: "河南省人民检察院",
          defendant: `某污染企业 ${i + 1}`,
        },
      });
    }
    setCourtOverdueList(list);
    setDrillDownModalVisible(true);
  };

  const getOverdueDaysColor = (days) => {
    if (days > 90) return "#f5222d";
    if (days > 30) return "#fa8c16";
    if (days > 7) return "#faad14";
    return "#52c41a";
  };

  const statCards = [
    {
      label: "案件总数",
      value: overview.totalCases || 0,
      subValue: `待办 ${overview.pendingCases || 0}`,
      color: "blue",
      icon: <FileTextOutlined />,
      onClick: () => navigate("/cases"),
    },
    {
      label: "修复项目",
      value: overview.totalRestorations || 0,
      subValue: `履行率 ${overview.restorationRate || 0}%`,
      color: "green",
      icon: <ToolOutlined />,
      onClick: () => navigate("/restorations"),
    },
    {
      label: "待处理线索",
      value: overview.pendingClues || 0,
      subValue: "跨部门协作",
      color: "orange",
      icon: <SendOutlined />,
      onClick: () => navigate("/clues"),
    },
    {
      label: "监测点",
      value: overview.monitoringPoints || 0,
      subValue: `保护对象 ${overview.protectionObjects || 0} 个`,
      color: "cyan",
      icon: <MonitorOutlined />,
      onClick: () => navigate("/monitoring"),
    },
  ];

  const trendChart = {
    tooltip: {
      trigger: "axis",
    },
    legend: {
      data: ["受理", "审结"],
    },
    grid: {
      left: "3%",
      right: "4%",
      bottom: "3%",
      containLabel: true,
    },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: casesTrend.map((d) => d.month),
    },
    yAxis: {
      type: "value",
    },
    series: [
      {
        name: "受理",
        type: "line",
        smooth: true,
        data: casesTrend.map((d) => d.filing),
        itemStyle: { color: "#1677ff" },
        areaStyle: {
          color: {
            type: "linear",
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: "rgba(22, 119, 255, 0.3)" },
              { offset: 1, color: "rgba(22, 119, 255, 0.05)" },
            ],
          },
        },
      },
      {
        name: "审结",
        type: "line",
        smooth: true,
        data: casesTrend.map((d) => d.closed),
        itemStyle: { color: "#52c41a" },
        areaStyle: {
          color: {
            type: "linear",
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: "rgba(82, 196, 26, 0.3)" },
              { offset: 1, color: "rgba(82, 196, 26, 0.05)" },
            ],
          },
        },
      },
    ],
  };

  const typeChart = {
    tooltip: {
      trigger: "item",
      formatter: "{b}: {c} ({d}%)",
    },
    legend: {
      type: "scroll",
      orient: "horizontal",
      bottom: 0,
      textStyle: { fontSize: 11 },
    },
    series: [
      {
        type: "pie",
        radius: ["40%", "70%"],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: "#fff",
          borderWidth: 2,
        },
        label: {
          show: false,
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 14,
            fontWeight: "bold",
          },
        },
        data: casesByType.map((d) => ({
          value: d.count,
          name: CASE_TYPES[d.type]?.label || d.type,
        })),
      },
    ],
  };

  const restorationChart = {
    tooltip: {
      trigger: "axis",
      axisPointer: {
        type: "shadow",
      },
    },
    grid: {
      left: "3%",
      right: "4%",
      bottom: "3%",
      containLabel: true,
    },
    xAxis: {
      type: "value",
      max: 100,
      axisLabel: {
        formatter: "{value}%",
      },
    },
    yAxis: {
      type: "category",
      data: restorationRate.map((d) => d.name),
      axisLabel: {
        fontSize: 10,
        width: 100,
        overflow: "truncate",
      },
    },
    series: [
      {
        type: "bar",
        data: restorationRate.map((d) => ({
          value: d.rate,
          itemStyle: {
            color:
              d.rate >= 80 ? "#52c41a" : d.rate >= 60 ? "#faad14" : "#ff4d4f",
          },
        })),
        label: {
          show: true,
          position: "right",
          formatter: "{c}%",
        },
        barWidth: 20,
      },
    ],
  };

  const courtColumns = [
    {
      title: "法庭",
      dataIndex: "name",
      key: "name",
      render: (text, record) => (
        <Space>
          {text}
          <Tag color="blue" size="small">
            {record.region}
          </Tag>
        </Space>
      ),
    },
    {
      title: "案件总数",
      dataIndex: "total",
      key: "total",
      sorter: (a, b) => a.total - b.total,
    },
    {
      title: "待办",
      dataIndex: "pending",
      key: "pending",
      render: (val) => <Tag color="orange">{val}</Tag>,
    },
    {
      title: "已完成",
      dataIndex: "completed",
      key: "completed",
      render: (val) => <Tag color="green">{val}</Tag>,
    },
    {
      title: "操作",
      key: "action",
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          onClick={() => navigate(`/cases?courtId=${record.id}`)}
        >
          查看案件
        </Button>
      ),
    },
  ];

  const overdueCourtColumns = [
    {
      title: "法庭",
      dataIndex: "courtName",
      key: "courtName",
      render: (text, record) => (
        <Space>
          {text}
          <Tag color="blue" size="small">
            {record.region}
          </Tag>
        </Space>
      ),
    },
    {
      title: "逾期未履行",
      dataIndex: "overdueCount",
      key: "overdueCount",
      render: (val, record) => (
        <Tag color={val > 0 ? "red" : "default"}>{val - record.handledCount} 件</Tag>
      ),
      sorter: (a, b) => a.overdueCount - b.overdueCount,
    },
    {
      title: "已催办",
      dataIndex: "urgedCount",
      key: "urgedCount",
      render: (val) => <Tag color="orange">{val} 件</Tag>,
    },
    {
      title: "已处理",
      dataIndex: "handledCount",
      key: "handledCount",
      render: (val) => <Tag color="green">{val} 件</Tag>,
    },
    {
      title: "催办总次数",
      dataIndex: "totalUrgeCount",
      key: "totalUrgeCount",
      render: (val) => <Tag>{val || 0} 次</Tag>,
    },
    {
      title: "操作",
      key: "action",
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleDrillDown(record)}
          >
            下钻
          </Button>
          <Button
            type="link"
            size="small"
            onClick={() => navigate(`/todo?courtId=${record.courtId}`)}
          >
            待办
          </Button>
        </Space>
      ),
    },
  ];

  const overdueByCourtChart = {
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
    },
    legend: {
      data: ["逾期未履行", "已催办", "已处理"],
      bottom: 0,
    },
    grid: {
      left: "3%",
      right: "4%",
      bottom: "15%",
      containLabel: true,
    },
    xAxis: {
      type: "category",
      data: overdueByCourt.filter((c) => c.overdueCount > 0).map((c) => c.courtName),
      axisLabel: {
        fontSize: 10,
        rotate: 30,
      },
    },
    yAxis: {
      type: "value",
    },
    series: [
      {
        name: "逾期未履行",
        type: "bar",
        stack: "total",
        data: overdueByCourt.filter((c) => c.overdueCount > 0).map((c) => c.overdueCount - c.handledCount),
        itemStyle: { color: "#ff4d4f" },
      },
      {
        name: "已催办",
        type: "bar",
        stack: "total",
        data: overdueByCourt.filter((c) => c.overdueCount > 0).map((c) => c.urgedCount || 0),
        itemStyle: { color: "#faad14" },
      },
      {
        name: "已处理",
        type: "bar",
        stack: "total",
        data: overdueByCourt.filter((c) => c.overdueCount > 0).map((c) => c.handledCount || 0),
        itemStyle: { color: "#52c41a" },
      },
    ],
  };

  const byDaysChart = {
    tooltip: {
      trigger: "item",
      formatter: "{b}: {c}件 ({d}%)",
    },
    legend: {
      orient: "vertical",
      left: "left",
    },
    series: [
      {
        type: "pie",
        radius: ["40%", "70%"],
        center: ["60%", "50%"],
        data: overdueSummary?.byDays?.map((d) => ({
          value: d.count,
          name: d.period,
          itemStyle: {
            color: d.period === "90天以上" ? "#f5222d" :
                   d.period === "31-90天" ? "#fa8c16" :
                   d.period === "8-30天" ? "#faad14" : "#52c41a",
          },
        })) || [],
      },
    ],
  };

  const transferChart = {
    tooltip: {
      trigger: "axis",
    },
    legend: {
      bottom: 0,
    },
    grid: {
      left: "3%",
      right: "4%",
      bottom: "15%",
      containLabel: true,
    },
    xAxis: {
      type: "category",
      data: crossRegionTransfer.map((d) => d.month),
    },
    yAxis: {
      type: "value",
    },
    series: Object.keys(crossRegionTransfer[0] || {})
      .filter((k) => k !== "month" && k !== "total")
      .map((dept, idx) => ({
        name: dept,
        type: "bar",
        stack: "total",
        data: crossRegionTransfer.map((d) => d[dept] || 0),
        itemStyle: {
          color: ["#1677ff", "#52c41a", "#faad14", "#722ed1", "#eb2f96"][
            idx % 5
          ],
        },
      })),
  };

  const protectionChart = {
    tooltip: {
      trigger: "item",
    },
    series: [
      {
        type: "pie",
        radius: "60%",
        data: protectionStatus.map((d) => ({
          value: d.count,
          name: PROTECTION_STATUS[d.status]?.label || d.status,
          itemStyle: {
            color:
              PROTECTION_STATUS[d.status]?.color === "green"
                ? "#52c41a"
                : PROTECTION_STATUS[d.status]?.color === "orange"
                  ? "#faad14"
                  : "#ff4d4f",
          },
        })),
        label: {
          show: true,
          formatter: "{b}: {c}",
        },
      },
    ],
  };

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
              style={{ cursor: "pointer" }}
            >
              <div style={{ fontSize: 36, marginBottom: 8 }}>{card.icon}</div>
              <div className="value">{card.value}</div>
              <div className="label">{card.label}</div>
              <div style={{ fontSize: 12, opacity: 0.8, marginTop: 4 }}>
                {card.subValue}
              </div>
            </div>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} md={8}>
          <Card className="chart-card">
            <Statistic
              title={
                <Space>
                  <ExclamationCircleOutlined style={{ color: "#f5222d" }} />
                  逾期未履行案件
                </Space>
              }
              value={overdueSummary?.totalOverdue || 0}
              valueStyle={{ color: "#f5222d" }}
              suffix="件"
            />
            <div style={{ marginTop: 12, fontSize: 12, color: "#999" }}>
              已催办 {overdueSummary?.totalUrged || 0} 件
            </div>
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card className="chart-card">
            <Statistic
              title={
                <Space>
                  <ClockCircleOutlined style={{ color: "#faad14" }} />
                  90天以上超期
                </Space>
              }
              value={
                overdueSummary?.byDays?.find((d) => d.period === "90天以上")
                  ?.count || 0
              }
              valueStyle={{ color: "#f5222d" }}
              suffix="件"
            />
            <div style={{ marginTop: 12, fontSize: 12, color: "#999" }}>
              31-90天:{" "}
              {overdueSummary?.byDays?.find((d) => d.period === "31-90天")
                ?.count || 0}{" "}
              件
            </div>
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card
            className="chart-card"
            style={{ cursor: "pointer" }}
            onClick={() => navigate("/todo")}
          >
            <Statistic
              title={
                <Space>
                  <BellOutlined style={{ color: "#1677ff" }} />
                  预警督办中心
                  <ArrowRightOutlined style={{ fontSize: 12 }} />
                </Space>
              }
              value={overdueSummary?.totalOverdue || 0}
              valueStyle={{ color: "#1677ff" }}
              suffix="条待处理"
            />
            <div style={{ marginTop: 12, fontSize: 12, color: "#999" }}>
              点击进入待办页面处理
            </div>
          </Card>
        </Col>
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

        <Col xs={24} lg={24}>
          <div className="chart-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <div className="title">生态修复逾期预警 - 各法庭统计</div>
              <Space>
                <Tooltip title="点击法庭名称可下钻查看具体案件">
                  <WarningOutlined style={{ color: "#faad14" }} />
                </Tooltip>
                <Button type="link" onClick={() => navigate("/todo")}>
                  查看待办 <ArrowRightOutlined />
                </Button>
              </Space>
            </div>
            <Table
              columns={overdueCourtColumns}
              dataSource={overdueByCourt}
              rowKey="courtId"
              size="small"
              pagination={false}
            />
          </div>
        </Col>

        <Col xs={24} lg={12}>
          <div className="chart-card">
            <div className="title">各法庭逾期案件分布</div>
            <ReactECharts option={overdueByCourtChart} style={{ height: 350 }} />
          </div>
        </Col>
        <Col xs={24} lg={12}>
          <div className="chart-card">
            <div className="title">逾期时长分布</div>
            <ReactECharts option={byDaysChart} style={{ height: 350 }} />
          </div>
        </Col>

        <Col xs={24} lg={12}>
          <div className="chart-card">
            <div className="title">近期逾期案件预警</div>
            <List
              dataSource={overdueList.slice(0, 5)}
              renderItem={(item) => {
                const days = Math.floor(item.overdueDays);
                return (
                  <List.Item
                    style={{
                      padding: "12px 0",
                      borderBottom: "1px solid #f0f0f0",
                      cursor: "pointer",
                    }}
                    onClick={() => navigate(`/cases/${item.caseId}`)}
                  >
                    <List.Item.Meta
                      avatar={
                        <div
                          style={{
                            width: 50,
                            height: 50,
                            borderRadius: 8,
                            background: getOverdueDaysColor(days),
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#fff",
                            fontWeight: "bold",
                            fontSize: 16,
                          }}
                        >
                          {days}天
                        </div>
                      }
                      title={
                        <Space>
                          {item.caseNumber}
                          <Tag color="red">逾期</Tag>
                          <Tag
                            color={
                              RESTORATION_STATUS[item.status]?.color
                            }
                          >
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
                            <span>
                              <b>法庭：</b>
                              {item.courtName}
                            </span>
                            <span>
                              <b>赔偿：</b>
                              {item.amount}万元 / 已缴
                              {item.paidAmount || 0}万元
                            </span>
                          </Space>
                        </div>
                      }
                    />
                  </List.Item>
                );
              }}
            />
          </div>
        </Col>

        <Col xs={24} lg={12}>
          <div className="chart-card">
            <div className="title">跨区移送线索趋势（近6个月）</div>
            <ReactECharts option={transferChart} style={{ height: 300 }} />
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
            <div className="title">重点保护对象状态</div>
            <ReactECharts option={protectionChart} style={{ height: 300 }} />
          </div>
        </Col>
      </Row>

      <Modal
        title={
          <Space>
            <ExclamationCircleOutlined style={{ color: "#f5222d" }} />
            {selectedCourt?.courtName} - 逾期未履行案件详情
          </Space>
        }
        open={drillDownModalVisible}
        onCancel={() => setDrillDownModalVisible(false)}
        footer={null}
        width={1000}
      >
        {selectedCourt && (
          <div>
            <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
              <Col xs={8}>
                <Card size="small">
                  <Statistic
                    title="逾期未履行"
                    value={selectedCourt.overdueCount - selectedCourt.handledCount}
                    valueStyle={{ color: "#f5222d" }}
                    suffix="件"
                  />
                </Card>
              </Col>
              <Col xs={8}>
                <Card size="small">
                  <Statistic
                    title="已催办"
                    value={selectedCourt.urgedCount}
                    valueStyle={{ color: "#faad14" }}
                    suffix="件"
                  />
                </Card>
              </Col>
              <Col xs={8}>
                <Card size="small">
                  <Statistic
                    title="已处理"
                    value={selectedCourt.handledCount}
                    valueStyle={{ color: "#52c41a" }}
                    suffix="件"
                  />
                </Card>
              </Col>
            </Row>

            <Divider style={{ margin: "12px 0" }} />

            <List
              dataSource={courtOverdueList}
              renderItem={(item) => {
                const days = Math.floor(item.overdueDays);
                return (
                  <List.Item
                    style={{
                      padding: "16px 0",
                      borderBottom: "1px solid #f0f0f0",
                    }}
                    actions={[
                      <Button
                        key="case"
                        type="link"
                        onClick={() => navigate(`/cases/${item.caseId}`)}
                      >
                        查看案件
                      </Button>,
                      <Button
                        key="todo"
                        type="link"
                        onClick={() => {
                          setDrillDownModalVisible(false);
                          navigate("/todo");
                        }}
                      >
                        处理预警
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
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#fff",
                            fontWeight: "bold",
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
                          <Tag
                            color={RESTORATION_STATUS[item.status]?.color}
                          >
                            {RESTORATION_STATUS[item.status]?.label}
                          </Tag>
                          {item.urgeCount > 0 && (
                            <Tag color="orange">
                              已催办{item.urgeCount}次
                            </Tag>
                          )}
                        </Space>
                      }
                      description={
                        <div>
                          <div style={{ marginBottom: 4 }}>
                            <strong>{item.caseTitle}</strong>
                          </div>
                          <Row gutter={16}>
                            <Col xs={12}>
                              <div>
                                <b>原告：</b>
                                {item.caseData?.plaintiff || "-"}
                              </div>
                              <div>
                                <b>被告：</b>
                                {item.caseData?.defendant || "-"}
                              </div>
                              <div>
                                <b>修复期限：</b>
                                {item.deadline}
                              </div>
                            </Col>
                            <Col xs={12}>
                              <div>
                                <b>赔偿金额：</b>
                                {item.amount}万元
                              </div>
                              <div>
                                <b>已缴金额：</b>
                                {item.paidAmount || 0}万元
                              </div>
                              <div style={{ marginTop: 4 }}>
                                <b>完成进度：</b>
                                <Progress
                                  percent={
                                    item.amount > 0
                                      ? Math.round(
                                          (item.paidAmount / item.amount) *
                                            100,
                                        )
                                      : 0
                                  }
                                  size="small"
                                  style={{ width: 150 }}
                                />
                              </div>
                            </Col>
                          </Row>
                        </div>
                      }
                    />
                  </List.Item>
                );
              }}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}

export default Dashboard;
