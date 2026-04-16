# MVP Architecture

## Why this shape

产品核心现在不是“固定学习流程”或“场景切换”，而是“统一生活英语词卡库”。因此系统按如下方式组织：

- 内容层：内部按主题文件维护，但前台统一合并成一个总词卡集合
- 扩展层：用户可通过 Excel 导入创建多本自定义单词书
- 浏览层：用户直接搜索、跳转、翻阅任意卡片
- 标记层：用户可手动标记 mastered / review
- 发音层：前端直接调用浏览器 `speechSynthesis` 朗读英文和例句

## Backend

- `apps/api/src/content`
  第一批场景内容种子，包含卡片、判断题和 roleplay 配置。
- `apps/api/src/services/srs.js`
  基于遗忘曲线思路的间隔调度，按 `again / hard / good / easy` 更新记忆强度。
- `apps/api/src/services/bootstrapService.js`
  启动时自动建表并写入种子数据。
- `apps/api/src/services/geminiService.js`
  封装答错解释、AI 对话、每日总结；没有 key 时回退到本地模板。

## Frontend

- 首页直接是统一词卡浏览器
- 左侧可切换多本单词书并搜索卡片，右侧是当前卡片详情
- 状态先按单用户本地模式存储，后续可以再扩成多用户

## Database

主要表：

- `scenarios`
- `cards`
- `judgment_items`
- `user_card_progress`
- `review_events`

这套模型支持以后继续扩展：

- 多用户
- 更复杂的 mastery 分层
- 卡片音频、标签、难度
- 对话记录持久化
