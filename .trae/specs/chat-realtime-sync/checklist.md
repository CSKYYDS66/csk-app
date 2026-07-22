# 客服会话实时双向同步 Checklist

## 状态校验

- [ ] ChatSessionsDetail 顶部集成两个 tab：「会话视图」/「分组视图」
- [ ] 会话视图：左侧会话列表 + 右侧单会话聊天框
- [ ] 分组视图：按客户每个一个独立聊天框，每个框可直接回复
- [ ] 两个视图中消息均按时间正序展示，DOM 顺序为旧→新，滚动条默认贴底（最新消息从下往上推）
- [ ] ChatSessionsDetail 中所有聊天框每 2 秒轮询后端最新消息与最新会话列表
- [ ] 发送消息后立即追加到本地并由轮询机制合并确认
- [ ] 用户端 CustomerServiceWidget 打开后每 2 秒轮询 `/api/chat/session/:id/messages`
- [ ] CustomerServiceWidget 能识别 sender='admin' 并以蓝色气泡 + 「归衡客服 · 人工」标签展示
- [ ] 轮询在聊天框关闭时自动停止
- [ ] typecheck / eslint / build 全部通过
