# Tasks

- [x] Task 1: 让 store.auth.ts 把 isAdmin 持久化（第一步）
  - [x] SubTask 1.1: 新增 SESSION_KEY/localStorage 工具 `persistSessionType` 与 `readSessionType`
  - [x] SubTask 1.2: 在 login / secondAdminVerify / register 中调用 persistSessionType
  - [x] SubTask 1.3: 让 hydrateAuthFromStorage 优先用 sessionType 还原 isAdmin
  - [x] SubTask 1.4: 调整 logout / adminLogout 时同时清掉 SESSION_KEY

- [x] Task 2: ListProduct.handleSubmit 携带当前登录用户ID（第二步）
  - [x] SubTask 2.1: 在提交前调用 productApi.ensureUser(username) 后端兜底写入 users 表
  - [x] SubTask 2.2: 调用 productApi.create 时把 user.id 与 user.username 一并传给后端
  - [x] SubTask 2.3: 友好错误处理：捕获「用户信息缺失」并提示「登录状态已失效，请重新登录后再上架」

- [x] Task 3: 后端会话语义校验（第三步 · api/server.ts / api/app.ts）
  - [x] SubTask 3.1: 在 api/app.ts 增加会话头解析中间件，解析 X-User-Id / X-Username / X-Session-Type / Authorization 挂到 req.session
  - [x] SubTask 3.2: api/routes/products.ts 的 POST /api/products 优先从 req.session 解析 userId/username，识别不到登录账号直接 401 + 「用户信息缺失，请先登录后再上架」
  - [x] SubTask 3.3: 即使 header 缺省，仍然能根据 body.userId/username 兼容（前端旧客户端）

- [x] Task 4: 前端 lib/api.ts 自动附带登录态 header
  - [x] SubTask 4.1: request 自动从 localStorage 读取 currentUser / sessionType / userToken
  - [x] SubTask 4.2: 在每次 fetch 时附加 X-User-Id / X-Username / X-Session-Type / Authorization
  - [x] SubTask 4.3: 401 错误或「用户信息缺失」被自动拦截为友好提示

- [x] Task 5: 校验
  - [x] SubTask 5.1: `npx tsc --noEmit` 通过
  - [x] SubTask 5.2: `npx eslint .` 通过
  - [x] SubTask 5.3: `npm run build` 通过

# Task Dependencies

- Task 2 depends on Task 1（store 需要先持久化当前用户，前端才能拿到 user.id）
- Task 4 depends on Task 1（header 自动附带依赖 currentUser 持久化）
- Task 3 独立，可与 Task 2/4 并行实施
- Task 5 是验证步骤，依赖前 4 个 Task
