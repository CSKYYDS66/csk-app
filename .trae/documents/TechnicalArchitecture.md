# 归衡游戏 - 技术架构文档

## 1. 架构设计

```mermaid
flowchart LR
    subgraph "前端层 Frontend"
        "用户端 React App"
        "后台管理端 React App"
    end
    subgraph "后端层 Backend"
        "Express API Server"
        "Auth Service"
        "Product Service"
        "Message Service"
        "Admin Service"
    end
    subgraph "数据层 Data"
        "SQLite DB"
        "users 表"
        "products 表"
        "messages 表"
    end
    "用户端 React App" --> "Express API Server"
    "后台管理端 React App" --> "Express API Server"
    "Express API Server" --> "SQLite DB"
```

## 2. 技术栈
- **前端**：React@18 + Vite@5 + TailwindCSS@3 + React Router@6
- **后端**：Express@4 + better-sqlite3 + cors
- **数据库**：SQLite（轻量级文件数据库，无需额外服务）
- **初始化工具**：vite-init
- **HTTP 客户端**：原生 fetch
- **状态管理**：React Context + localStorage 持久化登录态

## 3. 路由定义

### 用户端路由
| 路由 | 用途 |
|------|------|
| `/` | 首页（商品列表 + 导航 + 客服入口） |
| `/login` | 用户登录/注册页 |
| `/list` | 上架商品页 |
| `/my-products` | 我的商品页 |
| `/customer-service` | 智能客服小归聊天页 |

### 后台路由
| 路由 | 用途 |
|------|------|
| `/admin/login` | 后台登录页（仅 csk666/qw258369） |
| `/admin` | 后台首页（数据控制台 + 我的消息 + 商品管理） |

## 4. API 定义

### 4.1 用户认证 API
```typescript
// 注册
POST /api/auth/register
Request:  { username: string (>=7位), password: string (>=8位) }
Response: { success: boolean, message: string, user?: { id, username } }

// 登录
POST /api/auth/login
Request:  { username: string, password: string }
Response: { success: boolean, message: string, token?: string, user?: { id, username } }
```

### 4.2 商品 API
```typescript
// 获取商品列表（可按分类筛选）
GET /api/products?category=代练|陪玩
Response: { success: boolean, products: Product[] }

// 上架商品（实时存储）
POST /api/products
Request:  { name: string (<=30字), price: number, category: "代练"|"陪玩", description: string (<=100字), userId: number }
Response: { success: boolean, product: Product }

// 获取我的商品
GET /api/products/my?userId=number
Response: { success: boolean, products: Product[] }

// 删除商品（点击红色垃圾桶）
DELETE /api/products/:id
Response: { success: boolean }

// 后台下架商品
PATCH /api/products/:id/unlist
Response: { success: boolean }
```

### 4.3 管理员 API
```typescript
// 后台登录（固定账号）
POST /api/admin/login
Request:  { username: string, password: string }
Response: { success: boolean, token?: string }

// 获取我的消息
GET /api/admin/messages
Response: { success: boolean, messages: Message[] }
```

### 4.4 数据模型
```typescript
interface Product {
  id: number
  name: string         // <=30字
  price: number
  category: "代练" | "陪玩"
  description: string  // <=100字
  userId: number
  username: string
  status: "active" | "unlisted"
  createdAt: string
}

interface User {
  id: number
  username: string  // >=7位
  password: string  // >=8位（明文存储，简化实现）
  createdAt: string
}

interface Message {
  id: number
  content: string
  from: string  // "system" | "user"
  createdAt: string
}
```

## 5. 服务器架构

```mermaid
flowchart TD
    "Router 路由层" --> "Controller 控制层"
    "Controller 控制层" --> "Service 业务层"
    "Service 业务层" --> "Repository 数据层"
    "Repository 数据层" --> "SQLite Database"
```

- **Router**：Express 路由分发（auth / products / admin / messages）
- **Controller**：请求参数校验、响应封装
- **Service**：业务逻辑（密码长度校验、字数限制、客服话术匹配）
- **Repository**：better-sqlite3 直接执行 SQL

## 6. 数据模型

### 6.1 ER 图
```mermaid
erDiagram
    User ||--o{ Product : "owns"
    User {
        int id PK
        string username
        string password
        string createdAt
    }
    Product {
        int id PK
        int userId FK
        string name
        real price
        string category
        string description
        string status
        string createdAt
    }
    Message {
        int id PK
        string content
        string sender
        string createdAt
    }
```

### 6.2 DDL 数据定义
```sql
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    username TEXT NOT NULL,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('代练', '陪玩')),
    description TEXT DEFAULT '',
    status TEXT DEFAULT 'active',
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content TEXT NOT NULL,
    sender TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
);

-- 初始管理员账号写入内存（不存数据库，硬编码 csk666/qw258369）
```

## 7. 智能客服实现

客服小归基于关键词匹配规则引擎，无外部 LLM 依赖：

```typescript
// 关键词匹配规则
const rules = [
  { keywords: ["买", "卖", "交易", "下单", "流程"], response: "完整交易步骤" },
  { keywords: ["登录", "登入", "登不上", "密码错"], response: "登录异常解决步骤" },
  { keywords: ["闪退", "bug", "崩溃", "卡死"], response: "先安抚后给方案" },
  { keywords: ["代练", "陪玩", "失控进化"], response: "对应服务介绍" },
  // 其他游戏关键词 → "不好意思，我只负责《失控进化》相关服务哦"
  // 默认 → 统一话术，禁止编造
]
```

## 8. 项目目录结构

```
/workspace
├── package.json              # 根 package.json，管理脚本
├── vite.config.js            # Vite 配置 + 代理
├── index.html
├── tailwind.config.js
├── postcss.config.js
├── src/                      # 前端源码
│   ├── main.jsx
│   ├── App.jsx               # 路由配置
│   ├── index.css             # TailwindCSS + 全局样式
│   ├── context/
│   │   └── AuthContext.jsx   # 登录态上下文
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── ProductCard.jsx
│   │   └── CustomerService.jsx
│   ├── pages/
│   │   ├── Home.jsx
│   │   ├── Login.jsx
│   │   ├── ListProduct.jsx
│   │   ├── MyProducts.jsx
│   │   └── admin/
│   │       ├── AdminLogin.jsx
│   │       └── AdminHome.jsx
│   └── utils/
│       ├── api.js            # API 调用封装
│       └── customerService.js # 客服话术引擎
└── server/                   # 后端源码
    ├── index.js              # Express 入口
    ├── db.js                 # SQLite 初始化
    └── routes/
        ├── auth.js
        ├── products.js
        └── admin.js
```

## 9. 关键技术约束
- 用户端使用深空黑 + 电光青蓝霓虹科技风
- 后台端使用极简空白风格（纯白底 + 黑色文字 + 简洁线条）
- 商品名称限 30 字、描述限 100 字（前端 + 后端双重校验）
- 注册时账号 7 位+、密码 8 位+（前端 + 后端双重校验）
- 商品数据实时存储（每次表单变更自动保存草稿 + 提交时落库）
- 登录态使用 localStorage 持久化，刷新不掉线
- 后台管理员账号硬编码（csk666 / qw258369），不写入数据库
