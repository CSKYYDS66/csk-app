# 验证清单

## 视觉与交互
- [x] AdminHome 6 张卡片均为 `<button>` 元素，带 hover 反馈（边框色 / 阴影 / 数字缩放）
- [x] 6 张卡片文案下方均有"点击查看详情 →"提示
- [x] AdminHome 右下角"最近商品"表格新增"操作"列
- [x] 在售商品行显示"下架"按钮（琥珀色向下箭头）
- [x] 已下架商品行显示"重新上架"按钮（绿色向上箭头）
- [x] 每个商品行显示"删除"按钮（红色垃圾桶）
- [x] 删除按钮点击后弹 `confirm` 二次确认
- [x] 操作成功后立即更新本地 `recentProducts` state，无需手动刷新

## 跳转路由
- [x] 注册用户总数 → `/admin/users` 页面打开
- [x] 在售商品 → `/admin/products/active` 页面打开
- [x] 已下架商品 → `/admin/products/unlisted` 页面打开
- [x] 客服会话 → `/admin/chat-sessions` 页面打开
- [x] 聊天消息 → `/admin/chat-messages` 页面打开
- [x] 系统通知 → `/admin/system-messages` 页面打开

## 聊天消息分组展示
- [x] `/admin/chat-messages` 中每个 sessionId 渲染独立的 `SessionChatBox`
- [x] 客户头像 / 用户名 / 会话 # / 消息数均展示
- [x] 单个聊天框内消息按 `created_at ASC` 顺序渲染（旧→新）
- [x] `useEffect` 在 messages 更新后设置 `scrollTop = scrollHeight`
- [x] 多个聊天框之间按最后一条消息时间倒序

## 客服会话双视图
- [x] `/admin/chat-sessions` 顶部 tab 可切换「会话视图 / 分组视图」
- [x] 会话视图：左侧会话列表可点选，点击后右侧向下延伸 `PickedChatBox`
- [x] 多次点击不同会话 → 多窗口按点击顺序自上而下列出
- [x] 已展开的 `PickedChatBox` 可单独关闭
- [x] 分组视图：以 1/2/3 列响应式网格展示每个 session 的 `GroupedChatBox`
- [x] 2 秒轮询会话列表与已展开会话消息

## 上架流程
- [x] `/list` 中点击"确认上架"→ 服务端返回成功 → 提示"上架成功！商品已保存"
- [x] 上架成功后 `localStorage.guiheng-list-draft` 被删除
- [x] 上架成功后 1200ms 跳转 `/`
- [x] 服务端返回失败（401 / 参数错误）时显示对应错误文案
- [x] 失败时草稿保留，用户可继续编辑

## 代码质量
- [x] `npm run check`（TypeScript）通过
- [x] `npm run lint`（ESLint）通过
- [x] `npm run build`（Vite 生产构建）成功

## 备注
- 任务 1 / 2：subagent 修改了 [AdminHome.tsx](file:///d:/v/csk/src/pages/admin/AdminHome.tsx)（6 张卡片视觉强化 + 最近商品表新增状态/操作列 + 三个 handler）
- 任务 3 / 4 / 5：现有代码已满足 spec，经独立 subagent 黑盒验证全部 PASS，无需改动
- 可优化（非缺陷）：`ChatSessionsDetail` 父级 `SessionListView` 与 `PickedChatBox` 子级同时对已展开会话轮询（每秒 2 次接口调用），如需省接口可在父级去掉 Promise.all 那一段，但当前功能完全正确
