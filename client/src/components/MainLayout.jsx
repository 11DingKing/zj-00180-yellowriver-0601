import React, { useState, useEffect } from "react";
import { Layout, Menu, Dropdown, Avatar, Badge, Button, Space } from "antd";
import {
  DashboardOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
  SendOutlined,
  ToolOutlined,
  MonitorOutlined,
  SafetyOutlined,
  BarChartOutlined,
  BellOutlined,
  LogoutOutlined,
  UserOutlined,
  CheckSquareOutlined,
} from "@ant-design/icons";
import { useNavigate, useLocation } from "react-router-dom";
import { warningAPI } from "../utils/api.js";
import { ROLE_LABELS } from "../utils/constants.js";

const { Header, Sider, Content } = Layout;

function MainLayout({ user, onLogout, children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [warningCount, setWarningCount] = useState(0);

  useEffect(() => {
    if (user) {
      loadWarningCount();
      const timer = setInterval(loadWarningCount, 60000);
      return () => clearInterval(timer);
    }
  }, [user]);

  const loadWarningCount = async () => {
    try {
      const data = await warningAPI.getUnhandledCount();
      setWarningCount(data.total || 0);
    } catch (error) {
      console.error("Failed to load warning count:", error);
    }
  };

  const menuItems = [
    {
      key: "/dashboard",
      icon: <DashboardOutlined />,
      label: "综合驾驶舱",
    },
    {
      key: "/todo",
      icon: <CheckSquareOutlined />,
      label: (
        <Space>
          我的待办
          {warningCount > 0 && (
            <Badge count={warningCount} size="small" color="#ff4d4f" />
          )}
        </Space>
      ),
    },
    {
      key: "/basin-view",
      icon: <EnvironmentOutlined />,
      label: "流域视图",
    },
    {
      key: "/cases",
      icon: <FileTextOutlined />,
      label: "案件管理",
    },
    {
      key: "/clues",
      icon: <SendOutlined />,
      label: "线索协作",
    },
    {
      key: "/restorations",
      icon: <ToolOutlined />,
      label: "生态修复",
    },
    {
      key: "/monitoring",
      icon: <MonitorOutlined />,
      label: "监测数据",
    },
    {
      key: "/protection",
      icon: <SafetyOutlined />,
      label: "保护对象",
    },
    {
      key: "/statistics",
      icon: <BarChartOutlined />,
      label: "统计分析",
    },
  ];

  const filteredItems = menuItems.filter((item) => {
    if (user?.role === "collaborator") {
      return ["/dashboard", "/clues", "/monitoring", "/protection"].includes(
        item.key,
      );
    }
    if (user?.role === "judge") {
      return [
        "/dashboard",
        "/todo",
        "/basin-view",
        "/cases",
        "/clues",
        "/restorations",
        "/monitoring",
        "/protection",
      ].includes(item.key);
    }
    return true;
  });

  const userMenu = {
    items: [
      {
        key: "warnings",
        icon: <BellOutlined />,
        label: (
          <Space>
            预警中心
            <Badge count={warningCount} size="small" />
          </Space>
        ),
        onClick: () => navigate("/warnings"),
      },
      { type: "divider" },
      {
        key: "logout",
        icon: <LogoutOutlined />,
        label: "退出登录",
        onClick: onLogout,
      },
    ],
  };

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider trigger={null} collapsible collapsed={collapsed} width={220}>
        <div className="logo">{collapsed ? "黄河" : "黄河流域生态司法"}</div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname.split("/").slice(0, 2).join("/")]}
          items={filteredItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            padding: "0 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#fff",
            boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            <Button
              type="text"
              onClick={() => setCollapsed(!collapsed)}
              style={{ fontSize: "16px", width: 64, height: 64 }}
            >
              {collapsed ? "»" : "«"}
            </Button>
            <h2 style={{ margin: 0, fontSize: 18 }}>
              黄河流域生态司法保护一体化平台
            </h2>
          </div>

          <Dropdown menu={userMenu} placement="bottomRight">
            <div
              style={{
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <Badge count={warningCount} size="small" offset={[-4, 4]}>
                <BellOutlined style={{ fontSize: 18, color: "#666" }} />
              </Badge>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Avatar
                  icon={<UserOutlined />}
                  style={{ background: "#1677ff" }}
                />
                <div style={{ lineHeight: 1.2 }}>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>
                    {user?.name}
                  </div>
                  <div style={{ fontSize: 12, color: "#999" }}>
                    {ROLE_LABELS[user?.role]?.label || user?.role}
                    {user?.court?.name && ` · ${user.court.name}`}
                  </div>
                </div>
              </div>
            </div>
          </Dropdown>
        </Header>
        <Content style={{ background: "#f0f2f5" }}>
          <div className="page-container">{children}</div>
        </Content>
      </Layout>
    </Layout>
  );
}

export default MainLayout;
