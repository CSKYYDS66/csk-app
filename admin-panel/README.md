# 归衡平台 - 管理后台

归衡游戏服务平台的专业后台管理系统，基于 React + TypeScript + Vite + Tailwind CSS 构建。

## 功能模块

- **数据概览** - 平台运营数据统计仪表盘
- **商品管理** - 商品上下架、删除、分类筛选
- **用户管理** - 活跃用户查看、商品发布统计
- **客服会话** - 用户咨询回复、会话管理
- **系统消息** - 系统通知发布与管理

## 技术栈

- React 18 + TypeScript
- Vite 6 构建工具
- Tailwind CSS v3 样式框架
- React Router v7 路由
- Zustand 状态管理
- Lucide React 图标库

## 快速开始

### 安装依赖

```bash
npm install
```

### 本地开发

```bash
npm run dev
```

默认运行在 http://localhost:5174

### 生产打包

```bash
npm run build
```

打包产物生成在 `dist` 目录，可直接部署到静态服务器。

### 预览打包结果

```bash
npm run preview
```

## 管理员账号

- 账号：`csk666`
- 密码：`qw258369`

## API 代理配置

开发环境已配置代理，`/api` 请求会转发到 `http://localhost:3001`，与原项目后端对接。

如需修改后端地址，编辑 `vite.config.ts` 中的 `server.proxy` 配置。

## 项目结构

```
admin-panel/
├── src/
│   ├── components/       # 通用组件
│   │   ├── Layout.tsx    # 布局组件（侧边栏+顶部栏）
│   │   └── StatCard.tsx  # 统计卡片
│   ├── pages/            # 页面组件
│   │   ├── Login.tsx     # 登录页
│   │   ├── Dashboard.tsx # 数据概览
│   │   ├── Products.tsx  # 商品管理
│   │   ├── Users.tsx     # 用户管理
│   │   ├── Chat.tsx      # 客服会话
│   │   └── Messages.tsx  # 系统消息
│   ├── lib/
│   │   └── api.ts        # API 请求封装
│   ├── store/
│   │   └── auth.ts       # 认证状态管理
│   ├── App.tsx           # 路由配置
│   ├── main.tsx          # 入口文件
│   └── index.css         # 全局样式
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
└── tsconfig.json
```

## 对接说明

本后台与原项目共用后端 API，接口路径完全兼容：

- 管理员登录：`POST /api/admin/login`
- 数据统计：`GET /api/admin/stats`
- 商品管理：`GET /api/products/admin/all` 等
- 客服会话：`GET /api/admin/chat/sessions` 等
- 系统消息：`GET /api/admin/messages` 等

确保原项目后端服务运行在 3001 端口即可无缝对接。
