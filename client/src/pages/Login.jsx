import React, { useState } from 'react'
import { Form, Input, Button, Select, Card, message } from 'antd'
import { UserOutlined, LockOutlined, SafetyOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { authAPI } from '../utils/api.js'

const { Option } = Select

function Login({ onLogin }) {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [form] = Form.useForm()

  const handleLogin = async (values) => {
    setLoading(true)
    try {
      const data = await authAPI.login(values)
      localStorage.setItem('token', data.token)
      onLogin(data.user)
      message.success('登录成功')
      navigate('/dashboard')
    } catch (error) {
      console.error('Login failed:', error)
    } finally {
      setLoading(false)
    }
  }

  const demoAccounts = [
    { username: 'admin', password: 'admin123', role: '系统管理员' },
    { username: 'judge1', password: 'judge123', role: '法官（第六巡回法庭）' },
    { username: 'collab1', password: 'collab123', role: '协作部门（生态环境厅）' },
  ]

  const fillDemo = (account) => {
    form.setFieldsValue({
      username: account.username,
      password: account.password
    })
  }

  return (
    <div className="login-container">
      <div className="login-box">
        <div className="login-title">
          <SafetyOutlined style={{ fontSize: 48, color: '#1e3c72', marginBottom: 16 }} />
          <h1>黄河流域生态司法保护</h1>
          <p>一体化平台</p>
        </div>

        <Card size="small" style={{ marginBottom: 16, background: '#f5f5f5' }}>
          <div style={{ fontSize: 12, color: '#666', marginBottom: 8 }}>演示账号：</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {demoAccounts.map((acc, idx) => (
              <Button
                key={idx}
                size="small"
                type="dashed"
                onClick={() => fillDemo(acc)}
              >
                {acc.role}
              </Button>
            ))}
          </div>
        </Card>

        <Form
          form={form}
          onFinish={handleLogin}
          size="large"
          autoComplete="off"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="用户名"
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="密码"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              block
              loading={loading}
              style={{ height: 44, fontSize: 16 }}
            >
              登 录
            </Button>
          </Form.Item>
        </Form>
      </div>
    </div>
  )
}

export default Login
