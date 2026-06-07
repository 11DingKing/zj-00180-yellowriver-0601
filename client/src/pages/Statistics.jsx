import React, { useState, useEffect } from "react";
import {
  Row,
  Col,
  Card,
  Table,
  Tag,
  Select,
  DatePicker,
  Space,
  Statistic,
} from "antd";
import ReactECharts from "echarts-for-react";
import dayjs from "dayjs";
import { statisticsAPI, warningAPI } from "../utils/api.js";
import {
  CASE_TYPES,
  COURT_TYPES,
  PROTECTION_TYPES,
} from "../utils/constants.js";

const { RangePicker } = DatePicker;
const { Option } = Select;

function Statistics() {
  const [loading, setLoading] = useState(false);
  const [caseTrend, setCaseTrend] = useState([]);
  const [caseTypeData, setCaseTypeData] = useState([]);
  const [restorationAnalysis, setRestorationAnalysis] = useState(null);
  const [crossRegionData, setCrossRegionData] = useState([]);
  const [courtPerformance, setCourtPerformance] = useState([]);
  const [protectionCoverage, setProtectionCoverage] = useState(null);
  const [dateRange, setDateRange] = useState(null);
  const [caseTypeFilter, setCaseTypeFilter] = useState(undefined);

  useEffect(() => {
    loadData();
  }, [dateRange, caseTypeFilter]);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateRange && dateRange.length === 2) {
        params.startDate = dateRange[0].format("YYYY-MM-DD");
        params.endDate = dateRange[1].format("YYYY-MM-DD");
      }
      if (caseTypeFilter) {
        params.caseType = caseTypeFilter;
      }

      const [trend, typeDist, restoration, crossRegion, courtPerf, protection] =
        await Promise.all([
          statisticsAPI.getCaseTrend(params),
          statisticsAPI.getCaseTypeDistribution(),
          statisticsAPI.getRestorationAnalysis(),
          statisticsAPI.getCrossRegionSummary(params),
          statisticsAPI.getCourtPerformance(),
          statisticsAPI.getProtectionCoverage(),
        ]);

      setCaseTrend(trend);
      setCaseTypeData(typeDist);
      setRestorationAnalysis(restoration);
      setCrossRegionData(crossRegion);
      setCourtPerformance(courtPerf);
      setProtectionCoverage(protection);
    } catch (error) {
      console.error("Failed to load statistics:", error);
    } finally {
      setLoading(false);
    }
  };

  const getCaseTrendOption = () => {
    const months = caseTrend.map((item) => item.month);
    const filedData = caseTrend.map((item) => item.filed);
    const closedData = caseTrend.map((item) => item.closed);

    return {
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
        data: months,
      },
      yAxis: {
        type: "value",
      },
      series: [
        {
          name: "受理",
          type: "line",
          smooth: true,
          data: filedData,
          itemStyle: { color: "#1890ff" },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: "rgba(24, 144, 255, 0.3)" },
                { offset: 1, color: "rgba(24, 144, 255, 0.05)" },
              ],
            },
          },
        },
        {
          name: "审结",
          type: "line",
          smooth: true,
          data: closedData,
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
  };

  const getCaseTypeOption = () => {
    const data = caseTypeData.map((item) => ({
      value: item.count,
      name: CASE_TYPES[item.type]?.label || item.type,
      itemStyle: { color: CASE_TYPES[item.type]?.color },
    }));

    return {
      tooltip: {
        trigger: "item",
        formatter: "{b}: {c} ({d}%)",
      },
      legend: {
        orient: "vertical",
        right: "right",
        top: "center",
      },
      series: [
        {
          type: "pie",
          radius: ["40%", "70%"],
          center: ["35%", "50%"],
          avoidLabelOverlap: false,
          label: {
            show: false,
            position: "center",
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 16,
              fontWeight: "bold",
            },
          },
          labelLine: {
            show: false,
          },
          data,
        },
      ],
    };
  };

  const getRestorationOption = () => {
    if (!restorationAnalysis) return {};
    const {
      total,
      pending,
      inProgress,
      completed,
      overdue,
      verified,
      totalAmount,
      paidAmount,
    } = restorationAnalysis;

    return {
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
        type: "category",
        data: ["待履行", "履行中", "已完成", "已逾期", "已验收"],
      },
      yAxis: {
        type: "value",
      },
      series: [
        {
          type: "bar",
          data: [
            {
              value: restorationAnalysis.pending || 0,
              itemStyle: { color: "#faad14" },
            },
            { value: inProgress || 0, itemStyle: { color: "#1890ff" } },
            { value: completed || 0, itemStyle: { color: "#52c41a" } },
            { value: overdue || 0, itemStyle: { color: "#f5222d" } },
            {
              value: restorationAnalysis.verified || 0,
              itemStyle: { color: "#722ed1" },
            },
          ],
          barWidth: "40%",
        },
      ],
    };
  };

  const getProtectionOption = () => {
    if (!protectionCoverage) return {};
    const data = protectionCoverage.byType.map((item) => ({
      value: item.count,
      name: PROTECTION_TYPES[item.type]?.label || item.type,
    }));

    return {
      tooltip: {
        trigger: "item",
        formatter: "{b}: {c} ({d}%)",
      },
      series: [
        {
          type: "pie",
          radius: "60%",
          data,
          label: {
            formatter: "{b}\n{d}%",
          },
        },
      ],
    };
  };

  const crossRegionColumns = [
    {
      title: "移送部门",
      dataIndex: "fromDept",
      key: "fromDept",
    },
    {
      title: "接收部门",
      dataIndex: "toDept",
      key: "toDept",
    },
    {
      title: "移送数量",
      dataIndex: "count",
      key: "count",
      width: 120,
      render: (val) => <Tag color="blue">{val}</Tag>,
    },
    {
      title: "已立案数",
      dataIndex: "filedCount",
      key: "filedCount",
      width: 120,
      render: (val) => <Tag color="green">{val}</Tag>,
    },
    {
      title: "立案率",
      dataIndex: "filedRate",
      key: "filedRate",
      width: 120,
      render: (val) => `${(val * 100).toFixed(1)}%`,
    },
  ];

  const courtColumns = [
    {
      title: "法庭名称",
      dataIndex: "courtName",
      key: "courtName",
    },
    {
      title: "法庭类型",
      dataIndex: "courtType",
      key: "courtType",
      render: (type) => (
        <Tag color={COURT_TYPES[type]?.color}>{COURT_TYPES[type]?.label}</Tag>
      ),
    },
    {
      title: "受理案件",
      dataIndex: "filedCount",
      key: "filedCount",
      width: 100,
    },
    {
      title: "审结案件",
      dataIndex: "closedCount",
      key: "closedCount",
      width: 100,
    },
    {
      title: "结案率",
      dataIndex: "closeRate",
      key: "closeRate",
      width: 120,
      render: (val) => `${(val * 100).toFixed(1)}%`,
    },
    {
      title: "修复履行率",
      dataIndex: "restorationRate",
      key: "restorationRate",
      width: 120,
      render: (val) => `${(val * 100).toFixed(1)}%`,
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
        <h2 style={{ margin: 0 }}>统计分析</h2>
      </div>

      <div className="chart-card" style={{ marginBottom: 16, padding: 16 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={8}>
            <RangePicker
              style={{ width: "100%" }}
              value={dateRange}
              onChange={setDateRange}
              placeholder={["开始日期", "结束日期"]}
            />
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Select
              style={{ width: "100%" }}
              placeholder="案件类型"
              allowClear
              value={caseTypeFilter}
              onChange={setCaseTypeFilter}
            >
              {Object.entries(CASE_TYPES).map(([key, val]) => (
                <Option key={key} value={key}>
                  {val.label}
                </Option>
              ))}
            </Select>
          </Col>
        </Row>
      </div>

      {restorationAnalysis && (
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="修复项目总数"
                value={restorationAnalysis.total}
                valueStyle={{ color: "#1890ff" }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="修复履行率"
                value={restorationAnalysis.completionRate}
                precision={1}
                suffix="%"
                valueStyle={{ color: "#52c41a" }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="赔偿总金额"
                value={restorationAnalysis.totalAmount}
                suffix="万元"
                valueStyle={{ color: "#faad14" }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="已到账金额"
                value={restorationAnalysis.paidAmount}
                suffix="万元"
                valueStyle={{ color: "#722ed1" }}
              />
            </Card>
          </Col>
        </Row>
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card title="案件受理审结趋势" className="chart-card">
            <ReactECharts
              option={getCaseTrendOption()}
              style={{ height: 350 }}
            />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="案由分布" className="chart-card">
            <ReactECharts
              option={getCaseTypeOption()}
              style={{ height: 350 }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={12}>
          <Card title="修复履行情况" className="chart-card">
            <ReactECharts
              option={getRestorationOption()}
              style={{ height: 350 }}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="保护对象类型分布" className="chart-card">
            <ReactECharts
              option={getProtectionOption()}
              style={{ height: 350 }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={12}>
          <Card title="跨部门移送统计" className="chart-card">
            <Table
              columns={crossRegionColumns}
              dataSource={crossRegionData}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="各法庭办案绩效" className="chart-card">
            <Table
              columns={courtColumns}
              dataSource={courtPerformance}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}

export default Statistics;
