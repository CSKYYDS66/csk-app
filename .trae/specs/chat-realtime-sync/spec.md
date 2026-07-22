# 客服会话实时双向同步 Spec

## Why

嵌入式后台的客服会话页只有一个经典布局（左侧列表 + 右侧聊天框），不够直观；管理员回复后客户端不会自动收到消息；群发场景下客户分布的「消息流」也需要在后台直接呈现。需要：
1. 后台客服会话同时支持「会话视图」与「分组视图」（每个客户一个聊天框）
2. 两种视图消息均从下往上推（聊天框底部对齐）
3. 后台发消息后客户能在自己的聊天框看到（双向同步）
4. 客户端不轮询则刷新页面才看到，体验差

## What Changes

- `src/pages/admin/ChatSessionsDetail.tsx`
  - 顶部增加 segmented control 切换「会话视图」/「分组视图」
  - 会话视图保留原「左侧列表 + 右侧聊天框」+ 2 秒轮询
  - 分组视图按 session 渲染多聊天框网格（响应式 1/2/3 列），每框 2 秒轮询
  - 所有聊天框消息 DOM 顺序保持旧→新（最新消息贴在底部）
- `src/components/CustomerServiceWidget.tsx`
  - ChatMsg 类型扩展支持 `id` / `sender` / `created_at` 字段
  - 打开聊天框 + 拿到 sessionId 后启动 `setInterval` 轮询 `chatApi.getMessages(sessionId)`
  - 通过按 `id` 去重合并本地写入与服务端推送，把 sender='admin' 的消息显示为蓝色气泡并附「归衡客服 · 人工」标签
  - 关闭聊天框或没有 sessionId 时停掉轮询

## Impact

- Affected specs: 嵌入式后台 / 客服会话 / 用户端智能客服
- Affected code:
  - `src/pages/admin/ChatSessionsDetail.tsx`
  - `src/components/CustomerServiceWidget.tsx`
  - `src/lib/api.ts`（已有 adminApi / chatApi，不改动）
  - `api/routes/admin.ts`、`api/routes/chat.ts`（已有必要接口，不改动）

## ADDED Requirements

### Requirement: 客服会话双视图
系统 SHALL 在 `/admin/chat-sessions` 顶部同时提供「会话视图」与「分组视图」两个 tab，两者都允许管理员回复。

#### Scenario: 会话视图
- **WHEN** 管理员进入「会话视图」并点击左侧某个会话
- **THEN** 右侧聊天框立即显示该会话历史消息，DOM 顺序为旧→新，滚动条贴在底部

#### Scenario: 分组视图
- **WHEN** 管理员切换到「分组视图」
- **THEN** 页面以 1/2/3 列响应式网格展示每个客户的独立聊天框，每个框都允许直接输入并回复

### Requirement: 聊天框消息从下往上展示
系统 SHALL 让所有聊天框在 DOM 上保持消息旧→新顺序，并把滚动条默认贴在最底，达成「最新消息从下往上推」的效果。

#### Scenario: 滚动到最底
- **WHEN** 新消息到达或聊天框打开
- **THEN** 滚动容器 `scrollTop` 被设为 `scrollHeight`，肉眼上最新消息始终在视野底部

### Requirement: 后台客服会话轮询
后台 SHALL 每 2 秒轮询会话列表与会话消息，使新会话、新消息、状态变更（已读 / 进行中）及时浮现。

#### Scenario: 新客户发消息
- **WHEN** 客户在前端 CustomerServiceWidget 发送一条消息
- **THEN** 后台 2 秒内刷新对应会话的聊天框，新气泡出现在底部

#### Scenario: 管理员在「分组视图」回复
- **WHEN** 管理员在「分组视图」的某个客户框中输入回复并发送
- **THEN** 立即把消息追加到当前框内，并通过下一轮轮询同步所有视图

### Requirement: 客户端实时拉取管理员回复
用户端 CustomerServiceWidget SHALL 在打开聊天框后每 2 秒轮询自身 session 的消息列表，自动把管理员的后端回复气泡插入聊天框底部。

#### Scenario: 管理员回复推送
- **WHEN** 后台管理员通过 `/admin/chat-sessions` 回复了客户
- **THEN** 客户的聊天窗口在 2 秒内出现一条蓝色气泡，含「归衡客服 · 人工」标签

#### Scenario: 关闭后停轮询
- **WHEN** 用户关闭聊天小窗
- **THEN** 不再发出 `GET /api/chat/session/:id/messages`，节省资源

## MODIFIED Requirements

### Requirement: ChatSession 消息排序与展示
聊天消息流 SHALL 始终按 created_at ASC 展示，旧消息在上，新消息在下，滚动条默认贴底。会话视图与分组视图的行为一致。

### Requirement: 消息气泡 sender 渲染
- `sender === 'admin'` 渲染为蓝色气泡 + 「归衡客服 · 人工」标签
- `sender === 'bot'` 渲染为琥珀色 / 黄色气泡
- `sender === 'user'` 渲染为白色气泡
- 默认按用户端视角左右对齐（用户在右、对方在左）
