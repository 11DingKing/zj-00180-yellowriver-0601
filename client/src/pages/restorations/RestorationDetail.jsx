import React, { useState, useEffect } from "react";
import {
  Row,
  Col,
  Card,
  Descriptions,
  Tag,
  Space,
  Button,
  Progress,
  Timeline,
  message,
} from "antd";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeftOutlined,
  FileTextOutlined,
  CheckCircleOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { restorationAPI } from "../../utils/api.js";
import { RESTORATION_STATUS } from "../../utils/constants.js";

function RestorationDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [loading, setLoading] = useState(false);
  const [restorationData, setRestorationData] = useState(null);

  useEffect(() => {
    loadDetail();
  }, [id]);

  const loadDetail = async () => {
    setLoading(true);
    try {
      const data = await restorationAPI.getDetail(id);
      setRestorationData(data);
    } catch (error) {
      console.error("Failed to load restoration detail:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    try {
      await restorationAPI.verify(id);
      message.success("验收通过");
      loadDetail();
    } catch (error) {
      console.error("Failed to verify:", error);
    }
  };

  if (!restorationData) {
    return <div>加载中...</div>;
  }

  const percent =
    restorationData.amount > 0
      ? Math.round((restorationData.paidAmount / restorationData.amount) * 100)
      : 0;

  const isOverdue =
    dayjs(restorationData.deadline).isBefore(dayjs(), "day") &&
    !["completed", "verified"].includes(restorationData.status);

  const timelineItems = [
    {
      color: "blue",
      children: (
        <div>
          <div style={{ fontWeight: 500 }}>修复方案创建</div>
          <div style={{ fontSize: 12, color: "#666" }}>
            {restorationData.createdAt}
          </div>
        </div>
      ),
    },
  ];

  if (restorationData.paidAt) {
    timelineItems.push({
      color: "green",
      children: (
        <div>
          <div style={{ fontWeight: 500 }}>赔偿已到账</div>
          <div style={{ fontSize: 12, color: "#666" }}>
            {restorationData.paidAt}
          </div>
          <div style={{ fontSize: 12, marginTop: 4 }}>
            到账金额: ¥{restorationData.paidAmount} 万元
          </div>
        </div>
      ),
    });
  }

  if (restorationData.verifiedDate) {
    timelineItems.push({
      color: "purple",
      children: (
        <div>
          <div style={{ fontWeight: 500 }}>修复验收通过</div>
          <div style={{ fontSize: 12, color: "#666" }}>
            {restorationData.verifiedDate}
          </div>
        </div>
      ),
    });
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate("/restorations")}
          style={{ marginBottom: 16 }}
        >
          返回列表
        </Button>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h2 style={{ margin: 0, marginBottom: 8 }}>
              {restorationData.caseNumber} - 生态修复方案
            </h2>
            <Space>
              <Tag color={RESTORATION_STATUS[restorationData.status]?.color}>
                {RESTORATION_STATUS[restorationData.status]?.label}
              </Tag>
              {isOverdue && <Tag color="red">已逾期</Tag>}
            </Space>
          </div>
          <Space>
            {restorationData.status === "completed" && (
              <Button
                type="primary"
                icon={<CheckCircleOutlined />}
                onClick={handleVerify}
              >
                验收通过
              </Button>
            )}
          </Space>
        </div>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <div className="chart-card" style={{ marginBottom: 16 }}>
            <div className="title">修复方案详情</div>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="案件">
                <a onClick={() => navigate(`/cases/${restorationData.caseId}`)}>
                  {restorationData.caseNumber}
                </a>
              </Descriptions.Item>
              <Descriptions.Item label="案件名称">
                {restorationData.caseTitle}
              </Descriptions.Item>
              <Descriptions.Item label="承办法庭">
                {restorationData.courtName}
              </Descriptions.Item>
              <Descriptions.Item label="承办法官">
                {restorationData.judgeName || "-"}
              </Descriptions.Item>
              <Descriptions.Item label="修复类型">
                {restorationData.type}
              </Descriptions.Item>
              <Descriptions.Item label="修复地点">
                {restorationData.location}
              </Descriptions.Item>
              <Descriptions.Item label="修复面积">
                {restorationData.area || "-"} 亩
              </Descriptions.Item>
              <Descriptions.Item label="履行截止日期">
                <Space>
                  {restorationData.deadline}
                  {isOverdue && <Tag color="red">逾期</Tag>}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="赔偿金额" span={2}>
                <div
                  style={{ fontSize: 24, fontWeight: "bold", color: "#faad14" }}
                >
                  ¥{restorationData.amount} 万元
                </div>
              </Descriptions.Item>
              <Descriptions.Item label="已到账金额" span={2}>
                <div
                  style={{ fontSize: 24, fontWeight: "bold", color: "#52c41a" }}
                >
                  ¥{restorationData.paidAmount || 0} 万元
                </div>
              </Descriptions.Item>
              <Descriptions.Item label="履行进度" span={2}>
                <Progress
                  percent={percent}
                  strokeColor={percent >= 100 ? "#52c41a" : "#faad14"}
                />
              </Descriptions.Item>
              <Descriptions.Item label="到账时间" span={2}>
                {restorationData.paidAt || "-"}
              </Descriptions.Item>
              <Descriptions.Item label="验收时间" span={2}>
                {restorationData.verifiedDate || "-"}
              </Descriptions.Item>
              <Descriptions.Item label="修复方案描述" span={2}>
                {restorationData.description || "-"}
              </Descriptions.Item>
            </Descriptions>
          </div>

          <div className="chart-card">
            <div className="title">修复进度</div>
            <div className="timeline-container">
              <Timeline items={timelineItems} />
            </div>
          </div>
        </Col>

        <Col xs={24} lg={8}>
          <div className="chart-card" style={{ marginBottom: 16 }}>
            <div className="title">关联信息</div>
            <Space direction="vertical" style={{ width: "100%" }}>
              <Button
                block
                icon={<FileTextOutlined />}
                onClick={() => navigate(`/cases/${restorationData.caseId}`)}
              >
                查看关联案件
              </Button>
              <Button
                block
                onClick={() =>
                  navigate(`/cases?courtId=${restorationData.courtId}`)
                }
              >
                查看该法庭其他案件
              </Button>
            </Space>
          </div>

          <div className="chart-card">
            <div className="title">金额概览</div>
            <Space direction="vertical" style={{ width: "100%" }}>
              <div
                style={{ padding: 16, background: "#fff7e6", borderRadius: 8 }}
              >
                <div
                  style={{ color: "#fa8c16", fontSize: 12, marginBottom: 4 }}
                >
                  应赔偿金额
                </div>
                <div
                  style={{ fontSize: 28, fontWeight: "bold", color: "#faad14" }}
                >
                  ¥{restorationData.amount}万
                </div>
              </div>
              <div
                style={{ padding: 16, background: "#f6ffed", borderRadius: 8 }}
              >
                <div
                  style={{ color: "#52c41a", fontSize: 12, marginBottom: 4 }}
                >
                  已到账金额
                </div>
                <div
                  style={{ fontSize: 28, fontWeight: "bold", color: "#52c41a" }}
                >
                  ¥{restorationData.paidAmount || 0}万
                </div>
              </div>
              <div
                style={{ padding: 16, background: "#f5f5f5", borderRadius: 8 }}
              >
                <div style={{ color: "#666", fontSize: 12, marginBottom: 4 }}>
                  待缴纳金额
                </div>
                <div
                  style={{ fontSize: 28, fontWeight: "bold", color: "#666" }}
                >
                  ¥{restorationData.amount - (restorationData.paidAmount || 0)}
                  万
                </div>
              </div>
            </Space>
          </div>
        </Col>
      </Row>
    </div>
  );
}

export default RestorationDetail;
