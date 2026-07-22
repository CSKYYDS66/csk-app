# 删除客户端上架入口 & 客服会话向下延伸 Spec

## Why

- 客户端用户在用户端上架并展示自己的商品，是当前客服/下单链路中的次要入口；为避免滥用与一致性，把"上架"动作入口从用户端页面下线，商品 CRUD 仍可通过既有 MyProducts（查看/下架/重新上架/删除）维持；新建流程集中到独立后台 admin-panel。
- 后台客服会话语义当前会话视图只支持**单聊天框**，管理员不能同时关注多个客户的对话框；按设计意图把会话列表点击扩展为「按下 → 向下延伸」出一个独立聊天框，多次点击可以堆叠多个并排/叠加聊天窗口。

## What Changes

- `src/pages/MyProducts.tsx` 顶部按钮与空状态按钮移除，移除对 `/list` 的 Link 依赖
- `src/pages/Home.tsx` 顶部动作区不再引导上架
- `src/App.tsx` 客户端 `<Route path="/list">` 删除，防止用户通过 URL 进入（路由删掉，但保留 ListProduct 编译通过）
- `src/pages/admin/ChatSessionsDetail.tsx` 会话视图改造成：
  - 左侧列表项点击支持多选（再次点击取消选中）
  - 右侧按点击顺序向下堆叠每个会话对应的独立聊天框（复用 GroupedChatBox）
  - 每个聊天框可单独关闭，每个聊天框可单独回复
  - 已展开的所有会话消息都参与 2 秒轮询

## Impact

- Affected specs: 用户端商品 / 嵌入式后台客服会话
- Affected code:
  - `src/pages/MyProducts.tsx`
  - `src/pages/Home.tsx`
  - `src/App.tsx`
  - `src/pages/admin/ChatSessionsDetail.tsx`

## ADDED Requirements

### Requirement: 客服会话点击向下延伸
当管理员在 `/admin/chat-sessions` 的会话视图左侧列表点选某一条时，该会话对应的完整聊天窗口 SHALL 出现在右侧，按点击顺序向下堆叠；同一会话再次被点选 SHALL 收起对应窗口。

#### Scenario: 多个会话同时呈现
- **WHEN** 管理员依次点击左列表中「会话 A」与「会话 B」
- **THEN** 右侧自上而下出现「会话 A 的聊天框」「会话 B 的聊天框」两个独立窗口，可以同时看到两边的历史与输入框

#### Scenario: 关闭已展开会话
- **WHEN** 管理员在已展开的会话 A 窗口上点关闭 / 再点左侧会话 A
- **THEN** 会话 A 的聊天框消失，其它已展开的窗口不受影响

### Requirement: 实时同步延伸到堆叠聊天框
所有已展开的会话 SHALL 同样参与 2 秒轮询：新客户发来的消息 / 已展开会话的最新消息都按时间正序展示在对应窗口中，滚动条默认贴底。

#### Scenario: 已展开窗口实时拉取
- **WHEN** 后端产生一条新消息命中某个已展开会话
- **THEN** 对应窗口 2 秒内出现气泡，且滚动条贴底

## MODIFIED Requirements

### Requirement: 客户端上架入口下线
用户端入口 SHALL 不再引导普通用户上架商品：
- `MyProducts` 顶部 "上架新商品" 按钮移除
- 空状态 "立即上架" 按钮移除，文案改为 "商品上架入口已下线，可联系管理员处理"
- `Home` 顶部 / 页面文本不再包含 "上架" 等引导文案
- `/list` 客户端路由移除，普通用户无法通过 URL 进入

### Requirement: 既有 MyProducts CRUD
- 下架、重新上架、删除仍然可用
- 商品列表仍然按 username 拉取

## REMOVED Requirements

### Requirement: 客户端商品上架入口
**Reason**: 上架动作不再面向普通用户开放
**Migration**: 保留 ListProduct 文件与路由但 App.tsx 不挂载；普通用户进入 MyProducts 看到空状态时提示联系管理员即可
