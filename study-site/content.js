var CHAPTERS = [
  {
    id: "ch1",
    number: "01",
    navTitle: "指派问题",
    title: "匈牙利法",
    subtitle: "把“人”分给“任务”，不是逐行贪心，而是用行列约简找到一组最优配对。",
    tag: "运筹 · 组合优化",
    time: "22 分钟",
    tone: "coral",
    sections: [
      {
        id: "ch1-model",
        title: "先把题目翻译成指派问题",
        kicker: "建模",
        lead: "n 项任务恰好由 n 个人各完成一项：每行选一个、每列选一个。",
        html: `
          <p>设成本矩阵 <strong>C=(cᵢⱼ)</strong>，决策变量 xᵢⱼ∈{0,1}。xᵢⱼ=1 表示第 i 人承担第 j 项任务。</p>
          <div class="formula-block"><span>最小化</span><b>z = ∑ᵢ∑ⱼ cᵢⱼxᵢⱼ</b><span>约束：每行、每列的和都等于 1</span></div>
          <div class="concept-grid">
            <article><span class="mini-index">01</span><h3>行约束</h3><p>每个人都必须且只能接到一个任务：∑ⱼ xᵢⱼ=1。</p></article>
            <article><span class="mini-index">02</span><h3>列约束</h3><p>每项任务都必须且只能由一个人完成：∑ᵢ xᵢⱼ=1。</p></article>
            <article><span class="mini-index">03</span><h3>目标</h3><p>所有被选格的数值之和最小；若求最大收益，先等价换成最小成本。</p></article>
          </div>
        `
      },
      {
        id: "ch1-steps",
        title: "标准四步：约简—覆盖—调整—取零",
        kicker: "算法",
        lead: "每一步都在改变数字的代表方式，但不改变哪个完整指派最优。",
        html: `
          <div class="step-track">
            <div><b>1</b><span><strong>行约简</strong>每行减去本行最小值</span></div>
            <div><b>2</b><span><strong>列约简</strong>每列减去本列最小值</span></div>
            <div><b>3</b><span><strong>覆盖 0</strong>用最少的水平/竖直线覆盖全部 0</span></div>
            <div><b>4</b><span><strong>判断或调整</strong>直线数为 n 就取指派，否则继续调整</span></div>
          </div>
          <h3>调整矩阵的唯一规则</h3>
          <div class="formula-block"><span>令 δ = 未被任何直线覆盖的元素中的最小值</span><b>未覆盖 −δ　·　交叉覆盖 +δ　·　只覆盖一次不变</b></div>
          <div class="callout callout-key"><strong>为什么能停？</strong><p>约简矩阵元素均非负。若能选出 n 个不同行、不同列的 0，这组配对的约简成本已经是 0，不可能再小。</p></div>
          <div class="callout callout-warn"><strong>只找到 n 个 0 还不够</strong><p>必须能选出 <em>相互独立</em> 的 n 个 0：每个 0 占用的行、列都不能重复。</p></div>
        `
      },
      {
        id: "ch1-cases",
        title: "最大值、禁配与矩形问题",
        kicker: "变形",
        lead: "先化成标准方阵最小化问题，后续步骤就完全一样。",
        html: `
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>情形</th><th>转换动作</th><th>做题时的提醒</th></tr></thead>
            <tbody>
              <tr><td><strong>最大化收益</strong></td><td>c′ᵢⱼ=M−cᵢⱼ，M 不小于所有收益</td><td>最后把选中的原收益重新相加，不要只报约简后的数。</td></tr>
              <tr><td><strong>禁配</strong></td><td>把该格成本设成足够大的 M</td><td>先确认去掉禁配后仍有完整可行配对。</td></tr>
              <tr><td><strong>人少于任务</strong></td><td>标准“一人一项”模型无完整指派</td><td>若题意允许一人承担多项，应先把每个人复制成足够多的行，再进行一对一建模。</td></tr>
              <tr><td><strong>人多于任务</strong></td><td>补 m−n 个虚拟任务，成本为 0</td><td>每个人仍各分一项，分到虚拟任务就表示该人空闲。</td></tr>
            </tbody>
          </table></div>
          <div class="callout callout-info"><strong>矩形建模要先读题意</strong><p>“每人至多一项、每项恰好一人”时，当人比任务多，补 0 成本虚拟任务。课程中的标准匈牙利题通常先保证等人数，再补方阵。</p></div>
        `
      }
    ],
    examples: [
      {
        id: "ch1-example-full",
        title: "完整例题｜4×4 最小成本指派",
        level: "必会",
        prompt: "成本矩阵按行为 [9,2,7,8]、[6,4,3,7]、[5,8,1,8]、[7,6,9,4]。求最优指派与最小总成本。",
        steps: [
          { title: "行约简", body: "各行最小值为 2、3、1、4，减后得到：<div class='matrix'><span>7</span><span>0</span><span>5</span><span>6</span><span>3</span><span>1</span><span>0</span><span>4</span><span>4</span><span>7</span><span>0</span><span>7</span><span>3</span><span>2</span><span>5</span><span>0</span></div>" },
          { title: "列约简与覆盖", body: "四列都已有 0，无需再减。用第 2 列、第 3 列、第 4 列三条线即可覆盖全部 0；3&lt;4，需要调整。" },
          { title: "调整", body: "未覆盖格只有第 1 列，最小值为 3，故 δ=3。未覆盖减 3，交叉覆盖的第 3 列加 3，得到：<div class='matrix'><span>4</span><span>0</span><span>5</span><span>9</span><span>0</span><span>1</span><span>3</span><span>7</span><span>1</span><span>7</span><span>0</span><span>10</span><span>0</span><span>2</span><span>5</span><span>3</span></div>" },
          { title: "读指派", body: "可选独立零：(1,2)、(2,1)、(3,3)，第 4 行改选第 4 列，约简值 3。对应原矩阵位置为 1→2、2→1、3→3、4→4。" }
        ],
        answer: "最小总成本 = 2+6+1+4 = <strong>13</strong>。"
      },
      {
        id: "ch1-example-24",
        title: "对照例题｜3×3 为什么不能逐行取最小",
        level: "易错",
        prompt: "矩阵为 [2,9,9]、[9,2,9]、[1,9,9]。逐行都选最小值会怎样？",
        steps: [
          { title: "贪心诱饵", body: "第 1 行想选第 1 列，第 3 行也想选第 1 列。每列只能被选一次，所以逐行取最小可能无法组成完整指派。" },
          { title: "可行配对", body: "如果第 3 行选第 1 列（成本 1），第 1 行改选第 2 列（成本 9），第 2 行选第 3 列（成本 9），总成本为 19。" },
          { title: "再检查", body: "其他完整配对的成本均不低于 19，所以本矩阵最优值为 19。这个例子说明：局部最小之和不一定是全局最优。" }
        ],
        answer: "最优配对为 1→2、2→3、3→1，总成本 <strong>19</strong>。"
      }
    ],
    pitfalls: [
      "只做了行约简就急着选零；若某列没有 0，通常还需列约简。",
      "覆盖线的数量小于 n 时也直接取零，结果出现同一行或同一列重复。",
      "调整时把“交叉覆盖”也减 δ；正确操作是加 δ。",
      "最大化题最后忘了回到原收益矩阵求值。"
    ],
    takeaways: [
      "行列减常数不改变最优指派。",
      "最少覆盖线数 = n 是取指派的信号。",
      "最终答案一定用原矩阵重新求和。"
    ]
  },
  {
    id: "ch2",
    number: "02",
    navTitle: "最短路",
    title: "标号法",
    subtitle: "从起点的 P 标号出发，不断把最小的 T 标号“转正”，直到终点确定。",
    tag: "图与网络 · Dijkstra",
    time: "20 分钟",
    tone: "amber",
    sections: [
      {
        id: "ch2-label",
        title: "P 标号与 T 标号分别代表什么",
        kicker: "概念",
        lead: "标号法不是一次性算出所有距离，而是逐步缩小一条路线的可能范围。",
        html: `
          <div class="compare-grid">
            <article class="compare-card"><span>P 标号 · permanent</span><h3>已经确认</h3><p>从起点到该点的最短距离不会再变小。起点先标 P(vₛ)=0。</p></article>
            <article class="compare-card"><span>T 标号 · temporary</span><h3>当前最好上界</h3><p>目前找到的候选距离，之后可能被更短路径刷新；初值可记作 +∞。</p></article>
          </div>
          <div class="formula-block"><span>刷新规则</span><b>T(v) ← min { T(v), P(u)+w(u,v) }</b><span>u 是刚转为 P 的点，u→v 是允许通行的弧</span></div>
          <div class="callout callout-warn"><strong>核心前提：边权非负</strong><p>若允许负权边，已经“转正”的标号仍可能被后来的负权路径降低；此时 Dijkstra 的永久性论证失效。</p></div>
        `
      },
      {
        id: "ch2-algo",
        title: "考场手算的固定节奏",
        kicker: "步骤",
        lead: "每一轮只做三件事：选最小 T、转成 P、刷新邻居。",
        html: `
          <ol class="number-list">
            <li><span>01</span><div><strong>初始化</strong><p>起点 P=0、前驱为空；其余点 T=+∞。</p></div></li>
            <li><span>02</span><div><strong>选点</strong><p>在所有 T 标号中选数值最小的点，将其改为 P 标号。</p></div></li>
            <li><span>03</span><div><strong>刷新</strong><p>检查它的每条出弧；若经它到邻点更短，就更新邻点的 T 标号和前驱。</p></div></li>
            <li><span>04</span><div><strong>重复</strong><p>直到终点转为 P 标号；若只需起点到终点，此时可停止，否则继续到所有可达点。</p></div></li>
          </ol>
          <div class="callout callout-key"><strong>选最小为什么安全？</strong><p>所有未走完的边权都 ≥0。先到任一尚未确定点的路径，都要经过另一个未确定点；它的当前标号不小于最小 T，继续走只会增加距离。</p></div>
        `
      },
      {
        id: "ch2-recover",
        title: "答案不只写距离：还要沿线回溯",
        kicker: "复盘",
        lead: "刷新 T 标号时记下“前驱”，终点的前驱链就是最短路。",
        html: `
          <p>如果 <code>P(u)+w(u,v)</code> 严格小于原来的 <code>T(v)</code>，就令 <code>pred(v)=u</code>。终点确定后从 v_end 连续找前驱直到起点，再反向读出路径。</p>
          <div class="formula-block"><span>答题模板</span><b>标号过程（表） ＋ 最短路（回溯） ＋ 最短距离（P 标号）</b></div>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>现象</th><th>含义</th></tr></thead>
            <tbody>
              <tr><td>T 值相等</td><td>可任取一个转 P；若要求所有最短路，两条前驱都要继续检查。</td></tr>
              <tr><td>某点始终 T=∞</td><td>从起点不可达，不是“距离无穷”的普通点。</td></tr>
              <tr><td>终点已转 P</td><td>终点最短距离已经确定，可以停止全局刷新。</td></tr>
            </tbody>
          </table></div>
        `
      }
    ],
    examples: [
      {
        id: "ch2-example-main",
        title: "完整例题｜从 A 到 F",
        level: "必会",
        prompt: "无向图中有边 A-B:2、A-C:4、B-C:1、B-D:7、C-D:3、C-E:5、D-E:2、D-F:6、E-F:1。用标号法求 A 到 F 的最短路。",
        visual: `<svg class="network-svg" viewBox="0 0 560 330" role="img" aria-label="A、B、C、D、E、F 六点最短路网络图"><g class="net-edges"><path d="M70 170 L200 74"/><path d="M70 170 L200 266"/><path d="M200 74 L340 74"/><path d="M200 266 L340 266"/><path d="M200 74 L200 266"/><path d="M200 266 L340 74"/><path d="M340 74 L340 266"/><path d="M340 74 L490 170"/><path d="M340 266 L490 170"/></g><g class="net-labels"><text x="116" y="103">2</text><text x="117" y="234">4</text><text x="258" y="58">7</text><text x="259" y="249">5</text><text x="177" y="175">1</text><text x="264" y="188">3</text><text x="362" y="178">2</text><text x="429" y="105">6</text><text x="430" y="235">1</text></g><g class="net-nodes"><circle cx="70" cy="170" r="25"/><circle cx="200" cy="74" r="25"/><circle cx="200" cy="266" r="25"/><circle cx="340" cy="74" r="25"/><circle cx="340" cy="266" r="25"/><circle cx="490" cy="170" r="25"/></g><g class="net-names"><text x="70" y="170">A</text><text x="200" y="74">B</text><text x="200" y="266">C</text><text x="340" y="74">D</text><text x="340" y="266">E</text><text x="490" y="170">F</text></g></svg>`,
        steps: [
          { title: "初始化", body: "P(A)=0；其余点 B、C、D、E、F 的 T 标号都是 ∞。" },
          { title: "确定 B、C、D", body: "A 转 P 后，T(B)=2、T(C)=4。选最小的 B：2，得 P(B)=2；由 B 刷新 C 为 2+1=3。此时最小 T 是 C=3，得 P(C)=3；由 C 刷新 D 为 min(2+7,3+3)=6，E 为 3+5=8。" },
          { title: "确定 E、F", body: "最小未确定标号是 D=6，得 P(D)=6；它到 E 的候选值为 8，不比已有 8 更小。随后 E=8 转 P，刷新 F 为 8+1=9，故 P(F)=9。" },
          { title: "回溯路径", body: "F 的前驱是 E，E 的前驱是 D，D 的前驱是 C，C 的前驱是 B，B 的前驱是 A。" }
        ],
        answer: "最短路 A→B→C→D→E→F，长度 <strong>9</strong>。"
      },
      {
        id: "ch2-example-negative",
        title: "反例题｜负权为什么破坏“转正”",
        level: "理解",
        prompt: "若 A→B=1、A→C=5、B→C=−4，先永久标号 B=1 后再用 B 刷新 C，会得到什么？",
        steps: [
          { title: "第一轮", body: "A 转 P 后，T(B)=1，T(C)=5，看起来 C 的候选距离是 5。" },
          { title: "沿负权边刷新", body: "B 转 P 后，由 B→C 可得候选值 1+(−4)=−3，比 5 小，C 被降到 −3。" },
          { title: "矛盾点", body: "若选点规则在某个时刻先把 C=5 转成 P，这个永久标号会被后来的 −3 推翻；因此普通 Dijkstra 不再可靠。" }
        ],
        answer: "记住条件：<strong>Dijkstra 的边权必须非负</strong>。负权网络要换算法。"
      }
    ],
    pitfalls: [
      "只更新与起点直接相连的点，忘了由每个新 P 点继续刷新。",
      "把已经 P 的点再次改小；在非负权条件下，P 标号应保持不动。",
      "刷新时没有保存前驱，最后只能写出长度，无法回答最短路。",
      "把“边数最少”当成“权值最短”；标号法累计的是边权。"
    ],
    takeaways: [
      "起点 P=0，其余先 T=∞。",
      "每轮：最小 T → P → 刷新出边。",
      "终点转 P 后，沿前驱链回溯。"
    ]
  },
  {
    id: "ch3",
    number: "03",
    navTitle: "最大流",
    title: "增广链法",
    subtitle: "在残量网络中找一条还能走通的路；正向可加流，反向可退流。",
    tag: "网络流 · 最大流最小割",
    time: "24 分钟",
    tone: "teal",
    sections: [
      {
        id: "ch3-model",
        title: "可行流的三条底线",
        kicker: "建模",
        lead: "每个弧的流量既不能超容量，也不能凭空产生；增广链法始终在这些约束内移动。",
        html: `
          <div class="rule-row"><b>0 ≤ f(u,v) ≤ c(u,v)</b><span>容量限制：流量非负且不超上限</span></div>
          <div class="rule-row"><b>∑f(in,v) = ∑f(out,v)</b><span>流量守恒：对每个中间点成立</span></div>
          <div class="rule-row"><b>v(f) = ∑f(out,s) − ∑f(in,s)</b><span>流值：源点的净流出量，也等于汇点净流入量</span></div>
          <div class="callout callout-key"><strong>残量网络是“还可以怎么改”</strong><p>原弧 u→v 上已有 f，则正向 u→v 还能加 c−f；反向 v→u 可以把已有流量退回 f。两条残量弧可能同时存在。</p></div>
        `
      },
      {
        id: "ch3-augment",
        title: "找增广链的四个动作",
        kicker: "算法",
        lead: "不要只盯着原图；每一轮都要根据当前流量重画残量方向和残量值。",
        html: `
          <div class="step-track step-track-four">
            <div><b>1</b><span><strong>画残量</strong>正向写 c−f，反向写 f</span></div>
            <div><b>2</b><span><strong>找路径</strong>从 s 沿正残量弧搜到 t</span></div>
            <div><b>3</b><span><strong>取 δ</strong>链上残量值的最小者</span></div>
            <div><b>4</b><span><strong>调流量</strong>正向加 δ，反向退 δ</span></div>
          </div>
          <div class="callout callout-warn"><strong>反向弧不是新增一条原网络边</strong><p>残量弧 v→u 只表示“把原弧 u→v 的流量减少 δ”。更新时一定回到原弧上减，不要虚构一条新弧。</p></div>
          <p>反复执行，直到残量网络中不存在 s→t 路径。此时从 s 出发能到达的点集记作 S，其补集为 T，则 (S,T) 是最小割，当前流值等于该割容量。</p>
        `
      },
      {
        id: "ch3-cut",
        title: "如何证明“不能再大”",
        kicker: "收口",
        lead: "算完流量还要给上界：找一个 s-t 割，让割容量恰好等于已得流值。",
        html: `
          <div class="formula-block"><span>最大流最小割定理</span><b>v(f*) = min c(S,T) = ∑ 从 S 指向 T 的弧容量</b></div>
          <p>割容量只计算 <strong>S→T 的弧</strong>，不计算 T→S 的弧。增广停止后，从源点沿残量正向可达的点组成 S；所有 S→T 的弧都饱和，所以它们的容量和就是当前流值。</p>
          <div class="callout callout-info"><strong>检查三件事</strong><p>① 每个中间点进出相等；② 每条原弧 0≤f≤c；③ 总流值既可由源点净流出求，也可由任一割容量验证。</p></div>
        `
      }
    ],
    examples: [
      {
        id: "ch3-example-reverse",
        title: "完整例题｜必须退流才能达到最大",
        level: "高频",
        prompt: "容量网络含 s→a:2、s→b:2、a→b:1、a→t:2、b→t:2。用增广链法求最大流，并指出反向残量弧的作用。",
        visual: `<svg class="flow-svg" viewBox="0 0 590 280" role="img" aria-label="五节点容量网络：s到a和b，a到b与t，b到t"><defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z"/></marker></defs><g class="flow-edges"><path d="M90 145 L210 78" marker-end="url(#arrow)"/><path d="M90 145 L210 217" marker-end="url(#arrow)"/><path d="M245 96 L245 198" marker-end="url(#arrow)"/><path d="M260 78 L475 136" marker-end="url(#arrow)"/><path d="M260 219 L475 152" marker-end="url(#arrow)"/></g><g class="flow-caps"><text x="143" y="89">2</text><text x="143" y="207">2</text><text x="218" y="150">1</text><text x="365" y="86">2</text><text x="365" y="211">2</text></g><g class="net-nodes"><circle cx="65" cy="145" r="27"/><circle cx="245" cy="70" r="27"/><circle cx="245" cy="225" r="27"/><circle cx="500" cy="145" r="27"/></g><g class="net-names"><text x="65" y="145">s</text><text x="245" y="70">a</text><text x="245" y="225">b</text><text x="500" y="145">t</text></g></svg>`,
        steps: [
          { title: "第一轮", body: "沿 s→a→b→t，链上容量为 2、1、2，δ=1。得到流：s→a=1、a→b=1、b→t=1，总流值 1。" },
          { title: "第二轮", body: "残量中仍可走 s→a→t，容量限制为 1、2，δ=1。更新后 s→a=2、a→t=1，总流值 2。" },
          { title: "第三轮", body: "走 s→b→t，可用残量为 2、1，δ=1。更新后 s→b=1、b→t=2，总流值 3。此时三条只沿原方向的简单路线都走不通。" },
          { title: "找到反向增广链", body: "残量网络里有 s→b（剩 1）、b→a（原弧 a→b 的反向残量，值 1）、a→t（剩 1），δ=1。沿 b→a 走表示把 a→b 的流从 1 退到 0，同时 s→b 加到 2、a→t 加到 2。" },
          { title: "验证最优", body: "最终 s→a=2、s→b=2、a→b=0、a→t=2、b→t=2，流值 4。源点之后已没有正残量弧，因此割 ({s},{a,b,t}) 只含 s→a(2)、s→b(2)，容量共 4。" }
        ],
        answer: "最大流值为 <strong>4</strong>；最后一轮依靠反向残量弧 b→a 完成退流重配。"
      },
      {
        id: "ch3-example-check",
        title: "小检查｜单位如何流过中间点",
        level: "基础",
        prompt: "若 s→u 送 3、u→t 送 1、u→v 送 2，而 v 处没有其他入流，则 v 必须向外送多少？",
        steps: [
          { title: "只看节点 v", body: "进入 v 的流量为 u→v 的 2；中间点必须流入等于流出。" },
          { title: "得到结果", body: "v 的全部出弧流量之和应为 2。源点 s 的总流出为 3，也等于汇点最终收到的总流 1+2=3。" }
        ],
        answer: "v 的总流出量为 <strong>2</strong>。"
      }
    ],
    pitfalls: [
      "每次都在原图容量上找路，而不是用当前残量 c−f。",
      "把反向残量弧当成新的原弧，导致流量账目重复。",
      "增广量取链上容量最大值或固定取 1；应为残量最小值。",
      "得到流量后不做割容量验证，或割容量把 T→S 的弧也算进去。"
    ],
    takeaways: [
      "残量：正向 c−f，反向 f。",
      "沿链增广 δ=min r；反向经过就是原流减 δ。",
      "无 s→t 残量路径 ⇔ 已得最大流。"
    ]
  },
  {
    id: "ch4",
    number: "04",
    navTitle: "支持向量机",
    title: "SVM 基本理论",
    subtitle: "让分离面离两类样本都尽量远；真正决定这条面的，是边界上的支持向量。",
    tag: "机器学习 · 分类",
    time: "18 分钟",
    tone: "violet",
    sections: [
      {
        id: "ch4-margin",
        title: "从“能分开”到“分得最稳”",
        kicker: "几何",
        lead: "同一组样本可能有很多条分离线，SVM 选择几何间隔最大的那一条。",
        html: `
          <p>标签通常写成 yᵢ∈{−1,+1}，分类器为 f(x)=wᵀx+b。决策规则是 sign(f(x))：正值为 +1 类，负值为 −1 类。</p>
          <div class="formula-block"><span>样本函数间隔</span><b>yᵢ(wᵀxᵢ+b)</b><span>把 w、b 同比例放大，间隔也会放大，因此要规范化</span></div>
          <div class="formula-block"><span>几何间隔</span><b>γ = 2 / ‖w‖</b><span>两条边界超平面 wᵀx+b=±1 之间的宽度</span></div>
          <p>固定函数间隔为 1 后，最大化 2/‖w‖ 等价于最小化 1/2‖w‖²。这就是 SVM 原始问题的来源。</p>
        `
      },
      {
        id: "ch4-primal",
        title: "原始问题、支持向量与 KKT",
        kicker: "优化",
        lead: "约束不是“随便在正确一侧”，而是要求每个样本的函数间隔至少为 1。",
        html: `
          <div class="formula-block"><span>硬间隔原始问题</span><b>min ½‖w‖²　s.t.　yᵢ(wᵀxᵢ+b) ≥ 1</b></div>
          <p>引入乘子 αᵢ≥0 后，对 w、b 求偏导可得 <code>w=∑αᵢyᵢxᵢ</code> 与 <code>∑αᵢyᵢ=0</code>。最优解满足 KKT 互补条件：</p>
          <div class="formula-block"><span>互补松弛</span><b>αᵢ [ yᵢ(wᵀxᵢ+b) − 1 ] = 0</b></div>
          <div class="concept-grid">
            <article><span class="mini-index">边界</span><h3>αᵢ&gt;0</h3><p>样本必须在边界 yᵢf(xᵢ)=1 上，是支持向量。</p></article>
            <article><span class="mini-index">外侧</span><h3>αᵢ=0</h3><p>样本可位于间隔外；把它的位置挪远，只要不越过边界，分离面不变。</p></article>
            <article><span class="mini-index">权重</span><h3>w 的组成</h3><p>w 只由支持向量加权求和，b 也由边界支持向量确定。</p></article>
          </div>
        `
      },
      {
        id: "ch4-soft-kernel",
        title: "软间隔与核技巧：处理噪声和非线性",
        kicker: "扩展",
        lead: "ξ 负责容忍少量越界，C 控制惩罚力度；核函数负责在隐式高维空间中划边界。",
        html: `
          <div class="formula-block"><span>软间隔目标</span><b>min ½‖w‖² + C∑ξᵢ，s.t. yᵢ(wᵀxᵢ+b) ≥ 1−ξᵢ，ξᵢ≥0</b></div>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>参数/现象</th><th>作用</th><th>常见误判</th></tr></thead>
            <tbody>
              <tr><td>C 增大</td><td>更重罚训练误差，间隔往往变窄</td><td>C 不是“准确率”，要结合泛化验证。</td></tr>
              <tr><td>0&lt;ξᵢ&lt;1</td><td>进入间隔内部，但仍正确分类</td><td>超过超平面通常对应 ξᵢ&gt;1。</td></tr>
              <tr><td>核函数 K(x,z)</td><td>对应对偶式中的 φ(x)ᵀφ(z)</td><td>并非先真的把每个样本显式映射到高维。</td></tr>
            </tbody>
          </table></div>
          <div class="formula-block"><span>核化决策函数</span><b>f(x) = ∑ᵢ αᵢyᵢK(xᵢ,x) + b</b></div>
          <p>常用核包括线性核、多项式核与高斯 RBF 核。核的选择决定模型能在何种特征空间寻找分离面。</p>
        `
      }
    ],
    examples: [
      {
        id: "ch4-example-line",
        title: "例题｜写出最大间隔分离面",
        level: "几何直觉",
        prompt: "二维平面上只有一个正类点 (2,2) 和一个负类点 (0,0)。求线性 SVM 的对称分离面与几何间隔。",
        steps: [
          { title: "看两点差", body: "两点差向量为 (2,2)，中点是 (1,1)。对称的分离方向应垂直于两点所在方向。" },
          { title: "确定法向量", body: "取 w=(a,a)。最大间隔要求 w 平行于两点差，因此设 f(x)=a(x₁+x₂)+b。" },
          { title: "令两侧函数间隔为 1", body: "代入正点：4a+b=1；代入负点：b=−1。因此 a=1/2，得到 w=(1/2,1/2)、b=−1，分离面为 x₁+x₂=2。" },
          { title: "求几何间隔", body: "‖w‖=√((1/2)²+(1/2)²)=1/√2，所以 γ=2/‖w‖=2√2。" }
        ],
        answer: "分离面 <strong>x₁+x₂−2=0</strong>，几何间隔 <strong>2√2</strong>；两个训练点都在边界上，都是支持向量。"
      },
      {
        id: "ch4-example-inexact",
        title: "判断例题｜哪个样本是支持向量",
        level: "概念",
        prompt: "已知 α₁=0.8、α₂=0、α₃=0.2，另外 α₄=0。哪些点可能位于间隔边界？",
        steps: [
          { title: "用互补条件筛", body: "硬间隔下，αᵢ>0 强制 yᵢf(xᵢ)=1；αᵢ=0 则约束只要求 yᵢf(xᵢ)≥1。" },
          { title: "得到结论", body: "1 号和 3 号是边界支持向量；2 号和 4 号不在间隔边界上，不直接贡献 w。" }
        ],
        answer: "支持向量是 <strong>1 号和 3 号</strong>（若给出具体 α、ξ，还需按相应软间隔 KKT 条件细分）。"
      }
    ],
    pitfalls: [
      "把几何间隔写成 1/‖w‖；两条边界之间的总宽度是 2/‖w‖。",
      "认为所有训练样本都是支持向量；标准 SVM 中大量外侧样本的 α=0。",
      "把核技巧说成“先显式升维再在低维计算”；关键是只计算核值。",
      "增大 C 就断言测试准确率更高；C 只控制训练违反间隔的惩罚。"
    ],
    takeaways: [
      "最大化 2/‖w‖ ⇔ 最小化 ½‖w‖²。",
      "KKT：αᵢ>0 的边界点是支持向量。",
      "软间隔加 ξ 与 C，非线性靠核函数。"
    ]
  },
  {
    id: "ch5",
    number: "05",
    navTitle: "多层感知机",
    title: "MLP 基本参数计算",
    subtitle: "形状沿矩阵乘法向后传；参数量只数可训练的 W 和 b。",
    tag: "神经网络 · 全连接",
    time: "16 分钟",
    tone: "blue",
    sections: [
      {
        id: "ch5-forward",
        title: "一层全连接在算什么",
        kicker: "前向传播",
        lead: "每个输出单元都连接上一层的全部输入：先做线性组合，再过激活函数。",
        html: `
          <p>对一批输入 X（形状 B×d_in），一层有 d_out 个神经元：</p>
          <div class="formula-block"><span>矩阵形式</span><b>Z = XW + b　→　H = σ(Z)</b><span>W：d_in×d_out　b：d_out　H：B×d_out</span></div>
          <div class="layer-viz" aria-label="输入层到隐藏层再到输出层">
            <div><b>输入</b><span>d₀ 维</span></div><i>W₁,b₁ + σ</i><div><b>隐藏层</b><span>d₁ 个单元</span></div><i>W₂,b₂</i><div><b>输出</b><span>d₂ 个 logits</span></div>
          </div>
          <p>若没有非线性激活，连续两次仿射变换仍可合并成一次：<code>W₂(W₁x+b₁)+b₂=(W₂W₁)x+(W₂b₁+b₂)</code>。所以非线性是“多层”有意义的必要条件。</p>
        `
      },
      {
        id: "ch5-count",
        title: "参数量与形状：两个固定公式",
        kicker: "核心计算",
        lead: "权重数 = 前层宽度 × 后层宽度；偏置数 = 后层宽度。",
        html: `
          <div class="formula-block"><span>含偏置的全连接层</span><b>params = d_in × d_out + d_out = (d_in+1)d_out</b></div>
          <div class="formula-block"><span>张量形状</span><b>输入 (B,d₀) → 隐藏 (B,d₁) → … → 输出 (B,d_K)</b></div>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>层</th><th>权重</th><th>偏置</th><th>总参数</th></tr></thead>
            <tbody>
              <tr><td>d₀→d₁</td><td>d₀d₁</td><td>d₁</td><td>d₀d₁+d₁</td></tr>
              <tr><td>d₁→d₂</td><td>d₁d₂</td><td>d₂</td><td>d₁d₂+d₂</td></tr>
              <tr><td>d₂→d₃</td><td>d₂d₃</td><td>d₃</td><td>d₂d₃+d₃</td></tr>
            </tbody>
          </table></div>
          <div class="callout callout-info"><strong>三个不影响参数的设置</strong><p>批大小 B、激活函数的选择、Dropout 比例（标准实现）都不改变可训练参数数量；输入维度和各隐藏层宽度才会进入公式。</p></div>
        `
      },
      {
        id: "ch5-multi",
        title: "多分类输出怎样理解",
        kicker: "读图",
        lead: "最后一层给每个类别一个 logit；通常再接 Softmax 转成概率。",
        html: `
          <p>若最后是 B×10 的 logits 矩阵，每一行是一个样本，每一列是一个类别。Softmax 只做归一化，不改变输出形状。</p>
          <div class="formula-block"><span>Softmax</span><b>pᵢ = exp(zᵢ) / ∑ⱼ exp(zⱼ)</b></div>
          <div class="callout callout-key"><strong>常见追问</strong><p>“10 类输出为什么不需要 10 个独立网络？”——同一个隐藏表示会通过输出层的 10 组权重，同时给出 10 个类别分数。</p></div>
        `
      }
    ],
    examples: [
      {
        id: "ch5-example-784",
        title: "完整例题｜784→128→10",
        level: "必会",
        prompt: "全连接网络输入 784 维，隐藏层 128 个 ReLU 单元，输出 10 类；所有层带偏置，求参数量。",
        steps: [
          { title: "第一层", body: "权重 784×128=100352，偏置 128，合计 100480。" },
          { title: "输出层", body: "权重 128×10=1280，偏置 10，合计 1290。" },
          { title: "求和", body: "100480+1290=101770。ReLU 没有可训练参数。" }
        ],
        answer: "可训练参数总数 = <strong>101770</strong>。"
      },
      {
        id: "ch5-example-shape",
        title: "形状例题｜8 个样本一起送入",
        level: "基础",
        prompt: "批大小 B=8，网络 20→16→8→3，逐层输出矩阵形状是什么？",
        steps: [
          { title: "输入", body: "输入矩阵 X 为 8×20。" },
          { title: "逐层乘", body: "第一层 (8×20)(20×16)+b₁ → 8×16；第二层 → 8×8；输出层 → 8×3。" },
          { title: "数参数量", body: "20×16+16=336；16×8+8=136；8×3+3=27，共 499。" }
        ],
        answer: "形状依次为 <strong>8×16、8×8、8×3</strong>；总参数量 <strong>499</strong>。"
      }
    ],
    pitfalls: [
      "算完权重忘了每个输出神经元各有一个 bias。",
      "把批大小 B 乘进可训练参数量；B 改变计算量和激活形状，不改变参数数量。",
      "把激活函数、池化等超参数也算成可训练参数。",
      "把“输出 10 类”写成输出维度 1；多分类独热编码通常用 10 个输出。"
    ],
    takeaways: [
      "params(层) = d_in×d_out+d_out。",
      "输出形状不压缩批维 B。",
      "激活与 Dropout 无额外可训练参数。"
    ]
  },
  {
    id: "ch6",
    number: "06",
    navTitle: "卷积神经网络",
    title: "CNN 结构与尺度计算",
    subtitle: "卷积核扫过空间并共享权重；每过一个卷积/池化层，都要同时追踪高、宽和通道。",
    tag: "深度学习 · 视觉",
    time: "22 分钟",
    tone: "green",
    sections: [
      {
        id: "ch6-conv",
        title: "卷积层到底输出多少、有多少参数",
        kicker: "两个公式",
        lead: "空间尺寸由 H、k、p、s 决定；通道数由卷积核个数决定。",
        html: `
          <div class="formula-block"><span>输出空间边长</span><b>H_out = ⌊(H_in + 2p − k) / s⌋ + 1</b><span>宽度同理；p 是每侧补的像素数</span></div>
          <div class="formula-block"><span>普通卷积层参数量</span><b>P_conv = k_h × k_w × C_in × C_out + C_out</b><span>末项是每个输出通道的一个偏置</span></div>
          <p>一个卷积核不是一个二维小矩阵，而是形状 <code>k_h×k_w×C_in</code> 的三维权重块；它同时覆盖全部输入通道，并产生一个输出通道。</p>
          <div class="callout callout-key"><strong>权值共享带来什么</strong><p>同一卷积核在所有空间位置使用同一组权重，因此参数不随 H×W 增长；局部连接和共享权重适合捕捉边缘、纹理等局部模式。</p></div>
        `
      },
      {
        id: "ch6-pipeline",
        title: "把整个 CNN 当作一串形状流水线",
        kicker: "结构",
        lead: "卷积负责提特征，激活负责非线性，池化负责缩小空间；最后展平或全局池化后分类。",
        html: `
          <div class="pipeline-viz" aria-label="CNN 典型结构">
            <div><b>输入</b><span>H×W×C</span></div><i>→</i><div><b>卷积</b><span>C_out 个特征图</span></div><i>→</i><div><b>激活</b><span>ReLU</span></div><i>→</i><div><b>池化</b><span>缩空间尺度</span></div><i>→</i><div><b>分类头</b><span>GAP/展平 + Dense</span></div>
          </div>
          <div class="table-wrap"><table class="data-table">
            <thead><tr><th>层</th><th>改变什么</th><th>可训练参数</th></tr></thead>
            <tbody>
              <tr><td>卷积</td><td>通道数由核数确定，空间尺度按公式算</td><td>核权重 + 偏置</td></tr>
              <tr><td>ReLU/Sigmoid</td><td>逐元素变换，形状不变</td><td>0</td></tr>
              <tr><td>最大池化</td><td>每个窗口取最大，通常不补边</td><td>0</td></tr>
              <tr><td>全局平均池化</td><td>H×W×C → 1×1×C</td><td>0</td></tr>
              <tr><td>展平 + 全连接</td><td>H×W×C → 一维长度 HWC → 类别数</td><td>HWC×d_out+d_out</td></tr>
            </tbody>
          </table></div>
        `
      },
      {
        id: "ch6-special",
        title: "same、stride 与池化的快速判断",
        kicker: "秒算",
        lead: "不用背很多表，把数值代进同一条公式，并让每一步写清楚输入形状。",
        html: `
          <div class="concept-grid">
            <article><span class="mini-index">same</span><h3>k=3,s=1,p=1</h3><p>输出 H×W 不变；k=5 时用 p=2 也可同尺寸。</p></article>
            <article><span class="mini-index">pool</span><h3>2×2,s=2,p=0</h3><p>偶数边长减半；奇数边长为 ⌊(H−2)/2⌋+1。</p></article>
            <article><span class="mini-index">channels</span><h3>核数 = 输出通道</h3><p>卷积后通道数不再等于输入通道数，而由 C_out 决定。</p></article>
          </div>
          <div class="callout callout-warn"><strong>最容易漏的计数</strong><p>展平维度必须把通道乘进去：7×7×64 变成 3136，而不是 49 或 64。全连接层参数还要加上输出偏置。</p></div>
        `
      }
    ],
    examples: [
      {
        id: "ch6-example-full",
        title: "完整例题｜从 32×32×3 到 10 类",
        level: "必会",
        prompt: "输入 32×32×3 → Conv 5×5、16 通道、p=2、s=1 → ReLU → MaxPool 2×2、s=2 → Conv 3×3、32 通道、p=1、s=1 → MaxPool 2×2、s=2 → Flatten → Dense 10。求每层形状与总参数。",
        steps: [
          { title: "第一组卷积池化", body: "Conv：⌊(32+4−5)/1⌋+1=32，形状 32×32×16。参数 5×5×3×16+16=1216。MaxPool 后为 16×16×16。" },
          { title: "第二组卷积池化", body: "Conv：⌊(16+2−3)/1⌋+1=16，形状 16×16×32。参数 3×3×16×32+32=4640。MaxPool 后为 8×8×32。" },
          { title: "展平与分类", body: "8×8×32=2048，Dense 10 个输出，参数 2048×10+10=20490。" },
          { title: "汇总", body: "池化和 ReLU 无参数，总计 1216+4640+20490=26346。" }
        ],
        answer: "分类头输入维度 <strong>2048</strong>，可训练参数总数 <strong>26346</strong>。"
      },
      {
        id: "ch6-example-small",
        title: "速算例题｜28×28 单通道",
        level: "基础",
        prompt: "输入 28×28×1，用 8 个 3×3 卷积核，p=0、s=1，带偏置。输出形状和参数？",
        steps: [
          { title: "算空间", body: "(28+0−3)/1+1=26，所以高、宽都为 26。" },
          { title: "算通道", body: "有 8 个卷积核，因此输出 8 个通道：26×26×8。" },
          { title: "算参数", body: "每个核 3×3×1=9 个权重，8 个核共 72，再加 8 个偏置，得 80。" }
        ],
        answer: "输出 <strong>26×26×8</strong>，参数 <strong>80</strong>。"
      }
    ],
    pitfalls: [
      "卷积参数只算 k×k×C_out，漏掉输入通道 C_in。",
      "把补边后的高和宽也加上偏置；偏置只与输出通道数有关。",
      "池化层算成有可训练参数；标准最大池化没有。",
      "展平时只写 H×W，漏掉通道 C。"
    ],
    takeaways: [
      "先算高宽：⌊(H+2p−k)/s⌋+1。",
      "再定通道：卷积层输出通道数 = 卷积核个数。",
      "参数：k_h k_w C_in C_out+C_out；池化 0 参数。"
    ]
  }
];
