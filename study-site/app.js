(() => {
  "use strict";

  const STORAGE_KEY = "ai-review-progress-2026-v1";
  const THEME_KEY = "ai-review-theme-2026";
  const LETTERS = ["A", "B", "C", "D", "E", "F"];
  const CHAPTERS = globalThis.CHAPTERS || [];
  const ALL_QUESTIONS = [
    ...(globalThis.QUESTIONS || []),
    ...(globalThis.AI_EXTRA_QUESTIONS || [])
  ];
  const QUESTION_BY_ID = Object.fromEntries(ALL_QUESTIONS.map(question => [question.id, question]));
  const CHAPTER_BY_ID = Object.fromEntries(CHAPTERS.map(chapter => [chapter.id, chapter]));
  const TYPE_LABEL = { single: "单项选择", judge: "判断" };

  const SECTION_QUESTIONS = {
    "ch1-model": [1005, 1008],
    "ch1-steps": [1001, 1002, 1006, 1007, 1009],
    "ch1-cases": [1003, 1004, 1010],
    "ch2-label": [2002, 2003, 2006, 2007],
    "ch2-algo": [2001, 2004, 2005, 2009],
    "ch2-recover": [2001, 2008, 2010],
    "ch3-model": [3002, 3007, 3010],
    "ch3-augment": [3001, 3003, 3004, 3006, 3009],
    "ch3-cut": [3005, 3008],
    "ch4-margin": [4001, 4002, 4008],
    "ch4-primal": [4002, 4003, 4004, 4009],
    "ch4-soft-kernel": [4005, 4006, 4007, 4010],
    "ch5-forward": [5002, 5003, 5004, 5006, 5008],
    "ch5-count": [5001, 5005, 5007, 5009],
    "ch5-multi": [5003, 5010],
    "ch6-conv": [6002, 6003, 6009, 6010],
    "ch6-pipeline": [6001, 6004, 6005, 6008],
    "ch6-special": [6006, 6007]
  };

  const defaultState = {
    read: [],
    mastered: [],
    mistakes: [],
    selectedQuestions: [],
    quizChapter: "all",
    quizCount: 10,
    pickerChapter: "all"
  };

  let state = loadState();
  let quizSession = null;
  let pendingRestore = null;
  let toastTimer = 0;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      const validIds = value => Array.isArray(value)
        ? [...new Set(value.filter(id => Number.isInteger(id) && QUESTION_BY_ID[id]))]
        : [];
      return {
        ...defaultState,
        ...saved,
        read: Array.isArray(saved.read) ? saved.read.filter(id => CHAPTER_BY_ID[id]) : [],
        mastered: validIds(saved.mastered),
        mistakes: validIds(saved.mistakes),
        selectedQuestions: validIds(saved.selectedQuestions),
        quizChapter: saved.quizChapter === "all" || CHAPTER_BY_ID[saved.quizChapter] ? saved.quizChapter : "all",
        pickerChapter: saved.pickerChapter === "all" || CHAPTER_BY_ID[saved.pickerChapter] ? saved.pickerChapter : "all",
        quizCount: [5, 10, 20, "all"].includes(saved.quizCount) ? saved.quizCount : 10
      };
    } catch (_) {
      return { ...defaultState };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // The current session still works when browser storage is unavailable.
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function shuffle(values) {
    const result = [...values];
    for (let index = result.length - 1; index > 0; index -= 1) {
      const target = Math.floor(Math.random() * (index + 1));
      [result[index], result[target]] = [result[target], result[index]];
    }
    if (result.length > 1 && result.every((value, index) => value === values[index])) {
      result.push(result.shift());
    }
    return result;
  }

  function questionsForChapter(chapterId) {
    return ALL_QUESTIONS.filter(question => question.chapter === chapterId);
  }

  function completionPercent() {
    const completed = state.mastered.length + state.read.length;
    const total = ALL_QUESTIONS.length + CHAPTERS.length;
    return total ? Math.round((completed / total) * 100) : 0;
  }

  function applyTheme(theme, persist = false) {
    const normalized = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = normalized;
    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, normalized);
      } catch (_) {}
    }
    const toggle = document.getElementById("themeToggle");
    const isDark = normalized === "dark";
    toggle?.setAttribute("aria-pressed", String(isDark));
    toggle?.setAttribute("aria-label", isDark ? "切换为浅色模式" : "切换为深色模式");
    const meta = document.getElementById("themeColorMeta");
    if (meta) meta.setAttribute("content", isDark ? "#121b1a" : "#f5f1e8");
  }

  function updateChrome(routeName) {
    document.querySelectorAll("[data-nav]").forEach(link => {
      const active = link.dataset.nav === routeName
        || (link.dataset.nav === "home" && routeName === "chapter");
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    const badge = document.getElementById("mistakeBadge");
    if (badge) badge.textContent = String(state.mistakes.length);
  }

  function parseRoute() {
    const raw = location.hash.replace(/^#\/?/, "");
    const [name, parameter] = raw.split("/");
    if (name === "chapter" && CHAPTER_BY_ID[parameter]) return { name: "chapter", parameter };
    if (["home", "practice", "mistakes", "quiz"].includes(name)) return { name, parameter };
    return { name: "home", parameter: "" };
  }

  function go(hash) {
    if (location.hash === hash) renderCurrentRoute({ resetScroll: true });
    else location.hash = hash;
  }

  function renderCurrentRoute(options = {}) {
    const route = parseRoute();
    const main = document.getElementById("mainContent");
    updateChrome(route.name);

    if (route.name === "chapter") {
      main.innerHTML = renderChapter(route.parameter);
    } else if (route.name === "practice") {
      main.innerHTML = renderPractice();
    } else if (route.name === "mistakes") {
      main.innerHTML = renderMistakes();
    } else if (route.name === "quiz") {
      if (!quizSession) {
        history.replaceState(null, "", "#practice");
        main.innerHTML = renderPractice();
        updateChrome("practice");
      } else {
        main.innerHTML = quizSession.finished ? renderQuizResult() : renderQuiz();
      }
    } else {
      main.innerHTML = renderHome();
    }

    if (options.resetScroll) window.scrollTo(0, 0);
  }

  function renderHome() {
    const percent = completionPercent();
    const chapterCards = CHAPTERS.map((chapter, index) => {
      const mastered = questionsForChapter(chapter.id).filter(q => state.mastered.includes(q.id)).length;
      const isRead = state.read.includes(chapter.id);
      return `
        <a class="chapter-card tone-${chapter.tone} ${isRead ? "is-read" : ""}" href="#chapter/${chapter.id}">
          <div class="chapter-card-top">
            <span class="chapter-number">${chapter.number}</span>
            <span class="chapter-state">${isRead ? "已通读" : `${mastered}/${questionsForChapter(chapter.id).length} 已掌握`}</span>
          </div>
          <div class="chapter-icon" aria-hidden="true">${["H", "d", "f", "γ", "Σ", "□"][index]}</div>
          <span class="chapter-tag">${escapeHtml(chapter.tag)}</span>
          <h3>${escapeHtml(chapter.title)}</h3>
          <p>${escapeHtml(chapter.subtitle)}</p>
          <div class="chapter-card-foot">
            <span>${chapter.sections.length} 节 · ${chapter.examples.length} 个例题</span>
            <span class="arrow-link">进入专题 <b>↗</b></span>
          </div>
        </a>`;
    }).join("");

    return `
      <div class="page home-page">
        <section class="home-hero">
          <div class="hero-copy">
            <div class="eyebrow"><span></span> 人工智能 · 六类高频考点</div>
            <h1>别背结论，<br><em>把每一步算清楚。</em></h1>
            <p class="hero-lead">从约简矩阵、残量网络到特征图尺度，把六类题目拆成可复用的步骤。每个专题都有过程例题、速查结论和即时解析练习。</p>
            <div class="hero-actions">
              <button class="button button-primary button-large" type="button" data-action="continue-learning">开始第一章 <span>→</span></button>
              <button class="button button-ghost button-large" type="button" data-action="quick-quiz">随机测 10 题</button>
            </div>
            <div class="hero-facts">
              <div><strong>${ALL_QUESTIONS.length}</strong><span>道即时评分题</span></div>
              <div><strong>${CHAPTERS.reduce((sum, c) => sum + c.examples.length, 0)}</strong><span>个过程例题</span></div>
              <div><strong>100%</strong><span>浏览器本地可用</span></div>
            </div>
          </div>

          <div class="hero-map" aria-label="六个专题的学习地图">
            <div class="map-caption"><span>STUDY MAP</span><b>${percent}% 完成</b></div>
            <div class="map-orbit orbit-a"></div>
            <div class="map-orbit orbit-b"></div>
            <button class="map-node node-1 tone-coral" data-action="continue-learning"><span>01</span>匈牙利法</button>
            <button class="map-node node-2 tone-amber" data-action="open-chapter" data-chapter="ch2"><span>02</span>最短路</button>
            <button class="map-node node-3 tone-teal" data-action="open-chapter" data-chapter="ch3"><span>03</span>最大流</button>
            <button class="map-node node-4 tone-violet" data-action="open-chapter" data-chapter="ch4"><span>04</span>SVM</button>
            <button class="map-node node-5 tone-blue" data-action="open-chapter" data-chapter="ch5"><span>05</span>MLP</button>
            <button class="map-node node-6 tone-green" data-action="open-chapter" data-chapter="ch6"><span>06</span>CNN</button>
            <div class="map-center"><span>${percent}</span><small>综合进度</small></div>
          </div>
        </section>

        <section class="home-section">
          <div class="section-heading">
            <div><span class="section-kicker">专题地图</span><h2>六个模块，按计算链路学习</h2></div>
            <div class="legend"><span><i class="dot mastered"></i>答对自动掌握</span><span><i class="dot read"></i>章节可手动标记已读</span></div>
          </div>
          <div class="chapter-grid">${chapterCards}</div>
        </section>

        <section class="method-band">
          <div class="method-intro">
            <span class="section-kicker">建议顺序</span>
            <h2>先看懂过程，再用错题定范围。</h2>
            <p>每章先展开一个完整例题，独立算一遍；再点“练本节”检查当前步骤。错题会一直保留，直到你亲手移除。</p>
          </div>
          <div class="method-steps">
            <article><span>1</span><h3>辨模型</h3><p>先写矩阵、权图、容量或张量形状。</p></article>
            <article><span>2</span><h3>走流程</h3><p>把中间表写完整，别只记最终数字。</p></article>
            <article><span>3</span><h3>回头验</h3><p>用原成本、割容量或参数公式复核。</p></article>
          </div>
        </section>

        <section class="practice-banner">
          <div><span>混合训练</span><h2>来一轮 10 题诊断</h2><p>选项每次重新排序，作答后立即显示答案与解析。</p></div>
          <button class="button button-light button-large" type="button" data-action="quick-quiz">开始随机自测 <span>→</span></button>
        </section>
      </div>`;
  }

  function renderChapter(chapterId) {
    const chapter = CHAPTER_BY_ID[chapterId];
    const chapterQuestions = questionsForChapter(chapterId);
    const mastered = chapterQuestions.filter(q => state.mastered.includes(q.id)).length;
    const isRead = state.read.includes(chapterId);

    const sections = chapter.sections.map((section, index) => {
      const ids = SECTION_QUESTIONS[section.id] || [];
      return `
        <section class="knowledge-section" id="${section.id}">
          <header class="section-title-row">
            <span class="section-index">${String(index + 1).padStart(2, "0")}</span>
            <div><span class="section-kicker">${escapeHtml(section.kicker)}</span><h2>${escapeHtml(section.title)}</h2><p>${escapeHtml(section.lead)}</p></div>
          </header>
          <div class="section-copy">${section.html}</div>
          <div class="section-practice-row">
            <span>学完这一节，用 ${ids.length} 题检查。</span>
            <button class="button button-small button-ghost" type="button" data-action="start-section" data-section="${section.id}">练本节 <span>→</span></button>
          </div>
        </section>`;
    }).join("");

    const examples = chapter.examples.map((example, index) => `
      <details class="example-card" ${index === 0 ? "open" : ""}>
        <summary>
          <span class="example-number">例 ${String(index + 1).padStart(2, "0")}</span>
          <span class="example-summary-copy"><strong>${escapeHtml(example.title)}</strong><small>${escapeHtml(example.level)} · ${example.steps.length} 步</small></span>
          <span class="example-toggle" aria-hidden="true"></span>
        </summary>
        <div class="example-body">
          <div class="example-prompt">${escapeHtml(example.prompt)}</div>
          ${example.visual || ""}
          <ol class="example-steps">
            ${example.steps.map(step => `<li><div><strong>${escapeHtml(step.title)}</strong><p>${step.body}</p></div></li>`).join("")}
          </ol>
          <div class="example-answer"><span>结论</span><div>${example.answer}</div></div>
        </div>
      </details>`).join("");

    const toc = chapter.sections.map((section, index) => `<a href="#${section.id}" data-toc="${section.id}"><span>${index + 1}</span>${escapeHtml(section.title)}</a>`).join("");

    return `
      <div class="page chapter-page tone-${chapter.tone}">
        <nav class="breadcrumb" aria-label="面包屑"><a href="#home">学习地图</a><span>/</span><span>${escapeHtml(chapter.navTitle)}</span></nav>
        <header class="chapter-cover">
          <div class="cover-number">${chapter.number}</div>
          <div class="cover-copy">
            <div class="eyebrow"><span></span> ${escapeHtml(chapter.tag)} · 预计 ${chapter.time}</div>
            <h1>${escapeHtml(chapter.title)}</h1>
            <p>${escapeHtml(chapter.subtitle)}</p>
            <div class="cover-actions">
              <button class="button button-primary" type="button" data-action="start-chapter" data-chapter="${chapter.id}">练本章 10 题 <span>→</span></button>
              <button class="button button-ghost ${isRead ? "is-selected" : ""}" type="button" data-action="toggle-read" data-chapter="${chapter.id}">${isRead ? "✓ 已读" : "标记为已读"}</button>
            </div>
          </div>
          <div class="cover-progress" style="--p:${Math.round(mastered / chapterQuestions.length * 100)}">
            <div><strong>${mastered}</strong><span>/ ${chapterQuestions.length} 已掌握</span></div>
          </div>
        </header>

        <div class="chapter-layout">
          <article class="chapter-article">
            ${sections}
            <section class="examples-block" id="worked-examples">
              <div class="section-heading compact"><div><span class="section-kicker">过程例题</span><h2>把方法真正走一遍</h2></div><p>点击标题展开或收起；先遮住后两步自己算。</p></div>
              ${examples}
            </section>
            <section class="traps-takeaways">
              <div class="traps-card"><span class="section-kicker">易错点</span><h2>交卷前查这些</h2><ul>${chapter.pitfalls.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul></div>
              <div class="takeaway-card"><span class="section-kicker">带走三句话</span><h2>本章速记</h2><ol>${chapter.takeaways.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ol></div>
            </section>
          </article>

          <aside class="chapter-aside">
            <div class="aside-card">
              <span>本章目录</span>
              <nav>${toc}<a href="#worked-examples" data-toc="worked-examples"><span>例</span>过程例题</a></nav>
            </div>
            <div class="aside-card aside-practice">
              <span>快速训练</span>
              <h3>${chapterQuestions.length} 道 AI 练习题</h3>
              <p>随机抽 10 题，答错自动加入错题本。</p>
              <button class="button button-primary button-block" type="button" data-action="start-chapter" data-chapter="${chapter.id}">开始本章练习</button>
              <button class="text-button" type="button" data-action="open-picker" data-chapter="${chapter.id}">手动选本章题目</button>
            </div>
          </aside>
        </div>
      </div>`;
  }

  function questionCard(question) {
    const selected = state.selectedQuestions.includes(question.id);
    const mastered = state.mastered.includes(question.id);
    const mistake = state.mistakes.includes(question.id);
    return `
      <button type="button" class="picker-question ai-question ${selected ? "is-selected" : ""}" data-action="toggle-selected" data-id="${question.id}" aria-pressed="${selected}">
        <span class="question-watermark" aria-hidden="true">AI 生成</span>
        <span class="picker-question-top">
          <span class="selection-box">${selected ? "✓" : ""}</span>
          <span class="question-id">#${question.id}</span>
          <span class="type-pill">${TYPE_LABEL[question.type]}</span>
          ${mastered ? '<span class="state-pill state-mastered">已掌握</span>' : ""}
          ${mistake ? '<span class="state-pill state-mistake">错题中</span>' : ""}
        </span>
        <span class="question-topic">${escapeHtml(question.topic)}</span>
        <span class="question-stem">${escapeHtml(question.stem)}</span>
        <span class="question-source">AI 生成 · ${escapeHtml(CHAPTER_BY_ID[question.chapter].navTitle)}</span>
      </button>`;
  }

  function renderPractice() {
    const randomChapter = state.quizChapter;
    const pickerChapter = state.pickerChapter;
    const visible = pickerChapter === "all"
      ? ALL_QUESTIONS
      : ALL_QUESTIONS.filter(question => question.chapter === pickerChapter);

    let pickerHtml = "";
    if (pickerChapter === "all") {
      pickerHtml = CHAPTERS.map(chapter => {
        const list = questionsForChapter(chapter.id);
        return `<div class="picker-group"><div class="picker-group-head"><span class="tone-dot tone-${chapter.tone}"></span><h3>${chapter.number} · ${escapeHtml(chapter.navTitle)}</h3><small>${list.length} 题</small></div><div class="picker-grid">${list.map(questionCard).join("")}</div></div>`;
      }).join("");
    } else {
      pickerHtml = `<div class="picker-grid picker-grid-single">${visible.map(questionCard).join("")}</div>`;
    }

    const chapterOptions = CHAPTERS.map(chapter => `<option value="${chapter.id}" ${randomChapter === chapter.id ? "selected" : ""}>${chapter.number} · ${escapeHtml(chapter.navTitle)}</option>`).join("");
    const pickerOptions = CHAPTERS.map(chapter => `<option value="${chapter.id}" ${pickerChapter === chapter.id ? "selected" : ""}>${chapter.number} · ${escapeHtml(chapter.navTitle)}</option>`).join("");

    return `
      <div class="page practice-page">
        <header class="page-heading">
          <span class="section-kicker">PRACTICE</span>
          <h1>专题训练</h1>
          <p>随机抽题或手动组卷。所有题目均为 AI 生成练习，选项在每次会话中重新排序。</p>
        </header>

        <section class="random-builder">
          <div class="builder-copy"><span>01 / 随机组卷</span><h2>给我一组刚刚好的题</h2><p>范围与题量会保存在本机，下次打开仍可继续使用相同设置。</p></div>
          <div class="builder-controls">
            <label><span>训练范围</span><select id="randomChapter"><option value="all" ${randomChapter === "all" ? "selected" : ""}>全部六个专题</option>${chapterOptions}</select></label>
            <label><span>抽取题量</span><select id="randomCount">
              ${[5, 10, 20, "all"].map(value => `<option value="${value}" ${String(state.quizCount) === String(value) ? "selected" : ""}>${value === "all" ? "范围内全部" : `${value} 题`}</option>`).join("")}
            </select></label>
            <button class="button button-primary button-large" type="button" data-action="start-random">生成练习 <span>→</span></button>
          </div>
        </section>

        <section class="manual-builder">
          <div class="manual-head">
            <div><span class="section-kicker">02 / 手动选题</span><h2>按题号组一份试卷</h2><p>点击卡片会按你的选择顺序加入；再次点击即可移出。</p></div>
            <label class="inline-select"><span>显示范围</span><select id="pickerChapter"><option value="all" ${pickerChapter === "all" ? "selected" : ""}>全部题目</option>${pickerOptions}</select></label>
          </div>
          <div class="picker-tools">
            <button class="button button-small button-ghost" type="button" data-action="select-visible">选择当前可见的全部题目</button>
            <button class="text-button" type="button" data-action="clear-selected">清空已选</button>
            <span class="picker-summary">当前显示 <strong>${visible.length}</strong> 题</span>
          </div>
          <div class="picker-scroll" id="pickerScroll">${pickerHtml}</div>
        </section>

        ${state.selectedQuestions.length ? `
          <div class="selection-dock">
            <div><span>已选题目</span><strong>${state.selectedQuestions.length} <small>题</small></strong></div>
            <p>${state.selectedQuestions.slice(0, 8).map(id => `#${id}`).join(" · ")}${state.selectedQuestions.length > 8 ? " · …" : ""}</p>
            <button class="button button-primary" type="button" data-action="start-selected">开始这份练习 <span>→</span></button>
          </div>` : ""}
      </div>`;
  }

  function displayLabel(question, originalIndex, order) {
    if (question.type === "judge") return question.options[originalIndex];
    const position = order.indexOf(originalIndex);
    return LETTERS[position] || "?";
  }

  function renderQuiz() {
    const session = quizSession;
    const question = QUESTION_BY_ID[session.ids[session.index]];
    const order = session.orders[question.id];
    const answer = session.answers[question.id];
    const chapter = CHAPTER_BY_ID[question.chapter];
    const progress = Math.round(((session.index + (answer ? 1 : 0)) / session.ids.length) * 100);
    const answeredCount = Object.keys(session.answers).length;
    const score = Object.values(session.answers).filter(item => item.correct).length;

    const options = order.map((originalIndex, displayIndex) => {
      let className = "";
      let indicator = LETTERS[displayIndex];
      if (answer) {
        const isAccepted = originalIndex === question.accepted[0];
        const isChosen = originalIndex === answer.chosenOriginal;
        if (isAccepted) className = "is-correct";
        else if (isChosen) className = "is-wrong";
        else className = "is-muted";
        if (isAccepted) indicator = "✓";
        else if (isChosen) indicator = "×";
      }
      return `
        <button type="button" class="answer-option ${className}" data-action="answer" data-pos="${displayIndex}" ${answer ? "disabled" : ""}>
          <span class="option-letter">${indicator}</span>
          <span>${escapeHtml(question.options[originalIndex])}</span>
        </button>`;
    }).join("");

    let feedback = "";
    if (answer) {
      const correctDisplayLabel = displayLabel(question, question.accepted[0], order);
      const chosenLabel = displayLabel(question, answer.chosenOriginal, order);
      const correctText = question.options[question.accepted[0]];
      feedback = `
        <div class="answer-feedback ${answer.correct ? "is-correct" : "is-wrong"}" role="status">
          <div class="feedback-title"><span>${answer.correct ? "✓" : "×"}</span><div><strong>${answer.correct ? "回答正确" : "这题答错了"}</strong><p>正确答案：${correctDisplayLabel}${question.type === "single" ? " · " : " · "}${escapeHtml(correctText)}${answer.correct ? "" : `　你的选择：${escapeHtml(chosenLabel)}`}</p></div></div>
          <div class="feedback-explanation"><span>解析</span><p>${escapeHtml(question.explanation)}</p></div>
        </div>`;
    }

    return `
      <div class="quiz-shell">
        <header class="quiz-topbar">
          <button class="quiz-exit" type="button" data-action="exit-quiz"><span>←</span> 退出</button>
          <div class="quiz-title"><strong>${escapeHtml(chapter.navTitle)} · 即时练习</strong><span>AI 生成</span></div>
          <div class="quiz-score"><span>当前得分</span><strong>${score}</strong><small>/ ${answeredCount || 0}</small></div>
        </header>
        <div class="quiz-progress"><div style="width:${progress}%"></div></div>

        <main class="quiz-main">
          <div class="quiz-meta"><span>第 ${session.index + 1} / ${session.ids.length} 题</span><span>${escapeHtml(question.topic)}</span><span>${TYPE_LABEL[question.type]}</span></div>
          <article class="quiz-card ai-question" id="quizCard">
            <span class="question-watermark" aria-hidden="true">AI 生成</span>
            <div class="quiz-card-head">
              <span class="question-id">#${question.id}</span>
              <span class="question-source">题目来源 · ${escapeHtml(question.source)}</span>
            </div>
            <h1>${escapeHtml(question.stem)}</h1>
            <div class="answer-list">${options}</div>
            ${feedback}
            <div class="quiz-card-actions">
              <span>${answer ? "本题已记录，继续下一题。" : "选择一个答案后立即判分。"}</span>
              ${answer ? `<button class="button button-primary button-large" type="button" data-action="next-question">${session.index === session.ids.length - 1 ? "查看结果" : "下一题"} <span>→</span></button>` : ""}
            </div>
          </article>
        </main>
      </div>`;
  }

  function renderQuizResult() {
    const session = quizSession;
    const total = session.ids.length;
    const correct = session.ids.filter(id => session.answers[id]?.correct).length;
    const percent = Math.round(correct / total * 100);
    const title = percent >= 85 ? "这一组掌握得很稳" : percent >= 60 ? "主线已经清楚，再补几个缺口" : "先把错题里的步骤重新走一遍";
    const wrong = session.wrongIds.map(id => QUESTION_BY_ID[id]).filter(Boolean);
    const wrongHtml = wrong.length ? wrong.map(question => `
      <details class="result-wrong-item ai-question">
        <summary><span>#${question.id}</span><strong>${escapeHtml(question.topic)}</strong><small>查看解析</small></summary>
        <p>${escapeHtml(question.stem)}</p>
        <div><b>正确选项：</b>${question.type === "judge" ? escapeHtml(question.answerLabel) : `${question.answerLabel}. `}${escapeHtml(question.options[question.accepted[0]])}</div>
        <div><b>解析：</b>${escapeHtml(question.explanation)}</div>
      </details>`).join("") : "";

    return `
      <div class="result-page">
        <section class="result-card">
          <div class="result-ring" style="--score:${percent}"><div><strong>${percent}%</strong><span>正确率</span></div></div>
          <div class="result-copy">
            <span class="section-kicker">SESSION COMPLETE</span>
            <h1>${title}</h1>
            <p>本组共 ${total} 题，答对 <strong>${correct}</strong> 题，答错 <strong>${total - correct}</strong> 题。${wrong.length ? "错题已保留在错题本中，之后答对也不会自动移除。" : "这一组没有新增错题。"}</p>
            <div class="result-actions">
              ${wrong.length ? `<button class="button button-primary button-large" type="button" data-action="retry-wrong">只重练本轮错题 <span>→</span></button>` : ""}
              <button class="button button-ghost button-large" type="button" data-action="exit-quiz">返回刚才的位置</button>
              ${state.mistakes.length ? `<a class="button button-ghost button-large" href="#mistakes">打开错题本</a>` : ""}
            </div>
          </div>
        </section>
        ${wrong.length ? `<section class="result-review"><div class="section-heading compact"><div><span class="section-kicker">即时复盘</span><h2>本轮错题</h2></div><p>先自己说一遍错在哪一步，再展开解析。</p></div>${wrongHtml}</section>` : ""}
      </div>`;
  }

  function renderMistakes() {
    const mistakes = state.mistakes.map(id => QUESTION_BY_ID[id]).filter(Boolean);
    const items = mistakes.map(question => {
      const chapter = CHAPTER_BY_ID[question.chapter];
      const options = question.options.map((option, index) => {
        const correct = index === question.accepted[0];
        const label = question.type === "judge" ? "" : `${LETTERS[index]}. `;
        return `<li class="${correct ? "is-correct" : ""}"><span>${correct ? "✓" : label}</span>${escapeHtml(option)}</li>`;
      }).join("");
      return `
        <article class="mistake-card ai-question">
          <span class="question-watermark" aria-hidden="true">AI 生成</span>
          <header>
            <div class="mistake-tags"><span class="question-id">#${question.id}</span><span class="type-pill">${TYPE_LABEL[question.type]}</span><span>${chapter.number} · ${escapeHtml(chapter.navTitle)}</span></div>
            <button class="icon-button remove-mistake" type="button" data-action="remove-mistake" data-id="${question.id}" aria-label="移除第 ${question.id} 题">×</button>
          </header>
          <span class="question-topic">${escapeHtml(question.topic)}</span>
          <h2>${escapeHtml(question.stem)}</h2>
          <details>
            <summary>展开答案与解析</summary>
            <ul class="mistake-options">${options}</ul>
            <div class="mistake-answer"><b>正确答案：</b>${question.type === "judge" ? escapeHtml(question.answerLabel) : `${question.answerLabel}. `}${escapeHtml(question.options[question.accepted[0]])}</div>
            <div class="mistake-explanation"><b>解析：</b>${escapeHtml(question.explanation)}</div>
          </details>
        </article>`;
    }).join("");

    if (!mistakes.length) {
      return `
        <div class="page mistakes-page">
          <header class="page-heading"><span class="section-kicker">MISTAKE BOOK</span><h1>错题本</h1><p>答错的题会一直留在这里，直到你手动移除。</p></header>
          <section class="empty-state">
            <div class="empty-mark">✓</div><h2>错题本是空的</h2><p>开始一组练习吧。答错后，题目、正确答案和解析会自动收进这里。</p>
            <button class="button button-primary" type="button" data-action="quick-quiz">随机测 10 题</button>
          </section>
        </div>`;
    }

    return `
      <div class="page mistakes-page">
        <header class="page-heading with-actions">
          <div><span class="section-kicker">MISTAKE BOOK</span><h1>错题本 <sup>${mistakes.length}</sup></h1><p>答对同一题不会自动删除错题；只有“移除”和“清空”会改变这里。</p></div>
          <div class="heading-actions">
            <button class="button button-primary" type="button" data-action="start-mistakes">重练全部错题</button>
            <button class="button button-ghost" type="button" data-action="export-mistakes">导出独立 HTML</button>
            <button class="button button-ghost danger-text" type="button" data-action="clear-mistakes">清空</button>
          </div>
        </header>
        <div class="mistake-list">${items}</div>
      </div>`;
  }

  function startQuiz(ids, options = {}) {
    const valid = [...new Set(ids.filter(id => QUESTION_BY_ID[id]))];
    if (!valid.length) {
      showToast("没有可选择的有效题目");
      return;
    }
    const orderedIds = options.shuffleQuestions === false ? valid : shuffle(valid);
    const origin = options.origin || { hash: location.hash || "#home", y: window.scrollY };
    const orders = Object.fromEntries(orderedIds.map(id => {
      const question = QUESTION_BY_ID[id];
      return [id, shuffle(question.options.map((_, index) => index))];
    }));
    quizSession = {
      ids: orderedIds,
      orders,
      answers: {},
      wrongIds: [],
      index: 0,
      finished: false,
      origin
    };
    pendingRestore = null;
    go("#quiz");
  }

  function answerCurrent(position) {
    if (!quizSession || quizSession.finished) return;
    const questionId = quizSession.ids[quizSession.index];
    if (quizSession.answers[questionId]) return;
    const question = QUESTION_BY_ID[questionId];
    const order = quizSession.orders[questionId];
    const chosenOriginal = order[position];
    if (!Number.isInteger(chosenOriginal)) return;
    const correct = chosenOriginal === question.accepted[0];
    quizSession.answers[questionId] = { chosenOriginal, chosenPosition: position, correct };

    if (correct) {
      if (!state.mastered.includes(questionId)) state.mastered.push(questionId);
    } else {
      quizSession.wrongIds.push(questionId);
      if (!state.mistakes.includes(questionId)) state.mistakes.push(questionId);
    }
    saveState();
    updateChrome("practice");
    document.getElementById("mainContent").innerHTML = renderQuiz();
  }

  function nextQuestion() {
    if (!quizSession) return;
    if (quizSession.index >= quizSession.ids.length - 1) {
      quizSession.finished = true;
    } else {
      quizSession.index += 1;
    }
    document.getElementById("mainContent").innerHTML = quizSession.finished ? renderQuizResult() : renderQuiz();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function exitQuiz() {
    if (!quizSession) {
      go("#practice");
      return;
    }
    const origin = quizSession.origin;
    quizSession = null;
    pendingRestore = origin;
    const target = origin.hash && origin.hash !== "#quiz" ? origin.hash : "#home";
    if (location.hash === target) {
      renderCurrentRoute();
      requestAnimationFrame(() => window.scrollTo(0, origin.y || 0));
    } else {
      location.hash = target;
    }
  }

  async function removeMistake(id) {
    state.mistakes = state.mistakes.filter(item => item !== id);
    saveState();
    renderCurrentRoute();
    showToast(`已移除 #${id}`);
  }

  async function clearMistakes() {
    const confirmed = await askConfirm("清空错题本？", "这会移除全部错题记录，但不会清除已掌握和章节阅读记录。", "清空错题");
    if (!confirmed) return;
    state.mistakes = [];
    saveState();
    renderCurrentRoute();
    showToast("错题本已清空");
  }

  function exportMistakes() {
    const mistakes = state.mistakes.map(id => QUESTION_BY_ID[id]).filter(Boolean);
    if (!mistakes.length) return;
    const date = new Date().toLocaleDateString("zh-CN");
    const articles = mistakes.map(question => {
      const image = question.image
        ? `<img src="${escapeHtml(new URL(question.image, location.href).href)}" alt="${escapeHtml(question.imageAlt || question.topic)}">`
        : "";
      return `<article class="ai">
        <span class="wm">AI 生成</span>
        <div class="meta">#${question.id} · ${escapeHtml(CHAPTER_BY_ID[question.chapter].navTitle)} · ${TYPE_LABEL[question.type]} · ${escapeHtml(question.topic)}</div>
        <h2>${escapeHtml(question.stem)}</h2>
        <ol type="A">${question.options.map(option => `<li>${escapeHtml(option)}</li>`).join("")}</ol>
        ${image}
        <p class="answer"><strong>正确答案：</strong>${escapeHtml(question.answerLabel)}. ${escapeHtml(question.options[question.accepted[0]])}</p>
        <p><strong>解析：</strong>${escapeHtml(question.explanation)}</p>
        <p class="source">来源：${escapeHtml(question.source)}</p>
      </article>`;
    }).join("");
    const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>人工智能复习错题本 ${escapeHtml(date)}</title><style>
      :root{color-scheme:light}*{box-sizing:border-box}body{margin:0;background:#f5f1e8;color:#1f2a28;font:16px/1.75 "Microsoft YaHei","PingFang SC",sans-serif}main{max-width:850px;margin:auto;padding:48px 24px}header{border-bottom:3px solid #173f3a;margin-bottom:28px}header span{color:#b4523a;font-weight:700;letter-spacing:.12em}h1{font-size:36px;margin:8px 0 24px}article{position:relative;overflow:hidden;background:#fffdf8;border:1px solid #d8d1c2;border-radius:16px;padding:26px;margin:0 0 18px}.meta,.source{color:#60716c;font-size:13px}h2{font-size:19px;margin:8px 0 14px}.answer{background:#e7f2ed;border-left:4px solid #17766a;padding:10px 14px}.wm{position:absolute;right:8px;top:44%;transform:rotate(-18deg);font:800 48px sans-serif;color:rgba(180,82,58,.08);pointer-events:none}@media print{body{background:white}main{padding:0}article{break-inside:avoid;box-shadow:none}}
    </style></head><body><main><header><span>算理 · 错题复盘</span><h1>人工智能专题复习错题本</h1><p>导出日期：${escapeHtml(date)} · 共 ${mistakes.length} 题 · 全部练习题标注为 AI 生成</p></header>${articles}</main></body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `人工智能复习-错题本-${date.replaceAll("/", "-")}.html`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("错题本已导出为独立 HTML");
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2400);
  }

  function askConfirm(title, text, confirmLabel = "确认") {
    const dialog = document.getElementById("appDialog");
    document.getElementById("dialogTitle").textContent = title;
    document.getElementById("dialogText").textContent = text;
    document.getElementById("dialogConfirm").textContent = confirmLabel;
    dialog.returnValue = "";
    dialog.showModal();
    return new Promise(resolve => {
      dialog.addEventListener("close", () => resolve(dialog.returnValue === "confirm"), { once: true });
    });
  }

  function toggleSelected(id) {
    if (!QUESTION_BY_ID[id]) return;
    if (state.selectedQuestions.includes(id)) {
      state.selectedQuestions = state.selectedQuestions.filter(item => item !== id);
    } else {
      state.selectedQuestions.push(id);
    }
    saveState();
    const scroll = document.getElementById("pickerScroll")?.scrollTop || 0;
    document.getElementById("mainContent").innerHTML = renderPractice();
    const picker = document.getElementById("pickerScroll");
    if (picker) picker.scrollTop = scroll;
  }

  async function handleAction(target) {
    const action = target.dataset.action;
    const chapterId = target.dataset.chapter;
    if (!action) return;

    if (action === "continue-learning") {
      go("#chapter/ch1");
    } else if (action === "open-chapter") {
      go(`#chapter/${chapterId}`);
    } else if (action === "quick-quiz") {
      startQuiz(shuffle(ALL_QUESTIONS.map(q => q.id)).slice(0, Math.min(10, ALL_QUESTIONS.length)));
    } else if (action === "start-random") {
      const chapterFilter = document.getElementById("randomChapter")?.value || "all";
      const countValue = document.getElementById("randomCount")?.value || "10";
      state.quizChapter = chapterFilter;
      state.quizCount = countValue === "all" ? "all" : Number(countValue);
      saveState();
      const pool = chapterFilter === "all" ? ALL_QUESTIONS : questionsForChapter(chapterFilter);
      const limit = countValue === "all" ? pool.length : Number(countValue);
      startQuiz(shuffle(pool.map(q => q.id)).slice(0, limit));
    } else if (action === "start-chapter") {
      startQuiz(shuffle(questionsForChapter(chapterId).map(q => q.id)).slice(0, 10));
    } else if (action === "open-picker") {
      state.pickerChapter = chapterId;
      saveState();
      go("#practice");
    } else if (action === "start-section") {
      startQuiz(SECTION_QUESTIONS[target.dataset.section] || []);
    } else if (action === "toggle-selected") {
      toggleSelected(Number(target.dataset.id));
    } else if (action === "select-visible") {
      const ids = state.pickerChapter === "all"
        ? ALL_QUESTIONS.map(q => q.id)
        : questionsForChapter(state.pickerChapter).map(q => q.id);
      ids.forEach(id => {
        if (!state.selectedQuestions.includes(id)) state.selectedQuestions.push(id);
      });
      saveState();
      document.getElementById("mainContent").innerHTML = renderPractice();
    } else if (action === "clear-selected") {
      state.selectedQuestions = [];
      saveState();
      document.getElementById("mainContent").innerHTML = renderPractice();
    } else if (action === "start-selected") {
      startQuiz(state.selectedQuestions, { shuffleQuestions: false });
    } else if (action === "start-mistakes") {
      startQuiz(state.mistakes, { shuffleQuestions: false, origin: { hash: location.hash, y: window.scrollY } });
    } else if (action === "toggle-read") {
      if (state.read.includes(chapterId)) state.read = state.read.filter(id => id !== chapterId);
      else state.read.push(chapterId);
      saveState();
      document.getElementById("mainContent").innerHTML = renderChapter(chapterId);
      showToast(state.read.includes(chapterId) ? "已标记本章为已读" : "已取消本章已读标记");
    } else if (action === "answer") {
      answerCurrent(Number(target.dataset.pos));
    } else if (action === "next-question") {
      nextQuestion();
    } else if (action === "exit-quiz") {
      exitQuiz();
    } else if (action === "retry-wrong") {
      const session = quizSession;
      if (session?.wrongIds.length) {
        startQuiz(session.wrongIds, { shuffleQuestions: false, origin: session.origin });
      }
    } else if (action === "remove-mistake") {
      await removeMistake(Number(target.dataset.id));
    } else if (action === "clear-mistakes") {
      await clearMistakes();
    } else if (action === "export-mistakes") {
      exportMistakes();
    } else if (action === "reset-progress") {
      const confirmed = await askConfirm("重置全部学习记录？", "已读章节、已掌握题目、错题本和手动选择都会被清空。", "全部重置");
      if (confirmed) {
        state = { ...defaultState };
        quizSession = null;
        saveState();
        go("#home");
        showToast("学习记录已重置");
      }
    }
  }

  function init() {
    applyTheme(document.documentElement.dataset.theme);
    updateChrome(parseRoute().name);

    document.addEventListener("click", event => {
      const actionTarget = event.target.closest("[data-action]");
      if (actionTarget) {
        event.preventDefault();
        handleAction(actionTarget);
        return;
      }
      const tocLink = event.target.closest("[data-toc]");
      if (tocLink) {
        event.preventDefault();
        const element = document.getElementById(tocLink.dataset.toc);
        element?.scrollIntoView({ behavior: "smooth", block: "start" });
        history.replaceState(null, "", `${location.pathname}${location.search}#chapter/${parseRoute().parameter}`);
      }
    });

    document.addEventListener("change", event => {
      const target = event.target;
      if (target.id === "randomChapter") {
        state.quizChapter = target.value;
        saveState();
      } else if (target.id === "randomCount") {
        state.quizCount = target.value === "all" ? "all" : Number(target.value);
        saveState();
      } else if (target.id === "pickerChapter") {
        state.pickerChapter = target.value;
        saveState();
        const scroll = window.scrollY;
        document.getElementById("mainContent").innerHTML = renderPractice();
        requestAnimationFrame(() => window.scrollTo(0, scroll));
      }
    });

    document.getElementById("themeToggle").addEventListener("click", () => {
      applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", true);
    });

    const dialog = document.getElementById("appDialog");
    dialog.addEventListener("click", event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const outside = event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
      if (outside) dialog.close("cancel");
    });

    window.addEventListener("hashchange", () => {
      renderCurrentRoute({ resetScroll: !pendingRestore });
      if (pendingRestore) {
        const restore = pendingRestore;
        pendingRestore = null;
        requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, restore.y || 0)));
      }
    });

    renderCurrentRoute();
  }

  init();
})();
