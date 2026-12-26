# XMUTZMEAIStudy

人工智能六类计算与理论考点复习网站。

在线访问地址（Pages 部署完成后）：

<https://ary622.github.io/XMUTZMEAIStudy/>

## 复习范围

1. 指派问题与匈牙利法
2. 最短路与 P/T 标号法
3. 最大流与增广链
4. 支持向量机基本理论
5. 多层感知机参数计算
6. 卷积神经网络结构与尺度计算

## 网站内容

- 六章知识梳理、公式、表格、易错点和速记
- 12 个完整过程例题
- 60 道即时评分练习，其中 39 道单项选择、21 道判断
- 随机整卷、章节练习、本节练习与手动按题号组卷
- 选项乱序、即时解析、掌握进度和持久错题本
- 错题重练、独立 HTML 导出、深色模式与移动端适配

工作区未包含教师原始题库或讲义，因此 60 道练习均明确标注为 **AI 生成**。知识内容依据用户提供的六个复习范围整理。

## 本地使用

直接打开 [`study-site/index.html`](study-site/index.html)，或双击 `study-site/打开网站.cmd`。

完整说明见 [`study-site/README.md`](study-site/README.md)。

## 自动部署

推送至 `main` 分支后，`.github/workflows/deploy-pages.yml` 会：

1. 检出仓库；
2. 配置 GitHub Pages；
3. 上传 `study-site` 目录；
4. 通过 `actions/deploy-pages` 发布。

仓库设置中的 Pages Source 必须为 **GitHub Actions**。

每次部署前可在本地运行：

```powershell
node "C:\Users\陈先益\.agents\skills\chapter-review-site\scripts\validate-question-bank.mjs" study-site/data.js
node study-site/scripts/browser-smoke.mjs
```

## 隐私说明

网站纯静态、无外部 API、无账号、无密钥和追踪脚本。学习进度只保存在访问者浏览器自己的 `localStorage` 中。
