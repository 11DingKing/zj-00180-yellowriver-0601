import React, { useState, useEffect } from "react";
import {
  Row,
  Col,
  Card,
  Tabs,
  List,
  Tag,
  Button,
  Space,
  Statistic,
} from "antd";
import { useNavigate } from "react-router-dom";
import {
  EnvironmentOutlined,
  FileTextOutlined,
  ToolOutlined,
  MonitorOutlined,
  SafetyOutlined,
  WarningOutlined,
  ExclamationCircleOutlined,
} from "@ant-design/icons";
import {
  courtAPI,
  caseAPI,
  monitoringAPI,
  protectionAPI,
  dashboardAPI,
  warningAPI,
} from "../utils/api.js";
import {
  COURT_TYPES,
  CASE_STATUS,
  MONITORING_LEVELS,
} from "../utils/constants.js";

function BasinView() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("courts");
  const [courts, setCourts] = useState([]);
  const [casesByCourt, setCasesByCourt] = useState([]);
  const [monitoringPoints, setMonitoringPoints] = useState([]);
  const [latestMonitoring, setLatestMonitoring] = useState([]);
  const [protectionObjects, setProtectionObjects] = useState([]);
  const [overdueByCourt, setOverdueByCourt] = useState([]);
  const [overdueSummary, setOverdueSummary] = useState(null);
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [selectedCourt, setSelectedCourt] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [
        courtsData,
        byCourtData,
        pointsData,
        monitoringData,
        protectionData,
        overdueData,
        summaryData,
      ] = await Promise.all([
        courtAPI.getList(),
        dashboardAPI.getCasesByCourt(),
        monitoringAPI.getPoints(),
        monitoringAPI.getLatestData({ type: "water_quality" }),
        protectionAPI.getList(),
        warningAPI.getOverdueByCourt(),
        warningAPI.getOverdueSummary(),
      ]);
      setCourts(courtsData);
      setCasesByCourt(byCourtData);
      setMonitoringPoints(pointsData);
      setLatestMonitoring(monitoringData);
      setProtectionObjects(protectionData);
      setOverdueByCourt(overdueData);
      setOverdueSummary(summaryData);
    } catch (error) {
      console.error("Failed to load basin view data:", error);
    }
  };

  const getLng = (obj) => obj.lng ?? obj.longitude;
  const getLat = (obj) => obj.lat ?? obj.latitude;

  const lngToX = (lng) => {
    const minLng = 95;
    const maxLng = 125;
    return ((lng - minLng) / (maxLng - minLng)) * 100;
  };

  const latToY = (lat) => {
    const minLat = 30;
    const maxLat = 42;
    return 100 - ((lat - minLat) / (maxLat - minLat)) * 100;
  };

  const getCourtCases = (courtId) => {
    return (
      casesByCourt.find((c) => c.id === courtId) || {
        total: 0,
        pending: 0,
        completed: 0,
      }
    );
  };

  const renderMapPoints = () => {
    const points = [];

    if (activeTab === "courts" || activeTab === "all") {
      courts.forEach((court) => {
        const courtCases = getCourtCases(court.id);
        const x = lngToX(getLng(court));
        const y = latToY(getLat(court));
        const color =
          court.type === "circuit"
            ? "#1677ff"
            : court.type === "nsbd"
              ? "#52c41a"
              : "#722ed1";

        points.push(
          <div
            key={`court-${court.id}`}
            className="map-point"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              zIndex: selectedCourt?.id === court.id ? 20 : 1,
            }}
            onMouseEnter={() =>
              setHoveredPoint({ type: "court", data: court, cases: courtCases })
            }
            onMouseLeave={() => setHoveredPoint(null)}
            onClick={() => {
              setSelectedCourt(court);
              navigate(`/cases?courtId=${court.id}`);
            }}
          >
            <div
              style={{
                width: 32 + courtCases.total / 2,
                height: 32 + courtCases.total / 2,
                borderRadius: "50%",
                background: color,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontSize: 14,
                fontWeight: "bold",
                boxShadow: `0 0 10px ${color}`,
                border:
                  selectedCourt?.id === court.id ? "3px solid #fff" : "none",
              }}
            >
              {courtCases.total}
            </div>
          </div>,
        );
      });
    }

    if (activeTab === "monitoring" || activeTab === "all") {
      monitoringPoints.forEach((point) => {
        const latest = latestMonitoring.find((m) => m.pointId === point.id);
        const x = lngToX(getLng(point));
        const y = latToY(getLat(point));
        const levelColor =
          latest?.level === "excellent"
            ? "#52c41a"
            : latest?.level === "good"
              ? "#a0d911"
              : latest?.level === "moderate"
                ? "#faad14"
                : latest?.level === "poor"
                  ? "#fa8c16"
                  : "#ff4d4f";

        points.push(
          <div
            key={`monitoring-${point.id}`}
            className="map-point"
            style={{ left: `${x}%`, top: `${y}%` }}
            onMouseEnter={() =>
              setHoveredPoint({ type: "monitoring", data: point, latest })
            }
            onMouseLeave={() => setHoveredPoint(null)}
          >
            <div
              style={{
                width: 16,
                height: 16,
                borderRadius: "50%",
                background: levelColor || "#999",
                border: "2px solid #fff",
                boxShadow: `0 0 6px ${levelColor || "#999"}`,
              }}
            />
          </div>,
        );
      });
    }

    if (activeTab === "protection" || activeTab === "all") {
      protectionObjects.forEach((obj) => {
        const x = lngToX(getLng(obj));
        const y = latToY(getLat(obj));
        const color =
          obj.status === "protected"
            ? "#52c41a"
            : obj.status === "endangered"
              ? "#faad14"
              : "#ff4d4f";

        points.push(
          <div
            key={`protection-${obj.id}`}
            className="map-point"
            style={{ left: `${x}%`, top: `${y}%` }}
            onMouseEnter={() =>
              setHoveredPoint({ type: "protection", data: obj })
            }
            onMouseLeave={() => setHoveredPoint(null)}
          >
            <SafetyOutlined
              style={{
                fontSize: 20,
                color: color,
                textShadow: `0 0 4px ${color}`,
              }}
            />
          </div>,
        );
      });
    }

    if (activeTab === "warnings" || activeTab === "all") {
      overdueByCourt.forEach((item) => {
        if (item.overdueCount > 0) {
          const court = courts.find((c) => c.id === item.courtId);
          if (court) {
            const x = lngToX(getLng(court));
            const y = latToY(getLat(court));
            const intensity = Math.min(item.overdueCount, 5);
            const pulseAnimation = intensity > 2 ? "warning-pulse" : "";

            points.push(
              <div
                key={`warning-${court.id}`}
                className={`map-point ${pulseAnimation}`}
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  zIndex: 15,
                }}
                onMouseEnter={() =>
                  setHoveredPoint({
                    type: "warning",
                    data: court,
                    warning: item,
                  })
                }
                onMouseLeave={() => setHoveredPoint(null)}
                onClick={() => {
                  setSelectedCourt(court);
                  navigate(`/dashboard?courtId=${court.id}&tab=warnings`);
                }}
              >
                <div
                  style={{
                    position: "relative",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div
                    style={{
                      width: 28 + intensity * 4,
                      height: 28 + intensity * 4,
                      borderRadius: "50%",
                      background: "rgba(255, 77, 79, 0.2)",
                      position: "absolute",
                    }}
                  />
                  <ExclamationCircleOutlined
                    style={{
                      fontSize: 24 + intensity * 2,
                      color: "#ff4d4f",
                      textShadow: "0 0 8px #ff4d4f",
                      position: "relative",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: -8,
                      right: -8,
                      background: "#ff4d4f",
                      color: "#fff",
                      borderRadius: 10,
                      padding: "2px 6px",
                      fontSize: 10,
                      fontWeight: "bold",
                      minWidth: 18,
                      textAlign: "center",
                    }}
                  >
                    {item.overdueCount}
                  </div>
                </div>
              </div>,
            );
          }
        }
      });
    }

    return points;
  };

  const renderTooltip = () => {
    if (!hoveredPoint) return null;

    const data = hoveredPoint.data;
    const x = lngToX(getLng(data));
    const y = latToY(getLat(data));

    return (
      <div
        className="map-tooltip"
        style={{
          left: `${x + 2}%`,
          top: `${y - 8}%`,
        }}
      >
        {hoveredPoint.type === "court" && (
          <div>
            <div style={{ fontWeight: "bold", marginBottom: 4 }}>
              {hoveredPoint.data.name}
            </div>
            <div style={{ fontSize: 11, opacity: 0.9 }}>
              {hoveredPoint.data.region}
            </div>
            <div style={{ marginTop: 4 }}>
              <Tag color="blue">案件总数: {hoveredPoint.cases.total}</Tag>
              <Tag color="orange">待办: {hoveredPoint.cases.pending}</Tag>
            </div>
          </div>
        )}
        {hoveredPoint.type === "monitoring" && (
          <div>
            <div style={{ fontWeight: "bold", marginBottom: 4 }}>
              {hoveredPoint.data.name}
            </div>
            {hoveredPoint.latest && (
              <div>
                水质:{" "}
                <Tag
                  color={MONITORING_LEVELS[hoveredPoint.latest.level]?.color}
                >
                  {MONITORING_LEVELS[hoveredPoint.latest.level]?.label}
                </Tag>
              </div>
            )}
          </div>
        )}
        {hoveredPoint.type === "protection" && (
          <div>
            <div style={{ fontWeight: "bold", marginBottom: 4 }}>
              {hoveredPoint.data.name}
            </div>
            <div>{hoveredPoint.data.type}</div>
            <div style={{ marginTop: 4 }}>
              <Tag
                color={
                  hoveredPoint.data.status === "protected"
                    ? "green"
                    : hoveredPoint.data.status === "endangered"
                      ? "orange"
                      : "red"
                }
              >
                {hoveredPoint.data.status === "protected"
                  ? "保护良好"
                  : hoveredPoint.data.status === "endangered"
                    ? "受到威胁"
                    : "已遭破坏"}
              </Tag>
            </div>
          </div>
        )}
        {hoveredPoint.type === "warning" && (
          <div>
            <div
              style={{ fontWeight: "bold", marginBottom: 4, color: "#ff4d4f" }}
            >
              <WarningOutlined style={{ marginRight: 4 }} />
              {hoveredPoint.data.name}
            </div>
            <div style={{ fontSize: 11, opacity: 0.9, marginBottom: 4 }}>
              {hoveredPoint.data.region}
            </div>
            <div style={{ marginBottom: 4 }}>
              <Tag color="red" style={{ marginRight: 4 }}>
                逾期未履行: {hoveredPoint.warning.overdueCount} 件
              </Tag>
            </div>
            <div>
              <Tag color="orange" style={{ marginRight: 4 }}>
                已催办: {hoveredPoint.warning.urgedCount} 件
              </Tag>
              <Tag color="green">
                已处置: {hoveredPoint.warning.handledCount} 件
              </Tag>
            </div>
            <div style={{ marginTop: 4, fontSize: 11, color: "#999" }}>
              催办总次数: {hoveredPoint.warning.totalUrgeCount || 0} 次
            </div>
          </div>
        )}
      </div>
    );
  };

  const courtListColumns = [
    {
      title: "法庭",
      dataIndex: "name",
      render: (text, record) => (
        <Space>
          <EnvironmentOutlined
            style={{
              color:
                COURT_TYPES[record.type]?.color === "green"
                  ? "#52c41a"
                  : "#1677ff",
            }}
          />
          <div>
            <div>{text}</div>
            <div style={{ fontSize: 11, color: "#999" }}>{record.region}</div>
          </div>
        </Space>
      ),
    },
    {
      title: "类型",
      dataIndex: "type",
      render: (type) => (
        <Tag color={COURT_TYPES[type]?.color}>{COURT_TYPES[type]?.label}</Tag>
      ),
    },
    {
      title: "案件",
      render: (_, record) => {
        const cases = getCourtCases(record.id);
        return (
          <Space>
            <Tag>{cases.total} 件</Tag>
            <Tag color="orange">{cases.pending} 待办</Tag>
          </Space>
        );
      },
    },
  ];

  const tabItems = [
    {
      key: "all",
      label: "全部图层",
      icon: <EnvironmentOutlined />,
    },
    {
      key: "courts",
      label: "法庭分布",
      icon: <FileTextOutlined />,
    },
    {
      key: "monitoring",
      label: "监测站点",
      icon: <MonitorOutlined />,
    },
    {
      key: "protection",
      label: "保护对象",
      icon: <SafetyOutlined />,
    },
    {
      key: "warnings",
      label: "预警督办",
      icon: <WarningOutlined />,
    },
  ];

  return (
    <div>
      <h2 style={{ margin: 0, marginBottom: 24 }}>流域视图</h2>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={17}>
          <div className="chart-card">
            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              items={tabItems}
              size="small"
              style={{ marginBottom: 16 }}
            />

            <div className="map-container">
              <div className="yellow-river-path">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                  <path
                    d="M 10 80 Q 25 70, 35 55 T 50 40 T 70 50 T 90 65"
                    fill="none"
                    stroke="#f4a460"
                    strokeWidth="3"
                    opacity="0.6"
                  />
                  <path
                    d="M 10 80 Q 25 70, 35 55 T 50 40 T 70 50 T 90 65"
                    fill="none"
                    stroke="#ffd700"
                    strokeWidth="1"
                    opacity="0.8"
                  />
                </svg>
              </div>

              {renderMapPoints()}
              {renderTooltip()}

              <div
                style={{
                  position: "absolute",
                  bottom: 12,
                  left: 12,
                  background: "rgba(255,255,255,0.9)",
                  padding: "8px 12px",
                  borderRadius: 6,
                  fontSize: 12,
                }}
              >
                <div style={{ marginBottom: 4 }}>
                  <b>图例</b>
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    marginBottom: 2,
                  }}
                >
                  <div
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: "50%",
                      background: "#1677ff",
                    }}
                  />
                  巡回法庭
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    marginBottom: 2,
                  }}
                >
                  <div
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: "50%",
                      background: "#52c41a",
                    }}
                  />
                  南水北调法院
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    marginBottom: 2,
                  }}
                >
                  <div
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: "50%",
                      background: "#722ed1",
                    }}
                  />
                  地方法院
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <SafetyOutlined style={{ color: "#52c41a" }} />
                  保护对象
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    marginTop: 2,
                  }}
                >
                  <ExclamationCircleOutlined style={{ color: "#ff4d4f" }} />
                  修复逾期预警
                </div>
              </div>
            </div>
          </div>
        </Col>

        <Col xs={24} lg={7}>
          {overdueSummary && (
            <div className="chart-card" style={{ marginBottom: 16 }}>
              <div className="title">生态修复逾期预警概览</div>
              <Row gutter={[8, 8]} style={{ marginTop: 8 }}>
                <Col span={8}>
                  <Statistic
                    title="逾期总数"
                    value={overdueSummary.totalOverdue || 0}
                    valueStyle={{ color: "#ff4d4f" }}
                    prefix={<WarningOutlined />}
                  />
                </Col>
                <Col span={8}>
                  <Statistic
                    title="已催办"
                    value={overdueSummary.totalUrged || 0}
                    valueStyle={{ color: "#faad14" }}
                  />
                </Col>
                <Col span={8}>
                  <Statistic
                    title="已处置"
                    value={overdueSummary.totalHandled || 0}
                    valueStyle={{ color: "#52c41a" }}
                  />
                </Col>
              </Row>
              {overdueByCourt.filter((c) => c.overdueCount > 0).length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <div
                    style={{
                      fontSize: 12,
                      color: "#666",
                      marginBottom: 8,
                    }}
                  >
                    各法庭逾期情况
                  </div>
                  <List
                    size="small"
                    dataSource={overdueByCourt
                      .filter((c) => c.overdueCount > 0)
                      .sort((a, b) => b.overdueCount - a.overdueCount)}
                    renderItem={(item) => {
                      const court = courts.find((c) => c.id === item.courtId);
                      return (
                        <List.Item
                          style={{
                            padding: "8px 0",
                            cursor: "pointer",
                            borderBottom: "1px solid #f0f0f0",
                          }}
                          onClick={() =>
                            navigate(
                              `/dashboard?courtId=${item.courtId}&tab=warnings`,
                            )
                          }
                        >
                          <List.Item.Meta
                            avatar={
                              <ExclamationCircleOutlined
                                style={{ color: "#ff4d4f", fontSize: 18 }}
                              />
                            }
                            title={
                              <Space>
                                <span style={{ fontSize: 13 }}>
                                  {court?.name || item.courtName}
                                </span>
                                <Tag color="red" style={{ margin: 0 }}>
                                  {item.overdueCount} 件
                                </Tag>
                              </Space>
                            }
                            description={
                              <Space size={4}>
                                <Tag color="orange" style={{ margin: 0 }}>
                                  催办 {item.urgedCount || 0}
                                </Tag>
                                <Tag color="green" style={{ margin: 0 }}>
                                  处置 {item.handledCount || 0}
                                </Tag>
                              </Space>
                            }
                          />
                        </List.Item>
                      );
                    }}
                  />
                </div>
              )}
            </div>
          )}
          <div className="chart-card" style={{ height: "100%" }}>
            <div className="title">沿黄法庭办案数据</div>
            <List
              dataSource={courts}
              renderItem={(court) => {
                const cases = getCourtCases(court.id);
                return (
                  <List.Item
                    style={{
                      padding: "12px 0",
                      borderBottom: "1px solid #f0f0f0",
                      cursor: "pointer",
                    }}
                    onClick={() => navigate(`/cases?courtId=${court.id}`)}
                  >
                    <List.Item.Meta
                      avatar={
                        <div
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: "50%",
                            background:
                              court.type === "circuit"
                                ? "#1677ff"
                                : court.type === "nsbd"
                                  ? "#52c41a"
                                  : "#722ed1",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#fff",
                            fontWeight: "bold",
                            fontSize: 14,
                          }}
                        >
                          {cases.total}
                        </div>
                      }
                      title={
                        <Space>
                          {court.name}
                          <Tag
                            color={COURT_TYPES[court.type]?.color}
                            size="small"
                          >
                            {COURT_TYPES[court.type]?.label}
                          </Tag>
                        </Space>
                      }
                      description={
                        <Space>
                          <Tag color="orange">{cases.pending} 待办</Tag>
                          <Tag color="green">{cases.completed} 已完成</Tag>
                        </Space>
                      }
                    />
                  </List.Item>
                );
              }}
            />
          </div>
        </Col>
      </Row>
    </div>
  );
}

export default BasinView;
