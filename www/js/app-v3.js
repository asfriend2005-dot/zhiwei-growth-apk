/* ==========================================================================
   知微 V3.3 · 零闪烁全科目空间交互主控引擎 (www/js/app-v3.js)
   关键工程升级：
   - 彻底消除计时器/滑块/报听写触发整页 innerHTML 重绘导致的闪屏（全部改为局部 DOM 靶向更新）
   - 严格落实 mobile-floor.md M1-M4：320px~430px 全屏零按钮折行、零竖排麻花字、零越界
   - 小4科 / 初9科 / 高9科全学科 100% 完整可见，支持随时录入更新各科成绩与按科筛选
   - 小一至高三全学段配备真实毛玻璃遮罩翻翻卡 + 右上角「全部揭晓/全部盖上」真联动按钮
   - 原生 Android TTS + 在线真人词典流 + 离线提示钟声三保险发声（支持整组报默 & 单词点读）
   ========================================================================== */
(function () {
  'use strict';

  const DB_KEY = 'zhiwei_v33_spatial_db';
  const OLD_DB_KEY = 'zhiwei_v3_spatial_db';
  const C = window.ZW_CURRICULUM;
  const R = window.ZW_RADAR;
  const E = window.ZW_ENGINE;
  const A = window.ZW_AISYNC;
  const P = window.ZW_PILLARS;

  function fmtMath(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>')
      .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>');
  }

  function shortCauseLabel(cause) {
    if (!cause) return '核心卡点';
    if (cause.includes('分类') || cause.includes('模型')) return '分类/模型缺口';
    if (cause.includes('审题') || cause.includes('定义域')) return '审题漏隐含条件';
    if (cause.includes('运算') || cause.includes('符号')) return '运算符号失误';
    if (cause.includes('材料')) return '脱离材料原话';
    if (cause.includes('词汇') || cause.includes('实词')) return '核心词句盲区';
    return cause.slice(0, 7);
  }

  // --- 1. 全科目完整种子数据库（初一9科、小一4科、高一9科全部齐全） ---
  function createSeedDB() {
    const today = E.todayStr(0);
    return {
      version: 33,
      theme: 'obsidian',
      parentPin: '0000',
      pinUnlocked: false,
      activeStudentId: 'stu_j1',
      api: {
        preset: 'bailian',
        baseUrl: A.API_PRESETS.bailian.baseUrl,
        apiKey: '',
        textModel: A.API_PRESETS.bailian.textModel,
        visionModel: A.API_PRESETS.bailian.visionModel
      },
      students: [
        {
          id: 'stu_j1',
          name: '林知行 · 初一',
          stage: 'junior',
          goal: '目标深圳中学 · 全 9 科零短板均衡 + 数学函数超前贯通',
          targetExamDate: E.todayStr(9),
          freezeShield: false,
          freezeDays: 0,
          manualMelt: false,
          verifiedGainScore: 14,
          wellness: { date: today, sleep: 9.0, sport: 48, mood: 'good' },
          peRecord: { val: 184 },
          selfStudyPassed: [],
          essays: [
            {
              id: 'es_j1_1',
              subject: '英语',
              title: 'An Unforgettable School Activity',
              scoreBefore: 12,
              fullScore: 15,
              scoreAfter: 14.5,
              gapDiagnosis: '一稿要点齐全（12分档），差的那 3 分卡在：① 结尾直白缺情感从句；② 动词多为简单词，缺具象动作细节。',
              origLine: 'My mom came to school to watch my race, and I felt very moved.',
              upgradedLine: 'Spotting my mom cheering breathlessly by the finish line, I felt a warm surge of courage coursing through me.'
            }
          ],
          postMortem: { dontKnow: 4, halfStuck: 6, carelessStrategy: 5 },
          flashcards: [
            { id: 'fc1', subject: '英语', term: 'accommodate', context: '完形原句：The cabin can accommodate up to six hikers.（容纳；提供住宿）', stability: 1.6, difficulty: 5.5, lastReviewedAt: E.todayStr(-2) },
            { id: 'fc2', subject: '英语', term: 'reluctant', context: '阅读原句：She gave a reluctant nod.（勉强的，不情愿的 — 防混 relevant）', stability: 1.5, difficulty: 5.2, lastReviewedAt: E.todayStr(-2) },
            { id: 'fc3', subject: '语文', term: '乃不知有汉', context: '桃花源记实词：“乃”译为“竟然、居然”，不可误译为“于是”', stability: 2.1, difficulty: 4.8, lastReviewedAt: E.todayStr(-3) },
            { id: 'fc4', subject: '英语', term: 'take into account', context: '写作升格短语：We must take local weather into account.（把…考虑在内）', stability: 2.4, difficulty: 4.5, lastReviewedAt: E.todayStr(-2) }
          ],
          occlusions: [
            { id: 'oc1', title: '生物 · 心脏四腔与血管连接', q1: '左心室（壁最厚）射血入 →', a1: '主动脉（体循环起点）', q2: '肺静脉（流鲜红动脉血）汇入 →', a2: '左心房' },
            { id: 'oc2', title: '地理 · 等高线地形部位判读', q1: '等高线向海拔高处凸出部位是 →', a1: '山谷（易发育河流）', q2: '等高线向海拔低处凸出部位是 →', a2: '山脊（分水岭）' },
            { id: 'oc3', title: '物理 · 串联滑动变阻器动态判别', q1: '滑片右移阻值变大，电路电流表 →', a1: '示数变小', q2: '定值电阻电压与电流比值 U/I →', a2: '保持不变（等于定值电阻 R）' }
          ],
          mistakes: [
            {
              id: 'm_j1_math1',
              subject: '数学',
              nodeId: 'jm_fn2',
              prereqName: '一元二次方程配方法与求根公式',
              topic: '二次函数动轴定区间最值',
              cause: '模型/辅助线/分类讨论缺口',
              cleanStem: '已知二次函数 y = (x - h)² - 1 在区间 x ∈ [1, 4] 上的最小值为 3，求实数 h 的所有可能值。',
              rawWorkLine1: '解：① 配方得顶点 (h, -1)，开口向上 a = 1 > 0',
              wrongLineDiagnosis: '第 2 行断层：直接令 x = 1 代入得 h = 3，漏验 h = 3 时顶点已落在 [1, 4] 内（此时最小值为 -1 ≠ 3）！',
              hints: [
                '【L1 指路】先看你算出的 h = 3：当对称轴 x = 3 时，顶点在不在区间 [1, 4] 里面？拨动下方对称轴滑块看看！',
                '【L2 搭桥】动轴定区间必分三段画草图：① 轴在区间左 (h < 1)；② 轴在区间内 (1 ≤ h ≤ 4)；③ 轴在区间右 (h > 4)。',
                '【L3 留白】当 h < 1 时在 x=1 取最小得 h=-1(合题)；当 h > 4 时在 x=4 取最小 (4-h)²-1=3 ⇒ h=___？'
              ],
              variantQuestion: '【同源变式门禁】若二次函数 y = (x - m)² + 1 在区间 x ∈ [0, 3] 上的最小值为 5，请在草稿纸分三段求出实数 m 的所有值。',
              variantAnswerCheck: 'm = -2 或 m = 5',
              ironRule: '遇含参对称轴先画轴左·轴中·轴右三段图，算出参数必代回前提区间验真伪！',
              status: 'GUIDED',
              hasParabolaBoard: true,
              stability: 1.8,
              difficulty: 5.8,
              attemptRounds: 0,
              relapseCount: 1,
              examVerifiedScore: 0,
              photo: '',
              scratchPhoto: '',
              createdAt: E.todayStr(-2),
              lastReviewedAt: E.todayStr(-2),
              nextReview: today
            },
            {
              id: 'm_j1_hist1',
              subject: '历史',
              nodeId: 'jh_mat',
              prereqName: '长文中心思想概括与提取',
              topic: '商鞅变法材料题四步踩分',
              cause: '脱离材料原话纯靠默写',
              cleanStem: '阅读秦国竹简史料，结合所学简析商鞅变法在政治与军事上的核心举措及历史影响（6分）。',
              rawWorkLine1: '已得分点：答出奖励军功、增强秦军战斗力（+3分）',
              wrongLineDiagnosis: '漏得分点（-3分）：材料“聚为县，置令丞”未映射为教材标准术语【推行县制，加强中央集权】！',
              hints: [
                '【L1 指路】圈出材料原话里的“聚为县，置令丞”，对应课本哪项地方行政制度？',
                '【L2 搭桥】历史材料题铁律：一句材料关键词 → 映射一个课本专有名词 → 跟一句对国家治理的作用。',
                '【L3 留白】政治举措：确立县制，由国君直接任免官吏，作用是加强了中央集权。'
              ],
              variantQuestion: '【材料踩分变式】材料：“废井田，开阡陌，民得买卖”——请按「材料提炼 → 教材术语 → 经济作用」三步写出答案（4分）。',
              variantAnswerCheck: '废除井田制允许土地自由买卖；承认封建土地私有，促进农业生产发展。',
              ironRule: '政史材料大题不准空背书：先圈材料句号，每句映射一个课本术语再分点标①②③！',
              status: 'GUIDED',
              hasParabolaBoard: false,
              stability: 2.0,
              difficulty: 5.0,
              attemptRounds: 0,
              relapseCount: 1,
              examVerifiedScore: 0,
              photo: '',
              scratchPhoto: '',
              createdAt: E.todayStr(-3),
              lastReviewedAt: E.todayStr(-3),
              nextReview: today
            },
            {
              id: 'm_j1_math0',
              subject: '数学',
              nodeId: 'jm_eq2',
              prereqName: '整式化简',
              topic: '配方法提取系数常数补偿',
              cause: '运算/符号/移项失误',
              cleanStem: '用配方法将 2x² - 8x + 3 化为顶点式 a(x - h)² + k。',
              rawWorkLine1: '已提取二次项系数 2(x² - 4x) + 3',
              wrongLineDiagnosis: '括号内 +4 配方后，括号外漏乘系数 2（应减去 2×4 = 8）。',
              hints: ['二次项系数不为 1 时，括号外补偿必须乘上所提系数！'],
              variantQuestion: '用配方法将 y = 3x² - 6x + 1 化为顶点式。',
              variantAnswerCheck: 'y = 3(x - 1)² - 2',
              ironRule: '二次项系数不为 1 时，先提系数并在括号外双倍补偿常数项！',
              status: 'IMMUNIZED',
              hasParabolaBoard: false,
              stability: 24.0,
              difficulty: 4.1,
              attemptRounds: 1,
              relapseCount: 0,
              examVerifiedScore: 6,
              photo: '',
              scratchPhoto: '',
              createdAt: E.todayStr(-18),
              lastReviewedAt: E.todayStr(-5),
              nextReview: E.todayStr(20)
            }
          ],
          // 初中全 9 科完整记录（已开考7科+超前自测理化全可见！）
          exams: [
            { id: 'ex1', title: '阶段综合', subject: '英语', score: 94, full: 100, date: E.todayStr(-14) },
            { id: 'ex2', title: '阶段综合', subject: '数学', score: 91, full: 100, date: E.todayStr(-14) },
            { id: 'ex3', title: '阶段综合', subject: '生物', score: 90, full: 100, date: E.todayStr(-14) },
            { id: 'ex4', title: '超前自测', subject: '物理', score: 89, full: 100, date: E.todayStr(-14) },
            { id: 'ex5', title: '阶段综合', subject: '地理', score: 88, full: 100, date: E.todayStr(-14) },
            { id: 'ex6', title: '阶段综合', subject: '语文', score: 86, full: 100, date: E.todayStr(-14) },
            { id: 'ex7', title: '阶段综合', subject: '道法', score: 85, full: 100, date: E.todayStr(-14) },
            { id: 'ex8', title: '入门预习', subject: '化学', score: 87, full: 100, date: E.todayStr(-14) },
            { id: 'ex9', title: '阶段综合', subject: '历史', score: 76, full: 100, date: E.todayStr(-14) }
          ]
        },
        {
          id: 'stu_g1',
          name: '林知微 · 小一',
          stage: 'elem_low',
          goal: '保护好奇心与数感算理 · 每天睡足 10 小时与户外跑跳',
          targetExamDate: '',
          freezeShield: false,
          freezeDays: 0,
          manualMelt: false,
          verifiedGainScore: 0,
          wellness: { date: today, sleep: 10.2, sport: 65, mood: 'good' },
          peRecord: { val: 118 },
          selfStudyPassed: [],
          essays: [],
          postMortem: { dontKnow: 1, halfStuck: 1, carelessStrategy: 1 },
          flashcards: [
            { id: 'fc_g1', subject: '语文', term: '春风吹 夏雨落', context: '一年级识字朗读：区分“吹”（口字旁，用嘴吹气）与“落”（草字头）', stability: 3.0, difficulty: 3.5, lastReviewedAt: E.todayStr(-1) },
            { id: 'fc_g2', subject: '英语', term: 'apple and banana', context: '一年级自然拼读：感受首字母 a 与 b 的发音口型', stability: 2.8, difficulty: 3.2, lastReviewedAt: E.todayStr(-1) }
          ],
          occlusions: [
            { id: 'oc_g1', title: '一年级科学自然 · 小植物身体四部位', q1: '藏在泥土里吸收水分和营养的是 →', a1: '根（像小吸管抓牢泥土）', q2: '张开绿巴掌晒太阳制造养料的是 →', a2: '叶（光合作用小工厂）' },
            { id: 'oc_g2', title: '一年级语文识字 · 形近偏旁翻翻卡', q1: '用嘴巴呼气，“吹”字的偏旁是 →', a1: '口字旁（口 + 欠 = 吹）', q2: '跟水有关的字（江、河、湖）偏旁是 →', a2: '三点水（氵）' }
          ],
          mistakes: [
            {
              id: 'm_g1_1',
              subject: '数学',
              nodeId: 'em_num20',
              prereqName: '10的分与合',
              topic: '20以内退位减法破十法',
              cause: '概念/定理本质偏差',
              cleanStem: '树上有 13 只小鸟，飞走了 5 只，还剩几只？请把“怎么先从 10 里面借”讲给糊涂小熊听！',
              rawWorkLine1: '知道列式 13 - 5',
              wrongLineDiagnosis: '把个位倒着相减算成了 13 - 5 = 12（用 5 减 3 得 2，十位 1 照抄）。',
              hints: [
                '先看个位 3 颗松果不够拿走 5 颗，把整捆 10 颗拆开拿走 5 颗还剩几颗呀？',
                '盒子里剩下的 5 颗，再加上外面原本的 3 颗，一共是几颗？'
              ],
              variantQuestion: '【讲给小熊听】14 颗草莓吃掉 6 颗，先用 10 减 6 得几，再加几？',
              variantAnswerCheck: '10 - 6 = 4，4 + 4 = 8',
              ironRule: '个位不够减，拆开整捆十，十减完再把零头加回来！',
              status: 'GUIDED',
              hasParabolaBoard: false,
              stability: 2.2,
              difficulty: 4.0,
              attemptRounds: 0,
              relapseCount: 0,
              examVerifiedScore: 0,
              photo: '',
              scratchPhoto: '',
              createdAt: E.todayStr(-1),
              lastReviewedAt: E.todayStr(-1),
              nextReview: today
            }
          ],
          exams: []
        },
        {
          id: 'stu_s1',
          name: '陈知远 · 高一',
          stage: 'senior',
          goal: '跨越初高数理断崖 · 严抓 3+1+2 选科优势与规范步骤分',
          targetExamDate: E.todayStr(12),
          freezeShield: false,
          freezeDays: 0,
          manualMelt: false,
          verifiedGainScore: 11,
          wellness: { date: today, sleep: 8.0, sport: 45, mood: 'normal' },
          peRecord: { val: 88 },
          selfStudyPassed: [],
          essays: [],
          postMortem: { dontKnow: 5, halfStuck: 7, carelessStrategy: 8 },
          flashcards: [
            { id: 'fc_s1', subject: '英语', term: 'be exposed to', context: '高考七选五：Children exposed to bilingual environments adapt faster.（注意 to 为介词）', stability: 1.9, difficulty: 5.4, lastReviewedAt: E.todayStr(-2) }
          ],
          occlusions: [
            { id: 'oc_s1', title: '高一物理 · 斜面受力正交分解', q1: '沿倾角 θ 斜面匀速下滑，滑动摩擦力 f =', a1: 'mg·sinθ（且等于 μ·mg·cosθ）', q2: '撤去外力沿粗糙斜面上滑，加速度 a =', a2: 'g·(sinθ + μ·cosθ)' },
            { id: 'oc_s2', title: '高一化学 · 氧化还原电子转移口诀', q1: '还原剂化合价升高，电子得失为 →', a1: '失去电子，发生氧化反应', q2: '氧化剂化合价降低，电子得失为 →', a2: '得到电子，发生还原反应' }
          ],
          mistakes: [
            {
              id: 'm_s1_1',
              subject: '数学',
              nodeId: 'sm_fn_prop',
              prereqName: '二次函数对称轴、顶点与区间最值',
              topic: '复合函数单调性与定义域锁',
              cause: '审题漏隐含条件/定义域',
              cleanStem: '求函数 f(x) = ln(x² - 2x - 3) 的单调递增区间。',
              rawWorkLine1: '求内层二次函数 u = x² - 2x - 3 对称轴为 x = 1',
              wrongLineDiagnosis: '第 2 行断层：直接答 [1, +∞)，漏了对数真数必须大于 0（x < -1 或 x > 3）的定义域硬约束！',
              hints: [
                '【L1 指路】函数求单调区间第一铁律是什么？ln(u) 对真数 u 有什么硬约束？',
                '【L2 搭桥】先解 x² - 2x - 3 > 0 得定义域 (-∞, -1) ∪ (3, +∞)，再取它与 [1, +∞) 的交集！',
                '【L3 留白】取交集后，真正合法的单调递增区间是 (3, +∞)（端点 3 真数为0不可取等）。'
              ],
              variantQuestion: '【高一防坑变式】若函数 f(x) = log_{0.5}(x² - 4x + 3)，求其单调递增区间（注意底数 0.5 < 1 同增异减 + 真数 > 0！）。',
              variantAnswerCheck: '真数 > 0 得 x < 1 或 x > 3；底数 0.5 递减故取内层递减即 (-∞, 1)。',
              ironRule: '凡遇对数根式分式，落笔第 0 步先写定义域，一切单调区间必须在定义域内取交集！',
              status: 'GUIDED',
              hasParabolaBoard: true,
              stability: 1.7,
              difficulty: 6.4,
              attemptRounds: 0,
              relapseCount: 1,
              examVerifiedScore: 0,
              photo: '',
              scratchPhoto: '',
              createdAt: E.todayStr(-1),
              lastReviewedAt: E.todayStr(-1),
              nextReview: today
            }
          ],
          // 高中全 9 科完整记录（供 3+1+2 选科 ROI 全景对比）
          exams: [
            { id: 'exs1', title: '高一月考', subject: '英语', score: 132, full: 150, date: E.todayStr(-10) },
            { id: 'exs2', title: '高一月考', subject: '化学', score: 87, full: 100, date: E.todayStr(-10) },
            { id: 'exs3', title: '高一月考', subject: '生物', score: 86, full: 100, date: E.todayStr(-10) },
            { id: 'exs4', title: '高一月考', subject: '语文', score: 121, full: 150, date: E.todayStr(-10) },
            { id: 'exs5', title: '高一月考', subject: '数学', score: 118, full: 150, date: E.todayStr(-10) },
            { id: 'exs6', title: '高一月考', subject: '地理', score: 81, full: 100, date: E.todayStr(-10) },
            { id: 'exs7', title: '高一月考', subject: '政治', score: 79, full: 100, date: E.todayStr(-10) },
            { id: 'exs8', title: '高一月考', subject: '历史', score: 77, full: 100, date: E.todayStr(-10) },
            { id: 'exs9', title: '高一月考', subject: '物理', score: 74, full: 100, date: E.todayStr(-10) }
          ]
        }
      ]
    };
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version >= 33 && Array.isArray(parsed.students)) return parsed;
      }
      // Migrate API Key if user already entered one in v3.2
      const oldRaw = localStorage.getItem(OLD_DB_KEY);
      const seed = createSeedDB();
      if (oldRaw) {
        const oldObj = JSON.parse(oldRaw);
        if (oldObj && oldObj.api && oldObj.api.apiKey) {
          seed.api = oldObj.api;
        }
      }
      saveDB(seed);
      return seed;
    } catch (_) {
      const seed = createSeedDB();
      saveDB(seed);
      return seed;
    }
  }

  function saveDB(nextDb) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(nextDb));
      if (P && P.mirrorSaveVault) P.mirrorSaveVault(nextDb);
    } catch (_) {
      showToast('存储空间将满，建议导出备份清理旧图');
    }
  }

  let db = loadDB();

  const ui = {
    tab: 'star',
    lastTabAnimated: '',
    subjectFilter: '全部',
    butterflyMode: 'heal',
    butterflyDay: 10,
    selectedStarNodeId: null,
    activeMistakeId: null,
    xraySplit: 58,
    axisH: 2.6,
    hintIdx: 0,
    showSealCeremonyFor: null,
    showAddMistakeForm: false,
    showScoreEditor: false,
    pendingPhotoData: '',
    pendingVariantPhotoData: '',
    fireflyTaken: 5,
    occlRevealed: {},
    dictationRunning: false,
    dictationStatusText: '',
    probeStep: 0,
    probeSelectedIdx: -1,
    probeFeedback: '',
    showPaperPreview: false,
    showChroniclePreview: false,
    sceneOverride: 'auto',
    labSubTab: 'sonic',
    selfStudyIdx: 0,
    selfStudyMsg: '',
    paceSecLeft: 300,
    paceTimerId: null,
    teacherNoteVisible: false,
    starAnimFrame: null
  };

  function curStudent() {
    return db.students.find(s => s.id === db.activeStudentId) || db.students[0];
  }

  function showToast(msg) {
    const el = document.getElementById('zwToast');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { el.style.display = 'none'; }, 2800);
  }

  function applyTheme() {
    const isObs = db.theme !== 'washi';
    document.body.classList.toggle('theme-obsidian', isObs);
    document.body.classList.toggle('theme-washi', !isObs);
    const btn = document.getElementById('themeBtn');
    if (btn) btn.textContent = isObs ? '宣纸' : '玄玉';
    const meta = document.getElementById('metaThemeColor');
    if (meta) meta.setAttribute('content', isObs ? '#080D0C' : '#F5F3EB');
  }

  function fmtPaceClock(sec) {
    const m = String(Math.floor(Math.max(0, sec) / 60)).padStart(2, '0');
    const s = String(Math.max(0, sec) % 60).padStart(2, '0');
    return `⏱ ${m}:${s} ${ui.paceTimerId ? '⏸' : '▶'}`;
  }

  // --- 2. 粒子爆发庆祝特效 ---
  function fireStardustBurst() {
    const cv = document.getElementById('burstCanvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = cv.clientWidth * dpr;
    cv.height = cv.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const W = cv.clientWidth;
    const H = cv.clientHeight;
    const pts = Array.from({ length: 48 }, () => {
      const a = Math.random() * Math.PI * 2;
      const s = 2 + Math.random() * 5.2;
      return {
        x: W * 0.5,
        y: H * 0.46,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 1.6,
        r: 1.8 + Math.random() * 2.6,
        alpha: 1,
        col: Math.random() > 0.35 ? '#FBBF24' : (Math.random() > 0.5 ? '#34D399' : '#FB7185')
      };
    });

    function step() {
      ctx.clearRect(0, 0, W, H);
      let alive = false;
      pts.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.12;
        p.alpha -= 0.022;
        if (p.alpha > 0) {
          alive = true;
          ctx.globalAlpha = p.alpha;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.col;
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;
      if (alive) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // --- 3. 同心三环 SVG ---
  function renderHealthRingsSVG(stu, stageCfg, circuitBroken) {
    const sleepPct = Math.min(1, Number(stu.wellness.sleep || 0) / Math.max(1, stageCfg.sleepTarget));
    const sportPct = Math.min(1, Number(stu.wellness.sport || 0) / Math.max(1, stageCfg.sportTarget));
    const loadPct = circuitBroken || stu.manualMelt ? 0.24 : 0.58;
    const c1 = 2 * Math.PI * 29;
    const c2 = 2 * Math.PI * 21;
    const c3 = 2 * Math.PI * 13;
    const trk = db.theme === 'washi' ? 'rgba(20,28,24,0.09)' : 'rgba(255,255,255,0.09)';

    return `
      <svg width="74" height="74" viewBox="0 0 74 74" style="transform:rotate(-90deg); flex-shrink:0;">
        <circle cx="37" cy="37" r="29" fill="none" stroke="${trk}" stroke-width="5.5" />
        <circle cx="37" cy="37" r="29" fill="none" stroke="#10B981" stroke-width="5.5" stroke-linecap="round"
                stroke-dasharray="${c1.toFixed(1)}" stroke-dashoffset="${(c1 * (1 - sleepPct)).toFixed(1)}" />
        <circle cx="37" cy="37" r="21" fill="none" stroke="${trk}" stroke-width="5.5" />
        <circle cx="37" cy="37" r="21" fill="none" stroke="#F59E0B" stroke-width="5.5" stroke-linecap="round"
                stroke-dasharray="${c2.toFixed(1)}" stroke-dashoffset="${(c2 * (1 - sportPct)).toFixed(1)}" />
        <circle cx="37" cy="37" r="13" fill="none" stroke="${trk}" stroke-width="5.5" />
        <circle cx="37" cy="37" r="13" fill="none" stroke="${circuitBroken || stu.manualMelt ? '#38BDF8' : '#F43F5E'}" stroke-width="5.5" stroke-linecap="round"
                stroke-dasharray="${c3.toFixed(1)}" stroke-dashoffset="${(c3 * (1 - loadPct)).toFixed(1)}" />
      </svg>
    `;
  }

  // --- 4. 60fps 100% 真数据实时驱动先修星图（录题/破壁/FSRS衰减/真考金印/9科切换全实时联动） ---
  function buildLiveStarNodeIds(stu) {
    // 1) 若选定具体单科，展示该科完整先修链
    if (ui.subjectFilter !== '全部') {
      const subNodes = C.KNOWLEDGE_DAG.filter(n => n.subject === ui.subjectFilter);
      if (subNodes.length) return subNodes.slice(0, 7).map(n => n.id);
    }

    // 2) 「全部」全景态：优先动态抽取孩子真实活跃错题节点 + 其上游先修节点 + 下游后继节点 + 已免疫金印节点！
    const dynamicSet = [];
    const pushUnique = (id) => {
      if (id && C.NODE_MAP.has(id) && !dynamicSet.includes(id) && dynamicSet.length < 7) {
        dynamicSet.push(id);
      }
    };

    // (a) 孩子当前待破壁/复发错题 & 上游先修根基 + 下游被阻断章节
    (stu.mistakes || []).filter(m => m.status !== 'IMMUNIZED').forEach(m => {
      if (m.nodeId) {
        const node = C.NODE_MAP.get(m.nodeId);
        if (node && node.prereq) pushUnique(node.prereq);
        pushUnique(m.nodeId);
        const child = C.KNOWLEDGE_DAG.find(x => x.prereq === m.nodeId);
        if (child) pushUnique(child.id);
      }
    });

    // (b) 成绩偏低预警学科的核心节点自动浮上星图
    const exams = stu.exams || [];
    if (exams.length >= 2) {
      const avg = exams.reduce((s, e) => s + (e.score / Math.max(1, e.full)) * 100, 0) / exams.length;
      exams.forEach(e => {
        if (avg - (e.score / Math.max(1, e.full)) * 100 >= 8) {
          const weakNode = C.KNOWLEDGE_DAG.find(n => n.subject === e.subject && n.stage === stu.stage)
            || C.KNOWLEDGE_DAG.find(n => n.subject === e.subject);
          if (weakNode) pushUnique(weakNode.id);
        }
      });
    }

    // (c) 已盖真考金印或已过变式的节点
    (stu.mistakes || []).filter(m => m.status === 'IMMUNIZED').forEach(m => pushUnique(m.nodeId));

    // (d) 补齐本学段主干星位至饱满星系
    const fallbackByStage = {
      elem_low: ['em_num20', 'em_muldiv', 'ec_read1', 'ee_phonics'],
      elem_high: ['em_frac', 'em_ratio', 'em_area', 'ec_read2', 'ee_sent'],
      junior: ['em_frac', 'jm_alg', 'jm_eq2', 'jm_fn2', 'sm_fn_prop', 'jh_mat', 'je_clause'],
      senior: ['jm_fn2', 'sm_fn_prop', 'sm_exp_log', 'sm_deriv', 'sp_newton', 'se_read_wr', 'sc_redox']
    };
    (fallbackByStage[stu.stage] || fallbackByStage.junior).forEach(pushUnique);
    return dynamicSet;
  }

  function mountConstellationCanvas(stu) {
    if (ui.starAnimFrame) cancelAnimationFrame(ui.starAnimFrame);
    const cv = document.getElementById('liveStarCanvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = cv.clientWidth * dpr;
    cv.height = cv.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const starIds = buildLiveStarNodeIds(stu);
    const today = E.todayStr(0);

    const layout7 = [
      { rx: 0.16, ry: 0.50 },
      { rx: 0.33, ry: 0.24 },
      { rx: 0.50, ry: 0.48 },
      { rx: 0.67, ry: 0.22 },
      { rx: 0.84, ry: 0.46 },
      { rx: 0.34, ry: 0.77 },
      { rx: 0.68, ry: 0.77 }
    ];
    const layout4 = [
      { rx: 0.20, ry: 0.36 },
      { rx: 0.52, ry: 0.28 },
      { rx: 0.80, ry: 0.42 },
      { rx: 0.46, ry: 0.74 }
    ];
    const coords = starIds.length <= 4 ? layout4 : layout7;

    const stars = starIds.map((id, idx) => {
      const node = C.NODE_MAP.get(id) || { id, subject: '数学', short: id.slice(0, 4), name: id, prereq: null };
      const c = coords[idx % coords.length];
      return { ...node, rx: c.rx, ry: c.ry, label: node.short || node.name.slice(0, 4) };
    });

    const starIndex = new Map(stars.map((s, i) => [s.id, i]));
    const edges = [];
    stars.forEach((s, idx) => {
      if (s.prereq && starIndex.has(s.prereq)) {
        edges.push([starIndex.get(s.prereq), idx]);
      } else if (idx > 0 && idx < Math.min(5, stars.length)) {
        edges.push([idx - 1, idx]);
      }
    });

    let tick = 0;
    function drawLoop() {
      if (!document.getElementById('liveStarCanvas')) return;
      tick += 0.024;
      const W = cv.clientWidth;
      const H = cv.clientHeight;
      ctx.clearRect(0, 0, W, H);

      const sim = E.simulateButterfly(stu, ui.butterflyMode, ui.butterflyDay);
      const mistakesByNode = {};
      (stu.mistakes || []).forEach(m => {
        if (m.nodeId) {
          if (!mistakesByNode[m.nodeId]) mistakesByNode[m.nodeId] = [];
          mistakesByNode[m.nodeId].push(m);
        }
      });

      edges.forEach(([i, j], eIdx) => {
        const a = stars[i], b = stars[j];
        const x1 = a.rx * W, y1 = a.ry * H;
        const x2 = b.rx * W, y2 = b.ry * H;
        const bMistakes = mistakesByNode[b.id] || [];
        const hasOpenFlaw = bMistakes.some(m => m.status === 'NEW' || m.status === 'GUIDED');
        const broken = (ui.butterflyMode === 'drift' && sim.infectedNodes.has(b.id)) || (hasOpenFlaw && ui.butterflyDay < 5);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2 - 8;
        ctx.quadraticCurveTo(cx, cy, x2, y2);
        ctx.lineWidth = 1.7;
        if (broken) ctx.setLineDash([4, 4]);
        ctx.strokeStyle = broken ? 'rgba(244, 63, 94, 0.62)' : 'rgba(16, 185, 129, 0.40)';
        ctx.stroke();
        ctx.restore();

        const p = (tick * 0.42 + eIdx * 0.27) % 1;
        const px = (1 - p) * (1 - p) * x1 + 2 * (1 - p) * p * cx + p * p * x2;
        const py = (1 - p) * (1 - p) * y1 + 2 * (1 - p) * p * cy + p * p * y2;
        ctx.beginPath();
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = broken ? '#FB7185' : '#6EE7B7';
        ctx.fill();
      });

      stars.forEach(s => {
        const x = s.rx * W, y = s.ry * H;
        const mList = mistakesByNode[s.id] || [];
        const hasRelapse = mList.some(m => m.status !== 'IMMUNIZED' && m.status !== 'FSRS_ACTIVE' && (m.relapseCount || 0) >= 1);
        const hasOpen = mList.some(m => m.status === 'NEW' || m.status === 'GUIDED');
        const hasFSRSLow = mList.some(m => m.status === 'FSRS_ACTIVE' && E.computeRetrievability(m, today, stu.freezeDays) < 0.85);
        const isGoldImmune = mList.length > 0 && mList.every(m => m.status === 'IMMUNIZED');
        const isInfected = ui.butterflyMode === 'drift' && sim.infectedNodes.has(s.id);

        // Real-time 4-color data state!
        let col = '#10B981';
        let glow = 'rgba(16,185,129,0.32)';
        let pulsing = false;

        if (isInfected || (hasRelapse && ui.butterflyMode !== 'heal')) {
          col = '#F43F5E'; // 朱砂红：复发或拖延连锁断链
          glow = 'rgba(244,63,94,0.55)';
          pulsing = true;
        } else if (hasOpen || hasFSRSLow) {
          // 若在「及时焊死」推演且天数 >= 12，预演它被修好变绿的效果；日常默认实时闪烁琥珀黄提醒待破壁！
          if (ui.butterflyMode === 'heal' && ui.butterflyDay >= 26) {
            col = '#34D399';
            glow = 'rgba(52,211,153,0.46)';
          } else {
            col = '#F59E0B'; // 琥珀呼吸星：真实待破壁微瑕 / FSRS 濒忘提醒
            glow = 'rgba(245,158,11,0.56)';
            pulsing = true;
          }
        }

        const pulse = pulsing ? (1 + Math.sin(tick * 2.6) * 0.24) : 1;
        const grad = ctx.createRadialGradient(x, y, 1, x, y, 19 * pulse);
        grad.addColorStop(0, glow);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, 19 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Gold outer halo ring for真考金印永久免疫节点!
        if (isGoldImmune) {
          ctx.beginPath();
          ctx.arc(x, y, 10.5, 0, Math.PI * 2);
          ctx.strokeStyle = '#FBBF24';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(x, y, pulsing ? 6.8 : 5.6, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, 2.1, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        ctx.font = '600 10.5px "PingFang SC", "Microsoft YaHei", sans-serif';
        const tw = ctx.measureText(s.label).width;
        const pw = tw + 10;
        const py = y + 10;
        ctx.fillStyle = 'rgba(8, 14, 13, 0.78)';
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(x - pw / 2, py, pw, 16, 6);
        } else {
          ctx.rect(x - pw / 2, py, pw, 16);
        }
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.fillStyle = pulsing ? '#FDE68A' : '#EAF3EF';
        ctx.fillText(s.label, x, py + 11.5);
      });

      ui.starAnimFrame = requestAnimationFrame(drawLoop);
    }

    cv.onclick = (ev) => {
      const r = cv.getBoundingClientRect();
      const mx = ev.clientX - r.left;
      const my = ev.clientY - r.top;
      let hit = null, best = 999;
      stars.forEach(s => {
        const d = Math.hypot(s.rx * r.width - mx, s.ry * r.height - my);
        if (d < 36 && d < best) { best = d; hit = s; }
      });
      if (hit) {
        ui.selectedStarNodeId = hit.id;
        const linkedMistake = (stu.mistakes || []).find(m => m.nodeId === hit.id);
        if (linkedMistake) {
          ui.activeMistakeId = linkedMistake.id;
          ui.tab = 'xray';
          showToast(`已直达「${hit.name}」X光破壁舱`);
          renderView(true);
        } else {
          showToast(`「${hit.subject} · ${hit.name}」先修稳固`);
        }
      }
    };

    drawLoop();
  }

  function buildParabolaSVG(h) {
    const mapX = x => 16 + ((x + 0.2) / 5.4) * 290;
    const mapY = y => 110 - ((y + 1.3) / 7.0) * 94;
    const full = [], seg = [];
    for (let x = -0.1; x <= 5.1; x += 0.1) {
      const y = (x - h) * (x - h) - 1;
      if (y <= 5.9) full.push(`${mapX(x).toFixed(1)},${mapY(y).toFixed(1)}`);
    }
    for (let x = 1; x <= 4.01; x += 0.08) {
      const y = (x - h) * (x - h) - 1;
      seg.push(`${mapX(x).toFixed(1)},${mapY(y).toFixed(1)}`);
    }
    const minX = h < 1 ? 1 : (h > 4 ? 4 : h);
    const minY = (minX - h) * (minX - h) - 1;
    const label = h < 1 ? '轴在区间左 → x=1 取最小' : (h > 4 ? '轴在区间右 → x=4 取最小' : `轴落入 [1,4] → 顶点 x=${h.toFixed(1)} 最小`);

    return `
      <svg viewBox="0 0 322 124" style="width:100%; height:120px; display:block;">
        <rect x="${mapX(1)}" y="8" width="${mapX(4) - mapX(1)}" height="104" rx="6" fill="rgba(16,185,129,0.13)" />
        <line x1="${mapX(h)}" y1="8" x2="${mapX(h)}" y2="112" stroke="#F59E0B" stroke-width="1.5" stroke-dasharray="3 3" />
        <polyline fill="none" stroke="rgba(148,163,184,0.38)" stroke-width="1.5" points="${full.join(' ')}" />
        <polyline fill="none" stroke="#10B981" stroke-width="3" stroke-linecap="round" points="${seg.join(' ')}" />
        <circle cx="${mapX(minX)}" cy="${mapY(minY)}" r="5.2" fill="#F43F5E" stroke="#FFFFFF" stroke-width="1.5" />
        <text x="161" y="20" font-size="11" font-weight="700" fill="#10B981" text-anchor="middle">${label}</text>
      </svg>
    `;
  }

  function syncHeaderAndDock() {
    const stu = curStudent();
    const stageCfg = C.getStageConfig(stu.stage);
    const sel = document.getElementById('studentSwitcher');
    if (sel) {
      sel.innerHTML = db.students.map(s => `<option value="${s.id}" ${s.id === stu.id ? 'selected' : ''}>${s.name}</option>`).join('');
    }
    const sub = document.getElementById('topBrandSub');
    if (sub) {
      const daysLeft = stu.targetExamDate ? E.diffDays(E.todayStr(0), stu.targetExamDate) : 0;
      sub.textContent = stageCfg.hideRanking
        ? stageCfg.shortLabel + ' · 保护好奇与睡眠'
        : `${stageCfg.shortLabel}${daysLeft > 0 ? ` · 距考${daysLeft}天` : ''}`;
    }
    document.querySelectorAll('.dock-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === ui.tab);
    });
    applyTheme();
  }

  // Preserve scrollTop and only animate tab-enter when actually switching tabs!
  function renderView(animateTab = false) {
    syncHeaderAndDock();
    const stu = curStudent();
    const today = E.todayStr(0);
    const radar = R.analyzeStudent(stu, today);
    const stageCfg = radar.stageCfg;
    const mount = document.getElementById('viewScroll');
    const prevScroll = animateTab ? 0 : mount.scrollTop;

    if (ui.tab === 'star') {
      renderStarDesk(mount, stu, stageCfg, radar, today, animateTab);
    } else if (ui.tab === 'xray') {
      renderXRaySurgical(mount, stu, stageCfg, radar, today, animateTab);
    } else if (ui.tab === 'lab') {
      renderSonicLab(mount, stu, stageCfg, today, animateTab);
    } else if (ui.tab === 'advisor') {
      renderAdvisorAndPaper(mount, stu, stageCfg, radar, today, animateTab);
    }

    mount.scrollTop = prevScroll;
  }

  // ================== TAB 1: 星图书桌 ==================
  function renderStarDesk(mount, stu, stageCfg, radar, today, animateTab) {
    const activeScene = P.resolveSceneMode(stu, ui.sceneOverride, today);
    const peCfg = P.PE_BENCHMARKS[stu.stage] || P.PE_BENCHMARKS.junior;
    const peVal = (stu.peRecord && stu.peRecord.val) || peCfg.defaultVal;
    const pePct = Math.min(100, Math.round((peVal / Math.max(1, peCfg.target)) * 100));
    const isMelted = radar.circuitBroken || stu.manualMelt || stu.freezeShield;
    const sim = E.simulateButterfly(stu, ui.butterflyMode, ui.butterflyDay);
    const dueCards = (stu.flashcards || []).filter(fc => E.computeRetrievability(fc, today, stu.freezeDays) < 0.91);
    const estMin = stu.freezeShield ? 0 : (isMelted ? 12 : (stageCfg.id === 'elem_low' ? 16 : 32));
    const enterCls = animateTab ? 'tab-enter' : '';

    // Clean 3-column scene switcher (zero wrapping even at 320px!)
    const sceneStripHTML = `
      <div class="grid-3" style="margin-bottom:10px;">
        ${[
          ['weekday', '平日极简'],
          ['weekend', '周末深修'],
          ['pre_exam', '考前定心']
        ].map(([k, lbl]) => `
          <button type="button" class="btn btn-sm ${activeScene === k ? 'btn-jade' : 'btn-ghost'}" data-scene="${k}">
            ${lbl}
          </button>
        `).join('')}
      </div>
    `;

    // All-Subject Horizontal Rail (Every single subject of Elementary 4 / Junior 9 / Senior 9 is visible!)
    const allSubjects = ['全部', ...(stageCfg.subjects || [])];
    const subjectRailHTML = `
      <div class="chip-rail" style="margin-bottom:10px;">
        ${allSubjects.map(sub => {
          const active = ui.subjectFilter === sub;
          return `<button type="button" class="pill-btn" data-sub-filter="${sub}" style="height:28px; padding:0 11px; border-color:${active ? 'var(--jade)' : 'var(--rim)'}; background:${active ? 'var(--jade-glow)' : 'var(--surface)'}; color:${active ? 'var(--jade)' : 'var(--txt-2)'};">${sub}</button>`;
        }).join('')}
      </div>
    `;

    if (activeScene === 'pre_exam') {
      const myRules = (stu.mistakes || []).filter(m => m.ironRule);
      mount.innerHTML = `
        <div class="${enterCls}">
          ${sceneStripHTML}
          <div class="l-card highlight row-between" style="padding:16px;">
            <div class="flex-1-min stack-xs">
              <span class="tag tag-jade">考前48h稳心舱 · 屏蔽新难题</span>
              <div class="h-title">随光环吸气 4 秒 · 呼气 4 秒</div>
              <div class="t-xs">考前夜禁刷生题恐慌，把已焊牢的 ${myRules.length} 条黄金铁律稳稳拿满！</div>
            </div>
            <div class="breath-orb">呼 · 吸</div>
          </div>

          <div class="l-card stack-sm">
            <div class="row-between">
              <span class="h-title">考前 15 分钟亲口避坑铁律单</span>
              <span class="tag tag-gold">定海神针</span>
            </div>
            ${myRules.length ? myRules.map((m, i) => `
              <div class="l-card-sm stack-xs">
                <div class="row-between">
                  <span class="h-sub">${i + 1}. ${m.subject} · ${m.topic}</span>
                  <span class="tag ${m.status === 'IMMUNIZED' ? 'tag-gold' : 'tag-jade'}">${m.status === 'IMMUNIZED' ? '真考金印' : '破壁印'}</span>
                </div>
                <div class="t-xs" style="color:var(--txt-1); font-weight:600;">“${m.ironRule}”</div>
              </div>
            `).join('') : '<div class="t-xs">去 X光破壁舱录下你的第一条避坑铁律吧！</div>'}
          </div>
        </div>
      `;
      mount.querySelectorAll('[data-scene]').forEach(b => {
        b.onclick = () => { ui.sceneOverride = b.getAttribute('data-scene'); renderView(false); };
      });
      return;
    }

    const weekendStudioHTML = activeScene === 'weekend' ? `
      <div class="l-card highlight stack-sm">
        <div class="row-between">
          <span class="h-sub" style="color:var(--gold);">周末自主深修舱</span>
          <span class="tag tag-gold">整块时段</span>
        </div>
        <div class="grid-2">
          <button type="button" class="btn btn-sm btn-ghost" id="btnGoSelfStudy">新课自学破冰</button>
          <button type="button" class="btn btn-sm btn-ghost" id="btnGoEssayShop">作文升格工坊</button>
        </div>
      </div>
    ` : '';

    const kidBlockHTML = stageCfg.id === 'elem_low' ? `
      <div class="l-card highlight stack-sm">
        <div class="row-between">
          <span class="tag tag-gold">萤火虫算理森林</span>
          <span class="t-xs zw-mono" id="ffMathTxt">10 − ${ui.fireflyTaken} + 3 = <strong>${10 - ui.fireflyTaken + 3}</strong></span>
        </div>
        <div class="h-sub">点一点整盒 10 只萤火虫，飞走后把“破十法”讲给小熊听：</div>
        <div class="grid-5">
          ${Array.from({ length: 10 }).map((_, i) => {
            const lit = i >= ui.fireflyTaken;
            return `<button type="button" class="btn btn-sm" data-firefly="${i + 1}" style="background:${lit ? 'linear-gradient(135deg,#10B981,#059669)' : 'var(--surface-subtle)'}; color:${lit ? '#fff' : 'var(--txt-3)'};">${lit ? '✦' : '·'}</button>`;
          }).join('')}
        </div>
        <button type="button" class="btn btn-jade btn-block" data-goto-xray="1">去讲给糊涂小熊听 →</button>
      </div>
    ` : '';

    // Full All-Subject Balance Card (Shows EVERY subject in stageCfg.subjects across Elementary 4 / Junior 9 / Senior 9!)
    const examMap = {};
    (stu.exams || []).forEach(ex => { if (!examMap[ex.subject]) examMap[ex.subject] = ex; });
    const scoredValues = Object.values(examMap).map(ex => Math.round((Number(ex.score) / Math.max(1, Number(ex.full))) * 100));
    const avgScore = scoredValues.length ? Math.round(scoredValues.reduce((a, b) => a + b, 0) / scoredValues.length) : 0;

    const balanceHTML = `
      <div class="l-card stack-sm">
        <div class="row-between">
          <span class="h-sub">${stageCfg.hideRanking ? `全 ${stageCfg.subjects.length} 科素养均衡（无排名焦虑）` : `全 ${stageCfg.subjects.length} 科木桶均衡水位`}</span>
          <div class="row-start" style="gap:5px; flex-shrink:0;">
            ${(!stageCfg.hideRanking && avgScore) ? `<span class="tag tag-subtle">均值 ${avgScore}%</span>` : ''}
            <button type="button" class="pill-btn" id="btnDeskScoreEd" style="height:26px; padding:0 9px; color:var(--jade);">${ui.showScoreEditor ? '收起' : '+ 录分'}</button>
          </div>
        </div>

        ${ui.showScoreEditor ? `
          <div class="l-card-sm stack-xs" style="border-color:var(--jade);">
            <div class="grid-3">
              <select id="deskScSub">
                ${stageCfg.subjects.map(s => `<option value="${s}">${s}</option>`).join('')}
              </select>
              <input type="number" id="deskScVal" placeholder="得分" />
              <input type="number" id="deskScFull" placeholder="满分" value="100" />
            </div>
            <button type="button" class="btn btn-sm btn-jade btn-block" id="btnDeskSaveSc">保存该科最新成绩</button>
          </div>
        ` : ''}

        <div class="stack-xs">
          ${stageCfg.subjects.map((sub, idx) => {
            const ex = examMap[sub];
            const mCnt = (stu.mistakes || []).filter(m => m.subject === sub && m.status !== 'IMMUNIZED').length;
            if (!ex) {
              const kidDefaultPct = stageCfg.hideRanking ? [92, 90, 88, 94][idx % 4] : 0;
              return `
                <div class="row-start" style="font-size:12px; cursor:pointer;" data-sub-filter="${sub}">
                  <span style="width:46px; flex-shrink:0; color:var(--txt-2); white-space:nowrap;">${sub.slice(0, 4)}</span>
                  <div style="flex:1; height:7px; border-radius:99px; background:var(--surface-subtle); overflow:hidden;">
                    ${kidDefaultPct ? `<div style="width:${kidDefaultPct}%; height:100%; border-radius:99px; background:var(--jade);"></div>` : ''}
                  </div>
                  <span class="t-muted" style="width:66px; text-align:right; flex-shrink:0; white-space:nowrap;">${stageCfg.hideRanking ? `稳健·错${mCnt}` : `待录·错${mCnt}`}</span>
                </div>
              `;
            }
            const pct = Math.round((Number(ex.score) / Math.max(1, Number(ex.full))) * 100);
            const warn = !stageCfg.hideRanking && (avgScore - pct >= 8);
            const barCol = warn ? 'var(--gold)' : (pct >= 88 ? 'var(--jade)' : 'var(--txt-3)');
            return `
              <div class="row-start" style="font-size:12px; cursor:pointer;" data-sub-filter="${sub}">
                <span style="width:46px; flex-shrink:0; white-space:nowrap; color:${warn ? 'var(--gold)' : 'var(--txt-2)'}; font-weight:${warn ? '700' : '500'};">${sub.slice(0, 4)}</span>
                <div style="flex:1; height:7px; border-radius:99px; background:var(--surface-subtle); overflow:hidden;">
                  <div style="width:${pct}%; height:100%; border-radius:99px; background:${barCol};"></div>
                </div>
                <span class="zw-mono" style="width:66px; text-align:right; flex-shrink:0; white-space:nowrap; color:${warn ? 'var(--gold)' : 'var(--txt-2)'}; font-weight:${warn ? '700' : '500'};">${stageCfg.hideRanking ? `达标·错${mCnt}` : `${pct}%·错${mCnt}`}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    const filteredPicks = ui.subjectFilter === '全部'
      ? radar.todayPicks
      : (stu.mistakes || []).filter(m => m.subject === ui.subjectFilter && m.status !== 'IMMUNIZED');
    const stepWellNum = String((!isMelted ? filteredPicks.length : 0) + 2).padStart(2, '0');

    mount.innerHTML = `
      <div class="${enterCls}">
        ${sceneStripHTML}
        ${subjectRailHTML}
        ${weekendStudioHTML}

        <!-- 1. 活体先修星图 + 30天蝴蝶效应推演镜 -->
        <div class="l-card highlight" style="padding:12px; background:radial-gradient(120% 100% at 50% 0%, #112520 0%, #090E0D 80%); color:#EDF4F1;">
          <div class="row-between" style="margin-bottom:6px;">
            <div class="row-start flex-1-min" style="font-size:12px; font-weight:700;">
              <span class="pulse-dot" id="simDot" style="background:${ui.butterflyMode === 'heal' ? '#10B981' : '#F43F5E'};"></span>
              <span id="simTitleTxt" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                ${ui.butterflyMode === 'heal' ? '及时焊死微瑕 · 星链一路绿灯' : `拖延第 ${ui.butterflyDay} 天 · 断链 +${sim.collapsedCount} 章`}
              </span>
            </div>
            <span class="zw-mono" id="simSleepTxt" style="font-size:11px; color:#9EB2AA; white-space:nowrap; flex-shrink:0;">睡眠 ${sim.projectedSleep}h</span>
          </div>

          <canvas id="liveStarCanvas" style="width:100%; height:158px; display:block; cursor:pointer;"></canvas>
          <div style="font-size:10.5px; color:#9EB2AA; display:flex; justify-content:space-between; padding-top:3px;">
            <span>🟠琥珀:待破壁  🔴朱砂:断链  🟢翡翠:已通  🟡金环:真考免疫</span>
            <span>点星直达</span>
          </div>

          <div class="row-between" style="margin-top:8px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.1); gap:6px;">
            <div class="row-start" style="gap:5px; flex-shrink:0;">
              <button type="button" class="btn btn-sm ${ui.butterflyMode === 'heal' ? 'btn-jade' : 'btn-ghost'}" id="btnSimHeal" style="min-height:28px; padding:3px 9px;">及时焊死</button>
              <button type="button" class="btn btn-sm ${ui.butterflyMode === 'drift' ? 'btn-crimson' : 'btn-ghost'}" id="btnSimDrift" style="min-height:28px; padding:3px 9px; color:#FCA5A5;">拖延推演</button>
            </div>
            <div class="row-start flex-1-min" style="gap:5px;">
              <input type="range" id="simDaySlider" min="1" max="30" value="${ui.butterflyDay}" />
              <span class="zw-mono" id="simDayTxt" style="font-size:11px; width:34px; text-align:right; flex-shrink:0;">${ui.butterflyDay}天</span>
            </div>
          </div>
        </div>

        <!-- 2. 护心同心三环 & 大字号今日减负耗时（分钟绝不竖排折断） -->
        <div class="l-card row-between">
          <div class="flex-1-min stack-xs">
            <div class="t-xs">今日靶向耗时 · 搞定即休绝不加题</div>
            <div class="row-start" style="flex-wrap:wrap; gap:6px;">
              <span style="display:inline-flex; align-items:baseline; gap:4px; white-space:nowrap;">
                <span class="hero-metric">${estMin}</span>
                <span style="font-size:13px; font-weight:700; color:var(--txt-2);">分钟</span>
              </span>
              <span class="tag ${isMelted ? 'tag-gold' : 'tag-jade'}">${stu.freezeShield ? '休整盾冻结' : (isMelted ? '护心保底档' : '抵周末2张卷')}</span>
            </div>
            <div class="t-muted">外环睡眠 ${stu.wellness.sleep}h · 中环运动 ${stu.wellness.sport}m · 内环负荷</div>
            <div class="row-start" style="padding-top:4px; gap:6px;">
              <button type="button" class="btn btn-sm btn-ghost" id="btnToggleMelt">${stu.manualMelt ? '✓ 已开熔断' : '作业多熔断'}</button>
              <button type="button" class="btn btn-sm btn-ghost" id="btnToggleShield">${stu.freezeShield ? '✓ 休整盾开' : '请假休整盾'}</button>
            </div>
          </div>
          ${renderHealthRingsSVG(stu, stageCfg, isMelted)}
        </div>

        ${kidBlockHTML}

        <!-- 3. 今晚三步清障流 -->
        <div class="l-card stack-sm">
          <div class="row-between">
            <span class="h-title">今晚靶向清障单${ui.subjectFilter !== '全部' ? `（${ui.subjectFilter}）` : ''}</span>
            <button type="button" class="btn btn-sm btn-jade" id="btnQuickCapture">+ 拍新错题</button>
          </div>

          <div class="l-card-sm row-between" style="cursor:pointer;" id="cardStepFlash">
            <div class="row-start flex-1-min">
              <span class="tag tag-jade">01</span>
              <div class="flex-1-min">
                <div class="h-sub">错题原句声波闪卡（${dueCards.length || stu.flashcards.length} 张）</div>
                <div class="t-xs">FSRS 抗忘点 · 支持自动语音报默</div>
              </div>
            </div>
            <span class="tag tag-subtle">5m →</span>
          </div>

          ${!isMelted ? (filteredPicks.length ? filteredPicks.map((m, idx) => `
            <div class="l-card-sm row-between" style="cursor:pointer; border-color:var(--rim-bright);" data-open-mistake="${m.id}">
              <div class="row-start flex-1-min">
                <span class="tag tag-gold">${String(idx + 2).padStart(2, '0')}</span>
                <div class="flex-1-min">
                  <div class="h-sub" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${m.subject} · ${m.topic}</div>
                  <div class="t-xs">纸笔变式闯关 · 通关盖破壁朱砂印</div>
                </div>
              </div>
              <span class="tag tag-jade">破壁 →</span>
            </div>
          `).join('') : `<div class="l-card-sm t-xs">当前科目到期错题已清零！可点右上角【+ 拍新错题】或切换其它科目。</div>`) : `
            <div class="l-card-sm t-xs" style="color:var(--gold); border-style:dashed;">
              护心保护生效中：大题已封存至【周六 A4 靶向笺】，今晚准时早睡。
            </div>
          `}

          <details class="l-card-sm">
            <summary class="row-between" style="cursor:pointer; list-style:none;">
              <span class="h-sub">${stepWellNum} · 睡眠 (${stu.wellness.sleep}h) & 体育 (${peVal}${peCfg.unit})</span>
              <span class="tag tag-subtle">体测 ${pePct}% ▾</span>
            </summary>
            <div class="t-muted" style="margin-top:6px;">${peCfg.item}</div>
            <div class="grid-3" style="margin-top:8px;">
              <div><div class="t-muted">睡眠(h)</div><input type="number" id="inWellSleep" step="0.5" min="3" max="14" value="${stu.wellness.sleep}" /></div>
              <div><div class="t-muted">运动(m)</div><input type="number" id="inWellSport" step="5" min="0" max="240" value="${stu.wellness.sport}" /></div>
              <div><div class="t-muted">体测值</div><input type="number" id="inPeVal" step="1" min="0" max="500" value="${peVal}" /></div>
            </div>
            <button type="button" class="btn btn-sm btn-jade btn-block" id="btnSaveWell" style="margin-top:8px;">保存睡眠运动与体测进度</button>
          </details>
        </div>

        ${balanceHTML}
      </div>
    `;

    mountConstellationCanvas(stu);

    // Zero-flash in-place slider handler!
    document.getElementById('simDaySlider').oninput = (ev) => {
      ui.butterflyDay = Number(ev.target.value);
      const s2 = E.simulateButterfly(stu, ui.butterflyMode, ui.butterflyDay);
      document.getElementById('simDayTxt').textContent = ui.butterflyDay + '天';
      document.getElementById('simSleepTxt').textContent = '睡眠 ' + s2.projectedSleep + 'h';
      document.getElementById('simTitleTxt').textContent = ui.butterflyMode === 'heal'
        ? '及时焊死微瑕 · 星链一路绿灯'
        : `拖延第 ${ui.butterflyDay} 天 · 断链 +${s2.collapsedCount} 章`;
    };

    document.getElementById('btnSimHeal').onclick = () => { ui.butterflyMode = 'heal'; renderView(false); };
    document.getElementById('btnSimDrift').onclick = () => { ui.butterflyMode = 'drift'; renderView(false); };

    mount.querySelectorAll('[data-sub-filter]').forEach(b => {
      b.onclick = () => { ui.subjectFilter = b.getAttribute('data-sub-filter'); renderView(false); };
    });
    mount.querySelectorAll('[data-scene]').forEach(b => {
      b.onclick = () => { ui.sceneOverride = b.getAttribute('data-scene'); renderView(false); };
    });

    document.getElementById('btnToggleMelt').onclick = () => {
      stu.manualMelt = !stu.manualMelt;
      saveDB(db);
      showToast(stu.manualMelt ? '已开启护心减量熔断' : '已恢复常规靶向节奏');
      renderView(false);
    };
    document.getElementById('btnToggleShield').onclick = () => {
      stu.freezeShield = !stu.freezeShield;
      if (stu.freezeShield) stu.freezeDays = (stu.freezeDays || 0) + 1;
      saveDB(db);
      showToast(stu.freezeShield ? '休整护心盾已开启，队列冻结零惩罚' : '已解除休整盾');
      renderView(false);
    };
    document.getElementById('btnQuickCapture').onclick = () => {
      ui.tab = 'xray';
      ui.showAddMistakeForm = true;
      renderView(true);
    };
    document.getElementById('cardStepFlash').onclick = () => {
      ui.tab = 'lab';
      ui.labSubTab = 'sonic';
      renderView(true);
    };

    const saveWellBtn = document.getElementById('btnSaveWell');
    if (saveWellBtn) {
      saveWellBtn.onclick = () => {
        stu.wellness.sleep = Number(document.getElementById('inWellSleep').value || stageCfg.sleepTarget);
        stu.wellness.sport = Number(document.getElementById('inWellSport').value || stageCfg.sportTarget);
        stu.peRecord = { val: Number(document.getElementById('inPeVal').value || peVal) };
        stu.wellness.date = today;
        saveDB(db);
        showToast('节律与体测进度已更新');
        renderView(false);
      };
    }

    const goSS = document.getElementById('btnGoSelfStudy');
    if (goSS) goSS.onclick = () => { ui.tab = 'lab'; ui.labSubTab = 'selfstudy'; renderView(true); };
    const goES = document.getElementById('btnGoEssayShop');
    if (goES) goES.onclick = () => { ui.tab = 'lab'; ui.labSubTab = 'essay'; renderView(true); };

    mount.querySelectorAll('[data-open-mistake]').forEach(el => {
      el.onclick = () => {
        ui.activeMistakeId = el.getAttribute('data-open-mistake');
        ui.showSealCeremonyFor = null;
        ui.tab = 'xray';
        renderView(true);
      };
    });
    mount.querySelectorAll('[data-firefly]').forEach(el => {
      el.onclick = () => {
        ui.fireflyTaken = Number(el.getAttribute('data-firefly'));
        renderView(false);
      };
    });
    const gotoX = mount.querySelector('[data-goto-xray]');
    if (gotoX) gotoX.onclick = () => { ui.tab = 'xray'; renderView(true); };

    const deskEd = document.getElementById('btnDeskScoreEd');
    if (deskEd) {
      deskEd.onclick = () => { ui.showScoreEditor = !ui.showScoreEditor; renderView(false); };
    }
    const deskSave = document.getElementById('btnDeskSaveSc');
    if (deskSave) {
      deskSave.onclick = () => {
        const sub = document.getElementById('deskScSub').value;
        const val = Number(document.getElementById('deskScVal').value);
        const full = Number(document.getElementById('deskScFull').value || 100);
        if (!val && val !== 0) return showToast('请输入有效分数');
        if (!stu.exams) stu.exams = [];
        stu.exams.unshift({ id: 'ex_' + Date.now(), title: '最新录入', subject: sub, score: val, full, date: today });
        ui.showScoreEditor = false;
        saveDB(db);
        showToast(`已更新【${sub}】成绩：${val}/${full}`);
        renderView(false);
      };
    }
  }

  // ================== TAB 2: X光破壁 & 3D全息朱砂印 ==================
  function renderXRaySurgical(mount, stu, stageCfg, radar, today, animateTab) {
    const enterCls = animateTab ? 'tab-enter' : '';
    const allMistakes = stu.mistakes || [];
    const mistakes = ui.subjectFilter === '全部'
      ? allMistakes
      : allMistakes.filter(m => m.subject === ui.subjectFilter);
    const activeM = mistakes.find(m => m.id === ui.activeMistakeId) || mistakes.find(m => m.status !== 'IMMUNIZED') || mistakes[0] || allMistakes[0];
    if (activeM) ui.activeMistakeId = activeM.id;

    const sealedList = allMistakes.filter(m => m.status === 'FSRS_ACTIVE' || m.status === 'IMMUNIZED');

    const addDrawerHTML = ui.showAddMistakeForm ? `
      <div class="l-card highlight stack-sm">
        <div class="row-between">
          <span class="h-title">录入新错题（双轨无痕提取）</span>
          <button type="button" class="btn btn-sm btn-ghost" id="btnCloseAddM">收起</button>
        </div>
        <div class="grid-2">
          <div>
            <div class="t-muted">学科（全${stageCfg.subjects.length}科）</div>
            <select id="newMSub">
              ${stageCfg.subjects.map(s => `<option value="${s}" ${ui.subjectFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div>
            <div class="t-muted">先修考点</div>
            <select id="newMNode"></select>
          </div>
        </div>
        <div>
          <div class="t-muted">拍带原始错步的照片（离线压缩保留第一现场）</div>
          <input type="file" id="newMPhoto" accept="image/*" style="margin-top:4px;" />
          ${ui.pendingPhotoData ? `<img src="${ui.pendingPhotoData}" alt="错题原图" style="max-height:130px; border-radius:12px; margin-top:8px; border:1px solid var(--rim);" />` : ''}
        </div>
        <div>
          <div class="t-muted">题干或错步说明（配好 Key 可点左钮 AI 自动识题）</div>
          <textarea id="newMText" placeholder="例：二次函数求区间最值时，直接代端点漏判对称轴位置..."></textarea>
        </div>
        <div class="grid-2">
          <button type="button" class="btn btn-gold btn-sm" id="btnAiXrayParse">AI X光识题</button>
          <button type="button" class="btn btn-jade btn-sm" id="btnSaveManualM">离线存星图</button>
        </div>
      </div>
    ` : '';

    if (activeM && ui.showSealCeremonyFor === activeM.id) {
      mount.innerHTML = `
        <div class="tab-enter stack-md">
          <div style="text-align:center; padding-top:6px;">
            <span class="tag tag-gold">变式门禁已攻克 · 星链贯通</span>
            <div class="h-title" style="font-size:19px; margin-top:6px;">已铸造「3D 鎏金朱砂典藏卡」</div>
            <div class="t-xs">手指在卡片上滑动，感受全息金属光泽</div>
          </div>

          <div class="holo-wrap" id="holoWrap">
            <div class="holo-card stack-sm" id="holoCard">
              <div class="holo-glare" id="holoGlare"></div>
              <div class="row-between" style="font-size:11px; color:#FCD34D;">
                <span>知微星图 · ${activeM.subject}防假会认证</span>
                <span class="zw-mono">FSRS S=${activeM.stability}d</span>
              </div>
              <div>
                <div class="zw-serif" style="font-size:19px; font-weight:800; color:#FEF3C7;">${activeM.topic}</div>
                <div style="font-size:12px; color:#6EE7B7; margin-top:2px;">上游先修「${activeM.prereqName || '核心基石'}」已同步点亮</div>
              </div>
              <div style="padding:11px; border-radius:12px; background:rgba(0,0,0,0.38); border:1px solid rgba(255,255,255,0.12); font-size:12px; line-height:1.6;">
                <div style="color:#FCD34D; font-weight:700; margin-bottom:2px;">我的亲口避坑铁律：</div>
                “${activeM.ironRule || '先审隐含定义域与边界，分步落笔必逆向验算！'}”
              </div>
              <div class="row-between" style="padding-top:6px;">
                <span style="font-size:11px; color:#94A3B8;">下次抽检：${activeM.nextReview}</span>
                <div class="vermilion-stamp zw-serif seal-slam ${activeM.status === 'IMMUNIZED' ? 'gold-verified' : ''}">
                  <span>${activeM.status === 'IMMUNIZED' ? '真考' : '知微'}</span>
                  <span>${activeM.status === 'IMMUNIZED' ? '金印' : '破壁印'}</span>
                </div>
              </div>
            </div>
          </div>

          <button type="button" class="btn btn-ghost btn-block" id="btnExitCeremony">返回继续攻克下一题</button>
        </div>
      `;

      const hw = document.getElementById('holoWrap');
      const hc = document.getElementById('holoCard');
      const hg = document.getElementById('holoGlare');
      const handleTilt = (clientX, clientY) => {
        const r = hw.getBoundingClientRect();
        const px = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
        const py = Math.max(0, Math.min(1, (clientY - r.top) / r.height));
        hc.style.transform = `rotateX(${(0.5 - py) * 15}deg) rotateY(${(px - 0.5) * 17}deg)`;
        hg.style.setProperty('--gx', `${px * 100}%`);
        hg.style.setProperty('--gy', `${py * 100}%`);
      };
      hw.onmousemove = e => handleTilt(e.clientX, e.clientY);
      hw.ontouchmove = e => { if (e.touches[0]) handleTilt(e.touches[0].clientX, e.touches[0].clientY); };
      hw.onmouseleave = () => { hc.style.transform = 'rotateX(0deg) rotateY(0deg)'; };
      document.getElementById('btnExitCeremony').onclick = () => {
        ui.showSealCeremonyFor = null;
        renderView(false);
      };
      return;
    }

    const hints = (activeM && activeM.hints && activeM.hints.length) ? activeM.hints : ['先圈出题干隐含限制条件，在草稿纸分步列式。'];
    const safeHintIdx = Math.min(ui.hintIdx, hints.length - 1);

    mount.innerHTML = `
      <div class="${enterCls}">
        <!-- All-Subject Quick Filter Rail -->
        <div class="chip-rail" style="margin-bottom:8px;">
          ${['全部', ...stageCfg.subjects].map(sub => {
            const act = ui.subjectFilter === sub;
            return `<button type="button" class="pill-btn" data-xsub="${sub}" style="height:27px; padding:0 10px; border-color:${act ? 'var(--jade)' : 'var(--rim)'}; background:${act ? 'var(--jade-glow)' : 'var(--surface)'}; color:${act ? 'var(--jade)' : 'var(--txt-2)'};">${sub}</button>`;
          }).join('')}
        </div>

        <div class="row-between" style="margin-bottom:10px;">
          <div class="chip-rail flex-1-min">
            ${allMistakes.map(m => `
              <button type="button" class="pill-btn" data-pick-m="${m.id}" style="height:30px; border-color:${activeM && m.id === activeM.id ? 'var(--jade)' : 'var(--rim)'}; color:${activeM && m.id === activeM.id ? 'var(--jade)' : 'var(--txt-2)'};">
                ${m.status === 'IMMUNIZED' ? '★' : (m.status === 'FSRS_ACTIVE' ? '✓' : '●')} ${m.subject}·${m.topic.slice(0, 5)}
              </button>
            `).join('')}
          </div>
          <button type="button" class="btn btn-sm btn-jade" id="btnToggleAddM">${ui.showAddMistakeForm ? '收起' : '+ 录错题'}</button>
        </div>

        ${addDrawerHTML}

        ${activeM ? `
          <!-- X-Ray Handwriting Split Scanner -->
          <div class="l-card stack-sm">
            <div class="row-between">
              <span class="h-sub">X光手写错步透视</span>
              <span class="tag tag-crimson">${shortCauseLabel(activeM.cause)}</span>
            </div>
            <div class="t-xs" style="color:var(--txt-1); font-weight:500;">${fmtMath(activeM.cleanStem)}</div>
            ${activeM.photo ? `<img src="${activeM.photo}" alt="手写原图" style="max-height:140px; border-radius:12px; object-fit:contain; border:1px solid var(--rim);" />` : ''}

            <div class="xray-stage">
              <div class="xray-base zw-mono">
                <div style="color:#94A3B8; font-size:11px;">[左：原卷手写第一现场]</div>
                <div>${fmtMath(activeM.rawWorkLine1 || '已写出初步算式')}</div>
                <div style="margin-top:4px; color:#CBD5E1;">原后续步骤：未做边界检验直接作答</div>
              </div>
              <div class="xray-top zw-mono" id="xrayClipBox" style="clip-path:inset(0 0 0 ${100 - ui.xraySplit}%);">
                <div style="color:#6EE7B7; font-size:11px;">[右：X光只圈错行不漏答案]</div>
                <div style="color:#34D399;">✓ ${fmtMath(activeM.rawWorkLine1 || '前置思路合理')}</div>
                <div style="margin-top:4px; padding:3px 7px; border-radius:8px; background:rgba(244,63,94,0.24); border:1px solid #F43F5E; color:#FECDD3;">
                  ⚡ ${fmtMath(activeM.wrongLineDiagnosis)}
                </div>
              </div>
              <div class="xray-laser" id="xrayLaserBar" style="left:${100 - ui.xraySplit}%;"></div>
            </div>
            <div class="row-start">
              <span class="t-muted" style="white-space:nowrap; flex-shrink:0;">拖动激光透视</span>
              <input type="range" id="xraySlider" min="5" max="95" value="${ui.xraySplit}" />
            </div>
          </div>

          ${activeM.hasParabolaBoard ? `
          <div class="l-card stack-xs">
            <div class="row-between">
              <span class="h-sub">动态函数光轨（拨滑块看极值）</span>
              <span class="zw-mono tag tag-jade" id="axisReadout">h = ${ui.axisH.toFixed(1)}</span>
            </div>
            <div id="parabolaBox" style="border-radius:14px; overflow:hidden; background:rgba(0,0,0,0.2);">${buildParabolaSVG(ui.axisH)}</div>
            <input type="range" id="axisSlider" min="0" max="5" step="0.1" value="${ui.axisH}" />
          </div>
          ` : ''}

          <!-- 3-Rung Socratic Hint Ladder -->
          <div class="l-card stack-sm">
            <div class="row-between">
              <span class="h-sub">苏格拉底三级提示阶梯</span>
              <div class="row-start" style="gap:5px; flex-shrink:0;">
                ${hints.map((_, i) => `
                  <button type="button" class="btn btn-sm ${i === safeHintIdx ? 'btn-jade' : 'btn-ghost'}" data-rung="${i}" style="min-height:28px; padding:2px 10px;">L${i + 1}</button>
                `).join('')}
              </div>
            </div>
            <div class="l-card-sm t-xs" id="hintContentBox" style="color:var(--txt-1); line-height:1.6;">${fmtMath(hints[safeHintIdx])}</div>
          </div>

          <!-- Anti-Fake-Mastery VARIANT_GATE (Zero-Flash Pace Clock!) -->
          <div class="l-card highlight stack-sm">
            <div class="row-between">
              <span class="h-sub" style="color:var(--jade);">${stageCfg.requireVariantGate ? '纸笔变式闯关门禁' : '小小老师口述直通关'}</span>
              <button type="button" class="pill-btn zw-mono" id="btnPaceTimer" style="height:28px; padding:0 10px; color:${ui.paceSecLeft <= 60 ? 'var(--crimson)' : 'var(--gold)'};">
                ${fmtPaceClock(ui.paceSecLeft)}
              </button>
            </div>
            <div style="font-size:13px; font-weight:600; line-height:1.6;">${fmtMath(activeM.variantQuestion)}</div>

            <div class="grid-2">
              <button type="button" class="btn btn-ghost btn-sm" id="btnOpenScratch">手写草稿板</button>
              <label class="btn btn-ghost btn-sm" style="cursor:pointer;">
                <span>拍纸面草稿</span>
                <input type="file" id="variantScratchInput" accept="image/*" style="display:none;" />
              </label>
            </div>
            ${ui.pendingVariantPhotoData ? `<img src="${ui.pendingVariantPhotoData}" alt="草稿照片" style="max-height:110px; border-radius:10px; border:1px solid var(--jade);" />` : ''}

            <div>
              <div class="row-between" style="margin-bottom:5px;">
                <span class="t-muted">我的答案与一句话避坑铁律</span>
                <button type="button" class="pill-btn" id="btnVoiceFeynman" style="height:27px; padding:0 10px; color:var(--jade);">🎤 语音输入</button>
              </div>
              <input type="text" id="inIronRule" value="${activeM.ironRule || ''}" placeholder="说出或写下本题答案与1句避坑口诀..." />
            </div>

            <button type="button" class="btn btn-jade btn-block" id="btnPassVariant">
              提交验步 · 盖下【知微破壁印】
            </button>

            <div style="padding-top:4px; border-top:1px dashed var(--rim);">
              <button type="button" class="btn btn-ghost btn-sm btn-block" id="btnTeacherBridge">
                生成问学校老师 3 行请教卡
              </button>
              ${ui.teacherNoteVisible ? `
                <div class="l-card-sm stack-xs" style="margin-top:8px; border-color:var(--gold);">
                  <div class="t-xs" style="color:var(--txt-1); line-height:1.6;">${P.buildTeacherBridgeNote(stu, activeM)}</div>
                  <button type="button" class="btn btn-sm btn-gold" id="btnCopyTeacherNote">复制请教话术</button>
                </div>
              ` : ''}
            </div>
          </div>
        ` : ''}

        ${sealedList.length ? `
          <div class="l-card stack-sm">
            <div class="row-between">
              <span class="h-sub">破壁/真考金印典藏册（${sealedList.length} 枚）</span>
              <span class="t-muted">点卡赏 3D 印</span>
            </div>
            <div class="stack-xs">
              ${sealedList.map(m => `
                <div class="l-card-sm row-between" style="cursor:pointer;" data-replay-seal="${m.id}">
                  <div class="flex-1-min">
                    <div class="h-sub" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${m.subject} · ${m.topic}</div>
                    <div class="t-muted" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${m.ironRule || '已归档'}</div>
                  </div>
                  <span class="tag ${m.status === 'IMMUNIZED' ? 'tag-gold' : 'tag-jade'}">${m.status === 'IMMUNIZED' ? '金印 +' + (m.examVerifiedScore || 5) + '分' : '破壁印'}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;

    mount.querySelectorAll('[data-xsub]').forEach(b => {
      b.onclick = () => {
        ui.subjectFilter = b.getAttribute('data-xsub');
        renderView(false);
      };
    });
    mount.querySelectorAll('[data-pick-m]').forEach(b => {
      b.onclick = () => {
        ui.activeMistakeId = b.getAttribute('data-pick-m');
        ui.hintIdx = 0;
        ui.showSealCeremonyFor = null;
        renderView(false);
      };
    });
    mount.querySelectorAll('[data-replay-seal]').forEach(b => {
      b.onclick = () => {
        ui.activeMistakeId = b.getAttribute('data-replay-seal');
        ui.showSealCeremonyFor = ui.activeMistakeId;
        fireStardustBurst();
        renderView(false);
      };
    });
    document.getElementById('btnToggleAddM').onclick = () => {
      ui.showAddMistakeForm = !ui.showAddMistakeForm;
      renderView(false);
    };

    if (ui.showAddMistakeForm) {
      const subSel = document.getElementById('newMSub');
      const nodeSel = document.getElementById('newMNode');
      const populateNodes = () => {
        const nodes = C.getNodesFor(stu.stage, subSel.value);
        nodeSel.innerHTML = nodes.length
          ? nodes.map(n => `<option value="${n.id}">${n.short || n.name}</option>`).join('')
          : `<option value="">通用考点</option>`;
      };
      subSel.onchange = populateNodes;
      populateNodes();

      document.getElementById('btnCloseAddM').onclick = () => { ui.showAddMistakeForm = false; renderView(false); };
      document.getElementById('newMPhoto').onchange = async (ev) => {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        ui.pendingPhotoData = await A.compressImageFile(f);
        showToast('照片已离线压缩就绪');
        renderView(false);
      };

      document.getElementById('btnAiXrayParse').onclick = async () => {
        const btn = document.getElementById('btnAiXrayParse');
        const sub = subSel.value;
        const nid = nodeSel.value;
        const rawTxt = document.getElementById('newMText').value.trim();
        btn.disabled = true;
        btn.textContent = '解析中...';
        try {
          const parsed = await A.analyzeMistakeXRay(db.api, stageCfg, sub, rawTxt, ui.pendingPhotoData);
          const chain = nid ? C.tracePrerequisiteChain(nid) : [];
          const newM = {
            id: 'm_' + Date.now(),
            subject: sub,
            nodeId: nid || (chain[0] && chain[0].id) || '',
            prereqName: (chain[1] && chain[1].name) || '前置基础概念',
            topic: parsed.topic || (sub + '错题'),
            cause: parsed.cause || '概念/定理本质偏差',
            cleanStem: parsed.cleanStem || rawTxt || '（见原卷照片）',
            rawWorkLine1: parsed.rawWorkLine1 || '已记录原卷手写过程',
            wrongLineDiagnosis: parsed.wrongLineDiagnosis || '已圈出关键卡点行',
            hints: Array.isArray(parsed.hints) && parsed.hints.length ? parsed.hints : ['先圈出隐含条件分步推导'],
            variantQuestion: parsed.variantQuestion || '请在草稿纸独立重做一遍同类型变式并检验结果。',
            variantAnswerCheck: parsed.variantAnswerCheck || '',
            ironRule: '',
            status: 'GUIDED',
            hasParabolaBoard: /二次函数|抛物线|区间最值/.test(parsed.topic || rawTxt),
            stability: 1.6,
            difficulty: 5.5,
            attemptRounds: 0,
            relapseCount: 0,
            examVerifiedScore: 0,
            photo: ui.pendingPhotoData,
            scratchPhoto: '',
            createdAt: today,
            lastReviewedAt: today,
            nextReview: today
          };
          stu.mistakes.unshift(newM);
          if (parsed.flashcard && parsed.flashcard.term) {
            stu.flashcards.unshift({
              id: 'fc_' + Date.now(),
              subject: sub,
              term: parsed.flashcard.term,
              context: parsed.flashcard.context || '',
              stability: 1.5,
              difficulty: 5.0,
              lastReviewedAt: today
            });
          }
          ui.pendingPhotoData = '';
          ui.showAddMistakeForm = false;
          ui.activeMistakeId = newM.id;
          saveDB(db);
          showToast('X光切片与变式题已生成！');
          renderView(false);
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
          btn.textContent = 'AI X光识题';
        }
      };

      document.getElementById('btnSaveManualM').onclick = () => {
        const sub = subSel.value;
        const nid = nodeSel.value;
        const nodeObj = C.NODE_MAP.get(nid);
        const chain = nid ? C.tracePrerequisiteChain(nid) : [];
        const rawTxt = document.getElementById('newMText').value.trim() || (nodeObj ? nodeObj.name + '典型错题' : '离线拍存错题');
        const newM = {
          id: 'm_' + Date.now(),
          subject: sub,
          nodeId: nid,
          prereqName: (chain[1] && chain[1].name) || '上游先修基础',
          topic: nodeObj ? (nodeObj.short || nodeObj.name) : rawTxt.slice(0, 12),
          cause: C.getTemplateForSubject(sub).causes[0],
          cleanStem: rawTxt,
          rawWorkLine1: '已留存原卷第一现场',
          wrongLineDiagnosis: '对照先修节点核查关键跳步与隐含条件',
          hints: ['L1：圈出题干全部限定词', 'L2：回看上游先修定义', 'L3：在草稿纸分区写出完整步骤并逆向验算'],
          variantQuestion: `【离线靶向变式】请变换原题数值，在草稿纸独立推导一遍「${nodeObj ? nodeObj.name : sub}」并总结避坑铁律。`,
          variantAnswerCheck: '',
          ironRule: '',
          status: 'GUIDED',
          hasParabolaBoard: /二次函数|抛物线/.test(rawTxt),
          stability: 1.6,
          difficulty: 5.2,
          attemptRounds: 0,
          relapseCount: 0,
          examVerifiedScore: 0,
          photo: ui.pendingPhotoData,
          scratchPhoto: '',
          createdAt: today,
          lastReviewedAt: today,
          nextReview: today
        };
        stu.mistakes.unshift(newM);
        ui.pendingPhotoData = '';
        ui.showAddMistakeForm = false;
        ui.activeMistakeId = newM.id;
        saveDB(db);
        showToast('错题已离线存入星图！');
        renderView(false);
      };
    }

    if (activeM) {
      const xs = document.getElementById('xraySlider');
      if (xs) {
        xs.oninput = (e) => {
          ui.xraySplit = Number(e.target.value);
          document.getElementById('xrayClipBox').style.clipPath = `inset(0 0 0 ${100 - ui.xraySplit}%)`;
          document.getElementById('xrayLaserBar').style.left = `${100 - ui.xraySplit}%`;
        };
      }
      const as = document.getElementById('axisSlider');
      if (as) {
        as.oninput = (e) => {
          ui.axisH = parseFloat(e.target.value);
          document.getElementById('parabolaBox').innerHTML = buildParabolaSVG(ui.axisH);
          document.getElementById('axisReadout').textContent = 'h = ' + ui.axisH.toFixed(1);
        };
      }
      mount.querySelectorAll('[data-rung]').forEach(b => {
        b.onclick = () => {
          ui.hintIdx = Number(b.getAttribute('data-rung'));
          renderView(false);
        };
      });

      const vsIn = document.getElementById('variantScratchInput');
      if (vsIn) {
        vsIn.onchange = async (ev) => {
          const f = ev.target.files && ev.target.files[0];
          if (!f) return;
          ui.pendingVariantPhotoData = await A.compressImageFile(f);
          showToast('纸面草稿步骤已拍入');
          renderView(false);
        };
      }

      const openScr = document.getElementById('btnOpenScratch');
      if (openScr) openScr.onclick = () => openScratchpadModal(activeM, stu, today);

      // ZERO-FLASH IN-PLACE TIMER! Updates ONLY #btnPaceTimer textContent!
      const paceBtn = document.getElementById('btnPaceTimer');
      if (paceBtn) {
        paceBtn.onclick = () => {
          if (ui.paceTimerId) {
            clearInterval(ui.paceTimerId);
            ui.paceTimerId = null;
            paceBtn.textContent = fmtPaceClock(ui.paceSecLeft);
          } else {
            if (ui.paceSecLeft <= 0) ui.paceSecLeft = 300;
            E.playCueBell(680, 0.08);
            ui.paceTimerId = setInterval(() => {
              ui.paceSecLeft--;
              const liveBtn = document.getElementById('btnPaceTimer');
              if (ui.paceSecLeft <= 0) {
                clearInterval(ui.paceTimerId);
                ui.paceTimerId = null;
                E.playCueBell(520, 0.2);
                showToast('已满5分钟！考场策略：果断标记跳过先锁基础盘！');
              }
              if (liveBtn) {
                liveBtn.textContent = fmtPaceClock(ui.paceSecLeft);
                liveBtn.style.color = ui.paceSecLeft <= 60 ? 'var(--crimson)' : 'var(--gold)';
              }
            }, 1000);
            paceBtn.textContent = fmtPaceClock(ui.paceSecLeft);
          }
        };
      }

      const tbBtn = document.getElementById('btnTeacherBridge');
      if (tbBtn) {
        tbBtn.onclick = () => {
          ui.teacherNoteVisible = !ui.teacherNoteVisible;
          renderView(false);
        };
      }
      const copyTb = document.getElementById('btnCopyTeacherNote');
      if (copyTb) {
        copyTb.onclick = async () => {
          const txt = P.buildTeacherBridgeNote(stu, activeM);
          try { await navigator.clipboard.writeText(txt); showToast('3行请教话术已复制！'); }
          catch (_) { prompt('复制请教话术：', txt); }
        };
      }

      const voiceBtn = document.getElementById('btnVoiceFeynman');
      if (voiceBtn) {
        voiceBtn.onclick = () => {
          const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (!SR) {
            showToast('请点击手机输入法键盘右上角的麦克风直接语音转字');
            document.getElementById('inIronRule').focus();
            return;
          }
          try {
            const rec = new SR();
            rec.lang = 'zh-CN';
            voiceBtn.textContent = '听写中...';
            rec.onresult = (ev) => {
              document.getElementById('inIronRule').value = ev.results[0][0].transcript;
              showToast('语音转写成功！');
            };
            rec.onerror = () => {
              showToast('可使用手机键盘自带语音麦克风输入');
              document.getElementById('inIronRule').focus();
            };
            rec.onend = () => { voiceBtn.textContent = '🎤 语音输入'; };
            rec.start();
          } catch (_) {
            document.getElementById('inIronRule').focus();
          }
        };
      }

      document.getElementById('btnPassVariant').onclick = async () => {
        const ruleTxt = (document.getElementById('inIronRule').value || '').trim();
        if (!ruleTxt && !ui.pendingVariantPhotoData) {
          showToast('请先写草稿演算或输入1句避坑铁律再过关！');
          return;
        }
        activeM.attemptRounds = (activeM.attemptRounds || 0) + 1;

        if ((db.api.apiKey || '').trim()) {
          const btn = document.getElementById('btnPassVariant');
          btn.disabled = true;
          btn.textContent = 'AI 核验步骤中...';
          try {
            const res = await A.verifyVariantAttempt(db.api, stageCfg, activeM, ruleTxt, ui.pendingVariantPhotoData, activeM.attemptRounds);
            if (res.frustrationGuardTriggered || !res.passed) {
              showToast(res.feedback.slice(0, 36));
              alert(res.feedback);
              saveDB(db);
              renderView(false);
              return;
            }
            if (res.ironRuleSuggestion && !ruleTxt) activeM.ironRule = res.ironRuleSuggestion;
          } catch (_) {}
        }

        completeMistakeSeal(stu, activeM, ruleTxt, today);
      };
    }
  }

  function completeMistakeSeal(stu, mistake, ruleTxt, today) {
    if (ruleTxt) mistake.ironRule = ruleTxt;
    if (ui.pendingVariantPhotoData) {
      mistake.scratchPhoto = ui.pendingVariantPhotoData;
      ui.pendingVariantPhotoData = '';
    }
    const sched = E.scheduleNextFSRS(mistake, 3, today, stu.targetExamDate);
    Object.assign(mistake, sched);
    if (mistake.status !== 'IMMUNIZED') {
      mistake.status = 'FSRS_ACTIVE';
    }
    ui.showSealCeremonyFor = mistake.id;
    saveDB(db);
    E.playCueBell(880, 0.16);
    fireStardustBurst();
    renderView(false);
  }

  function openScratchpadModal(activeM, stu, today) {
    const modal = document.getElementById('scratchModal');
    const cv = document.getElementById('scratchCanvas');
    modal.classList.add('open');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = cv.clientWidth * dpr;
    cv.height = cv.clientHeight * dpr;
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#161B19';
    ctx.lineWidth = 2.4;

    let drawing = false;
    let strokeCount = 0;

    const pos = (e) => {
      const r = cv.getBoundingClientRect();
      const pt = e.touches ? e.touches[0] : e;
      return { x: pt.clientX - r.left, y: pt.clientY - r.top };
    };

    cv.onpointerdown = (e) => {
      drawing = true;
      strokeCount++;
      const p = pos(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    };
    cv.onpointermove = (e) => {
      if (!drawing) return;
      const p = pos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    };
    cv.onpointerup = cv.onpointercancel = () => { drawing = false; };

    document.getElementById('btnClearScratch').onclick = () => {
      ctx.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
      strokeCount = 0;
    };
    document.getElementById('btnCloseScratch').onclick = () => {
      modal.classList.remove('open');
    };
    document.getElementById('btnSubmitScratch').onclick = () => {
      if (strokeCount < 2) {
        showToast('请至少写下关键推导算式再提交');
        return;
      }
      ui.pendingVariantPhotoData = cv.toDataURL('image/png');
      modal.classList.remove('open');
      const ruleVal = (document.getElementById('inIronRule') && document.getElementById('inIronRule').value) || activeM.ironRule || '已通过手写草稿分步演算验证';
      completeMistakeSeal(stu, activeM, ruleVal, today);
    };
  }

  // ================== TAB 3: 声波工坊 (声波背图 | 自学破冰 | 作文工坊) ==================
  function renderSonicLab(mount, stu, stageCfg, today, animateTab) {
    const enterCls = animateTab ? 'tab-enter' : '';
    // Short 4-char labels: guaranteed single-line at 320px+!
    const subNavHTML = `
      <div class="grid-3" style="margin-bottom:11px;">
        <button type="button" class="btn btn-sm ${ui.labSubTab === 'sonic' ? 'btn-jade' : 'btn-ghost'}" data-lab-sub="sonic">声波背图</button>
        <button type="button" class="btn btn-sm ${ui.labSubTab === 'selfstudy' ? 'btn-jade' : 'btn-ghost'}" data-lab-sub="selfstudy">自学破冰</button>
        <button type="button" class="btn btn-sm ${ui.labSubTab === 'essay' ? 'btn-jade' : 'btn-ghost'}" data-lab-sub="essay">作文工坊</button>
      </div>
    `;

    if (ui.labSubTab === 'selfstudy') {
      const mods = P.getSelfStudyForStage(stu.stage);
      const curM = mods[ui.selfStudyIdx % mods.length];
      const passed = (stu.selfStudyPassed || []).includes(curM.id);
      mount.innerHTML = `
        <div class="${enterCls}">
          ${subNavHTML}
          <div class="l-card highlight stack-sm">
            <div class="row-between">
              <span class="h-title">无培训班 · 新课自学破冰舱</span>
              <span class="tag ${passed ? 'tag-jade' : 'tag-gold'}">${passed ? '★ 已点亮' : '三步导学'}</span>
            </div>
            <div class="chip-rail">
              ${mods.map((m, i) => `
                <button type="button" class="pill-btn" data-ss-pick="${i}" style="height:29px; border-color:${i === (ui.selfStudyIdx % mods.length) ? 'var(--jade)' : 'var(--rim)'};">${m.chapter.slice(0, 14)}</button>
              `).join('')}
            </div>

            <div class="l-card-sm stack-xs">
              <div class="t-xs" style="color:var(--jade); font-weight:700;">第 1 步 · ${curM.prereqCheck}</div>
              <div class="h-sub" style="margin-top:4px;">第 2 步 · ${curM.intuitionTitle}</div>
              <div class="t-xs" style="color:var(--txt-1); line-height:1.6;">${curM.intuitionDesc}</div>
              <div style="background:rgba(0,0,0,0.18); border-radius:12px; padding:6px; margin-top:4px;">
                ${P.renderIntuitionSVG(curM.svgType)}
              </div>
            </div>

            <div class="l-card-sm stack-sm">
              <div class="h-sub" style="color:var(--gold);">第 3 步 · 反例刺破出舱考</div>
              <div class="t-xs" style="color:var(--txt-1);">${curM.trapQuestion}</div>
              <div class="stack-xs">
                ${curM.trapOptions.map((opt, idx) => `
                  <button type="button" class="btn btn-ghost btn-choice" data-ss-ans="${idx}">
                    ${String.fromCharCode(65 + idx)}. ${opt}
                  </button>
                `).join('')}
              </div>
              ${ui.selfStudyMsg ? `<div class="t-xs" style="color:var(--jade); font-weight:700;">${ui.selfStudyMsg}</div>` : ''}
            </div>
          </div>
        </div>
      `;
      mount.querySelectorAll('[data-lab-sub]').forEach(b => { b.onclick = () => { ui.labSubTab = b.getAttribute('data-lab-sub'); renderView(false); }; });
      mount.querySelectorAll('[data-ss-pick]').forEach(b => { b.onclick = () => { ui.selfStudyIdx = Number(b.getAttribute('data-ss-pick')); ui.selfStudyMsg = ''; renderView(false); }; });
      mount.querySelectorAll('[data-ss-ans]').forEach(b => {
        b.onclick = () => {
          const ans = Number(b.getAttribute('data-ss-ans'));
          if (ans === curM.trapAns) {
            if (!stu.selfStudyPassed) stu.selfStudyPassed = [];
            if (!stu.selfStudyPassed.includes(curM.id)) stu.selfStudyPassed.push(curM.id);
            saveDB(db);
            E.playCueBell(880, 0.14);
            fireStardustBurst();
            ui.selfStudyMsg = '✓ 反例刺破成功！真正吃透了概念边界，已点亮自学星！';
          } else {
            E.playCueBell(440, 0.14);
            ui.selfStudyMsg = '⚡ 掉进常见思维陷阱啦！再看一眼上方第 2 步直觉图想想看？';
          }
          renderView(false);
        };
      });
      return;
    }

    if (ui.labSubTab === 'essay') {
      const essays = stu.essays || [];
      mount.innerHTML = `
        <div class="${enterCls}">
          ${subNavHTML}
          <div class="l-card highlight stack-sm">
            <div class="row-between">
              <span class="h-title">语英作文逐句升格工坊</span>
              <span class="tag tag-crimson">禁AI代写</span>
            </div>
            <div class="t-xs">对照中高考评分档定位失分点，只给干瘪原句升格支架，保留一稿→二稿进步轨迹。</div>
            <div class="grid-3">
              <select id="esSub"><option>英语</option><option>语文</option></select>
              <input type="number" id="esCur" placeholder="现得分" value="12" />
              <input type="number" id="esFull" placeholder="满分" value="15" />
            </div>
            <input type="text" id="esTitle" placeholder="作文题目（如：An Unforgettable Day）" />
            <textarea id="esDraft1" placeholder="粘贴或语音输入你的一稿原文..."></textarea>
            <button type="button" class="btn btn-jade btn-block" id="btnRunEssayCoach">提取评分档差与 2 句升格支架</button>
          </div>

          ${essays.map(es => `
            <div class="l-card stack-sm">
              <div class="row-between">
                <span class="h-sub flex-1-min" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${es.subject}《${es.title}》</span>
                <span class="tag tag-gold">${es.scoreBefore}→${es.scoreAfter || (es.scoreBefore + 2)}分</span>
              </div>
              <div class="t-xs">${es.gapDiagnosis}</div>
              <div class="l-card-sm stack-xs">
                <div class="t-xs" style="color:var(--crimson);"><strong>一稿原句：</strong>${es.origLine}</div>
                <div class="t-xs" style="color:var(--jade);"><strong>二稿升格：</strong>${es.upgradedLine}</div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
      mount.querySelectorAll('[data-lab-sub]').forEach(b => { b.onclick = () => { ui.labSubTab = b.getAttribute('data-lab-sub'); renderView(false); }; });
      document.getElementById('btnRunEssayCoach').onclick = async () => {
        const sub = document.getElementById('esSub').value;
        const curS = Number(document.getElementById('esCur').value || 12);
        const fullS = Number(document.getElementById('esFull').value || 15);
        const title = document.getElementById('esTitle').value.trim() || '课堂习作';
        const d1 = document.getElementById('esDraft1').value.trim();
        if (!d1) return showToast('请先输入一稿内容');
        if (!stu.essays) stu.essays = [];
        const btn = document.getElementById('btnRunEssayCoach');
        btn.disabled = true;
        btn.textContent = '拆解评分档差中...';
        try {
          if ((db.api.apiKey || '').trim()) {
            const res = await P.analyzeEssayRubric(db.api, stageCfg, sub, title, d1, fullS, curS);
            stu.essays.unshift({
              id: 'es_' + Date.now(),
              subject: sub,
              title,
              scoreBefore: curS,
              fullScore: fullS,
              scoreAfter: Math.min(fullS, curS + 2),
              gapDiagnosis: res.gapDiagnosis,
              origLine: (res.pair1 && res.pair1.orig) || d1.slice(0, 45),
              upgradedLine: (res.pair1 && res.pair1.upgrade) || '（请按细节支架重写本句）'
            });
          } else {
            const firstSent = d1.split(/[。.!?！？]/)[0] || d1.slice(0, 40);
            stu.essays.unshift({
              id: 'es_' + Date.now(),
              subject: sub,
              title,
              scoreBefore: curS,
              fullScore: fullS,
              scoreAfter: Math.min(fullS, curS + 2),
              gapDiagnosis: '【离线支架】请检查：① 是否用“具体动作+环境细节”替代了空洞形容词；② 句间是否有自然从句/过渡词。',
              origLine: firstSent,
              upgradedLine: '（请加入 1 个动词细节与 1 个从句重写本句；填入 API Key 可获 AI 逐句批注）'
            });
          }
          saveDB(db);
          showToast('升格支架已生成！');
          renderView(false);
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
          btn.textContent = '提取评分档差与 2 句升格支架';
        }
      };
      return;
    }

    const cards = stu.flashcards || [];
    const occls = stu.occlusions || [];
    const probes = E.getProbeQuestionsForStage(stu.stage);
    const curProbe = probes[ui.probeStep % probes.length];

    // Check if all occlusions are currently revealed
    const allOcclKeys = [];
    occls.forEach(oc => { allOcclKeys.push(oc.id + '_1', oc.id + '_2'); });
    const allRevealed = allOcclKeys.length > 0 && allOcclKeys.every(k => ui.occlRevealed[k]);

    mount.innerHTML = `
      <div class="${enterCls}">
        ${subNavHTML}

        <!-- 1. 语英错题词自动声波报听写（零闪屏局部更新 + 单词独立🔊试听 + 记牢单行不竖排） -->
        <div class="l-card highlight stack-sm">
          <div class="row-between">
            <div class="flex-1-min">
              <div class="h-title">语英错题词 · 自动声波报默</div>
              <div class="t-xs">每词读 2 遍停 5 秒落笔 · 解放家长陪读</div>
            </div>
            <button type="button" class="btn btn-sm ${ui.dictationRunning ? 'btn-gold' : 'btn-jade'}" id="btnDictateToggle">
              ${ui.dictationRunning ? '■ 停止' : '▶ 开始报默'}
            </button>
          </div>

          <div class="l-card-sm row-between">
            <div class="flex-1-min">
              <div class="t-muted" id="dictSubTxt">${ui.dictationRunning ? '请拿纸笔听音默写' : `当前错题词池共 ${cards.length} 词（点 🔊 可单读）`}</div>
              <div class="h-sub" id="dictMainTxt" style="margin-top:2px;">${ui.dictationStatusText || '点右上角【开始报默】自动连续发声'}</div>
            </div>
            <div id="eqWrap" class="${ui.dictationRunning ? 'eq-playing' : ''}" style="display:flex; align-items:flex-end; gap:3px; height:22px; flex-shrink:0;">
              ${Array.from({ length: 8 }).map((_, i) => `<span class="eq-bar" style="animation-delay:${i * 0.07}s;"></span>`).join('')}
            </div>
          </div>

          <div class="stack-xs" id="fcListBox">
            ${cards.map(fc => {
              const rPct = Math.round(E.computeRetrievability(fc, today, stu.freezeDays) * 100);
              return `
                <div class="l-card-sm row-between">
                  <div class="flex-1-min">
                    <div class="row-start" style="gap:6px;">
                      <span class="h-sub fc-term" data-orig="${fc.term}" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${ui.dictationRunning ? '••••••（听写隐蔽）' : fc.term}</span>
                      <span class="tag tag-subtle">R=${rPct}%</span>
                    </div>
                    <div class="t-xs fc-ctx" data-orig="${fc.context}" style="margin-top:2px;">${ui.dictationRunning ? '播报结束后自动恢复原句对照' : fc.context}</div>
                  </div>
                  <div class="row-start" style="gap:5px; flex-shrink:0;">
                    <button type="button" class="btn btn-sm btn-ghost" data-speak-fc="${fc.id}" style="padding:5px 8px;" title="朗读此词">🔊</button>
                    <button type="button" class="btn btn-sm btn-ghost" data-rate-fc="${fc.id}">记牢 ✓</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Spacious 2-Row Add Word Form (no cramped 3-char inputs!) -->
          <div class="stack-xs" style="padding-top:4px; border-top:1px dashed var(--rim);">
            <div class="row-start">
              <input type="text" id="inNewTerm" placeholder="输入新增听写单词或易错字词" class="flex-1-min" />
              <button type="button" class="btn btn-sm btn-jade" id="btnAddFc">+ 添词</button>
            </div>
            <input type="text" id="inNewCtx" placeholder="选填：错题原句或易混释义" />
          </div>
        </div>

        <!-- 2. 全学段毛玻璃遮罩背图（右上角按钮真联动 + 小一/初一/高一全配备！） -->
        <div class="l-card stack-sm">
          <div class="row-between">
            <span class="h-title">${stageCfg.id === 'elem_low' ? '自然与识字 · 遮罩翻翻卡' : '政史地生/理化 · 遮罩背图'}</span>
            <button type="button" class="btn btn-sm ${allRevealed ? 'btn-ghost' : 'btn-gold'}" id="btnToggleAllOccl">
              ${allRevealed ? '全部盖上' : '全部揭晓'}
            </button>
          </div>
          ${occls.map(oc => {
            const k1 = oc.id + '_1', k2 = oc.id + '_2';
            return `
              <div class="l-card-sm stack-sm">
                <div class="h-sub">${oc.title}</div>
                <div class="stack-xs">
                  <div class="t-xs">${oc.q1}</div>
                  <button type="button" class="btn btn-sm btn-block ${ui.occlRevealed[k1] ? 'btn-jade' : 'btn-gold'}" data-occl="${k1}">
                    ${ui.occlRevealed[k1] ? '✓ ' + oc.a1 : '▓▓ 点击揭开遮罩答案'}
                  </button>
                </div>
                <div class="stack-xs">
                  <div class="t-xs">${oc.q2}</div>
                  <button type="button" class="btn btn-sm btn-block ${ui.occlRevealed[k2] ? 'btn-jade' : 'btn-gold'}" data-occl="${k2}">
                    ${ui.occlRevealed[k2] ? '✓ ' + oc.a2 : '▓▓ 点击揭开遮罩答案'}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- 3. 讯飞式 5 题顺藤摸瓜二分摸底 -->
        <div class="l-card stack-sm">
          <div class="row-between">
            <span class="h-title">5 题二分脉冲摸底</span>
            <div class="row-start" style="gap:5px; flex-shrink:0;">
              <span class="tag tag-jade">第 ${(ui.probeStep % probes.length) + 1}/${probes.length} 题</span>
              <button type="button" class="pill-btn" id="btnNextProbe" style="height:26px; padding:0 9px;">换题 ↻</button>
            </div>
          </div>
          <div class="t-xs">顺先修树跳跃探测：答错自动把源头盲区点亮进星图！</div>
          <div class="l-card-sm stack-sm">
            <span class="tag tag-subtle" style="align-self:flex-start;">${curProbe.subject} · ${curProbe.nodeName}</span>
            <div class="h-sub">${fmtMath(curProbe.q)}</div>
            <div class="stack-xs">
              ${curProbe.opts.map((opt, idx) => {
                let cls = 'btn-ghost';
                if (ui.probeSelectedIdx === idx) {
                  cls = idx === curProbe.ans ? 'btn-jade' : 'btn-crimson';
                }
                return `
                  <button type="button" class="btn ${cls} btn-choice" data-probe-ans="${idx}">
                    ${String.fromCharCode(65 + idx)}. ${fmtMath(opt)}
                  </button>
                `;
              }).join('')}
            </div>
            ${ui.probeFeedback ? `<div class="t-xs" style="color:var(--gold); font-weight:700;">${ui.probeFeedback}</div>` : ''}
          </div>
        </div>
      </div>
    `;

    mount.querySelectorAll('[data-lab-sub]').forEach(b => {
      b.onclick = () => { ui.labSubTab = b.getAttribute('data-lab-sub'); renderView(false); };
    });

    // Helper for zero-flash dictation DOM masking
    const setDictationDOMMask = (masked, subTxt, mainTxt) => {
      const sEl = document.getElementById('dictSubTxt');
      const mEl = document.getElementById('dictMainTxt');
      const eqEl = document.getElementById('eqWrap');
      const tBtn = document.getElementById('btnDictateToggle');
      if (sEl && subTxt) sEl.textContent = subTxt;
      if (mEl && mainTxt) mEl.textContent = mainTxt;
      if (eqEl) eqEl.classList.toggle('eq-playing', masked);
      if (tBtn) {
        tBtn.textContent = masked ? '■ 停止' : '▶ 开始报默';
        tBtn.className = 'btn btn-sm ' + (masked ? 'btn-gold' : 'btn-jade');
      }
      document.querySelectorAll('.fc-term').forEach(el => {
        el.textContent = masked ? '••••••（听写隐蔽）' : el.getAttribute('data-orig');
      });
      document.querySelectorAll('.fc-ctx').forEach(el => {
        el.textContent = masked ? '播报结束后自动恢复原句对照' : el.getAttribute('data-orig');
      });
    };

    document.getElementById('btnDictateToggle').onclick = () => {
      if (ui.dictationRunning) {
        E.stopDictation();
        ui.dictationRunning = false;
        ui.dictationStatusText = '已停止报默，可对照原句批改';
        setDictationDOMMask(false, `当前错题词池共 ${cards.length} 词（点 🔊 可单读）`, ui.dictationStatusText);
      } else {
        ui.dictationRunning = true;
        E.startAutoDictation(
          cards,
          (idx, total, item, phase) => {
            const pLbl = phase === 'reading_1' ? '第 1 遍朗读中...' : (phase === 'reading_2' ? '第 2 遍朗读中...' : '停顿 5 秒请纸上落笔...');
            ui.dictationStatusText = `第 ${idx + 1}/${total} 词（${item.subject} · ${pLbl}）`;
            setDictationDOMMask(true, '请确保手机媒体音量已调高', ui.dictationStatusText);
          },
          () => {
            ui.dictationRunning = false;
            ui.dictationStatusText = '✓ 报默完成！请对照下方正确拼写圈改';
            setDictationDOMMask(false, '全部词条播报完毕', ui.dictationStatusText);
            showToast('报听写已完成！');
          }
        );
      }
    };

    // Single-word instant speak button 🔊
    mount.querySelectorAll('[data-speak-fc]').forEach(b => {
      b.onclick = () => {
        const fc = cards.find(x => x.id === b.getAttribute('data-speak-fc'));
        if (fc) {
          E.playCueBell(720, 0.08);
          showToast(`正在朗读：${fc.term}`);
          E.speakTextOnce(fc.term);
        }
      };
    });

    mount.querySelectorAll('[data-rate-fc]').forEach(b => {
      b.onclick = () => {
        const fc = cards.find(x => x.id === b.getAttribute('data-rate-fc'));
        if (fc) {
          Object.assign(fc, E.scheduleNextFSRS(fc, 3, today, stu.targetExamDate));
          saveDB(db);
          showToast(`「${fc.term}」稳定性提升至 ${fc.stability} 天`);
          renderView(false);
        }
      };
    });

    document.getElementById('btnAddFc').onclick = () => {
      const term = document.getElementById('inNewTerm').value.trim();
      const ctx = document.getElementById('inNewCtx').value.trim();
      if (!term) return showToast('请输入需要加入报听写的词条');
      stu.flashcards.unshift({
        id: 'fc_' + Date.now(),
        subject: /^[a-zA-Z]/.test(term) ? '英语' : '语文',
        term,
        context: ctx || '来自日常错题摘录',
        stability: 1.4,
        difficulty: 5.0,
        lastReviewedAt: today
      });
      saveDB(db);
      showToast('已加入声波报听写词池');
      renderView(false);
    };

    // Top-right "全部揭晓 / 全部盖上" real button!
    document.getElementById('btnToggleAllOccl').onclick = () => {
      const targetState = !allRevealed;
      allOcclKeys.forEach(k => { ui.occlRevealed[k] = targetState; });
      E.playCueBell(targetState ? 760 : 540, 0.07);
      renderView(false);
    };

    mount.querySelectorAll('[data-occl]').forEach(b => {
      b.onclick = () => {
        const k = b.getAttribute('data-occl');
        ui.occlRevealed[k] = !ui.occlRevealed[k];
        E.playCueBell(680, 0.06);
        renderView(false);
      };
    });

    document.getElementById('btnNextProbe').onclick = () => {
      ui.probeStep++;
      ui.probeSelectedIdx = -1;
      ui.probeFeedback = '';
      renderView(false);
    };

    mount.querySelectorAll('[data-probe-ans]').forEach(b => {
      b.onclick = () => {
        const pick = Number(b.getAttribute('data-probe-ans'));
        ui.probeSelectedIdx = pick;
        if (pick === curProbe.ans) {
          E.playCueBell(880, 0.12);
          ui.probeFeedback = `✓ 回答正确！「${curProbe.nodeName}」先修稳固，点右上角【换题 ↻】测下一锚点。`;
        } else {
          E.playCueBell(440, 0.14);
          ui.probeFeedback = `⚡ 捕捉到盲区：${curProbe.why} —— 已自动加入星图破壁单！`;
          const exists = stu.mistakes.some(m => m.nodeId === curProbe.nodeId && m.status !== 'IMMUNIZED');
          if (!exists) {
            const prereqObj = curProbe.prereq ? C.NODE_MAP.get(curProbe.prereq) : null;
            stu.mistakes.unshift({
              id: 'm_probe_' + Date.now(),
              subject: curProbe.subject,
              nodeId: curProbe.nodeId,
              prereqName: (prereqObj && prereqObj.name) || '基础定义',
              topic: curProbe.nodeName,
              cause: '概念/定理本质偏差',
              cleanStem: curProbe.q,
              rawWorkLine1: '来自 5 题二分脉冲摸底',
              wrongLineDiagnosis: curProbe.why,
              hints: [curProbe.why, '请在草稿纸重新推导确认关键条件'],
              variantQuestion: `请用自己的话写出「${curProbe.nodeName}」最易踩坑条件并举例验算。`,
              variantAnswerCheck: curProbe.opts[curProbe.ans],
              ironRule: '',
              status: 'GUIDED',
              hasParabolaBoard: curProbe.nodeId === 'jm_fn2',
              stability: 1.5,
              difficulty: 5.8,
              attemptRounds: 0,
              relapseCount: 0,
              examVerifiedScore: 0,
              photo: '',
              scratchPhoto: '',
              createdAt: today,
              lastReviewedAt: today,
              nextReview: today
            });
            saveDB(db);
          }
        }
        renderView(false);
      };
    });
  }

  // ================== TAB 4: 家长参谋 (PIN · 真考金印 · 全9科ROI与录分 · 一页笺 · 纪传 · ZW1 · 双引擎API) ==================
  function renderAdvisorAndPaper(mount, stu, stageCfg, radar, today, animateTab) {
    const enterCls = animateTab ? 'tab-enter' : '';
    if (!db.pinUnlocked) {
      mount.innerHTML = `
        <div class="${enterCls} stack-md">
          <div class="l-card highlight stack-sm">
            <div class="row-between">
              <span class="h-title">一日一页 · 纯净 A4 靶向清障笺</span>
              <span class="tag tag-jade">免手机纸笔流</span>
            </div>
            <div class="t-xs">自动抹除原卷红叉与手写痕迹，自带点阵草稿格，周一至周五无需给手机也能闭环。</div>
            <button type="button" class="btn btn-jade btn-block" id="btnPrintNowFree">打印 / 导出今日 A4 靶向笺 PDF</button>
          </div>

          <div class="l-card stack-sm">
            <div class="h-title">家长 3 分钟参谋舱（PIN 锁守护）</div>
            <div class="t-xs">管理全科成绩档案、真考抢分核销、沟通避雷话术与国内 AI 密钥（初始 PIN：<span class="zw-mono">0000</span>）</div>
            <div class="row-start">
              <input type="password" id="inPinTry" maxlength="6" placeholder="输入 4 位 PIN 码 (默认 0000)" class="flex-1-min" />
              <button type="button" class="btn btn-jade" id="btnUnlockPin">解锁参谋舱</button>
            </div>
          </div>
        </div>
      `;
      document.getElementById('btnPrintNowFree').onclick = () => printCleanTargetSheet(stu, today);
      document.getElementById('btnUnlockPin').onclick = () => {
        const val = (document.getElementById('inPinTry').value || '').trim();
        if (val === db.parentPin) {
          db.pinUnlocked = true;
          saveDB(db);
          renderView(false);
        } else {
          showToast('PIN 码不正确（初始默认 0000）');
        }
      };
      return;
    }

    const comm = A.buildParentCommunicationGuide(stu, radar);
    const pm = stu.postMortem || { dontKnow: 0, halfStuck: 0, carelessStrategy: 0 };
    const pmTotal = Math.max(1, pm.dontKnow + pm.halfStuck + pm.carelessStrategy);
    const strategyRatio = Math.round((pm.carelessStrategy / pmTotal) * 100);
    const targetMistakes = (stu.mistakes || []).filter(m => m.status !== 'IMMUNIZED').slice(0, 2);

    // Clean 2-tier top toolbar: ZERO squishing, ZERO right-edge clipping!
    const topToolbarHTML = `
      <div class="stack-xs" style="margin-bottom:11px;">
        <div class="row-between">
          <span class="tag tag-jade">参谋舱已解锁 · 三重防丢档开启</span>
          <button type="button" class="btn btn-sm btn-crimson" id="btnLockPin">🔒 上锁交还孩子</button>
        </div>
        <div class="grid-2">
          <button type="button" class="btn btn-sm ${ui.showPaperPreview ? 'btn-jade' : 'btn-ghost'}" id="btnFlipPaperPreview">${ui.showPaperPreview ? '← 返回参谋总览' : '预览 A4 一页笺'}</button>
          <button type="button" class="btn btn-sm ${ui.showChroniclePreview ? 'btn-jade' : 'btn-ghost'}" id="btnFlipChronicle">${ui.showChroniclePreview ? '← 返回参谋总览' : '预览学期破壁纪传'}</button>
        </div>
      </div>
    `;

    mount.innerHTML = `
      <div class="${enterCls}">
        ${topToolbarHTML}

        ${ui.showChroniclePreview ? `
          <div class="stack-sm">
            ${P.buildSemesterChronicleHTML(stu, today)}
            <button type="button" class="btn btn-jade btn-block" id="btnPrintChronicle">打印 / 导出《个人破壁纪传》PDF</button>
          </div>
        ` : ui.showPaperPreview ? `
          <div class="stack-sm">
            ${buildA4SheetInnerHTML(stu, targetMistakes, today)}
            <button type="button" class="btn btn-jade btn-block" id="btnPrintA4">调用系统打印 / 另存为 A4 PDF</button>
          </div>
        ` : `
          <!-- 1. 真考场鎏金抢分核销账本 -->
          <div class="l-card highlight stack-xs" style="border-color:rgba(245,158,11,0.45);">
            <div class="row-between">
              <div class="flex-1-min">
                <div class="t-xs">学校真考场实证挽回总分</div>
                <div class="hero-metric" style="color:var(--gold); margin-top:2px;">+${stu.verifiedGainScore || 0} <span style="font-size:13px; font-weight:700;">分</span></div>
              </div>
              <div class="vermilion-stamp gold-verified zw-serif"><span>真考</span><span>金印</span></div>
            </div>
            <div class="row-between" style="padding-top:4px;">
              <span class="t-muted">下次大考日（考期倒推锁）：</span>
              <input type="date" id="inExamDate" value="${stu.targetExamDate || ''}" style="width:146px; padding:4px 8px; font-size:12px;" />
            </div>
          </div>

          ${(stu.mistakes || []).filter(m => m.status === 'FSRS_ACTIVE').length ? `
            <div class="l-card stack-xs">
              <div class="h-sub">发卷后一键真分核销（升级鎏金印）</div>
              ${stu.mistakes.filter(m => m.status === 'FSRS_ACTIVE').map(m => `
                <div class="l-card-sm row-between">
                  <div class="t-xs flex-1-min" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;"><strong style="color:var(--txt-1);">${m.subject}·${m.topic}</strong></div>
                  <button type="button" class="btn btn-sm btn-gold" data-verify-exam="${m.id}">真考 +5分</button>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <!-- 2. 沟通避雷翻译官 -->
          <div class="l-card stack-sm">
            <div class="h-title">每周 3 分钟教育参谋与沟通避雷针</div>
            <div class="t-xs" style="color:var(--gold); font-weight:700;">焦点：${comm.headline}</div>
            <div class="l-card-sm" style="background:var(--jade-glow); border-color:var(--rim-bright);">
              <div class="h-sub" style="color:var(--jade);">✓ 今晚只需做这 1 步：</div>
              <div class="t-xs" style="color:var(--txt-1); margin-top:2px;">${comm.doAction}</div>
            </div>
            <div class="l-card-sm" style="background:var(--crimson-soft); border-color:rgba(244,63,94,0.3);">
              <div class="h-sub" style="color:var(--crimson);">✕ 青春期沟通避雷：</div>
              <div class="t-xs" style="color:var(--txt-1); margin-top:2px;">${comm.avoidSay}</div>
            </div>
            <div class="grid-2">
              <button type="button" class="btn btn-sm btn-jade" id="btnParentCapture">白昼代拍录卷</button>
              <button type="button" class="btn btn-sm btn-ghost" id="btnParentPrint">打今日一页笺</button>
            </div>
          </div>

          <!-- 3. 全科目精力分配 & 选科提分 ROI 象限 + 全科录分器（彻底解决重叠与缺科！） -->
          <div class="l-card stack-sm">
            <div class="row-between">
              <span class="h-sub">全 ${stageCfg.subjects.length} 科提分 ROI 象限与成绩档案</span>
              <button type="button" class="btn btn-sm btn-ghost" id="btnToggleScoreEd">${ui.showScoreEditor ? '收起录分' : '+ 录入成绩'}</button>
            </div>

            ${ui.showScoreEditor ? `
              <div class="l-card-sm stack-xs" style="border-color:var(--jade);">
                <div class="t-xs" style="font-weight:700; color:var(--jade);">录入 / 更新单科最新考试成绩</div>
                <div class="grid-3">
                  <select id="scSub">
                    ${stageCfg.subjects.map(s => `<option value="${s}">${s}</option>`).join('')}
                  </select>
                  <input type="number" id="scVal" placeholder="得分(如88)" />
                  <input type="number" id="scFull" placeholder="满分" value="100" />
                </div>
                <button type="button" class="btn btn-sm btn-jade btn-block" id="btnSaveScore">保存该科成绩并刷新全科象限</button>
              </div>
            ` : ''}

            ${P.renderSubjectROISVG(stu)}
          </div>

          <!-- 4. 考后元认知三盘账 -->
          <div class="l-card stack-sm">
            <div class="row-between">
              <span class="h-sub">考后元认知「三盘账」复盘</span>
              <span class="tag ${strategyRatio >= 30 ? 'tag-crimson' : 'tag-subtle'}">非知识丢分 ${strategyRatio}%</span>
            </div>
            <div class="grid-3">
              <div><div class="t-muted">真不会(分)</div><input type="number" id="pm1" value="${pm.dontKnow}" /></div>
              <div><div class="t-muted">半会卡壳</div><input type="number" id="pm2" value="${pm.halfStuck}" /></div>
              <div><div class="t-muted">审题/时间崩</div><input type="number" id="pm3" value="${pm.carelessStrategy}" /></div>
            </div>
            <div class="t-xs">${strategyRatio >= 30 ? '⚠️ 处方：“会但丢分”超 30%，禁盲目加刷难题！重点抓「读题圈词 + 草稿对折分区 + 单题5分钟跳过止损」。' : '失分主要集中在知识断链点，跟随星图溯源补齐即可。'}</div>
            <button type="button" class="btn btn-sm btn-ghost" id="btnSavePM">更新三盘账诊断</button>
          </div>

          <!-- 5. ZW1 微信双机离线同步（单行紧凑按钮） -->
          <div class="l-card stack-sm">
            <div class="h-sub">双机零服务器同步（微信粘贴 ZW1 口令）</div>
            <div class="grid-2">
              <button type="button" class="btn btn-sm btn-ghost" id="btnCopyZW1">复制 ZW1 同步码</button>
              <button type="button" class="btn btn-sm btn-ghost" id="btnExportJson">导出 .zwpack</button>
            </div>
            <div class="row-start">
              <input type="text" id="inZW1Paste" placeholder="粘贴另一台手机的 ZW1:... 口令" class="flex-1-min" />
              <button type="button" class="btn btn-sm btn-jade" id="btnMergeZW1">1秒合并</button>
            </div>
          </div>

          <!-- 6. 国内直连单 Key 双引擎 AI 配置台 -->
          <div class="l-card stack-sm">
            <div class="row-between">
              <span class="h-sub">国内直连 AI 双引擎配置</span>
              <span class="tag tag-subtle">仅存本机</span>
            </div>
            <div>
              <div class="t-muted">选择国内平台预设</div>
              <select id="apiPresetSel">
                ${Object.entries(A.API_PRESETS).map(([k, v]) => `<option value="${k}" ${db.api.preset === k ? 'selected' : ''}>${v.name}</option>`).join('')}
              </select>
            </div>
            <div>
              <div class="t-muted">API Key（本地加密存储）</div>
              <input type="password" id="apiKeyIn" value="${db.api.apiKey || ''}" placeholder="粘贴 sk-... 密钥" />
            </div>
            <div class="grid-2">
              <div><div class="t-muted">Base URL</div><input type="text" id="apiBaseIn" value="${db.api.baseUrl}" /></div>
              <div><div class="t-muted">视觉识题模型</div><input type="text" id="apiVisIn" value="${db.api.visionModel}" /></div>
            </div>
            <div>
              <div class="t-muted">苏格拉底推理模型</div>
              <input type="text" id="apiTxtIn" value="${db.api.textModel}" />
            </div>
            <div class="grid-2">
              <button type="button" class="btn btn-sm btn-jade" id="btnSaveApi">保存配置</button>
              <button type="button" class="btn btn-sm btn-gold" id="btnTestApi">⚡ 测试连通</button>
            </div>
          </div>
        `}
      </div>
    `;

    document.getElementById('btnLockPin').onclick = () => {
      db.pinUnlocked = false;
      ui.showPaperPreview = false;
      ui.showChroniclePreview = false;
      saveDB(db);
      showToast('家长参谋舱已上锁');
      renderView(false);
    };
    document.getElementById('btnFlipPaperPreview').onclick = () => {
      ui.showPaperPreview = !ui.showPaperPreview;
      ui.showChroniclePreview = false;
      renderView(false);
    };
    document.getElementById('btnFlipChronicle').onclick = () => {
      ui.showChroniclePreview = !ui.showChroniclePreview;
      ui.showPaperPreview = false;
      renderView(false);
    };

    if (ui.showChroniclePreview) {
      document.getElementById('btnPrintChronicle').onclick = () => {
        document.getElementById('printMount').innerHTML = P.buildSemesterChronicleHTML(stu, today);
        window.print();
      };
      return;
    }
    if (ui.showPaperPreview) {
      document.getElementById('btnPrintA4').onclick = () => printCleanTargetSheet(stu, today);
      return;
    }

    document.getElementById('btnToggleScoreEd').onclick = () => {
      ui.showScoreEditor = !ui.showScoreEditor;
      renderView(false);
    };
    const saveScBtn = document.getElementById('btnSaveScore');
    if (saveScBtn) {
      saveScBtn.onclick = () => {
        const sub = document.getElementById('scSub').value;
        const val = Number(document.getElementById('scVal').value);
        const full = Number(document.getElementById('scFull').value || 100);
        if (!val && val !== 0) return showToast('请输入有效分数');
        if (!stu.exams) stu.exams = [];
        // Put latest exam at top so radar & ROI pick it up immediately
        stu.exams.unshift({ id: 'ex_' + Date.now(), title: '最新录入', subject: sub, score: val, full, date: today });
        ui.showScoreEditor = false;
        saveDB(db);
        showToast(`已更新【${sub}】成绩：${val}/${full}`);
        renderView(false);
      };
    }

    const exDateIn = document.getElementById('inExamDate');
    if (exDateIn) {
      exDateIn.onchange = () => {
        stu.targetExamDate = exDateIn.value;
        saveDB(db);
        showToast('考期倒推锁已更新');
        renderView(false);
      };
    }

    mount.querySelectorAll('[data-verify-exam]').forEach(b => {
      b.onclick = () => {
        const m = stu.mistakes.find(x => x.id === b.getAttribute('data-verify-exam'));
        if (m) {
          m.status = 'IMMUNIZED';
          m.examVerifiedScore = 5;
          stu.verifiedGainScore = (stu.verifiedGainScore || 0) + 5;
          saveDB(db);
          E.playCueBell(880, 0.16);
          fireStardustBurst();
          showToast(`「${m.topic}」已晋升真考鎏金印 (+5分)`);
          renderView(false);
        }
      };
    });

    document.getElementById('btnParentCapture').onclick = () => {
      ui.tab = 'xray';
      ui.showAddMistakeForm = true;
      renderView(true);
    };
    document.getElementById('btnParentPrint').onclick = () => printCleanTargetSheet(stu, today);

    document.getElementById('btnSavePM').onclick = () => {
      stu.postMortem = {
        dontKnow: Number(document.getElementById('pm1').value || 0),
        halfStuck: Number(document.getElementById('pm2').value || 0),
        carelessStrategy: Number(document.getElementById('pm3').value || 0)
      };
      saveDB(db);
      showToast('考后三盘账已更新');
      renderView(false);
    };

    document.getElementById('btnCopyZW1').onclick = async () => {
      const code = A.encodeZW1SyncCode(stu);
      try {
        await navigator.clipboard.writeText(code);
        showToast('ZW1 同步码已复制，可直接发微信！');
      } catch (_) {
        prompt('请复制以下 ZW1 同步口令发至另一台手机：', code);
      }
    };

    document.getElementById('btnMergeZW1').onclick = () => {
      try {
        const incoming = A.decodeZW1SyncCode(document.getElementById('inZW1Paste').value);
        const idx = db.students.findIndex(s => s.id === incoming.id);
        if (idx >= 0) {
          db.students[idx] = A.mergeStudentSnapshot(db.students[idx], incoming);
          db.activeStudentId = db.students[idx].id;
        } else {
          db.students.push(incoming);
          db.activeStudentId = incoming.id;
        }
        saveDB(db);
        showToast(`已成功合并「${incoming.name}」的学情！`);
        renderView(false);
      } catch (err) {
        showToast(err.message);
      }
    };

    document.getElementById('btnExportJson').onclick = () => {
      const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `zhiwei-backup-${today}.zwpack.json`;
      a.click();
      showToast('完整备份包已导出');
    };

    const presetSel = document.getElementById('apiPresetSel');
    presetSel.onchange = () => {
      const p = A.API_PRESETS[presetSel.value];
      if (p) {
        document.getElementById('apiBaseIn').value = p.baseUrl;
        document.getElementById('apiVisIn').value = p.visionModel;
        document.getElementById('apiTxtIn').value = p.textModel;
      }
    };

    const readApiForm = () => ({
      preset: presetSel.value,
      apiKey: document.getElementById('apiKeyIn').value.trim(),
      baseUrl: document.getElementById('apiBaseIn').value.trim(),
      visionModel: document.getElementById('apiVisIn').value.trim(),
      textModel: document.getElementById('apiTxtIn').value.trim()
    });

    document.getElementById('btnSaveApi').onclick = () => {
      db.api = readApiForm();
      saveDB(db);
      showToast('AI 配置已保存在本机');
    };

    document.getElementById('btnTestApi').onclick = async () => {
      const btn = document.getElementById('btnTestApi');
      db.api = readApiForm();
      saveDB(db);
      btn.disabled = true;
      btn.textContent = '探测中...';
      try {
        const res = await A.testConnection(db.api);
        showToast('🟢 连通成功：' + res.slice(0, 16));
      } catch (err) {
        showToast('🔴 ' + err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = '⚡ 测试连通';
      }
    };
  }

  function buildA4SheetInnerHTML(stu, list, today) {
    const items = list.length ? list : (stu.mistakes || []).slice(0, 2);
    return `
      <div class="a4-sheet stack-sm">
        <div class="row-between" style="border-bottom:2px solid #161917; padding-bottom:8px;">
          <div class="flex-1-min">
            <div class="zw-serif" style="font-size:16px; font-weight:800;">知微 · 一日一页无痕靶向清障笺</div>
            <div style="font-size:11px; color:#525C57;">${stu.name} · ${today} · 脱离手机纸笔限时 25 分钟</div>
          </div>
          <div class="zw-mono" style="border:1.5px solid #161917; border-radius:6px; padding:4px 7px; font-size:10px; text-align:center; line-height:1.2; flex-shrink:0;">
            写完拍回<br/>自动盖印
          </div>
        </div>

        ${items.map((m, i) => `
          <div class="print-item stack-xs">
            <div class="row-between" style="font-size:12px;">
              <strong>【靶点 ${i + 1} · 无痕重做】${m.subject} · ${m.topic}</strong>
              <span style="color:#B91C1C; font-size:11px;">${shortCauseLabel(m.cause)}</span>
            </div>
            <div style="font-size:12.5px; line-height:1.6;">${fmtMath(m.cleanStem)}</div>
            <div class="dot-grid-box">
              <div class="row-between" style="font-size:10px; color:#7A827D;">
                <span>左区：画示意图 / 圈隐含条件</span>
                <span>右区：规范分步推导（保留步骤分）</span>
              </div>
            </div>
            <div style="font-size:12px; padding-top:4px;">
              <strong style="color:#166E58;">【同源变式闯关】</strong> ${fmtMath(m.variantQuestion)}
            </div>
            <div class="dot-grid-box" style="min-height:74px;"></div>
            <div style="background:#F0EDE4; padding:6px 10px; border-radius:8px; font-size:11px;">
              <strong>【我的一句话避坑铁律】：</strong>__________________________________________
            </div>
            ${(m.relapseCount || 0) >= 1 ? `
              <div style="padding:6px 10px; border:1px dashed #B45309; border-radius:8px; font-size:10.5px; color:#78350F;">
                <strong>带着去问学校任课老师：</strong>${P.buildTeacherBridgeNote(stu, m)}
              </div>
            ` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }

  function printCleanTargetSheet(stu, today) {
    const picks = (stu.mistakes || []).filter(m => m.status !== 'IMMUNIZED').slice(0, 2);
    document.getElementById('printMount').innerHTML = buildA4SheetInnerHTML(stu, picks, today);
    window.print();
  }

  function init() {
    document.getElementById('studentSwitcher').onchange = (e) => {
      db.activeStudentId = e.target.value;
      ui.subjectFilter = '全部';
      ui.activeMistakeId = null;
      ui.showSealCeremonyFor = null;
      ui.probeStep = 0;
      ui.probeSelectedIdx = -1;
      ui.probeFeedback = '';
      saveDB(db);
      renderView(true);
    };

    document.getElementById('themeBtn').onclick = () => {
      db.theme = db.theme === 'washi' ? 'obsidian' : 'washi';
      saveDB(db);
      renderView(false);
    };

    const gModal = document.getElementById('guideModal');
    document.getElementById('guideBtn').onclick = () => gModal.classList.add('open');
    document.getElementById('btnCloseGuide').onclick = () => gModal.classList.remove('open');

    document.querySelectorAll('.dock-item').forEach(btn => {
      btn.onclick = () => {
        if (ui.tab === btn.dataset.tab) return;
        E.stopDictation();
        ui.dictationRunning = false;
        ui.tab = btn.dataset.tab;
        renderView(true);
      };
    });

    if (P && P.recoverVaultIfMissing) {
      P.recoverVaultIfMissing(DB_KEY).then(recovered => {
        if (recovered && recovered.students) {
          db = recovered;
          renderView(false);
        }
      });
    }
    renderView(true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
