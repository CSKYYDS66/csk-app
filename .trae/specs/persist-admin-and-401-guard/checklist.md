# 登录态持久化与上架登录态校验 Checklist

## 状态校验

- [x] store 中 isAdmin 在 secondAdminVerify 后被持久化到 localStorage 的 sessionType 字段
- [x] hydrateAuthFromStorage 能够从 sessionType 恢复 isAdmin=true
- [x] ListProduct.handleSubmit 在提交前调用 productApi.ensureUser 与 productApi.create 两个动作
- [x] productApi.create 请求携带 userId（来自 user.id）+ username（来自 user.username）
- [x] 后端 POST /api/products 从 session 中获取 userId，缺失则返回 401 + "用户信息缺失，请先登录后再上架"
- [x] 后端在 users 表中根据 username upsert 用户，保证插入商品时外键正确
- [x] 前端 lib/api.ts 的 request 在每次请求时自动附加 X-User-Id / X-Username / X-Session-Type / Authorization headers
- [x] 401 错误被前端 lib/api.ts request 统一拦截并抛出友好错误「登录状态已失效，请重新登录后再操作」

## 兼容性 / 兜底

- [x] 即使前端未传 header，后端仍然能从 req.body.userId/username 兜底识别登录者
- [x] logout / adminLogout 同时清除 sessionType，不能让其残留

## 验证

- [x] typecheck: `npx tsc --noEmit` 退出码 0
- [x] eslint: `npx eslint .` 退出码 0
- [x] build: `npm run build` 退出码 0
