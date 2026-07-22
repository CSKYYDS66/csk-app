# Tasks

- [ ] Task 1: 客户端主页"上架"入口下线
  - [ ] SubTask 1.1: MyProducts.tsx 顶部 / 空状态移除 "上架新商品" 与 "立即上架" 按钮
  - [ ] SubTask 1.2: MyProducts.tsx 空状态文案改为「商品上架入口已下线，可联系管理员处理」
  - [ ] SubTask 1.3: Home.tsx 中 "点击右上角上架" 等引导文案改为不引导上架
  - [ ] SubTask 1.4: App.tsx 客户端路由移除 `<Route path="/list" element={<ListProduct />}/>` 防止用户直接通过 URL 进入

- [ ] Task 2: 客服会话视图向下延伸堆叠聊天框
  - [ ] SubTask 2.1: SessionListView 增加 `pickedIds: Set<number>`，点击列表项 push / remove
  - [ ] SubTask 2.2: 多个 picked 会话在右侧**向下**逐个展示独立 GroupedChatBox
  - [ ] SubTask 2.3: 每个聊天框带关闭按钮，再点列表项收起该聊天框
  - [ ] SubTask 2.4: 轮询对每个已展开会话都拉取一次（统一消息实时性）
  - [ ] SubTask 2.5: 分组视图原状保留为兜底

- [ ] Task 3: 验证
  - [ ] SubTask 3.1: `npx tsc --noEmit` 通过
  - [ ] SubTask 3.2: `npx eslint .` 通过
  - [ ] SubTask 3.3: `npm run build` 通过

# Task Dependencies

- Task 1 与 Task 2 互不影响，可并行
- Task 3 验证依赖前两个完成
