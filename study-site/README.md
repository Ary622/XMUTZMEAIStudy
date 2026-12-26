# 算理 · 人工智能专题复习

一个纯静态、可离线使用的人工智能复习网站，覆盖：

1. 指派问题与匈牙利法
2. 最短路与 P/T 标号法
3. 最大流与增广链
4. 支持向量机基本理论
5. 多层感知机参数计算
6. 卷积神经网络结构与尺度计算

## 打开方式

直接双击 `index.html`，或双击 `打开网站.cmd`。网站不需要联网，也不需要安装依赖。

如果浏览器限制本地文件下载，可在本目录运行：

```powershell
python -m http.server 8080
```

然后访问 `http://localhost:8080/`。

## 已实现功能

- 六个专题的知识梳理、公式、表格、易错点与速记
- 12 个可折叠过程例题，包括完整 4×4 匈牙利法、Dijkstra 标号、含退流的增广链、SVM 分离面、MLP 与 CNN 参数计算
- 60 道即时评分练习：39 道单项选择、21 道判断，每章 10 道
- 随机整卷、章节练习、本节练习、手动按题号组卷
- 每次会话随机排列选项，并按新位置重新映射答案与反馈
- 会话进度、即时得分、已掌握状态、本轮错题重练
- 持久错题本；答对同一道题不会自动移除错题
- 单题移除、清空、重练全部错题、导出独立可打印 HTML
- 浅色/深色主题、移动端底部导航、键盘焦点样式与打印样式
- 学习进度只保存在当前浏览器的 `localStorage`

## 题目来源说明

工作区没有提供教师原始题库、课件或试卷。因此本网站的知识层按用户列出的六个范围整理，60 道练习全部标注为 **AI 生成**。页面中的题卡、答题页、错题本、错题复盘和导出文件都保留了可见标识。

以后若导入教师原题，可继续放在 `data.js` 的 `QUESTIONS` 数组中；AI 练习题放在 `AI_EXTRA_QUESTIONS` 中。不要用 AI 题覆盖原题来源。

## 文件结构

```text
study-site/
├─ index.html                 页面骨架
├─ styles.css                 响应式、主题、打印与组件样式
├─ content.js                 六章知识内容与过程例题
├─ data.js                    60 道 AI 生成练习题
├─ app.js                     路由、练习、错题本、导出与本地存储
├─ assets/favicon.svg         站点图标
├─ scripts/browser-smoke.mjs  无依赖 Chrome 浏览器验收脚本
├─ qa-screenshots/            验收截图与 report.json
└─ README.md
```

## 题目数据约定

每道题保留 `id`、`source`、`chapter`、`type`、`topic`、`stem`、`options`、`accepted`、`answerLabel` 和 `explanation`。判断题的选项严格为 `["正确", "错误"]`；单选题只允许一个正确选项。

修改题库后，在 `study-site` 目录运行技能自带校验器：

```powershell
node "C:\Users\陈先益\.agents\skills\chapter-review-site\scripts\validate-question-bank.mjs" data.js
```

运行完整浏览器验收：

```powershell
node scripts/browser-smoke.mjs
```

脚本默认使用本机 Chrome；如路径不同，可用环境变量 `CHROME_PATH` 指定浏览器可执行文件。验收覆盖 `file://` 与本地 HTTP、选题顺序、选项映射、即时判分、错题持久化、正确重答后错题保留、HTML 导出、主题、390/1280/1440 宽度与运行时错误。

## 本地数据与隐私

网站不调用任何外部接口，不包含账号、密钥或追踪脚本。已读章节、掌握题号、错题、手动选择和主题保存在浏览器 `localStorage`。页面底部的“重置学习记录”可清除学习状态，但不会清除浏览器主题设置。

## 最近一次验收

- 题库校验：60 题、ID 唯一、0 格式错误、0 争议题
- 浏览器验收：通过
- 390 / 1280 / 1440 px：首页、章节、训练、错题页横向溢出均为 0
- 运行时错误：0
- 关键计算已独立复算：匈牙利例题 13、最短路 9、最大流 4、MLP 101770、CNN 26346

详细结果见 `qa-screenshots/report.json`。
