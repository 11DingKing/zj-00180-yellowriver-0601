import React, { useState, useEffect } from "react";
import { Row, Col, Table, Tag, Space, Card, Select, Tabs, Button } from "antd";
import ReactECharts from "echarts-for-react";
import { MonitorOutlined, EnvironmentOutlined } from "@ant-design/icons";
import { monitoringAPI } from "../utils/api.js";
import { MONITORING_TYPES, MONITORING_LEVELS } from "../utils/constants.js";

const { Option } = Select;

function MonitoringList() {
  const [loading, setLoading] = useState(false);
  const [points, setPoints] = useState([]);
  const [latestData, setLatestData] = useState([]);
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [trendData, setTrendData] = useState([]);
  const [activeTab, setActiveTab] = useState("water_quality");

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedPoint) {
      loadTrendData();
    }
  }, [selectedPoint, activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pointsData, latest] = await Promise.all([
        monitoringAPI.getPoints(),
        monitoringAPI.getLatestData({ type: activeTab }),
      ]);
      setPoints(pointsData);
      setLatestData(latest);
    } catch (error) {
      console.error("Failed to load monitoring data:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadTrendData = async () => {
    try {
      const data = await monitoringAPI.getTrendData({
        pointId: selectedPoint,
        type: activeTab,
        days: 30,
      });
      setTrendData(data);
    } catch (error) {
      console.error("Failed to load trend data:", error);
    }
  };

  const columns = [
    {
      title: "监测点",
      dataIndex: "pointName",
      key: "pointName",
      width: 200,
      render: (text, record) => (
        <Space>
          <EnvironmentOutlined style={{ color: "#1677ff" }} />
          <a onClick={() => setSelectedPoint(record.pointId)}>{text}</a>
        </Space>
      ),
    },
    {
      title: "监测类型",
      dataIndex: "pointType",
      key: "pointType",
      width: 120,
      render: (type) => (
        <Tag color={MONITORING_TYPES[type]?.color}>
          {MONITORING_TYPES[type]?.label}
        </Tag>
      ),
    },
    {
      title: "所在区域",
      dataIndex: "region",
      key: "region",
      width: 150,
    },
    {
      title: "监测数据",
      dataIndex: "value",
      key: "value",
      width: 150,
      render: (val, record) => `${val} ${record.unit || ""}`,
    },
    {
      title: "水质等级",
      dataIndex: "level",
      key: "level",
      width: 100,
      render: (level) => (
        <Tag color={MONITORING_LEVELS[level]?.color}>
          {MONITORING_LEVELS[level]?.label}
        </Tag>
      ),
    },
    {
      title: "监测时间",
      dataIndex: "monitorTime",
      key: "monitorTime",
      width: 160,
    },
  ];

  const pointColumns = [
    {
      title: "监测点名称",
      dataIndex: "name",
      key: "name",
      render: (text, record) => (
        <a onClick={() => setSelectedPoint(record.id)}>{text}</a>
      ),
    },
    {
      title: "监测类型",
      dataIndex: "type",
      key: "type",
      render: (type) => (
        <Tag color={MONITORING_TYPES[type]?.color}>
          {MONITORING_TYPES[type]?.label}
        </Tag>
      ),
    },
    {
      title: "所在区域",
      dataIndex: "region",
      key: "region",
    },
    {
      title: "描述",
      dataIndex: "description",
      key: "description",
      ellipsis: true,
    },
  ];

  const trendChart = {
    tooltip: {
      trigger: "axis",
    },
    legend: {
      data: ["监测数据"],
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
      data: trendData.map((d) => d.date),
    },
    yAxis: {
      type: "value",
    },
    series: [
      {
        name: "监测值",
        type: "line",
        smooth: true,
        data: trendData.map((d) => d.value || 0),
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
    ],
  };

  const levelDistribution = {
    tooltip: {
      trigger: "item",
    },
    series: [
      {
        type: "pie",
        radius: ["40%", "70%"],
        data: Object.keys(MONITORING_LEVELS)
          .map((level) => ({
            value: latestData.filter((d) => d.level === level).length,
            name: MONITORING_LEVELS[level]?.label,
            itemStyle: {
              color:
                MONITORING_LEVELS[level]?.color === "green"
                  ? "#52c41a"
                  : MONITORING_LEVELS[level]?.color === "lime"
                    ? "#a0d911"
                    : MONITORING_LEVELS[level]?.color === "gold"
                      ? "#faad14"
                      : MONITORING_LEVELS[level]?.color === "orange"
                        ? "#fa8c16"
                        : "#ff4d4f",
            },
          }))
          .filter((d) => d.value > 0),
      },
    ],
  };

  const tabItems = [
    { key: "water_quality", label: "水质监测", icon: <MonitorOutlined /> },
    { key: "air_quality", label: "空气质量", icon: <EnvironmentOutlined /> },
    { key: "soil", label: "土壤监测", icon: <MonitorOutlined /> },
    { key: "biodiversity", label: "生物多样性", icon: <MonitorOutlined /> },
    { key: "wetland", label: "湿地监测", icon: <MonitorOutlined /> },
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
        <h2 style={{ margin: 0 }}>监测数据</h2>
        <Space>
          <Select
            style={{ width: 200 }}
            placeholder="选择监测类型"
            value={activeTab}
            onChange={(val) => {
              setActiveTab(val);
              loadData();
            }}
          >
            {tabItems.map((item) => (
              <Option key={item.key} value={item.key}>
                {item.label}
              </Option>
            ))}
          </Select>
        </Space>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <div className="chart-card" style={{ marginBottom: 16 }}>
            <div className="title">
              <Space>
                {MONITORING_TYPES[activeTab]?.icon}
                最新{MONITORING_TYPES[activeTab]?.label}数据
              </Space>
            </div>
            <Table
              columns={columns}
              dataSource={latestData}
              rowKey="id"
              loading={loading}
              pagination={{ pageSize: 8 }}
              size="small"
            />
          </div>

          {selectedPoint && (
            <div className="chart-card">
              <div className="title">
                <Space>
                  监测趋势
                  <Button size="small" onClick={() => setSelectedPoint(null)}>
                    关闭
                  </Button>
                </Space>
              </div>
              <ReactECharts option={trendChart} style={{ height: 300 }} />
            </div>
          )}
        </Col>

        <Col xs={24} lg={8}>
          <div className="chart-card" style={{ marginBottom: 16 }}>
            <div className="title">水质等级分布</div>
            <ReactECharts option={levelDistribution} style={{ height: 250 }} />
          </div>

          <div className="chart-card">
            <div className="title">监测站点列表</div>
            <Table
              columns={pointColumns}
              dataSource={points.filter((p) => p.type === activeTab)}
              rowKey="id"
              size="small"
              pagination={{ pageSize: 6 }}
            />
          </div>
        </Col>
      </Row>
    </div>
  );
}

export default MonitoringList;
