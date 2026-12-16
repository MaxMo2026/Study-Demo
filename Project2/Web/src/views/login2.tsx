import { useState } from 'react'
import { Button, Card, Form, Input, Tabs, TabsProps } from 'antd'
import { LockOutlined, UserOutlined } from '@ant-design/icons'

import { LoginValues, RegisterValues, TABMODE } from '../types/login'

const Login: React.FC = () => {
    
    const [loading] = useState(false)
    const [activeTabKey, setActiveTabKey] = useState<TABMODE>(TABMODE.LOGIN)

    const onLogin = (formValue: LoginValues) => {
        console.log(formValue)
    }

    const onRegister = (formValue: RegisterValues) => {
        console.log(formValue)
    }

    const LoginForm = (
        <Form<LoginValues>
            name="login"
            layout="vertical"
            requiredMark={false}
            onFinish={onLogin}
        >
            <Form.Item
                label="用户名"
                name="userName"
                rules={[{ required: true, message: '请输入用户名' }]}
            >
                <Input
                    prefix={<UserOutlined />}
                    placeholder="请输入用户名"
                    size="large"
                    autoComplete="username"
                />
            </Form.Item>

            <Form.Item
                label="密码"
                name="password"
                rules={[
                    { required: true, message: '请输入密码' },
                    { min: 6, message: '密码至少 6 位' },
                ]}
            >
                <Input.Password
                    prefix={<LockOutlined />}
                    placeholder="请输入密码"
                    size="large"
                    autoComplete="current-password"
                />
            </Form.Item>

            <Form.Item>
                <Button type="primary" htmlType="submit" size="large" block loading={loading}>
                    登录
                </Button>
            </Form.Item>
        </Form>
    )

    const RegisterForm = (
        <Form<RegisterValues>
            name="register"
            layout="vertical"
            requiredMark={false}
            onFinish={onRegister}
        >
            <Form.Item
                label="用户名"
                name="userName"
                rules={[{ required: true, message: '请输入用户名' }]}
            >
                <Input
                    prefix={<UserOutlined />}
                    placeholder="请输入用户名"
                    size="large"
                    autoComplete="username"
                />
            </Form.Item>

            <Form.Item
                label="密码"
                name="password"
                rules={[
                    { required: true, message: '请输入密码' },
                    { min: 6, message: '密码至少 6 位' },
                ]}
            >
                <Input.Password
                    prefix={<LockOutlined />}
                    placeholder="请输入密码"
                    size="large"
                    autoComplete="new-password"
                />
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
                <Input.Password
                    prefix={<LockOutlined />}
                    placeholder="请再次输入密码"
                    size="large"
                    autoComplete="new-password"
                />
            </Form.Item>

            <Form.Item>
                <Button type="primary" htmlType="submit" size="large" block loading={loading}>
                    注册
                </Button>
            </Form.Item>
        </Form>
    )

    const TabItems: TabsProps['items'] = [
        {
            key: TABMODE.LOGIN,
            label: '登录',
            children: LoginForm,
        },
        {
            key: TABMODE.REGISTER,
            label: '注册',
            children: RegisterForm,
        },
    ]

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
            <Card className="w-full max-w-[400px]">
                <div className="mb-5 text-center">
                    <h1 className="m-0 text-xl font-semibold text-slate-800">协作笔记应用</h1>
                    <p className="m-0 mt-1 text-sm text-slate-400">登录或注册，开始记录与协作</p>
                </div>

                <Tabs
                    activeKey={activeTabKey}
                    centered
                    items={TabItems}
                    onChange={(key) => setActiveTabKey(key as TABMODE)}
                />
            </Card>
        </div>
    )
}

export default Login
