# 后台首页 6 数据卡片可点击 + 商品下架 + 聊天消息分组 Spec

## Why

嵌入式后台 `/admin` 首页展示了 6 个数据卡片（注册用户总数 / 在售商品 / 已下架商品 / 客服会话 / 聊天消息 / 系统通知）和一个"最近商品"列表。当前实现中：

1. 6 个数据卡片**已在代码上绑定** `onClick={() => navigate(...)}`，但视觉上不够明显，鼠标悬浮/点击反馈弱，业务上需要"明确告知用户这是可点击按钮"。
2. "最近商品"列表（首页底部表格）目前只展示基础信息，缺少**下架 / 重新上架 / 删除**等管理动作，用户必须跳到 `/admin/products/active` 才能操作。
3. `聊天消息` 详情页虽然已经按客户分组为独立聊天框，但需要确认其行为完全满足"每个新注册的客户的消息单独成一块、消息从下往上"的语义。
4. `客服会话` 详情页已经有"会话视图 / 分组视图"双 tab，会话视图支持向下堆叠独立聊天窗口，需要确认与聊天消息分组视图行为一致。
5. `ListProduct` 上架流程需要确认：在点击"确认上架"按钮后，**先正常完成上架（POST /api/products 成功）**，然后才把信息存到数据库（已满足），并保证草稿在成功后被清除。

## What Changes

- `src/pages/admin/AdminHome.tsx`
  - 6 个统计卡片优化为清晰的"按钮风格"视觉（hover 阴影 + 颜色边框 + 箭头），仍保留 `onClick` 跳转
  - "最近商品"表格加上"操作"列：下架（active 时）/ 重新上架（unlisted 时）/ 删除，三个按钮
  - 删除时调用 `productApi.remove`，下架时调用 `productApi.unlist`，重新上架时调用 `productApi.relist`，并立即在本地 `recentProducts` state 中更新
- `src/pages/admin/ChatMessagesDetail.tsx`
  - 验证/微调：每个 session 一个独立 `SessionChatBox`，消息按 `created_at ASC` 排序（DOM 旧→新）
  - 滚动条默认贴底，新消息到达自动滚到底
  - 块与块之间按最后一条消息时间倒序排列
- `src/pages/admin/ChatSessionsDetail.tsx`
  - 验证/微调：「会话视图」「分组视图」两个 tab 都已存在；会话视图的左侧列表点击后会在右侧向下延伸独立聊天窗口（与"分组视图"每个客户单独聊天框视觉一致）
- `src/pages/ListProduct.tsx`
  - 验证：点击「确认上架」→ 调 `productApi.create(...)` → 成功后 `localStorage.removeItem(DRAFT_KEY)` → 显示"上架成功！商品已保存"提示 → 跳转首页
  - 不在前端做任何提前的本地保存草稿以外的"存储"动作（数据落库以服务端为准）

## Impact

- Affected specs: 嵌入式后台首页 / 商品管理 / 客服会话 / 客户端上架流程
- Affected code:
  - `src/pages/admin/AdminHome.tsx`
  - `src/pages/admin/ChatMessagesDetail.tsx`（验证 + 微调）
  - `src/pages/admin/ChatSessionsDetail.tsx`（验证 + 微调）
  - `src/pages/ListProduct.tsx`（验证）
- 不影响的代码：
  - 后端 `api/routes/products.ts` 已支持 `unlist / relist / remove` 接口，无需改动
  - 后端 `api/routes/chat.ts` 已支持消息存储与读取

## ADDED Requirements

### Requirement: 6 张数据卡片可点击
`/admin` 首页的 6 张统计卡片 SHALL 表现为"可点击按钮"，按下后跳转各自详情页：
- 注册用户总数 → `/admin/users`
- 在售商品 → `/admin/products/active`
- 已下架商品 → `/admin/products/unlisted`
- 客服会话 → `/admin/chat-sessions`
- 聊天消息 → `/admin/chat-messages`
- 系统通知 → `/admin/system-messages`

#### Scenario: 视觉一致
- **WHEN** 鼠标悬浮在任一卡片上
- **THEN** 卡片显示明显的 hover 反馈（边框颜色 + 阴影 + 数字轻微放大），并显示"点击查看详情 →"提示

#### Scenario: 触发跳转
- **WHEN** 鼠标点击任一卡片
- **THEN** 浏览器路由立刻切换到该卡片对应的详情页，并自动调用各自详情页的数据接口（用户/在售商品/下架商品/会话/聊天消息/通知）拉取信息

### Requirement: 最近商品支持下架 / 重新上架 / 删除
`/admin` 首页底部"最近商品"表格 SHALL 包含操作列，每个商品至少提供"下架"（active 时）或"重新上架"（unlisted 时）按钮，以及"删除"按钮。

#### Scenario: 在售商品 → 下架
- **WHEN** "最近商品"列表中某个商品状态为 active 且管理员点击"下架"按钮
- **THEN** 调 `PATCH /api/products/:id/unlist`，成功后该行从列表移除（或状态变为 unlisted），并在右上角或该行内显示"已下架"反馈

#### Scenario: 已下架商品 → 重新上架
- **WHEN** 状态为 unlisted 的商品点击"重新上架"
- **THEN** 调 `PATCH /api/products/:id/relist`，成功后该行状态变为 active

#### Scenario: 删除商品
- **WHEN** 管理员点击"删除"并二次确认
- **THEN** 调 `DELETE /api/products/:id`，成功后该行从列表移除

### Requirement: 聊天消息分组为独立聊天框
`/admin/chat-messages` SHALL 按 sessionId 把每条 chat_messages 记录分入对应客户的独立聊天框，每框按 `created_at ASC` 展示，滚动条默认贴底。

#### Scenario: 多客户分框
- **WHEN** 后端 `/api/admin/chat/messages` 返回 N 个 session 的消息
- **THEN** 页面上呈现 N 个独立的聊天卡片，每个卡片头显示客户用户名，会话 #sid 与消息数量，消息区域按从旧到新顺序渲染

#### Scenario: 新消息到底
- **WHEN** 任一聊天框的 messages 数组更新
- **THEN** 该聊天框滚动容器 `scrollTop = scrollHeight`，肉眼上新气泡贴在视野底部

### Requirement: 客服会话双视图 + 堆叠下延
`/admin/chat-sessions` SHALL 同时提供「会话视图」（左列表 + 右堆叠）和「分组视图」（每客户网格）两个 tab，两种视图的消息都从下往上推。

#### Scenario: 多次点击堆叠
- **WHEN** 管理员在会话视图依次点击会话 A 与会话 B
- **THEN** 右侧按点击顺序向下延伸两个独立 `PickedChatBox`，每个都能独立回复

#### Scenario: 分组视图每客户独立框
- **WHEN** 管理员切换到「分组视图」
- **THEN** 每个 session 一个 `GroupedChatBox`，按 1/2/3 列响应式网格排列

### Requirement: 客户端点击"确认上架"正常上架后存储
`ListProduct` 中点击"确认上架"按钮 SHALL：
1. 校验表单（商品名 ≤30 / 价格 ≥0 / 分类合法 / 描述 ≤100）
2. 调 `POST /api/products`（含 `userId` / `username`）
3. 服务端返回成功后 `localStorage.removeItem('guiheng-list-draft')`，显示"上架成功！商品已保存"，1200ms 后跳转首页
4. 失败时显示对应错误，且草稿保留

#### Scenario: 正常上架成功
- **WHEN** 已登录用户在 `/list` 提交合法表单并成功 POST
- **THEN** 消息"Draft 已清除"+"上架成功"提示出现，跳转首页

#### Scenario: 服务端拒绝
- **WHEN** 上架失败（含 401「用户信息缺失」或参数错误）
- **THEN** 显示对应错误提示，草稿保留，用户可继续编辑后重新提交

## MODIFIED Requirements

### Requirement: AdminHome 卡片视觉与点击区域
- 卡片外层使用 `<button>` 标签而非 `<div>`，确保键盘可达（Enter 触发跳转）
- 卡片高度统一为约 140px 内，hover 时数字 scale 1.05 + 边框变色
- 卡片包含清晰的"点击查看详情 →"提示文本，避免用户误认为只是展示数据

### Requirement: 最近商品展示排序
- 最近商品仍按 `created_at DESC` 取前 5 条
- 每个商品展示：名称 / 分类 / 价格 / 发布者 / 状态 / 操作
- 状态标签沿用「上架中 / 已下架」

## REMOVED Requirements

无
