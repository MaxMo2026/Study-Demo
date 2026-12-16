// 后端返回结构（参考项目一 auth 契约，按项目二接口约定）
export interface LoginResponse {
  id: number
  userName: string
  token: string
}

export interface RegisterResponse {
  id: number
  userName: string
}

export interface LoginValues {
  userName: string
  password: string
  remember?: boolean
}

export interface RegisterValues {
  userName: string
  password: string
  confirm_pwd: string
}

export enum TABMODE {
    LOGIN = 'LOGIN',
    REGISTER = 'REGISTER'
}