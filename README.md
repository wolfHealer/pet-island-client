# 稀有宠物客户端 (rare-pet-app) V3.0

基于 uni-app Vue3 + TypeScript + Pinia + uView Plus 的多端统一客户端。

## 适配平台

- 微信小程序
- 支付宝小程序
- H5
- Android / iOS APP

## 核心能力

- 手机号验证码登录 + JWT Token
- 微信 / 支付宝 / Apple 账号绑定
- RBAC 角色权限（user / expert / admin）
- 宠物档案、医疗、社区、AI 助手
- 统一请求封装、Token 刷新、路由拦截

## 目录结构

```
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── .env.development / .env.production / .env.test
└── src/
    ├── main.ts
    ├── App.vue
    ├── pages.json
    ├── manifest.json
    ├── uni.scss
    ├── api/           # 接口（auth / user / pet / ai / common）
    ├── stores/        # Pinia（auth / pet / app / message）
    ├── pages/         # 页面
    │   ├── auth/      # 登录
    │   ├── index/     # 首页
    │   ├── medical/   # 医疗
    │   ├── community/ # 社区
    │   ├── pet/       # 宠物
    │   ├── ai/        # AI 聊天
    │   └── user/      # 我的 / 账号 / 设置
    ├── components/    # 公共组件
    ├── utils/         # token / storage / permission / platform / interceptor
    ├── types/         # TypeScript 类型
    └── static/        # 静态资源（含 tabBar 图标）
```

## 快速开始

```bash
# 安装依赖
npm install

# H5 开发
npm run dev:h5

# 微信小程序
npm run dev:mp-weixin

# 支付宝小程序
npm run dev:mp-alipay

# App
npm run dev:app
```

## 环境变量

| 文件 | 说明 |
| --- | --- |
| `.env.dev` / `.env.development` | 本地 `http://localhost:8000/api/v1` |
| `.env.test` | 测试环境 |
| `.env.prod` / `.env.production` | 生产环境 |

后端 Swagger：http://localhost:8000/docs

## 接口约定（对齐 C 端 `/api/v1`）

- 统一响应：`{ code: 0, message, data }`
- 分页：`{ items, total }`，参数 `page` / `size`（默认 1 / 20）
- Token：`Authorization: Bearer <access_token>`（管理员 Token 不能调 C 端）
- 错误码：`40001` 验证码错误 · `40002` 未登录 · `40003` 无权限 · `40004` 参数错误 · `40005` 不存在 · `50000` 服务器异常
- 无独立注册：短信 / OAuth 首次登录自动建用户
- 无 logout / 解绑接口：退出仅清本地；绑定覆盖 openid

## 登录流程

1. `POST /auth/sms/send` `{ phone, scene: "login" }`（开发环境验证码看服务端控制台）
2. `POST /auth/sms/login` `{ phone, code, client: "app" }` → 保存 token
3. 或 `POST /auth/oauth/login`（当前 Mock，H5 使用 mock code 联调）
4. 启动时 `GET /users/me` 校验登录态
5. `40002` → `POST /auth/token/refresh` → 失败则清 Token 跳转登录

## 快速联调

1. H5 点「微信登录」或短信登录（`SMS_MOCK=true` 看控制台验证码）
2. `POST /pets` 建宠物，再进 AI / 健康档案
3. 交互文档：http://localhost:8000/docs
4. 健康检查：`GET http://localhost:8000/health`