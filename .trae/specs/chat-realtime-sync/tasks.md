# Tasks

- [ ] Task 1: ChatSessionsDetail 双视图与轮询
  - [ ] SubTask 1.1: 顶部添加 segmented control「会话视图 / 分组视图」
  - [ ] SubTask 1.2: 会话视图：保留原有「左侧列表 + 右侧聊天框」布局并加 2s 轮询
  - [ ] SubTask 1.3: 分组视图：按 sessionId / username 分组多聊天框，每个聊天框可直接回复
  - [ ] SubTask 1.4: 所有聊天框统一消息从下往上展示（DOM 顺序旧→新，scrollTop = scrollHeight）
  - [ ] SubTask 1.5: 各聊天框 `useEffect` 启动 setInterval(2000ms)，卸载时清理

- [ ] Task 2: CustomerServiceWidget 端轮询 + admin 消息展示
  - [ ] SubTask 2.1: 打开聊天框 + 有 sessionId 时启动每 2 秒轮询 `GET /api/chat/session/:id/messages`
  - [ ] SubTask 2.2: 关闭聊天框或没有 sessionId 时停掉轮询
  - [ ] SubTask 2.3: ChatMsg 类型扩展支持 sender/role/id，并支持渲染 sender='admin' 的蓝色气泡
  - [ ] SubTask 2.4: 合并本地写入与轮询结果，按 id 去重，避免重复气泡

- [ ] Task 3: 校验
  - [ ] SubTask 3.1: `npx tsc --noEmit` 通过
  - [ ] SubTask 3.2: `npx eslint .` 通过
  - [ ] SubTask 3.3: `npm run build` 通过

# Task Dependencies

- Task 1 与 Task 2 完全独立（前端两个组件互不影响），可并行实施
- Task 3 是验证步骤，依赖前 2 个 Task
