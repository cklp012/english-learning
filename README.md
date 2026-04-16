# English Life Platform

面向在美国生活或上大学的学习者，帮助他们学习真实生活英语，而不是考试英语。

## 当前能力

- 一个统一的 `美国生活英语` 词卡集合
- 内置 500 张贴近美国大学生日常的生活英语卡片
- 支持上传 Excel 创建自己的单词书
- 支持下载 Excel 模板直接填写
- 自由浏览、搜索、跳转任意卡片
- 每张卡片提供英文、中文、例句中英对照、使用说明和不地道 vs 地道表达
- 手动标记 `已掌握 / 需要复习`
- 浏览器内置 `Web Speech API` 发音，支持单词/表达和例句朗读

## 项目结构

```text
apps/
  api/   Node.js + Express + PostgreSQL + Gemini
  web/   React + Vite
docs/
```

## 快速开始

1. 安装依赖

```bash
npm install
```

2. 准备 PostgreSQL 数据库

```sql
CREATE DATABASE english_life;
```

3. 复制环境变量

```bash
copy .env.example .env
```

4. 启动后端

```bash
npm run dev:api
```

首次启动会自动建表并写入内容种子。

5. 启动前端

```bash
npm run dev:web
```

前端默认运行在 `http://localhost:5173`，后端默认运行在 `http://localhost:4000`。

## Gemini 集成

设置 `GEMINI_API_KEY` 后会启用真实 AI 能力：

- 答错后的文化背景解释
- 场景对话 roleplay
- 每日总结

没有配置密钥时，系统会退回本地规则式回复，方便先开发和调试。

## 当前主体验

1. 打开 `美国生活英语`
2. 在统一卡片列表里搜索或跳转任意卡片
3. 点击 `🔊` 朗读英文表达或例句
4. 手动标记 `已掌握` 或 `需要复习`

## Excel 导入格式

必填列：

- `english`
- `chinese`
- `example_en`
- `example_zh`

可选列：

- `usage_scene`
- `less_natural`
- `more_natural`
