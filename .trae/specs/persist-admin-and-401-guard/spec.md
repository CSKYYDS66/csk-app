# 登录态持久化与上架登录态校验 Spec

## Why

刷新页面后 `isAdmin` 直接丢失，路由跳转后 zustand 状态重置；上架商品请求不带登录者 ID 或被后端判定为「用户信息缺失」，让普通用户无法完成核心上架流程。需要让登录态真正持久化，让后端能够通过请求头识别登录账号并强制校验。

## What Changes

- 新增 `sessionType` localStorage 字段持久化普通用户 / 管理员的身份标记
- `useAuthStore` 的登录 / 注册 / 二次校验接口同步写出 `sessionType`，hydrate 优先读取它还原 `isAdmin`
- 退出登录时同步清除 `sessionType`
- 前端 `lib/api.ts` 的 `request` 自动从 `currentUser` / `sessionType` / `userToken` 读取并附加 4 个请求头：`X-User-Id` / `X-Username` / `X-Session-Type` / `Authorization: Bearer <token>`
- 后端 `api/app.ts` 增加会话头解析中间件，把结构化信息挂到 `req.session`
- 后端 `POST /api/products` 从 `req.session` 与 `req.body` 共同解析登录者；登录者缺失则返回 401 + 「用户信息缺失，请先登录后再上架」；同时按 username 自动 upsert users 行
- `ListProduct.tsx` 提交前先调 `productApi.ensureUser(username)` 做兜底，失败不会阻断主流程
- 上架错误处理：捕获「用户信息缺失」并提示「登录状态已失效，请重新登录后再上架」

## Impact

- Affected specs: 用户登录态、上架商品流程、嵌入式后台双层校验、聊天消息读取
- Affected code:
  - `src/store/auth.ts`
  - `src/lib/api.ts`
  - `src/pages/ListProduct.tsx`
  - `src/main.tsx`（不改动，已调用 hydrate）
  - `api/app.ts`
  - `api/routes/products.ts`
  - `api/server.ts`（不改动，仅引入 `app.ts`）

## ADDED Requirements

### Requirement: Admin / User 会话类型持久化
系统 SHALL 把 `isAdmin` 决定出的会话类型（普通用户 `user` / 管理员 `admin`）持久化到 `localStorage.sessionType`，并在 `hydrateAuthFromStorage` 时优先读取它还原登录态。

#### Scenario: 管理员刷新页面
- **WHEN** 用户完成双层管理员校验后按 F5 刷新页面
- **THEN** `sessionType === 'admin'` 应被读取，store 中 `isAdmin: true`，无需重新登录即可访问 `/admin/*`

#### Scenario: 普通用户刷新页面
- **WHEN** 普通用户登录后按 F5 刷新页面
- **THEN** `sessionType === 'user'` 被读取，store 中 `isAdmin: false`、`isLoggedIn: true`，保留普通用户身份

#### Scenario: 退出登录
- **WHEN** 用户点击「退出登录」 / 后台点击「退出后台」
- **THEN** 同时清掉 `sessionType` 与 `currentUser` 与 `userToken`，下次访问需重新登录

### Requirement: 上架请求携带登录者 ID
系统 SHALL 让 `productApi.create` 始终附带 `userId` 与 `username` 两个字段，并在发送前自动调用 `productApi.ensureUser(username)` 兜底以保证后端 users 表存在该用户。

#### Scenario: 普通用户上架
- **WHEN** 已登录的普通用户在 `/list` 提交一个商品
- **THEN** 请求 `POST /api/products` 同时携带 `body.userId` 与 `body.username`，且头里附 `X-User-Id`、`X-Username`、`X-Session-Type: user`、`Authorization: Bearer front-token`

#### Scenario: 后端兜底创建用户
- **WHEN** users 表里没有这个 username
- **THEN** 后端自动插入一条占位用户，并用其真实 `id` 写入 `products.user_id`

### Requirement: 后端 401 校验
后端 SHALL 在 `POST /api/products` 上线登录态校验：从 `req.session` + `req.body` 中解析 `userId` 与 `username`，识别不到登录账号时返回 401 + 「用户信息缺失，请先登录后再上架」。

#### Scenario: 缺少登录信息
- **WHEN** 请求未携带 header 也未在 body 中提供 `userId` / `username`
- **THEN** 后端 401 + `success: false, message: '用户信息缺失，请先登录后再上架'`

#### Scenario: 兼容旧客户端（带 body 不带头）
- **WHEN** 请求 header 缺失但 body 含 `userId` 与 `username`
- **THEN** 后端能从 body 兜底识别登录者，正常上架

## MODIFIED Requirements

### Requirement: 前端 API 客户端请求
修改 `src/lib/api.ts` 中的 `request` 函数：每次请求自动从 `currentUser` / `sessionType` / `userToken` localStorage 读取身份与 token，并附加 `X-User-Id` / `X-Username` / `X-Session-Type` / `Authorization` 四个 header；401 或包含「用户信息缺失」的响应统一转为友好错误「登录状态已失效，请重新登录后再操作」。

### Requirement: 后端会话头解析
后端 `api/app.ts` 中新增全局中间件解析 `X-User-Id` / `X-Username` / `X-Session-Type` / `Authorization` 并挂到 `req.session`；由路由层自行决定是否强制 401。
