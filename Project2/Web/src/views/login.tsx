import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { App, Button, Card, Checkbox, Form, Input, Tabs, Typography } from 'antd'
import { LockOutlined, UserOutlined } from '@ant-design/icons'

import request from '../api/request'
import { useAppStore } from '../store'
import { LoginResponse, LoginValues, RegisterResponse, RegisterValues } from '../types/login'

const { Title, Text } = Typography



// FastAPI 校验错误形如 { detail: [{ msg, loc, ... }] }，取第一条 msg 展示
function pickErrorMessage(error: unknown, fallback: string): string {
    const detail = (error as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail) && detail.length > 0) {
        const first = detail[0] as { msg?: string }
        return first?.msg ?? fallback
    }
    return fallback
}

export default function Login() {
    const navigate = useNavigate()
    const location = useLocation()
    const { message } = App.useApp()
    const [loading, setLoading] = useState(false)
    const [activeTab, setActiveTab] = useState('login')
    const [loginFormIns] = Form.useForm<LoginValues>()
    const [regFormIns] = Form.useForm<RegisterValues>()

    const setAuth = useAppStore((s) => s.setAuth)
    const token = useAppStore((s) => s.token)

    // 已登录用户不再停留在登录页，直接回工作台
    if (token) {
        return <Navigate to="/" replace />
    }

    // 被路由守卫拦截时，守卫通过 state.from 带来来源页；
    // axios 401 拦截器是硬跳转，走 sessionStorage（无法携带 state）
    const redirectTarget =
        (location.state as { from?: string } | null)?.from ??
        sessionStorage.getItem('auth_redirect') ??
        '/'

    const onLogin = async (values: LoginValues) => {
        setLoading(true)
        try {
            const { data } = await request.post<LoginResponse>('/auth/login', {
                userName: values.userName,
                password: values.password,
            })
            setAuth(data.token, { id: data.id, userName: data.userName })
            sessionStorage.removeItem('auth_redirect')
            message.success('登录成功，欢迎回来')
            navigate(redirectTarget, { replace: true })
        } catch (error) {
            message.error(pickErrorMessage(error, '登录失败，请检查用户名或密码'))
        } finally {
            setLoading(false)
        }
    }

    const onRegister = async (values: RegisterValues) => {
        setLoading(true)
        try {
            await request.post<RegisterResponse>('/auth/register', {
                userName: values.userName,
                password: values.password,
                confirm_pwd: values.confirm_pwd,
            })
            message.success('注册成功，请登录')
            regFormIns.resetFields()
            loginFormIns.setFieldsValue({ userName: values.userName })
            setActiveTab('login')
        } catch (error) {
            message.error(pickErrorMessage(error, '注册失败，请稍后重试'))
        } finally {
            setLoading(false)
        }
    }

    const loginForm = (
        <Form<LoginValues>
            form={loginFormIns}
            name="login"
            layout="vertical"
            requiredMark={false}
            initialValues={{ remember: true }}
            onFinish={onLogin}
            autoComplete="on"
        >
            <Form.Item
                label="用户名"
                name="userName"
                rules={[{ required: true, message: '请输入用户名' }]}
            >
                <Input prefix={<UserOutlined />} placeholder="请输入用户名" size="large" autoComplete="username" />
            </Form.Item>

            <Form.Item
                label="密码"
                name="password"
                rules={[
                    { required: true, message: '请输入密码' },
                    { min: 6, message: '密码至少 6 位' },
                ]}
            >
                <Input.Password prefix={<LockOutlined />} placeholder="请输入密码" size="large" autoComplete="current-password" />
            </Form.Item>

            <Form.Item name="remember" valuePropName="checked" noStyle>
                <Checkbox>记住我</Checkbox>
            </Form.Item>

            <Form.Item style={{ marginTop: 16 }}>
                <Button type="primary" htmlType="submit" size="large" block loading={loading}>
                    登录
                </Button>
            </Form.Item>
        </Form>
    )

    const registerForm = (
        <Form<RegisterValues>
            form={regFormIns}
            name="register"
            layout="vertical"
            requiredMark={false}
            onFinish={onRegister}
            autoComplete="on"
        >
            <Form.Item
                label="用户名"
                name="userName"
                rules={[{ required: true, message: '请输入用户名' }]}
            >
                <Input prefix={<UserOutlined />} placeholder="请输入用户名" size="large" autoComplete="username" />
            </Form.Item>

            <Form.Item
                label="密码"
                name="password"
                rules={[
                    { required: true, message: '请输入密码' },
                    { min: 6, message: '密码至少 6 位' },
                ]}
            >
                <Input.Password prefix={<LockOutlined />} placeholder="请输入密码" size="large" autoComplete="new-password" />
            </Form.Item>

            <Form.Item
                label="确认密码"
                name="confirm_pwd"
                dependencies={['password']}
                rules={[
                    { required: true, message: '请再次输入密码' },
                    ({ getFieldValue }) => ({
                        validator(_, value: string) {
                            if (!value || getFieldValue('password') === value) {
                                return Promise.resolve()
                            }
                            return Promise.reject(new Error('两次输入的密码不一致'))
                        },
                    }),
                ]}
            >
                <Input.Password prefix={<LockOutlined />} placeholder="请再次输入密码" size="large" autoComplete="new-password" />
            </Form.Item>

            <Form.Item style={{ marginTop: 8 }}>
                <Button type="primary" htmlType="submit" size="large" block loading={loading}>
                    注册
                </Button>
            </Form.Item>
        </Form>
    )

    return (
        <div
            style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 24,
            }}
        >
            <Card style={{ width: '100%', maxWidth: 420 }}>
                <div style={{ textAlign: 'center', marginBottom: 24 }}>
                    <Title level={3} style={{ marginBottom: 8 }}>
                        协作笔记应用
                    </Title>
                    <Text type="secondary">登录或注册，开始记录与协作</Text>
                </div>

                <Tabs
                    activeKey={activeTab}
                    onChange={setActiveTab}
                    centered
                    items={[
                        { key: 'login', label: '登录', children: loginForm },
                        { key: 'register', label: '注册', children: registerForm },
                    ]}
                />
            </Card>
        </div>
    )
}
