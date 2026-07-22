# Tasks

## [ ] Task 1: 优化 AdminHome 6 张统计卡片为可点击按钮
- **Priority**: high
- **Depends On**: 无
- **Description**:
  - 把 6 张卡片保持 `<button>` 元素，但增加视觉提示（hover 边框颜色、阴影、scale 动画、底部"点击查看详情 →"文本）
  - 确保 `onClick` 跳转到 `/admin/users`、`/admin/products/active`、`/admin/products/unlisted`、`/admin/chat-sessions`、`/admin/chat-messages`、`/admin/system-messages`
  - 卡片键盘可达（`<button type="button">`）
- **Acceptance Criteria Addressed**: AC-1, AC-2 (spec.md ADDED Requirements)
- **Test Requirements**:
  - `human-judgement` TR-1.1: 6 张卡片均有明显 hover 反馈（边框色或阴影变化）且数字轻微放大
  - `programmatic` TR-1.2: 检查 `AdminHome.tsx` 中每个 button 的 onClick 是否调用 `navigate(...)` 到目标路由
- **Notes**:
  - 现有代码已是 `<button onClick={() => navigate(c.to)}>`，主要是视觉强化

## [ ] Task 2: 在"最近商品"表格上增加下架 / 重新上架 / 删除操作列
- **Priority**: high
- **Depends On**: Task 1
- **Description**:
  - `src/pages/admin/AdminHome.tsx`：在"最近商品"表格的 `<thead>` 增加"操作"列
  - 在每行 `<td>` 加三个按钮：状态下架（active → unlist）/ 重新上架（unlisted → relist）/ 删除
  - 引入并使用 `productApi.unlist / relist / remove`
  - 操作完成后更新本地 `recentProducts` state
  - 加 `confirm()` 弹窗做二次确认
- **Acceptance Criteria Addressed**: AC-3, AC-4, AC-5, AC-6 (spec.md ADDED Requirements)
- **Test Requirements**:
  - `programmatic` TR-2.1: 检查 `AdminHome.tsx` 引入 `productApi.unlist / relist / remove`
  - `human-judgement` TR-2.2: 表格中每个商品都有三个按钮且 active / unlisted 状态下显示对应操作
  - `programmatic` TR-2.3: 删除前必须先弹 `confirm` 确认；调用 `productApi.remove` 后从 state 过滤
- **Notes**:
  - 用 `busyId` 防止快速连点

## [ ] Task 3: 验证 ChatMessagesDetail 按客户分组并下→上展示
- **Priority**: medium
- **Depends On**: 无（独立）
- **Description**:
  - `src/pages/admin/ChatMessagesDetail.tsx` 验证：每个 session 一个 `SessionChatBox`
  - DOM 中按 `created_at ASC` 排序（最新消息在底部）
  - `requestAnimationFrame` 后 `scrollTop = scrollHeight`
  - 若 current 实现缺失任一行为，补全
- **Acceptance Criteria Addressed**: AC-7, AC-8 (spec.md ADDED Requirements)
- **Test Requirements**:
  - `programmatic` TR-3.1: 检查 ChatMessagesDetail 中 `useMemo` 按 sessionId 分组、messages 内部排序
  - `programmatic` TR-3.2: 检查 `useEffect` 在 messages 变化时设置 `scrollTop = scrollHeight`
- **Notes**:
  - 当前代码已基本实现，需要 review 确保 `requestAnimationFrame` 调用正确

## [ ] Task 4: 验证 ChatSessionsDetail 双视图与会话堆叠下延
- **Priority**: medium
- **Depends On**: 无（独立）
- **Description**:
  - 验证 `src/pages/admin/ChatSessionsDetail.tsx` 中「会话视图」+「分组视图」tab 切换正常
  - 会话视图：左侧列表点击 → 右侧按点击顺序向下堆叠独立 `PickedChatBox`
  - 分组视图：每个 session 一个 `GroupedChatBox`
  - 2 秒轮询：会话列表与已展开会话都参与
- **Acceptance Criteria Addressed**: AC-9, AC-10 (spec.md ADDED Requirements)
- **Test Requirements**:
  - `programmatic` TR-4.1: 验证存在 `pickedIds` state 控制展开顺序
  - `human-judgement` TR-4.2: 验证每个 `PickedChatBox` 与 `GroupedChatBox` 内部均有滚动自动到底逻辑
- **Notes**:
  - 现有代码已实现

## [ ] Task 5: 验证 ListProduct 上架流程
- **Priority**: high
- **Depends On**: 无（独立）
- **Description**:
  - `src/pages/ListProduct.tsx` 验证：点击"确认上架"→ 校验 → 调 `POST /api/products` → 成功后清草稿 + 显示成功 + 跳转首页
  - 失败时显示对应错误，草稿保留
  - 不修改业务逻辑（已满足）
- **Acceptance Criteria Addressed**: AC-11, AC-12 (spec.md ADDED Requirements)
- **Test Requirements**:
  - `programmatic` TR-5.1: 验证 handleSubmit 中存在 `productApi.create(...)` 调用与成功后的 `localStorage.removeItem(DRAFT_KEY)` 与 `navigate('/')`
  - `human-judgement` TR-5.2: 验证错误处理分支
- **Notes**:
  - 当前实现已满足需求
