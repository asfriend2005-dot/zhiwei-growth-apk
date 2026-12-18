/* ==========================================================================
   知微 V3.0 · 旗舰空间交互主控引擎 (www/js/app-v3.js)
   完整闭环：
   1) 星图书桌：60fps 活体先修星图 + 30天蝴蝶效应时间推演滑块 + 护心同心三环 & 熔断开关
                + 小一萤火虫十格阵算理分龄自适应
   2) X光破壁：拍照/白昼收件箱双轨录题 + X光手写错步透视滑杆 + 动态抛物线极值画板
                + 苏格拉底三级提示阶梯 + 离线手写草稿板/拍草稿验步 + 3D全息鎏金朱砂印典藏卡册
   3) 声波与图：Web Speech 自动语音报听写 + SVG 毛玻璃图像遮罩背图 + 讯飞式 5 题二分摸底
   4) 参谋与纸：4位家长PIN锁 + 真考场核销抢分账本 & 考后元认知三盘账 + 沟通避雷话术
                + 一日一页无痕 A4 靶向清障笺直打 + ZW1: 微信离线同步 + 国内双引擎 AI 配置台
   ========================================================================== */
(function () {
  'use strict';

  const DB_KEY = 'zhiwei_v3_spatial_db';
  const C = window.ZW_CURRICULUM;
  const R = window.ZW_RADAR;
  const E = window.ZW_ENGINE;
  const A = window.ZW_AISYNC;
  const P = window.ZW_PILLARS;

  // --- 1. 默认开箱即用种子数据库（免 Key 首日即有完整星图与真实样板） ---
  function createSeedDB() {
    const today = E.todayStr(0);
    return {
      version: 3,
      theme: 'obsidian', // 'obsidian' | 'washi'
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
          goal: '目标深圳中学 · 全科零短板均衡 + 数学函数超前贯通',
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
              gapDiagnosis: '一稿要点齐全无语法硬伤（12分档），但差的那 3 分卡在：① 结尾直白缺少情感升华从句；② 动词全是简单词 did/went，缺具象动作细节。',
              origLine: 'My mom came to school to watch my race, and I felt very moved.',
              upgradedLine: 'Spotting my mom cheering breathlessly by the finish line, I felt a warm surge of courage coursing through me.',
              draft2Done: true
            }
          ],
          postMortem: { dontKnow: 4, halfStuck: 6, carelessStrategy: 5 },
          flashcards: [
            { id: 'fc1', subject: '英语', term: 'accommodate', context: '完形原句：The cabin can accommodate up to six hikers.（容纳；为…提供住宿）', stability: 1.6, difficulty: 5.5, lastReviewedAt: E.todayStr(-2) },
            { id: 'fc2', subject: '英语', term: 'reluctant', context: '阅读原句：She gave a reluctant nod.（勉强的，不情愿的 — 易混词 relevant）', stability: 1.5, difficulty: 5.2, lastReviewedAt: E.todayStr(-2) },
            { id: 'fc3', subject: '语文', term: '乃不知有汉', context: '桃花源记错题实词：“乃”此处译为“竟然、居然”，不可误译为“于是”', stability: 2.1, difficulty: 4.8, lastReviewedAt: E.todayStr(-3) },
            { id: 'fc4', subject: '英语', term: 'take into account', context: '写作升格短语：We must take local weather into account.（把…考虑在内）', stability: 2.4, difficulty: 4.5, lastReviewedAt: E.todayStr(-2) }
          ],
          occlusions: [
            { id: 'oc1', title: '初中生物 · 心脏四腔与血管连接', q1: '左心室（壁最厚）射血入 →', a1: '主动脉（体循环起点）', q2: '肺静脉（流鲜红动脉血）汇入 →', a2: '左心房' },
            { id: 'oc2', title: '初中物理 · 动态电路滑动变阻器判别', q1: '串联电路滑片右移阻值变大，电流表 →', a1: '示数变小', q2: '定值电阻两端电压表与电流表比值 →', a2: '保持不变（等于定值电阻 R）' }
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
              wrongLineDiagnosis: '第 2 行断层：直接令左端点 x = 1 代入得 (1 - h)² - 1 = 3 ⇒ h = 3，漏验 h = 3 时对称轴其实落在 [1, 4] 内部，此时最小值是 -1 而非 3！',
              hints: [
                '【L1 指路】先看你算出的 h = 3：当对称轴 x = 3 时，顶点在不在区间 [1, 4] 里面？试着拨动下方对称轴滑块看看！',
                '【L2 搭桥】动轴定区间必分三段画草图：① 轴在区间左 (h < 1)；② 轴在区间内 (1 ≤ h ≤ 4)；③ 轴在区间右 (h > 4)。',
                '【L3 留白】当 h < 1 时在 x=1 取最小值 (1-h)²-1=3 ⇒ h=-1(合题)；当 h > 4 时在 x=4 取最小值 (4-h)²-1=3 ⇒ h=___？'
              ],
              variantQuestion: '【同源变式门禁】若二次函数 y = (x - m)² + 1 在区间 x ∈ [0, 3] 上的最小值为 5，请在草稿纸分三段求出实数 m 的所有值。',
              variantAnswerCheck: '分 m<0 得 (0-m)²+1=5 => m=-2；0<=m<=3 时最小值为1!=5无解；m>3 得 (3-m)²+1=5 => m=5。故 m=-2 或 m=5。',
              ironRule: '遇含参对称轴先画轴左·轴中·轴右三段图，算出参数必代回前提区间验真伪！',
              status: 'GUIDED', // NEW | GUIDED | FSRS_ACTIVE | IMMUNIZED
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
              topic: '商鞅变法材料主观题四步踩分',
              cause: '脱离材料原话纯靠默写',
              cleanStem: '阅读秦国竹简史料，结合所学简析商鞅变法在政治与军事上的核心举措及历史影响（6分）。',
              rawWorkLine1: '已得分点：准确答出奖励军功、增强秦军战斗力（+3分）',
              wrongLineDiagnosis: '漏得分点（-3分）：材料第二句“集小乡邑聚为县，置令丞”未提取映射为教材标准术语【推行县制，加强中央集权】！',
              hints: [
                '【L1 指路】圈出材料原话里的“聚为县，置令丞”，这对应课本哪一项地方行政制度？',
                '【L2 搭桥】历史材料题铁律：一句材料关键词 → 映射一个课本专有名词 → 跟一句对国家治理的作用。',
                '【L3 留白】政治举措：确立______制，由国君直接任免官吏，作用是加强了______，为后世地方行政奠定基础。'
              ],
              variantQuestion: '【材料踩分变式】材料：“废井田，开阡陌，民得买卖”——请按「材料提炼 → 教材术语 → 经济作用」三步写出满分答案（4分）。',
              variantAnswerCheck: '废除井田制，允许土地自由买卖（2分）；确立封建土地私有制，调动生产积极性促进农业发展（2分）。',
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
              topic: '一元二次方程配方法常数补偿',
              cause: '运算/符号/移项失误',
              cleanStem: '用配方法解方程 2x² - 8x + 3 = 0，求配方后的标准形式。',
              rawWorkLine1: '已提取二次项系数 2(x² - 4x) + 3 = 0',
              wrongLineDiagnosis: '括号内 +4 配方后，括号外漏乘系数 2，写成 2(x-2)² + 3 - 4 = 0（应减去 2×4 = 8）。',
              hints: ['先把二次项系数化为 1 最稳妥！'],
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
          exams: [
            { id: 'ex1', title: '11月期中联考', subject: '英语', score: 94, full: 100, date: E.todayStr(-14) },
            { id: 'ex2', title: '11月期中联考', subject: '数学', score: 91, full: 100, date: E.todayStr(-14) },
            { id: 'ex3', title: '11月期中联考', subject: '物理', score: 89, full: 100, date: E.todayStr(-14) },
            { id: 'ex4', title: '11月期中联考', subject: '语文', score: 86, full: 100, date: E.todayStr(-14) },
            { id: 'ex5', title: '11月期中联考', subject: '道法', score: 85, full: 100, date: E.todayStr(-14) },
            { id: 'ex6', title: '11月期中联考', subject: '历史', score: 76, full: 100, date: E.todayStr(-14) }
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
          postMortem: { dontKnow: 1, halfStuck: 1, carelessStrategy: 1 },
          flashcards: [
            { id: 'fc_g1', subject: '语文', term: '春风吹，夏雨落', context: '一年级识字朗读：区分“吹”（口字旁，用嘴吹气）与“落”（草字头）', stability: 3.0, difficulty: 3.5, lastReviewedAt: E.todayStr(-1) }
          ],
          occlusions: [],
          mistakes: [
            {
              id: 'm_g1_1',
              subject: '数学',
              nodeId: 'em_num20',
              prereqName: '10的分与合',
              topic: '20以内退位减法（破十法算理）',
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
          goal: '跨越初高数理断崖 · 严抓含参分类完整性与限时抢分策略',
          targetExamDate: E.todayStr(12),
          freezeShield: false,
          freezeDays: 0,
          manualMelt: false,
          verifiedGainScore: 11,
          wellness: { date: today, sleep: 8.0, sport: 45, mood: 'normal' },
          postMortem: { dontKnow: 5, halfStuck: 7, carelessStrategy: 8 },
          flashcards: [
            { id: 'fc_s1', subject: '英语', term: 'be exposed to', context: '高考七选五原句：Children exposed to bilingual environments adapt faster.（接触；暴露于，注意 to 是介词后接名词/动名词）', stability: 1.9, difficulty: 5.4, lastReviewedAt: E.todayStr(-2) }
          ],
          occlusions: [
            { id: 'oc_s1', title: '高一物理 · 斜面受力正交分解易错点', q1: '物体沿倾角 θ 斜面匀速下滑，滑动摩擦力 f =', a1: 'mg·sinθ（且等于 μ·mg·cosθ）', q2: '若撤去外力后沿粗糙斜面上滑，加速度 a =', a2: 'g·(sinθ + μ·cosθ)' }
          ],
          mistakes: [
            {
              id: 'm_s1_1',
              subject: '数学',
              nodeId: 'sm_fn_prop',
              prereqName: '二次函数对称轴、顶点与区间最值',
              topic: '含参复合函数单调性与定义域优先锁',
              cause: '审题漏隐含条件/定义域',
              cleanStem: '求函数 f(x) = ln(x² - 2x - 3) 的单调递增区间。',
              rawWorkLine1: '求内层二次函数 u = x² - 2x - 3 对称轴为 x = 1',
              wrongLineDiagnosis: '第 2 行断层：直接答单调递增区间为 [1, +∞)，漏掉了对数真数必须大于 0（x² - 2x - 3 > 0 ⇒ x < -1 或 x > 3）的定义域生命线！',
              hints: [
                '【L1 指路】函数求单调区间第一铁律是什么？ln(u) 对真数 u 有什么硬约束？',
                '【L2 搭桥】先解 x² - 2x - 3 > 0 得定义域 (-∞, -1) ∪ (3, +∞)，再取它与 [1, +∞) 的交集！',
                '【L3 留白】取交集后，真正合法的单调递增区间是 (___, +∞)（注意端点 3 能不能取等号？）。'
              ],
              variantQuestion: '【高一防坑变式】若函数 f(x) = log_{0.5}(x² - 4x + 3)，求其单调递增区间（注意底数 0.5 < 1 同增异减 + 真数 > 0！）。',
              variantAnswerCheck: '真数 x²-4x+3>0 得 x<1 或 x>3；底数0.5递减，要求内层递减即 x<2，取交集得 (-∞, 1)。',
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
          exams: [
            { id: 'ex_s1', title: '高一月考', subject: '英语', score: 132, full: 150, date: E.todayStr(-10) },
            { id: 'ex_s2', title: '高一月考', subject: '数学', score: 118, full: 150, date: E.todayStr(-10) },
            { id: 'ex_s3', title: '高一月考', subject: '物理', score: 74, full: 100, date: E.todayStr(-10) }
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
        if (parsed && parsed.version >= 3 && Array.isArray(parsed.students)) return parsed;
      }
    } catch (_) {}
    const seed = createSeedDB();
    saveDB(seed);
    return seed;
  }

  function saveDB(nextDb) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(nextDb));
      if (P && P.mirrorSaveVault) P.mirrorSaveVault(nextDb);
    } catch (err) {
      showToast('存储空间不足，建议导出备份清理旧大图');
    }
  }

  let db = loadDB();

  // UI Transient State
  const ui = {
    tab: 'star',             // 'star' | 'xray' | 'lab' | 'advisor'
    butterflyMode: 'heal',   // 'heal' | 'drift'
    butterflyDay: 22,
    selectedStarNodeId: null,
    activeMistakeId: null,
    xraySplit: 58,
    axisH: 2.6,
    hintIdx: 0,
    showSealCeremonyFor: null,
    showAddMistakeForm: false,
    pendingPhotoData: '',
    pendingVariantPhotoData: '',
    fireflyTaken: 5,
    occlRevealed: {},
    dictationRunning: false,
    dictationStatusText: '',
    probeStep: 0,
    probeFeedback: '',
    showPaperPreview: false,
    showChroniclePreview: false,
    sceneOverride: 'auto',   // 'auto' | 'weekday' | 'weekend' | 'pre_exam'
    labSubTab: 'sonic',      // 'sonic' | 'selfstudy' | 'essay'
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

  // --- 2. 粒子爆发庆祝特效 (变式通关 / 真考盖金印) ---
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
    const pts = Array.from({ length: 52 }, () => {
      const a = Math.random() * Math.PI * 2;
      const s = 2 + Math.random() * 5.5;
      return {
        x: W * 0.5,
        y: H * 0.48,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 1.8,
        r: 1.8 + Math.random() * 2.8,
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
        p.alpha -= 0.021;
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

  // --- 3. Apple Watch 级同心三环 SVG (外环睡眠 · 中环运动 · 内环认知负荷) ---
  function renderHealthRingsSVG(stu, stageCfg, circuitBroken) {
    const sleepPct = Math.min(1, Number(stu.wellness.sleep || 0) / Math.max(1, stageCfg.sleepTarget));
    const sportPct = Math.min(1, Number(stu.wellness.sport || 0) / Math.max(1, stageCfg.sportTarget));
    const loadPct = circuitBroken || stu.manualMelt ? 0.24 : 0.58;
    const c1 = 2 * Math.PI * 30;
    const c2 = 2 * Math.PI * 22;
    const c3 = 2 * Math.PI * 14;
    const trk = db.theme === 'washi' ? 'rgba(20,28,24,0.09)' : 'rgba(255,255,255,0.09)';

    return `
      <svg width="78" height="78" viewBox="0 0 78 78" style="transform:rotate(-90deg); flex-shrink:0;">
        <circle cx="39" cy="39" r="30" fill="none" stroke="${trk}" stroke-width="5.5" />
        <circle cx="39" cy="39" r="30" fill="none" stroke="#10B981" stroke-width="5.5" stroke-linecap="round"
                stroke-dasharray="${c1.toFixed(1)}" stroke-dashoffset="${(c1 * (1 - sleepPct)).toFixed(1)}" />
        <circle cx="39" cy="39" r="22" fill="none" stroke="${trk}" stroke-width="5.5" />
        <circle cx="39" cy="39" r="22" fill="none" stroke="#F59E0B" stroke-width="5.5" stroke-linecap="round"
                stroke-dasharray="${c2.toFixed(1)}" stroke-dashoffset="${(c2 * (1 - sportPct)).toFixed(1)}" />
        <circle cx="39" cy="39" r="14" fill="none" stroke="${trk}" stroke-width="5.5" />
        <circle cx="39" cy="39" r="14" fill="none" stroke="${circuitBroken || stu.manualMelt ? '#38BDF8' : '#F43F5E'}" stroke-width="5.5" stroke-linecap="round"
                stroke-dasharray="${c3.toFixed(1)}" stroke-dashoffset="${(c3 * (1 - loadPct)).toFixed(1)}" />
      </svg>
    `;
  }

  // --- 4. 60fps 活体先修星图 + 蝴蝶效应连锁渲染器 ---
  function mountConstellationCanvas(stu) {
    if (ui.starAnimFrame) cancelAnimationFrame(ui.starAnimFrame);
    const cv = document.getElementById('liveStarCanvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = cv.clientWidth * dpr;
    cv.height = cv.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Pick stage-relevant star constellation chain
    let starIds = ['em_frac', 'jm_alg', 'jm_eq2', 'jm_fn2', 'sm_fn_prop', 'jh_mat', 'je_clause'];
    if (stu.stage === 'elem_low') {
      starIds = ['em_num20', 'em_muldiv', 'ec_read1', 'ee_phonics'];
    } else if (stu.stage === 'senior') {
      starIds = ['jm_fn2', 'sm_fn_prop', 'sm_exp_log', 'sm_deriv', 'sp_newton', 'se_read_wr'];
    }

    const coords = [
      { rx: 0.13, ry: 0.56 },
      { rx: 0.29, ry: 0.34 },
      { rx: 0.48, ry: 0.42 },
      { rx: 0.69, ry: 0.28 },
      { rx: 0.88, ry: 0.42 },
      { rx: 0.40, ry: 0.77 },
      { rx: 0.70, ry: 0.76 }
    ];

    const stars = starIds.map((id, idx) => {
      const node = C.NODE_MAP.get(id) || { id, subject: '数学', name: id, prereq: null };
      const c = coords[idx % coords.length];
      return { ...node, rx: c.rx, ry: c.ry, shortName: node.name.slice(0, 7) };
    });

    const starIndex = new Map(stars.map((s, i) => [s.id, i]));
    const edges = [];
    stars.forEach((s, idx) => {
      if (s.prereq && starIndex.has(s.prereq)) {
        edges.push([starIndex.get(s.prereq), idx]);
      } else if (idx > 0 && idx < 5) {
        edges.push([idx - 1, idx]);
      }
    });

    let tick = 0;
    function drawLoop() {
      if (!document.getElementById('liveStarCanvas')) return;
      tick += 0.025;
      const W = cv.clientWidth;
      const H = cv.clientHeight;
      ctx.clearRect(0, 0, W, H);

      const sim = E.simulateButterfly(stu, ui.butterflyMode, ui.butterflyDay);
      const activeDirect = new Set((stu.mistakes || []).filter(m => m.status !== 'IMMUNIZED').map(m => m.nodeId));

      // Edges + Photon energy flow
      edges.forEach(([i, j], eIdx) => {
        const a = stars[i], b = stars[j];
        const x1 = a.rx * W, y1 = a.ry * H;
        const x2 = b.rx * W, y2 = b.ry * H;
        const broken = ui.butterflyMode === 'drift' && sim.infectedNodes.has(b.id);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2 - 10;
        ctx.quadraticCurveTo(cx, cy, x2, y2);
        ctx.lineWidth = 1.8;
        if (broken) ctx.setLineDash([4, 4]);
        ctx.strokeStyle = broken ? 'rgba(244, 63, 94, 0.6)' : 'rgba(16, 185, 129, 0.38)';
        ctx.stroke();
        ctx.restore();

        const p = (tick * 0.45 + eIdx * 0.27) % 1;
        const px = (1 - p) * (1 - p) * x1 + 2 * (1 - p) * p * cx + p * p * x2;
        const py = (1 - p) * (1 - p) * y1 + 2 * (1 - p) * p * cy + p * p * y2;
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = broken ? '#FB7185' : '#6EE7B7';
        ctx.fill();
      });

      // Stars
      stars.forEach(s => {
        const x = s.rx * W, y = s.ry * H;
        const isSeed = activeDirect.has(s.id);
        const isInfected = ui.butterflyMode === 'drift' && sim.infectedNodes.has(s.id);
        let col = '#10B981';
        let glow = 'rgba(16,185,129,0.32)';
        if (isInfected) {
          col = '#F43F5E';
          glow = 'rgba(244,63,94,0.52)';
        } else if (isSeed && ui.butterflyDay < 8) {
          col = '#F59E0B';
          glow = 'rgba(245,158,11,0.52)';
        } else if (isSeed && ui.butterflyMode === 'heal') {
          col = '#34D399';
          glow = 'rgba(52,211,153,0.48)';
        }

        const pulse = (isSeed || isInfected) ? (1 + Math.sin(tick * 2.4) * 0.22) : 1;
        const grad = ctx.createRadialGradient(x, y, 1, x, y, 20 * pulse);
        grad.addColorStop(0, glow);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, 20 * pulse, 0, Math.PI * 2);
        ctx.fill();

        if (ui.selectedStarNodeId === s.id) {
          ctx.beginPath();
          ctx.arc(x, y, 12, 0, Math.PI * 2);
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(x, y, isSeed ? 7.2 : 5.8, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        ctx.font = '600 11px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#EAF2EE';
        ctx.fillText(s.shortName, x, y + 20);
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
        if (d < 38 && d < best) { best = d; hit = s; }
      });
      if (hit) {
        ui.selectedStarNodeId = hit.id;
        const linkedMistake = (stu.mistakes || []).find(m => m.nodeId === hit.id);
        if (linkedMistake) {
          ui.activeMistakeId = linkedMistake.id;
          showToast(`已定位「${hit.name}」对应病灶，点破壁即可进入`);
        } else {
          showToast(`先修节点「${hit.name}」当前状态稳固`);
        }
        renderView();
      }
    };

    drawLoop();
  }

  // --- 5. 动态抛物线极值光轨 SVG ---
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
      <svg viewBox="0 0 322 124" style="width:100%; height:122px; display:block;">
        <rect x="${mapX(1)}" y="8" width="${mapX(4) - mapX(1)}" height="104" rx="6" fill="rgba(16,185,129,0.13)" />
        <line x1="${mapX(h)}" y1="8" x2="${mapX(h)}" y2="112" stroke="#F59E0B" stroke-width="1.5" stroke-dasharray="3 3" />
        <polyline fill="none" stroke="rgba(148,163,184,0.38)" stroke-width="1.5" points="${full.join(' ')}" />
        <polyline fill="none" stroke="#10B981" stroke-width="3" stroke-linecap="round" points="${seg.join(' ')}" />
        <circle cx="${mapX(minX)}" cy="${mapY(minY)}" r="5.2" fill="#F43F5E" stroke="#FFFFFF" stroke-width="1.5" />
        <text x="161" y="20" font-size="11" font-weight="700" fill="#10B981" text-anchor="middle">${label}</text>
      </svg>
    `;
  }

  // --- 6. 四大主舱视图渲染 ---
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
        : `${stageCfg.shortLabel}${daysLeft > 0 ? ` · 距下次大考 ${daysLeft} 天(考期锁开启)` : ''}`;
    }
    document.querySelectorAll('.dock-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === ui.tab);
    });
    applyTheme();
  }

  function renderView() {
    syncHeaderAndDock();
    const stu = curStudent();
    const today = E.todayStr(0);
    const radar = R.analyzeStudent(stu, today);
    const stageCfg = radar.stageCfg;
    const mount = document.getElementById('viewScroll');

    if (ui.tab === 'star') {
      renderStarDesk(mount, stu, stageCfg, radar, today);
    } else if (ui.tab === 'xray') {
      renderXRaySurgical(mount, stu, stageCfg, radar, today);
    } else if (ui.tab === 'lab') {
      renderSonicLab(mount, stu, stageCfg, today);
    } else if (ui.tab === 'advisor') {
      renderAdvisorAndPaper(mount, stu, stageCfg, radar, today);
    }
  }

  // ================== TAB 1: 星图书桌（含三态自动变形：平日夜 / 周末深修 / 考前48h定心舱） ==================
  function renderStarDesk(mount, stu, stageCfg, radar, today) {
    const activeScene = P.resolveSceneMode(stu, ui.sceneOverride, today);
    const peCfg = P.PE_BENCHMARKS[stu.stage] || P.PE_BENCHMARKS.junior;
    const peVal = (stu.peRecord && stu.peRecord.val) || peCfg.defaultVal;
    const pePct = Math.min(100, Math.round((peVal / Math.max(1, peCfg.target)) * 100));
    const isMelted = radar.circuitBroken || stu.manualMelt || stu.freezeShield;
    const sim = E.simulateButterfly(stu, ui.butterflyMode, ui.butterflyDay);
    const dueCards = (stu.flashcards || []).filter(fc => E.computeRetrievability(fc, today, stu.freezeDays) < 0.91);
    const estMin = stu.freezeShield ? 0 : (isMelted ? 12 : (stageCfg.id === 'elem_low' ? 16 : 32));

    // 三态自动隐身切换条（后台14项重武器按场景浮出，平日绝不拥挤）
    const sceneStripHTML = `
      <div class="row-between" style="margin-bottom:10px;">
        <span class="t-muted">场景自适应变形：</span>
        <div class="row-start" style="gap:4px;">
          ${[
            ['weekday', '平日极简'],
            ['weekend', '周末深修'],
            ['pre_exam', '考前定心']
          ].map(([k, lbl]) => `
            <button type="button" class="pill-btn" data-scene="${k}" style="height:26px; padding:0 9px; border-color:${activeScene === k ? 'var(--jade)' : 'var(--rim)'}; color:${activeScene === k ? 'var(--jade)' : 'var(--txt-2)'}; background:${activeScene === k ? 'var(--jade-glow)' : 'var(--surface)'};">
              ${lbl}
            </button>
          `).join('')}
        </div>
      </div>
    `;

    // 若处于【考前48h定心舱】：彻底隐藏焦虑红灯与生题，只给 60s 稳心呼吸环 + 亲口鎏金铁律单！
    if (activeScene === 'pre_exam') {
      const myRules = (stu.mistakes || []).filter(m => m.ironRule);
      mount.innerHTML = `
        <div class="rise-in">
          ${sceneStripHTML}
          <div class="l-card highlight row-between" style="padding:18px;">
            <div class="stack-xs">
              <span class="tag tag-jade">考前 48 小时稳心保护态 · 已屏蔽新难题</span>
              <div class="h-title" style="font-size:18px;">跟随光环吸气 4 秒 · 呼气 4 秒</div>
              <div class="t-xs">考前夜刷生题只会制造假性恐慌。你平时已经焊牢了 ${myRules.length} 条黄金铁律，把会的稳稳拿满就是大胜！</div>
            </div>
            <div class="breath-orb">呼 · 吸</div>
          </div>

          <div class="l-card stack-sm">
            <div class="row-between">
              <span class="h-title">我的考前 15 分钟亲口避坑铁律单</span>
              <span class="tag tag-gold">考场定海神针</span>
            </div>
            ${myRules.length ? myRules.map((m, i) => `
              <div class="l-card-sm stack-xs">
                <div class="row-between">
                  <span class="h-sub">${i + 1}. ${m.subject} · ${m.topic}</span>
                  <span class="tag ${m.status === 'IMMUNIZED' ? 'tag-gold' : 'tag-jade'}">${m.status === 'IMMUNIZED' ? '真考金印' : '破壁印'}</span>
                </div>
                <div class="t-xs" style="color:var(--txt-1); font-weight:600;">“${m.ironRule}”</div>
              </div>
            `).join('') : '<div class="t-xs">快去 X 光破壁舱录下你的第一条避坑铁律吧！</div>'}
          </div>
        </div>
      `;
      mount.querySelectorAll('[data-scene]').forEach(b => {
        b.onclick = () => { ui.sceneOverride = b.getAttribute('data-scene'); renderView(); };
      });
      return;
    }

    // 周末深修态专属浮出入口（新课自学破冰舱 + 语英作文升格工坊）
    const weekendStudioHTML = activeScene === 'weekend' ? `
      <div class="l-card highlight stack-sm">
        <div class="row-between">
          <span class="h-sub" style="color:var(--gold);">周末自主深修专属浮出（平日自动隐身防干扰）</span>
          <span class="tag tag-gold">周末整块时段</span>
        </div>
        <div class="grid-2">
          <button type="button" class="btn btn-sm btn-ghost" id="btnGoSelfStudy">新课自学破冰舱</button>
          <button type="button" class="btn btn-sm btn-ghost" id="btnGoEssayShop">作文12→15升格坊</button>
        </div>
      </div>
    ` : '';

    // 小学低年级专属「萤火虫算理十格阵」卡片
    const kidBlockHTML = stageCfg.id === 'elem_low' ? `
      <div class="l-card highlight stack-sm">
        <div class="row-between">
          <span class="tag tag-gold">一年级萤火虫算理森林 · 免打字直通</span>
          <span class="t-xs">10 − ${ui.fireflyTaken} + 3 = <strong>${10 - ui.fireflyTaken + 3}</strong></span>
        </div>
        <div class="h-sub">点一点整盒的 10 只萤火虫，飞走 ${ui.fireflyTaken} 只后，把“破十法”怎么借 10 讲给小熊听：</div>
        <div class="grid-5">
          ${Array.from({ length: 10 }).map((_, i) => {
            const lit = i >= ui.fireflyTaken;
            return `<button type="button" class="btn btn-sm" data-firefly="${i + 1}" style="background:${lit ? 'linear-gradient(135deg,#10B981,#059669)' : 'var(--surface-subtle)'}; color:${lit ? '#fff' : 'var(--txt-3)'};">${lit ? '✦' : '·'}</button>`;
          }).join('')}
        </div>
        <button type="button" class="btn btn-jade btn-block" data-goto-xray="1">去按住麦克风讲给糊涂小熊听 →</button>
      </div>
    ` : '';

    // 初高中全科均衡水位雷达（木桶短板早发现）
    let balanceHTML = '';
    if (!stageCfg.hideRanking && (stu.exams || []).length >= 2) {
      const latestBySub = {};
      stu.exams.forEach(ex => {
        const pct = Math.round((Number(ex.score) / Math.max(1, Number(ex.full))) * 100);
        if (latestBySub[ex.subject] === undefined) latestBySub[ex.subject] = pct;
      });
      const entries = Object.entries(latestBySub);
      const avg = entries.reduce((s, [, v]) => s + v, 0) / Math.max(1, entries.length);
      balanceHTML = `
        <div class="l-card stack-sm">
          <div class="row-between">
            <span class="h-sub">全科木桶均衡水位（偏离均值 ≥8% 自动预警）</span>
            <span class="t-muted">均值 ${Math.round(avg)}%</span>
          </div>
          <div class="stack-xs">
            ${entries.map(([sub, pct]) => {
              const warn = avg - pct >= 8;
              const barCol = warn ? 'var(--gold)' : (pct >= 90 ? 'var(--jade)' : 'var(--txt-3)');
              return `
                <div class="row-start" style="font-size:12px;">
                  <span style="width:36px; color:var(--txt-2);">${sub}</span>
                  <div style="flex:1; height:7px; border-radius:99px; background:var(--surface-subtle); overflow:hidden;">
                    <div style="width:${pct}%; height:100%; border-radius:99px; background:${barCol};"></div>
                  </div>
                  <span class="zw-mono" style="width:38px; text-align:right; color:${warn ? 'var(--gold)' : 'var(--txt-2)'}; font-weight:${warn ? '700' : '500'};">${pct}%</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    mount.innerHTML = `
      <div class="rise-in">
        ${sceneStripHTML}
        ${weekendStudioHTML}
        <!-- 1. 活体先修星图 + 30天蝴蝶效应推演镜 -->
        <div class="l-card highlight" style="padding:12px; background:radial-gradient(120% 100% at 50% 0%, #112520 0%, #090E0D 80%); color:#EDF4F1;">
          <div class="row-between" style="margin-bottom:6px;">
            <div class="row-start" style="font-size:12px; font-weight:700;">
              <span class="pulse-dot" style="background:${ui.butterflyMode === 'heal' ? '#10B981' : '#F43F5E'};"></span>
              <span>${ui.butterflyMode === 'heal' ? '今日及时焊死微瑕 · 后续星链一路绿灯' : `放任不管第 ${ui.butterflyDay} 天 · 连环断链 +${sim.collapsedCount} 章`}</span>
            </div>
            <span class="zw-mono" style="font-size:11px; color:#9EB2AA;">预计睡眠 ${sim.projectedSleep}h</span>
          </div>

          <canvas id="liveStarCanvas" style="width:100%; height:158px; display:block; cursor:pointer;"></canvas>

          <div class="row-between" style="margin-top:8px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.1); flex-wrap:wrap; gap:6px;">
            <div class="row-start" style="gap:6px;">
              <button type="button" class="btn btn-sm ${ui.butterflyMode === 'heal' ? 'btn-jade' : 'btn-ghost'}" id="btnSimHeal" style="min-height:28px; padding:3px 10px;">及时焊死</button>
              <button type="button" class="btn btn-sm ${ui.butterflyMode === 'drift' ? 'btn-crimson' : 'btn-ghost'}" id="btnSimDrift" style="min-height:28px; padding:3px 10px; color:#FCA5A5;">拖延30天推演</button>
            </div>
            <div class="row-start" style="flex:1; min-width:130px;">
              <input type="range" id="simDaySlider" min="1" max="30" value="${ui.butterflyDay}" />
              <span class="zw-mono" style="font-size:11px; width:44px; text-align:right;">${ui.butterflyDay}天</span>
            </div>
          </div>
        </div>

        <!-- 2. 护心同心三环 & 大字号今日减负耗时 -->
        <div class="l-card row-between">
          <div class="stack-xs" style="min-width:0;">
            <div class="t-xs">今日靶向总耗时 · 搞定即止绝不加题</div>
            <div class="row-start" style="align-items:baseline;">
              <span class="hero-metric">${estMin}</span>
              <span class="t-xs" style="font-weight:700;">分钟</span>
              <span class="tag ${isMelted ? 'tag-gold' : 'tag-jade'}">${stu.freezeShield ? '休整护心盾冻结中' : (isMelted ? '护心减量保底档' : '抵消周末2张盲刷卷')}</span>
            </div>
            <div class="t-muted">外环睡眠 ${stu.wellness.sleep}h/${stageCfg.sleepTarget}h · 中环运动 ${stu.wellness.sport}m · 内环负荷</div>
            <div class="row-start" style="padding-top:4px; flex-wrap:wrap; gap:6px;">
              <button type="button" class="btn btn-sm btn-ghost" id="btnToggleMelt">${stu.manualMelt ? '✓ 已开作业熔断' : '学校作业多？一键熔断'}</button>
              <button type="button" class="btn btn-sm btn-ghost" id="btnToggleShield">${stu.freezeShield ? '🛡️ 休整盾已开' : '请假休整盾'}</button>
            </div>
          </div>
          ${renderHealthRingsSVG(stu, stageCfg, isMelted)}
        </div>

        ${kidBlockHTML}

        <!-- 3. 今晚三步清障流 -->
        <div class="l-card stack-sm">
          <div class="row-between">
            <span class="h-title">今晚三步靶向清障单</span>
            <button type="button" class="btn btn-sm btn-jade" id="btnQuickCapture">+ 拍新错题</button>
          </div>

          <!-- Step 1: FSRS 声波微闪卡 -->
          <div class="l-card-sm row-between" style="cursor:pointer;" id="cardStepFlash">
            <div class="row-start">
              <span class="tag tag-jade">01</span>
              <div>
                <div class="h-sub">语英错题原句声波微闪卡（${dueCards.length || stu.flashcards.length} 张）</div>
                <div class="t-xs">FSRS 黄金抗忘点 · 支持自动语音报听写</div>
              </div>
            </div>
            <span class="zw-mono t-xs">5m →</span>
          </div>

          <!-- Step 2: 今日核心错题 X 光破壁 -->
          ${!isMelted ? (radar.todayPicks.length ? radar.todayPicks.map((m, idx) => `
            <div class="l-card-sm row-between" style="cursor:pointer; border-color:var(--rim-bright);" data-open-mistake="${m.id}">
              <div class="row-start" style="min-width:0;">
                <span class="tag tag-gold">0${idx + 2}</span>
                <div style="min-width:0;">
                  <div class="h-sub" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${m.subject} · ${m.topic}</div>
                  <div class="t-xs">纸笔变式闯关 · 通关盖【知微破壁朱砂印】</div>
                </div>
              </div>
              <span class="tag tag-jade">破壁 →</span>
            </div>
          `).join('') : `<div class="l-card-sm t-xs">今日到期错题已全部清零！安心去运动或阅读吧。</div>`) : `
            <div class="l-card-sm t-xs" style="color:var(--gold); border-style:dashed;">
              护心保护生效中：数理/主观大题已平滑封存至【周六 A4 纯净靶向笺】，今晚准时洗漱睡觉。
            </div>
          `}

          <!-- Step 3: 睡眠运动与中考体测合流微记录 -->
          <details class="l-card-sm">
            <summary class="h-sub" style="cursor:pointer; list-style:none; display:flex; justify-content:space-between;">
              <span>03 · 睡眠 (${stu.wellness.sleep}h) & 体育达标 (${peVal}/${peCfg.target}${peCfg.unit})</span>
              <span class="t-xs">体测 ${pePct}% ▾</span>
            </summary>
            <div class="t-muted" style="margin-top:6px;">${peCfg.item}（护眼减压与升学体育满分二合一）</div>
            <div class="grid-3" style="margin-top:8px;">
              <div>
                <div class="t-muted">昨晚睡眠(h)</div>
                <input type="number" id="inWellSleep" step="0.5" min="3" max="14" value="${stu.wellness.sleep}" />
              </div>
              <div>
                <div class="t-muted">今日运动(m)</div>
                <input type="number" id="inWellSport" step="5" min="0" max="240" value="${stu.wellness.sport}" />
              </div>
              <div>
                <div class="t-muted">体测成绩</div>
                <input type="number" id="inPeVal" step="1" min="0" max="500" value="${peVal}" />
              </div>
            </div>
            <button type="button" class="btn btn-sm btn-jade btn-block" id="btnSaveWell" style="margin-top:8px;">保存节律与体育体测进度</button>
          </details>
        </div>

        ${balanceHTML}
      </div>
    `;

    mountConstellationCanvas(stu);

    document.getElementById('btnSimHeal').onclick = () => { ui.butterflyMode = 'heal'; renderView(); };
    document.getElementById('btnSimDrift').onclick = () => { ui.butterflyMode = 'drift'; renderView(); };
    document.getElementById('simDaySlider').oninput = (ev) => {
      ui.butterflyDay = Number(ev.target.value);
      renderView();
    };
    document.getElementById('btnToggleMelt').onclick = () => {
      stu.manualMelt = !stu.manualMelt;
      saveDB(db);
      showToast(stu.manualMelt ? '已开启护心减量熔断，硬骨头顺延至周末' : '已恢复常规靶向节奏');
      renderView();
    };
    document.getElementById('btnToggleShield').onclick = () => {
      stu.freezeShield = !stu.freezeShield;
      if (stu.freezeShield) stu.freezeDays = (stu.freezeDays || 0) + 1;
      saveDB(db);
      showToast(stu.freezeShield ? '休整护心盾已开启：FSRS 记忆衰减队列冻结零惩罚' : '已解除休整盾，继续星图巡航');
      renderView();
    };
    document.getElementById('btnQuickCapture').onclick = () => {
      ui.tab = 'xray';
      ui.showAddMistakeForm = true;
      renderView();
    };
    document.getElementById('cardStepFlash').onclick = () => {
      ui.tab = 'lab';
      renderView();
    };
    const saveWellBtn = document.getElementById('btnSaveWell');
    if (saveWellBtn) {
      saveWellBtn.onclick = () => {
        stu.wellness.sleep = Number(document.getElementById('inWellSleep').value || stageCfg.sleepTarget);
        stu.wellness.sport = Number(document.getElementById('inWellSport').value || stageCfg.sportTarget);
        stu.peRecord = { val: Number(document.getElementById('inPeVal').value || peVal) };
        stu.wellness.date = today;
        saveDB(db);
        showToast('身心节律与体育体测曲线已同步');
        renderView();
      };
    }
    mount.querySelectorAll('[data-scene]').forEach(b => {
      b.onclick = () => { ui.sceneOverride = b.getAttribute('data-scene'); renderView(); };
    });
    const goSS = document.getElementById('btnGoSelfStudy');
    if (goSS) goSS.onclick = () => { ui.tab = 'lab'; ui.labSubTab = 'selfstudy'; renderView(); };
    const goES = document.getElementById('btnGoEssayShop');
    if (goES) goES.onclick = () => { ui.tab = 'lab'; ui.labSubTab = 'essay'; renderView(); };
    mount.querySelectorAll('[data-open-mistake]').forEach(el => {
      el.onclick = () => {
        ui.activeMistakeId = el.getAttribute('data-open-mistake');
        ui.showSealCeremonyFor = null;
        ui.tab = 'xray';
        renderView();
      };
    });
    mount.querySelectorAll('[data-firefly]').forEach(el => {
      el.onclick = () => {
        ui.fireflyTaken = Number(el.getAttribute('data-firefly'));
        renderView();
      };
    });
    const gotoX = mount.querySelector('[data-goto-xray]');
    if (gotoX) {
      gotoX.onclick = () => { ui.tab = 'xray'; renderView(); };
    }
  }

  // ================== TAB 2: X光破壁 & 3D全息朱砂印 ==================
  function renderXRaySurgical(mount, stu, stageCfg, radar, today) {
    const mistakes = stu.mistakes || [];
    const activeM = mistakes.find(m => m.id === ui.activeMistakeId) || mistakes.find(m => m.status !== 'IMMUNIZED') || mistakes[0];
    if (activeM) ui.activeMistakeId = activeM.id;

    const sealedList = mistakes.filter(m => m.status === 'FSRS_ACTIVE' || m.status === 'IMMUNIZED');

    // Add New Mistake Drawer
    const addDrawerHTML = ui.showAddMistakeForm ? `
      <div class="l-card highlight stack-sm">
        <div class="row-between">
          <span class="h-title">拍照 / 手动录入新错题（双轨无痕提取）</span>
          <button type="button" class="btn btn-sm btn-ghost" id="btnCloseAddM">收起</button>
        </div>
        <div class="grid-2">
          <div>
            <div class="t-muted">学科</div>
            <select id="newMSub">
              ${stageCfg.subjects.map(s => `<option value="${s}">${s}</option>`).join('')}
            </select>
          </div>
          <div>
            <div class="t-muted">关联课标先修节点</div>
            <select id="newMNode"></select>
          </div>
        </div>
        <div>
          <div class="t-muted">拍摄带孩子原始错误步骤的照片（离线压缩留存第一现场）</div>
          <input type="file" id="newMPhoto" accept="image/*" style="margin-top:4px;" />
          ${ui.pendingPhotoData ? `<img src="${ui.pendingPhotoData}" alt="错题原图" style="max-height:130px; border-radius:12px; margin-top:8px; border:1px solid var(--rim);" />` : ''}
        </div>
        <div>
          <div class="t-muted">补充题干或错步说明（配好 API Key 后可点下方 AI X光自动识题填充）</div>
          <textarea id="newMText" placeholder="例：二次函数求区间最值时，直接把端点代进去忘了检验对称轴..."></textarea>
        </div>
        <div class="grid-2">
          <button type="button" class="btn btn-gold" id="btnAiXrayParse">AI X光只圈错行识题</button>
          <button type="button" class="btn btn-jade" id="btnSaveManualM">离线直接存入星图</button>
        </div>
      </div>
    ` : '';

    // 3D Holographic Seal Ceremony View
    if (activeM && ui.showSealCeremonyFor === activeM.id) {
      mount.innerHTML = `
        <div class="rise-in stack-md">
          <div style="text-align:center; padding-top:6px;">
            <span class="tag tag-gold">变式门禁已攻克 · 先修星链贯通</span>
            <div class="h-title" style="font-size:20px; margin-top:6px;">已铸造「3D 鎏金朱砂典藏卡」</div>
            <div class="t-xs">手指或鼠标在卡片上滑动，感受全息金属光泽与破壁印记</div>
          </div>

          <div class="holo-wrap" id="holoWrap">
            <div class="holo-card stack-sm" id="holoCard">
              <div class="holo-glare" id="holoGlare"></div>
              <div class="row-between" style="font-size:11px; color:#FCD34D;">
                <span>知微星图 · ${activeM.subject}防假会认证</span>
                <span class="zw-mono">FSRS S=${activeM.stability}d</span>
              </div>
              <div>
                <div class="zw-serif" style="font-size:20px; font-weight:800; color:#FEF3C7;">${activeM.topic}</div>
                <div style="font-size:12px; color:#6EE7B7; margin-top:2px;">上游先修「${activeM.prereqName || '核心基石'}」已同步点亮</div>
              </div>
              <div style="padding:11px; border-radius:12px; background:rgba(0,0,0,0.38); border:1px solid rgba(255,255,255,0.12); font-size:12px; line-height:1.6;">
                <div style="color:#FCD34D; font-weight:700; margin-bottom:2px;">我的亲口避坑铁律：</div>
                “${activeM.ironRule || '先审隐含定义域与区间边界，分步落笔必逆向验算！'}”
              </div>
              <div class="row-between" style="padding-top:6px;">
                <span style="font-size:11px; color:#94A3B8;">下次抗忘抽检：${activeM.nextReview}</span>
                <div class="vermilion-stamp zw-serif seal-slam ${activeM.status === 'IMMUNIZED' ? 'gold-verified' : ''}">
                  <span>${activeM.status === 'IMMUNIZED' ? '真考' : '知微'}</span>
                  <span>${activeM.status === 'IMMUNIZED' ? '金印' : '破壁印'}</span>
                </div>
              </div>
            </div>
          </div>

          <button type="button" class="btn btn-ghost btn-block" id="btnExitCeremony">继续攻克下一颗微瑕星</button>
        </div>
      `;

      const hw = document.getElementById('holoWrap');
      const hc = document.getElementById('holoCard');
      const hg = document.getElementById('holoGlare');
      const handleTilt = (clientX, clientY) => {
        const r = hw.getBoundingClientRect();
        const px = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
        const py = Math.max(0, Math.min(1, (clientY - r.top) / r.height));
        hc.style.transform = `rotateX(${(0.5 - py) * 16}deg) rotateY(${(px - 0.5) * 18}deg)`;
        hg.style.setProperty('--gx', `${px * 100}%`);
        hg.style.setProperty('--gy', `${py * 100}%`);
      };
      hw.onmousemove = e => handleTilt(e.clientX, e.clientY);
      hw.ontouchmove = e => { if (e.touches[0]) handleTilt(e.touches[0].clientX, e.touches[0].clientY); };
      hw.onmouseleave = () => { hc.style.transform = 'rotateX(0deg) rotateY(0deg)'; };
      document.getElementById('btnExitCeremony').onclick = () => {
        ui.showSealCeremonyFor = null;
        renderView();
      };
      return;
    }

    const hints = (activeM && activeM.hints && activeM.hints.length) ? activeM.hints : ['先圈出题干隐含限制条件，在草稿纸分步列式。'];
    const safeHintIdx = Math.min(ui.hintIdx, hints.length - 1);

    mount.innerHTML = `
      <div class="rise-in">
        <div class="row-between" style="margin-bottom:10px;">
          <div style="display:flex; gap:6px; overflow-x:auto; padding-bottom:2px;">
            ${mistakes.map(m => `
              <button type="button" class="pill-btn" data-pick-m="${m.id}" style="border-color:${activeM && m.id === activeM.id ? 'var(--jade)' : 'var(--rim)'}; color:${activeM && m.id === activeM.id ? 'var(--jade)' : 'var(--txt-2)'};">
                ${m.status === 'IMMUNIZED' ? '★ ' : (m.status === 'FSRS_ACTIVE' ? '✓ ' : '● ')}${m.subject}·${m.topic.slice(0, 6)}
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
              <span class="h-sub">X光手写错步透视镜（只圈错行不漏答案）</span>
              <span class="tag tag-crimson">${activeM.cause}</span>
            </div>
            <div class="t-xs" style="color:var(--txt-1); font-weight:500;">${activeM.cleanStem}</div>
            ${activeM.photo ? `<img src="${activeM.photo}" alt="原卷手写第一现场" style="max-height:140px; border-radius:12px; object-fit:contain; border:1px solid var(--rim);" />` : ''}

            <div class="xray-stage">
              <div class="xray-base zw-mono">
                <div style="color:#94A3B8; font-size:11px;">[左：原卷手写第一现场]</div>
                <div>${activeM.rawWorkLine1 || '已写出初步算式'}</div>
                <div style="margin-top:4px; color:#CBD5E1;">原后续步骤：未做边界检验直接作答</div>
              </div>
              <div class="xray-top zw-mono" id="xrayClipBox" style="clip-path:inset(0 0 0 ${100 - ui.xraySplit}%);">
                <div style="color:#6EE7B7; font-size:11px;">[右：知微 X 光病灶定位层]</div>
                <div style="color:#34D399;">✓ ${activeM.rawWorkLine1 || '前置思路合理'}</div>
                <div style="margin-top:4px; padding:3px 7px; border-radius:8px; background:rgba(244,63,94,0.24); border:1px solid #F43F5E; color:#FECDD3;">
                  ⚡ ${activeM.wrongLineDiagnosis}
                </div>
              </div>
              <div class="xray-laser" id="xrayLaserBar" style="left:${100 - ui.xraySplit}%;"></div>
            </div>
            <div class="row-start">
              <span class="t-muted" style="white-space:nowrap;">拖动激光透视</span>
              <input type="range" id="xraySlider" min="5" max="95" value="${ui.xraySplit}" />
            </div>
          </div>

          ${activeM.hasParabolaBoard ? `
          <!-- Interactive Dynamic Parabola Light-Trail Board -->
          <div class="l-card stack-xs">
            <div class="row-between">
              <span class="h-sub">离线动态函数光轨画板（拨动对称轴看极值跳变）</span>
              <span class="zw-mono tag tag-jade" id="axisReadout">h = ${ui.axisH.toFixed(1)}</span>
            </div>
            <div id="parabolaBox" style="border-radius:14px; overflow:hidden; background:rgba(0,0,0,0.2);">${buildParabolaSVG(ui.axisH)}</div>
            <input type="range" id="axisSlider" min="0" max="5" step="0.1" value="${ui.axisH}" />
          </div>
          ` : ''}

          <!-- 3-Rung Socratic Hint Ladder -->
          <div class="l-card stack-sm">
            <div class="row-between">
              <span class="h-sub">苏格拉底三级提示阶梯（3轮卡壳自动退回先修基石）</span>
              <div class="row-start" style="gap:4px;">
                ${hints.map((_, i) => `
                  <button type="button" class="btn btn-sm ${i === safeHintIdx ? 'btn-jade' : 'btn-ghost'}" data-rung="${i}" style="min-height:26px; padding:2px 9px;">L${i + 1}</button>
                `).join('')}
              </div>
            </div>
            <div class="l-card-sm t-xs" style="color:var(--txt-1); line-height:1.65;">${hints[safeHintIdx]}</div>
          </div>

          <!-- Anti-Fake-Mastery VARIANT_GATE / KID_RETELL + 5-Min Exam Pacing Stop-Loss + Teacher Bridge -->
          <div class="l-card highlight stack-sm">
            <div class="row-between">
              <span class="h-sub" style="color:var(--jade);">${stageCfg.requireVariantGate ? '防眼高手低 · 纸笔变式闯关门禁' : '小小老师费曼口述直通关'}</span>
              <button type="button" class="pill-btn zw-mono" id="btnPaceTimer" style="height:26px; color:${ui.paceSecLeft <= 60 ? 'var(--crimson)' : 'var(--gold)'};">
                限时止损 ${String(Math.floor(ui.paceSecLeft / 60)).padStart(2, '0')}:${String(ui.paceSecLeft % 60).padStart(2, '0')} ${ui.paceTimerId ? '⏸' : '▶'}
              </button>
            </div>
            <div style="font-size:13px; font-weight:600; line-height:1.6;">${activeM.variantQuestion}</div>

            <div class="grid-2">
              <button type="button" class="btn btn-ghost btn-sm" id="btnOpenScratch">呼出屏幕手写草稿板</button>
              <label class="btn btn-ghost btn-sm" style="cursor:pointer;">
                <span>拍纸面草稿验步</span>
                <input type="file" id="variantScratchInput" accept="image/*" style="display:none;" />
              </label>
            </div>
            ${ui.pendingVariantPhotoData ? `<img src="${ui.pendingVariantPhotoData}" alt="草稿验步照片" style="max-height:110px; border-radius:10px; border:1px solid var(--jade);" />` : ''}

            <div>
              <div class="row-between" style="margin-bottom:4px;">
                <span class="t-muted">我的关键答案 & 一句话避坑铁律（支持语音口述免打字）</span>
                <button type="button" class="pill-btn" id="btnVoiceFeynman" style="height:26px; color:var(--jade);">语音口述</button>
              </div>
              <input type="text" id="inIronRule" value="${activeM.ironRule || ''}" placeholder="说出或写下本题答案与你的1句避坑口诀..." />
            </div>

            <button type="button" class="btn btn-jade btn-block" id="btnPassVariant">
              提交演算验步 · 盖下【知微破壁朱砂印】
            </button>

            <!-- 给学校真任课老师的 3 行精准请教条 -->
            <div style="padding-top:4px; border-top:1px dashed var(--rim);">
              <button type="button" class="btn btn-ghost btn-sm btn-block" id="btnTeacherBridge">
                还是卡壳？一键生成「去问学校老师的 3 行精准请教卡」
              </button>
              ${ui.teacherNoteVisible ? `
                <div class="l-card-sm stack-xs" style="margin-top:8px; border-color:var(--gold);">
                  <div class="t-xs" style="color:var(--txt-1); line-height:1.6;">${P.buildTeacherBridgeNote(stu, activeM)}</div>
                  <button type="button" class="btn btn-sm btn-gold" id="btnCopyTeacherNote">复制请教话术 / 附印至靶向笺</button>
                </div>
              ` : ''}
            </div>
          </div>
        ` : ''}

        <!-- Collected 3D Seal Cards Gallery -->
        ${sealedList.length ? `
          <div class="l-card stack-sm">
            <div class="row-between">
              <span class="h-sub">已点亮的破壁/真考金印典藏册（${sealedList.length} 枚）</span>
              <span class="t-muted">点卡片重温 3D 印记</span>
            </div>
            <div class="stack-xs">
              ${sealedList.map(m => `
                <div class="l-card-sm row-between" style="cursor:pointer;" data-replay-seal="${m.id}">
                  <div>
                    <div class="h-sub">${m.subject} · ${m.topic}</div>
                    <div class="t-muted">铁律：${m.ironRule || '已归档'}</div>
                  </div>
                  <span class="tag ${m.status === 'IMMUNIZED' ? 'tag-gold' : 'tag-jade'}">${m.status === 'IMMUNIZED' ? '真考金印 +' + (m.examVerifiedScore || 5) + '分' : '破壁朱砂印'}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;

    // Bind events
    mount.querySelectorAll('[data-pick-m]').forEach(b => {
      b.onclick = () => {
        ui.activeMistakeId = b.getAttribute('data-pick-m');
        ui.hintIdx = 0;
        ui.showSealCeremonyFor = null;
        renderView();
      };
    });
    mount.querySelectorAll('[data-replay-seal]').forEach(b => {
      b.onclick = () => {
        ui.activeMistakeId = b.getAttribute('data-replay-seal');
        ui.showSealCeremonyFor = ui.activeMistakeId;
        fireStardustBurst();
        renderView();
      };
    });
    document.getElementById('btnToggleAddM').onclick = () => {
      ui.showAddMistakeForm = !ui.showAddMistakeForm;
      renderView();
    };

    if (ui.showAddMistakeForm) {
      const subSel = document.getElementById('newMSub');
      const nodeSel = document.getElementById('newMNode');
      const populateNodes = () => {
        const nodes = C.getNodesFor(stu.stage, subSel.value);
        nodeSel.innerHTML = nodes.length
          ? nodes.map(n => `<option value="${n.id}">${n.name}</option>`).join('')
          : `<option value="">通用考点</option>`;
      };
      subSel.onchange = populateNodes;
      populateNodes();

      document.getElementById('btnCloseAddM').onclick = () => { ui.showAddMistakeForm = false; renderView(); };
      document.getElementById('newMPhoto').onchange = async (ev) => {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        ui.pendingPhotoData = await A.compressImageFile(f);
        showToast('原卷错步照片已离线压缩就绪');
        renderView();
      };

      document.getElementById('btnAiXrayParse').onclick = async () => {
        const btn = document.getElementById('btnAiXrayParse');
        const sub = subSel.value;
        const nid = nodeSel.value;
        const rawTxt = document.getElementById('newMText').value.trim();
        btn.disabled = true;
        btn.textContent = 'X光扫描解析中...';
        try {
          const parsed = await A.analyzeMistakeXRay(db.api, stageCfg, sub, rawTxt, ui.pendingPhotoData);
          const chain = nid ? C.tracePrerequisiteChain(nid) : [];
          const newM = {
            id: 'm_' + Date.now(),
            subject: sub,
            nodeId: nid || (chain[0] && chain[0].id) || '',
            prereqName: (chain[1] && chain[1].name) || '前置基础概念',
            topic: parsed.topic || (sub + '核心错题'),
            cause: parsed.cause || '概念/定理本质偏差',
            cleanStem: parsed.cleanStem || rawTxt || '（见原卷照片）',
            rawWorkLine1: parsed.rawWorkLine1 || '已记录原卷手写过程',
            wrongLineDiagnosis: parsed.wrongLineDiagnosis || '已圈出关键卡点行',
            hints: Array.isArray(parsed.hints) && parsed.hints.length ? parsed.hints : ['先圈出隐含条件分步推导'],
            variantQuestion: parsed.variantQuestion || '请在草稿纸上独立重做一遍同类型变式并检验结果。',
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
          showToast('X光病理切片与逆向验算变式题已生成！');
          renderView();
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
          btn.textContent = 'AI X光只圈错行识题';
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
          topic: nodeObj ? nodeObj.name : rawTxt.slice(0, 14),
          cause: C.getTemplateForSubject(sub).causes[0],
          cleanStem: rawTxt,
          rawWorkLine1: '已留存原卷第一现场',
          wrongLineDiagnosis: '对照先修节点核查关键跳步与隐含条件',
          hints: ['L1：圈出题干全部限定词', 'L2：回看上游先修定义', 'L3：在草稿纸分区写出完整步骤并逆向验算'],
          variantQuestion: `【离线靶向变式】请变换原题数值或设问角度，在草稿纸上独立完整推导一遍「${nodeObj ? nodeObj.name : sub}」并总结避坑铁律。`,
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
        renderView();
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
        b.onclick = () => { ui.hintIdx = Number(b.getAttribute('data-rung')); renderView(); };
      });

      const vsIn = document.getElementById('variantScratchInput');
      if (vsIn) {
        vsIn.onchange = async (ev) => {
          const f = ev.target.files && ev.target.files[0];
          if (!f) return;
          ui.pendingVariantPhotoData = await A.compressImageFile(f);
          showToast('纸面草稿步骤已拍入');
          renderView();
        };
      }

      const openScr = document.getElementById('btnOpenScratch');
      if (openScr) {
        openScr.onclick = () => openScratchpadModal(activeM, stu, today);
      }

      const paceBtn = document.getElementById('btnPaceTimer');
      if (paceBtn) {
        paceBtn.onclick = () => {
          if (ui.paceTimerId) {
            clearInterval(ui.paceTimerId);
            ui.paceTimerId = null;
            renderView();
          } else {
            if (ui.paceSecLeft <= 0) ui.paceSecLeft = 300;
            ui.paceTimerId = setInterval(() => {
              ui.paceSecLeft--;
              if (ui.paceSecLeft <= 0) {
                clearInterval(ui.paceTimerId);
                ui.paceTimerId = null;
                showToast('已满5分钟！考场策略：果断做★标记跳过先保基础盘，或生成请教卡问老师！');
              }
              if (ui.tab === 'xray') renderView();
            }, 1000);
            renderView();
          }
        };
      }

      const tbBtn = document.getElementById('btnTeacherBridge');
      if (tbBtn) {
        tbBtn.onclick = () => {
          ui.teacherNoteVisible = !ui.teacherNoteVisible;
          renderView();
        };
      }
      const copyTb = document.getElementById('btnCopyTeacherNote');
      if (copyTb) {
        copyTb.onclick = async () => {
          const txt = P.buildTeacherBridgeNote(stu, activeM);
          try { await navigator.clipboard.writeText(txt); showToast('3行精准请教话术已复制！'); }
          catch (_) { prompt('复制请教话术：', txt); }
        };
      }

      const voiceBtn = document.getElementById('btnVoiceFeynman');
      if (voiceBtn) {
        voiceBtn.onclick = () => {
          const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (!SR) {
            showToast('当前系统可使用键盘输入栏旁自带的麦克风语音听写');
            document.getElementById('inIronRule').focus();
            return;
          }
          const rec = new SR();
          rec.lang = 'zh-CN';
          voiceBtn.textContent = '正在听你讲...';
          rec.onresult = (ev) => {
            const txt = ev.results[0][0].transcript;
            document.getElementById('inIronRule').value = txt;
            showToast('语音费曼铁律已转写成功！');
          };
          rec.onerror = () => showToast('未检测到麦克风权限，可直接点击输入框语音键输入');
          rec.onend = () => { voiceBtn.textContent = '🎤 语音口述'; };
          rec.start();
        };
      }

      document.getElementById('btnPassVariant').onclick = async () => {
        const ruleTxt = (document.getElementById('inIronRule').value || '').trim();
        if (!ruleTxt && !ui.pendingVariantPhotoData) {
          showToast('请先拍下草稿纸步骤、用屏幕草稿板演算，或说出1句避坑铁律再过关！');
          return;
        }
        activeM.attemptRounds = (activeM.attemptRounds || 0) + 1;

        // If AI key is configured, run real AI step check; otherwise complete offline deterministic FSRS seal
        if ((db.api.apiKey || '').trim()) {
          const btn = document.getElementById('btnPassVariant');
          btn.disabled = true;
          btn.textContent = 'AI 正在核验草稿步骤...';
          try {
            const res = await A.verifyVariantAttempt(db.api, stageCfg, activeM, ruleTxt, ui.pendingVariantPhotoData, activeM.attemptRounds);
            if (res.frustrationGuardTriggered || !res.passed) {
              showToast(res.feedback.slice(0, 42));
              alert(res.feedback);
              saveDB(db);
              renderView();
              return;
            }
            if (res.ironRuleSuggestion && !ruleTxt) activeM.ironRule = res.ironRuleSuggestion;
          } catch (_) {
            // Fallback cleanly to offline completion if offline
          }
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
    fireStardustBurst();
    renderView();
  }

  // Fullscreen Handwritten Scratchpad Canvas Logic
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
        showToast('请在草稿板上至少写下关键推导算式再提交');
        return;
      }
      ui.pendingVariantPhotoData = cv.toDataURL('image/png');
      modal.classList.remove('open');
      const ruleVal = (document.getElementById('inIronRule') && document.getElementById('inIronRule').value) || activeM.ironRule || '已通过手写草稿分步演算验证';
      completeMistakeSeal(stu, activeM, ruleVal, today);
    };
  }

  // ================== TAB 3: 声波与工坊 (声波报听写&遮罩 | 新课自学破冰舱 | 语英作文升格坊) ==================
  function renderSonicLab(mount, stu, stageCfg, today) {
    const subNavHTML = `
      <div class="grid-3" style="margin-bottom:12px;">
        <button type="button" class="btn btn-sm ${ui.labSubTab === 'sonic' ? 'btn-jade' : 'btn-ghost'}" data-lab-sub="sonic">声波·背图·摸底</button>
        <button type="button" class="btn btn-sm ${ui.labSubTab === 'selfstudy' ? 'btn-jade' : 'btn-ghost'}" data-lab-sub="selfstudy">新课自学破冰</button>
        <button type="button" class="btn btn-sm ${ui.labSubTab === 'essay' ? 'btn-jade' : 'btn-ghost'}" data-lab-sub="essay">作文升格工坊</button>
      </div>
    `;

    if (ui.labSubTab === 'selfstudy') {
      const mods = P.getSelfStudyForStage(stu.stage);
      const curM = mods[ui.selfStudyIdx % mods.length];
      const passed = (stu.selfStudyPassed || []).includes(curM.id);
      mount.innerHTML = `
        <div class="rise-in">
          ${subNavHTML}
          <div class="l-card highlight stack-sm">
            <div class="row-between">
              <span class="h-title">无培训班「新课自学破冰舱」</span>
              <span class="tag ${passed ? 'tag-jade' : 'tag-gold'}">${passed ? '★ 自学星已点亮' : '防夹生三步导学'}</span>
            </div>
            <div style="display:flex; gap:6px; overflow-x:auto;">
              ${mods.map((m, i) => `
                <button type="button" class="pill-btn" data-ss-pick="${i}" style="border-color:${i === (ui.selfStudyIdx % mods.length) ? 'var(--jade)' : 'var(--rim)'};">${m.chapter.slice(0, 14)}...</button>
              `).join('')}
            </div>

            <div class="l-card-sm stack-xs">
              <div class="tag tag-subtle">第 1 步 · ${curM.prereqCheck}</div>
              <div class="h-sub" style="margin-top:4px;">第 2 步 · ${curM.intuitionTitle}</div>
              <div class="t-xs" style="color:var(--txt-1); line-height:1.6;">${curM.intuitionDesc}</div>
              <div style="background:rgba(0,0,0,0.18); border-radius:12px; padding:6px; margin-top:4px;">
                ${P.renderIntuitionSVG(curM.svgType)}
              </div>
            </div>

            <div class="l-card-sm stack-sm">
              <div class="h-sub" style="color:var(--gold);">第 3 步 · 出舱反例刺破考（驳倒伪命题才算真吃透）</div>
              <div class="t-xs" style="color:var(--txt-1);">${curM.trapQuestion}</div>
              <div class="stack-xs">
                ${curM.trapOptions.map((opt, idx) => `
                  <button type="button" class="btn btn-ghost btn-sm btn-block" style="justify-content:flex-start; text-align:left;" data-ss-ans="${idx}">
                    ${String.fromCharCode(65 + idx)}. ${opt}
                  </button>
                `).join('')}
              </div>
              ${ui.selfStudyMsg ? `<div class="t-xs" style="color:var(--jade); font-weight:700;">${ui.selfStudyMsg}</div>` : ''}
            </div>
          </div>
        </div>
      `;
      mount.querySelectorAll('[data-lab-sub]').forEach(b => { b.onclick = () => { ui.labSubTab = b.getAttribute('data-lab-sub'); renderView(); }; });
      mount.querySelectorAll('[data-ss-pick]').forEach(b => { b.onclick = () => { ui.selfStudyIdx = Number(b.getAttribute('data-ss-pick')); ui.selfStudyMsg = ''; renderView(); }; });
      mount.querySelectorAll('[data-ss-ans]').forEach(b => {
        b.onclick = () => {
          const ans = Number(b.getAttribute('data-ss-ans'));
          if (ans === curM.trapAns) {
            if (!stu.selfStudyPassed) stu.selfStudyPassed = [];
            if (!stu.selfStudyPassed.includes(curM.id)) stu.selfStudyPassed.push(curM.id);
            saveDB(db);
            fireStardustBurst();
            ui.selfStudyMsg = '反例刺破成功！你没有死背定理，真正吃透了概念边界，已点亮该章自学星！';
          } else {
            ui.selfStudyMsg = '掉进常见思维陷阱啦！再看一眼上方第 2 步几何直觉图想想看？';
          }
          renderView();
        };
      });
      return;
    }

    if (ui.labSubTab === 'essay') {
      const essays = stu.essays || [];
      mount.innerHTML = `
        <div class="rise-in">
          ${subNavHTML}
          <div class="l-card highlight stack-sm">
            <div class="row-between">
              <span class="h-title">语英作文 12→15 分逐句升格工坊</span>
              <span class="tag tag-crimson">严禁AI代写全文</span>
            </div>
            <div class="t-xs">对照中高考真实评分档找出差的那 3 分，只给干瘪原句对照支架，保留你「一稿 → 二稿」亲手重写的蜕变轨迹。</div>
            <div class="grid-3">
              <select id="esSub"><option>英语</option><option>语文</option></select>
              <input type="number" id="esCur" placeholder="现得分(如12)" value="12" />
              <input type="number" id="esFull" placeholder="满分(如15)" value="15" />
            </div>
            <input type="text" id="esTitle" placeholder="作文题目（如：An Unforgettable Experience / 那一刻我长大了）" />
            <textarea id="esDraft1" placeholder="粘贴或语音输入你的一稿原文..."></textarea>
            <button type="button" class="btn btn-jade btn-block" id="btnRunEssayCoach">AI 评分档差显微镜 · 提取 2 句升格支架</button>
          </div>

          ${essays.map(es => `
            <div class="l-card stack-sm">
              <div class="row-between">
                <span class="h-sub">${es.subject}《${es.title}》</span>
                <span class="tag tag-gold">${es.scoreBefore}/${es.fullScore}分 → ${es.scoreAfter || (es.scoreBefore + 2)}分</span>
              </div>
              <div class="t-xs">${es.gapDiagnosis}</div>
              <div class="l-card-sm stack-xs">
                <div class="t-xs" style="color:var(--crimson);"><strong>一稿干瘪原句：</strong>${es.origLine}</div>
                <div class="t-xs" style="color:var(--jade);"><strong>二稿升格对照：</strong>${es.upgradedLine}</div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
      mount.querySelectorAll('[data-lab-sub]').forEach(b => { b.onclick = () => { ui.labSubTab = b.getAttribute('data-lab-sub'); renderView(); }; });
      document.getElementById('btnRunEssayCoach').onclick = async () => {
        const sub = document.getElementById('esSub').value;
        const curS = Number(document.getElementById('esCur').value || 12);
        const fullS = Number(document.getElementById('esFull').value || 15);
        const title = document.getElementById('esTitle').value.trim() || '课堂习作';
        const d1 = document.getElementById('esDraft1').value.trim();
        if (!d1) return showToast('请先输入你的一稿作文内容');
        if (!stu.essays) stu.essays = [];
        const btn = document.getElementById('btnRunEssayCoach');
        btn.disabled = true;
        btn.textContent = '评分细则拆解中...';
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
              upgradedLine: (res.pair1 && res.pair1.upgrade) || '（请根据动作与细节支架重写本句）'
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
              gapDiagnosis: '【离线支架提示】请检查：① 是否用“具体动作+环境细节”替代了空洞形容词；② 段落间是否有自然逻辑过渡词。',
              origLine: firstSent,
              upgradedLine: '（请在纸上加入 1 个动词细节与 1 个从句/修辞重写此句，配好 API Key 可获取逐句对照）'
            });
          }
          saveDB(db);
          showToast('作文档差诊断与升格支架已生成！');
          renderView();
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
          btn.textContent = 'AI 评分档差显微镜 · 提取 2 句升格支架';
        }
      };
      return;
    }

    const cards = stu.flashcards || [];
    const occls = stu.occlusions || [];
    const probes = E.getProbeQuestionsForStage(stu.stage);
    const curProbe = probes[ui.probeStep % probes.length];

    mount.innerHTML = `
      <div class="rise-in">
        ${subNavHTML}
        <!-- 1. 语英错题盲区词自动声波报听写 -->
        <div class="l-card highlight stack-sm">
          <div class="row-between">
            <div>
              <div class="h-title">语英错题词 · 自动声波报听写</div>
              <div class="t-xs">每词标准朗读 2 遍停顿 5 秒落笔 · 替家长每晚省下 25 分钟</div>
            </div>
            <button type="button" class="btn btn-sm ${ui.dictationRunning ? 'btn-gold' : 'btn-jade'}" id="btnDictateToggle">
              ${ui.dictationRunning ? '停止播报' : '▶ 开始报默'}
            </button>
          </div>

          <div class="l-card-sm row-between">
            <div>
              <div class="t-muted">${ui.dictationRunning ? '请拿纸笔听音默写（写完可核对下方词表）' : `当前错题盲区词池共 ${cards.length} 词`}</div>
              <div class="h-sub" style="margin-top:2px;">${ui.dictationStatusText || '点击右上角【开始报默】离线自动发声'}</div>
            </div>
            <div style="display:flex; align-items:flex-end; gap:3px; height:24px;">
              ${Array.from({ length: 10 }).map((_, i) => `
                <span class="eq-bar" style="${ui.dictationRunning ? `animation:eqWave ${0.42 + (i % 4) * 0.14}s ease-in-out infinite; animation-delay:${i * 0.05}s;` : 'transform:scaleY(0.22);'}"></span>
              `).join('')}
            </div>
          </div>

          <div class="stack-xs">
            ${cards.map(fc => {
              const rPct = Math.round(E.computeRetrievability(fc, today, stu.freezeDays) * 100);
              return `
                <div class="l-card-sm row-between">
                  <div style="min-width:0;">
                    <div class="h-sub">${ui.dictationRunning ? '••••••（听写隐蔽中）' : fc.term} <span class="tag tag-subtle">R=${rPct}%</span></div>
                    <div class="t-xs">${ui.dictationRunning ? '播报结束后自动恢复显示原句对照' : fc.context}</div>
                  </div>
                  <button type="button" class="btn btn-sm btn-ghost" data-rate-fc="${fc.id}">记牢✓</button>
                </div>
              `;
            }).join('')}
          </div>

          <div class="row-start">
            <input type="text" id="inNewTerm" placeholder="新增听写生词/古诗文易错字" style="flex:1;" />
            <input type="text" id="inNewCtx" placeholder="错题原句或释义" style="flex:1.3;" />
            <button type="button" class="btn btn-sm btn-ghost" id="btnAddFc">+添词</button>
          </div>
        </div>

        <!-- 2. Anki 毛玻璃遮罩背图 -->
        <div class="l-card stack-sm">
          <div class="row-between">
            <span class="h-title">政史地生/实验图 · 毛玻璃遮罩背图</span>
            <span class="tag tag-gold">点击色块揭晓</span>
          </div>
          ${occls.length ? occls.map(oc => {
            const k1 = oc.id + '_1', k2 = oc.id + '_2';
            return `
              <div class="l-card-sm stack-xs">
                <div class="h-sub">${oc.title}</div>
                <div class="row-between" style="font-size:12px;">
                  <span style="color:var(--txt-2);">${oc.q1}</span>
                  <button type="button" class="btn btn-sm ${ui.occlRevealed[k1] ? 'btn-jade' : 'btn-gold'}" data-occl="${k1}" style="min-height:28px;">
                    ${ui.occlRevealed[k1] ? oc.a1 : '▓▓ 点击揭开遮罩'}
                  </button>
                </div>
                <div class="row-between" style="font-size:12px;">
                  <span style="color:var(--txt-2);">${oc.q2}</span>
                  <button type="button" class="btn btn-sm ${ui.occlRevealed[k2] ? 'btn-jade' : 'btn-gold'}" data-occl="${k2}" style="min-height:28px;">
                    ${ui.occlRevealed[k2] ? oc.a2 : '▓▓ 点击揭开遮罩'}
                  </button>
                </div>
              </div>
            `;
          }).join('') : '<div class="t-xs">当前学段以语音和故事互动为主，升入初高中后自动开启生物地理实验遮罩图。</div>'}
        </div>

        <!-- 3. 科大讯飞式 5 题顺藤摸瓜二分摸底 -->
        <div class="l-card stack-sm">
          <div class="row-between">
            <span class="h-title">5 题顺藤摸瓜二分脉冲摸底</span>
            <span class="tag tag-jade">第 ${(ui.probeStep % probes.length) + 1} / ${probes.length} 锚点</span>
          </div>
          <div class="t-xs">无需刷整套卷，顺先修图谱跳跃探测：答错自动把源头断层点亮进星图！</div>
          <div class="l-card-sm stack-sm">
            <div class="tag tag-subtle">${curProbe.subject} · ${curProbe.nodeName}</div>
            <div class="h-sub">${curProbe.q}</div>
            <div class="stack-xs">
              ${curProbe.opts.map((opt, idx) => `
                <button type="button" class="btn btn-ghost btn-sm btn-block" style="justify-content:flex-start; text-align:left;" data-probe-ans="${idx}">
                  ${String.fromCharCode(65 + idx)}. ${opt}
                </button>
              `).join('')}
            </div>
            ${ui.probeFeedback ? `<div class="t-xs" style="color:var(--gold); font-weight:600;">${ui.probeFeedback}</div>` : ''}
          </div>
        </div>
      </div>
    `;

    mount.querySelectorAll('[data-lab-sub]').forEach(b => {
      b.onclick = () => { ui.labSubTab = b.getAttribute('data-lab-sub'); renderView(); };
    });

    document.getElementById('btnDictateToggle').onclick = () => {
      if (ui.dictationRunning) {
        E.stopDictation();
        ui.dictationRunning = false;
        ui.dictationStatusText = '已停止报默，现可对照原句自批或拍本批改';
        renderView();
      } else {
        ui.dictationRunning = true;
        E.startAutoDictation(
          cards,
          (idx, total, item, phase) => {
            const phaseLabel = phase === 'reading_1' ? '第1遍发音' : (phase === 'reading_2' ? '第2遍发音' : '停顿 5 秒请落笔...');
            ui.dictationStatusText = `正在报第 ${idx + 1}/${total} 词（${item.subject} · ${phaseLabel}）`;
            renderView();
          },
          () => {
            ui.dictationRunning = false;
            ui.dictationStatusText = '✓ 全部报默完成！请对照下方正确拼写圈改';
            showToast('报听写已完成！');
            renderView();
          }
        );
      }
    };

    mount.querySelectorAll('[data-rate-fc]').forEach(b => {
      b.onclick = () => {
        const fc = cards.find(x => x.id === b.getAttribute('data-rate-fc'));
        if (fc) {
          const next = E.scheduleNextFSRS(fc, 3, today, stu.targetExamDate);
          Object.assign(fc, next);
          saveDB(db);
          showToast(`「${fc.term}」FSRS 记忆稳定性已提升至 ${fc.stability} 天`);
          renderView();
        }
      };
    });

    document.getElementById('btnAddFc').onclick = () => {
      const term = document.getElementById('inNewTerm').value.trim();
      const ctx = document.getElementById('inNewCtx').value.trim();
      if (!term) return showToast('请输入需要加入报听写的生词或字词');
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
      renderView();
    };

    mount.querySelectorAll('[data-occl]').forEach(b => {
      b.onclick = () => {
        const k = b.getAttribute('data-occl');
        ui.occlRevealed[k] = !ui.occlRevealed[k];
        renderView();
      };
    });

    mount.querySelectorAll('[data-probe-ans]').forEach(b => {
      b.onclick = () => {
        const pick = Number(b.getAttribute('data-probe-ans'));
        if (pick === curProbe.ans) {
          ui.probeFeedback = `✓ 秒答正确！「${curProbe.nodeName}」先修稳固，自动跳测下一锚点。`;
          setTimeout(() => { ui.probeStep++; ui.probeFeedback = ''; renderView(); }, 900);
        } else {
          ui.probeFeedback = `⚡ 捕捉到细微盲区：${curProbe.why} —— 已自动为你生成靶向破壁卡！`;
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
              rawWorkLine1: '来自 5 题二分脉冲快速摸底',
              wrongLineDiagnosis: curProbe.why,
              hints: [curProbe.why, '请在草稿纸重新推导确认关键条件'],
              variantQuestion: `请用自己的话写出「${curProbe.nodeName}」最容易踩坑的条件，并举例验算。`,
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
        renderView();
      };
    });
  }

  // ================== TAB 4: 参谋与纸 (家长PIN · 真考金印 · A4靶向笺 · ZW1同步 · 双引擎API) ==================
  function renderAdvisorAndPaper(mount, stu, stageCfg, radar, today) {
    // 1. 家长 PIN 锁门禁（同时允许学生免 PIN 直接打印今日一页纸）
    if (!db.pinUnlocked) {
      mount.innerHTML = `
        <div class="rise-in stack-md">
          <div class="l-card highlight stack-sm">
            <div class="row-between">
              <span class="h-title">一日一页 · 纯净无痕 A4 靶向清障笺</span>
              <span class="tag tag-jade">免手机纸笔流</span>
            </div>
            <div class="t-xs">自动抹除原卷红叉与上次手写痕迹，自带点阵分区草稿格，周一至周五无需给孩子手机也能闭环。</div>
            <button type="button" class="btn btn-jade btn-block" id="btnPrintNowFree">一键打印 / 导出今日 A4 靶向笺 PDF</button>
          </div>

          <div class="l-card stack-sm">
            <div class="h-title">进入家长 3 分钟参谋舱（PIN 锁守护）</div>
            <div class="t-xs">保护 AI API Key、真考抢分账本与家庭协同参数（初始默认 PIN 为 <span class="zw-mono">0000</span>）</div>
            <div class="row-start">
              <input type="password" id="inPinTry" maxlength="6" placeholder="输入 4 位家长 PIN 码 (默认 0000)" />
              <button type="button" class="btn btn-jade" id="btnUnlockPin" style="white-space:nowrap;">解锁参谋舱</button>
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
          renderView();
        } else {
          showToast('PIN 码不正确（初始默认为 0000）');
        }
      };
      return;
    }

    const comm = A.buildParentCommunicationGuide(stu, radar);
    const pm = stu.postMortem || { dontKnow: 0, halfStuck: 0, carelessStrategy: 0 };
    const pmTotal = Math.max(1, pm.dontKnow + pm.halfStuck + pm.carelessStrategy);
    const strategyRatio = Math.round((pm.carelessStrategy / pmTotal) * 100);
    const targetMistakes = (stu.mistakes || []).filter(m => m.status !== 'IMMUNIZED').slice(0, 2);

    mount.innerHTML = `
      <div class="rise-in">
        <div class="row-between" style="margin-bottom:10px;">
          <span class="tag tag-jade">家长参谋舱已解锁 · 三重防丢档已开启</span>
          <div class="row-start" style="gap:6px;">
            <button type="button" class="btn btn-sm btn-ghost" id="btnFlipPaperPreview">${ui.showPaperPreview ? '← 回参谋' : '一页笺'}</button>
            <button type="button" class="btn btn-sm btn-ghost" id="btnFlipChronicle">${ui.showChroniclePreview ? '← 回参谋' : '破壁纪传'}</button>
            <button type="button" class="btn btn-sm btn-crimson" id="btnLockPin">上锁</button>
          </div>
        </div>

        ${ui.showChroniclePreview ? `
          <div class="stack-sm">
            ${P.buildSemesterChronicleHTML(stu, today)}
            <button type="button" class="btn btn-jade btn-block" id="btnPrintChronicle">打印 / 导出本学期《个人破壁纪传》PDF 珍藏</button>
          </div>
        ` : ui.showPaperPreview ? `
          <div class="stack-sm">
            ${buildA4SheetInnerHTML(stu, targetMistakes, today)}
            <button type="button" class="btn btn-jade btn-block" id="btnPrintA4">立即调用系统打印 / 另存为高清 A4 PDF</button>
          </div>
        ` : `
          <!-- 1. 真考场鎏金抢分核销账本 -->
          <div class="l-card highlight row-between" style="border-color:rgba(245,158,11,0.45);">
            <div>
              <div class="t-xs">学校真考场实证挽回总分（真卷命中核销）</div>
              <div class="hero-metric" style="color:var(--gold); margin-top:2px;">+${stu.verifiedGainScore || 0} <span style="font-size:13px; font-weight:700;">分</span></div>
              <div class="t-muted" style="margin-top:3px;">下次大考日期：<input type="date" id="inExamDate" value="${stu.targetExamDate || ''}" style="width:136px; display:inline-block; padding:2px 6px; font-size:11px;" /></div>
            </div>
            <div class="vermilion-stamp gold-verified zw-serif"><span>真考</span><span>金印</span></div>
          </div>

          <!-- 待真考场核销列表 -->
          ${(stu.mistakes || []).filter(m => m.status === 'FSRS_ACTIVE').length ? `
            <div class="l-card stack-xs">
              <div class="h-sub">月考/周测发卷后一键真分核销（升级鎏金印）</div>
              ${stu.mistakes.filter(m => m.status === 'FSRS_ACTIVE').map(m => `
                <div class="l-card-sm row-between">
                  <div class="t-xs"><strong style="color:var(--txt-1);">${m.subject}·${m.topic}</strong>（已过变式关）</div>
                  <button type="button" class="btn btn-sm btn-gold" data-verify-exam="${m.id}">真考拿分 +5分核销</button>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <!-- 2. 沟通避雷翻译官（今晚做1步 vs 切忌说1句） -->
          <div class="l-card stack-sm">
            <div class="h-title">每周 3 分钟教育参谋与沟通避雷针</div>
            <div class="t-xs" style="color:var(--gold); font-weight:700;">诊断焦点：${comm.headline}</div>
            <div class="l-card-sm" style="background:var(--jade-glow); border-color:var(--rim-bright);">
              <div class="h-sub" style="color:var(--jade);">✓ 今晚只需做这 1 步：</div>
              <div class="t-xs" style="color:var(--txt-1); margin-top:2px;">${comm.doAction}</div>
            </div>
            <div class="l-card-sm" style="background:var(--crimson-soft); border-color:rgba(244,63,94,0.3);">
              <div class="h-sub" style="color:var(--crimson);">✕ 青春期沟通避雷：</div>
              <div class="t-xs" style="color:var(--txt-1); margin-top:2px;">${comm.avoidSay}</div>
            </div>
            <div class="grid-2">
              <button type="button" class="btn btn-sm btn-jade" id="btnParentCapture">白昼 20 秒代拍录卷</button>
              <button type="button" class="btn btn-sm btn-ghost" id="btnParentPrint">打今日 1 页靶向笺</button>
            </div>
          </div>

          <!-- 3. 考后元认知「三盘账」失分结构复盘 -->
          <div class="l-card stack-sm">
            <div class="row-between">
              <span class="h-sub">考后元认知「三盘账」失分复盘</span>
              <span class="tag ${strategyRatio >= 30 ? 'tag-crimson' : 'tag-subtle'}">非知识丢分占 ${strategyRatio}%</span>
            </div>
            <div class="grid-3">
              <div><div class="t-muted">真不会(分)</div><input type="number" id="pm1" value="${pm.dontKnow}" /></div>
              <div><div class="t-muted">半会卡壳(分)</div><input type="number" id="pm2" value="${pm.halfStuck}" /></div>
              <div><div class="t-muted">审题/时间崩(分)</div><input type="number" id="pm3" value="${pm.carelessStrategy}" /></div>
            </div>
            <div class="t-xs">${strategyRatio >= 30 ? '⚠️ 策略处方：“会但丢分”已超 30%，严禁盲目加刷压轴难题！本周重点执行「读题圈限制词 + 草稿纸对折分区 + 单题卡5分钟果断跳过」。' : '失分主要集中在知识断链点，跟随星图溯源补齐即可。'}</div>
            <button type="button" class="btn btn-sm btn-ghost" id="btnSavePM">更新三盘账诊断</button>
          </div>

          <!-- 3B. 高中 3+1+2 选科与全科提分投入产出 (ROI) 四象限 -->
          ${!stageCfg.hideRanking ? `
            <div class="l-card stack-xs">
              <div class="row-between">
                <span class="h-sub">全科精力分配 & 3+1+2 选科提分 ROI 象限</span>
                <span class="tag tag-gold">好钢用在刀刃</span>
              </div>
              ${P.renderSubjectROISVG(stu)}
            </div>
          ` : ''}

          <!-- 4. ZW1: 微信双机离线同步 & 完整文件备份 -->
          <div class="l-card stack-sm">
            <div class="h-sub">双机分开零服务器同步（微信粘贴 ZW1 口令码）</div>
            <div class="grid-2">
              <button type="button" class="btn btn-sm btn-ghost" id="btnCopyZW1">复制本机 ZW1 同步码</button>
              <button type="button" class="btn btn-sm btn-ghost" id="btnExportJson">导出含图 .zwpack 备份</button>
            </div>
            <div class="row-start">
              <input type="text" id="inZW1Paste" placeholder="粘贴孩子手机发来的 ZW1:... 口令码" />
              <button type="button" class="btn btn-sm btn-jade" id="btnMergeZW1" style="white-space:nowrap;">1秒合并</button>
            </div>
          </div>

          <!-- 5. 国内直连单 Key 双引擎 AI 配置台 -->
          <div class="l-card stack-sm">
            <div class="row-between">
              <span class="h-sub">国内直连 AI 双引擎配置（仅保存在本机）</span>
              <span class="tag tag-subtle">零后端免翻墙</span>
            </div>
            <div>
              <div class="t-muted">一键选择平台预设</div>
              <select id="apiPresetSel">
                ${Object.entries(A.API_PRESETS).map(([k, v]) => `<option value="${k}" ${db.api.preset === k ? 'selected' : ''}>${v.name}</option>`).join('')}
              </select>
            </div>
            <div>
              <div class="t-muted">API Key（密钥严禁上传任何第三方服务器）</div>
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
              <button type="button" class="btn btn-sm btn-gold" id="btnTestApi">⚡ 一键测试连通绿灯</button>
            </div>
          </div>
        `}
      </div>
    `;

    document.getElementById('btnLockPin').onclick = () => {
      db.pinUnlocked = false;
      ui.showPaperPreview = false;
      saveDB(db);
      showToast('家长参谋舱已上锁');
      renderView();
    };
    document.getElementById('btnFlipPaperPreview').onclick = () => {
      ui.showPaperPreview = !ui.showPaperPreview;
      ui.showChroniclePreview = false;
      renderView();
    };
    const flipChr = document.getElementById('btnFlipChronicle');
    if (flipChr) {
      flipChr.onclick = () => {
        ui.showChroniclePreview = !ui.showChroniclePreview;
        ui.showPaperPreview = false;
        renderView();
      };
    }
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

    const exDateIn = document.getElementById('inExamDate');
    if (exDateIn) {
      exDateIn.onchange = () => {
        stu.targetExamDate = exDateIn.value;
        saveDB(db);
        showToast('考期倒推锁已锚定下次大考日期');
        renderView();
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
          fireStardustBurst();
          showToast(`真考场核销成功！「${m.topic}」已晋升真考鎏金印 (+5分)`);
          renderView();
        }
      };
    });

    document.getElementById('btnParentCapture').onclick = () => {
      ui.tab = 'xray';
      ui.showAddMistakeForm = true;
      renderView();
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
      renderView();
    };

    document.getElementById('btnCopyZW1').onclick = async () => {
      const code = A.encodeZW1SyncCode(stu);
      try {
        await navigator.clipboard.writeText(code);
        showToast('ZW1 同步口令已复制，可直接粘贴发微信！');
      } catch (_) {
        prompt('请全选复制以下 ZW1 同步口令发至另一台手机：', code);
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
        showToast(`已成功合并「${incoming.name}」的最新学情与星图！`);
        renderView();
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
      showToast('完整含图备份包已导出');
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
      showToast('AI 双引擎配置已加密保存在本地设备');
    };

    document.getElementById('btnTestApi').onclick = async () => {
      const btn = document.getElementById('btnTestApi');
      db.api = readApiForm();
      saveDB(db);
      btn.disabled = true;
      btn.textContent = '连通探测中...';
      try {
        const res = await A.testConnection(db.api);
        showToast('🟢 连通成功：' + res.slice(0, 18));
      } catch (err) {
        showToast('🔴 ' + err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = '⚡ 一键测试连通绿灯';
      }
    };
  }

  // --- 7. 博物馆级「一日一页 A4 靶向清障笺」生成与直打 ---
  function buildA4SheetInnerHTML(stu, list, today) {
    const items = list.length ? list : (stu.mistakes || []).slice(0, 2);
    return `
      <div class="a4-sheet stack-sm">
        <div class="row-between" style="border-bottom:2px solid #161917; padding-bottom:8px;">
          <div>
            <div class="zw-serif" style="font-size:17px; font-weight:800;">知微 · 一日一页无痕靶向清障笺</div>
            <div style="font-size:11px; color:#525C57;">学生：${stu.name} · 日期：${today} · 建议脱离手机纸笔限时 25 分钟</div>
          </div>
          <div class="zw-mono" style="border:1.5px solid #161917; border-radius:6px; padding:4px 7px; font-size:10px; text-align:center; line-height:1.2;">
            写完拍回<br/>自动盖印
          </div>
        </div>

        ${items.map((m, i) => `
          <div class="print-item stack-xs">
            <div class="row-between" style="font-size:12px;">
              <strong>【靶点 ${i + 1} · 原题无痕重做】${m.subject} · ${m.topic}</strong>
              <span style="color:#B91C1C; font-size:11px;">避坑线索：${(m.hints && m.hints[0]) ? m.hints[0].slice(0, 26) : m.cause}</span>
            </div>
            <div style="font-size:12.5px; line-height:1.6;">${m.cleanStem}</div>
            <div class="dot-grid-box">
              <div class="row-between" style="font-size:10px; color:#7A827D;">
                <span>草稿分区 A：画示意图 / 圈隐含条件</span>
                <span>草稿分区 B：规范分步推导（保留步骤分）</span>
              </div>
            </div>
            <div style="font-size:12px; padding-top:4px;">
              <strong style="color:#166E58;">【防假会同源变式闯关】</strong> ${m.variantQuestion}
            </div>
            <div class="dot-grid-box" style="min-height:76px;"></div>
            <div style="background:#F0EDE4; padding:6px 10px; border-radius:8px; font-size:11px;">
              <strong>【康奈尔底栏 · 我的一句话避坑铁律】：</strong>________________________________________________
            </div>
            ${(m.relapseCount || 0) >= 1 ? `
              <div style="padding:6px 10px; border:1px dashed #B45309; border-radius:8px; font-size:10.5px; color:#78350F;">
                <strong>带着去问学校任课老师（3行精准请教条）：</strong>${P.buildTeacherBridgeNote(stu, m)}
              </div>
            ` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }

  function printCleanTargetSheet(stu, today) {
    const picks = (stu.mistakes || []).filter(m => m.status !== 'IMMUNIZED').slice(0, 2);
    const pm = document.getElementById('printMount');
    pm.innerHTML = buildA4SheetInnerHTML(stu, picks, today);
    window.print();
  }

  // --- 8. 全局顶栏与导航事件初始化 ---
  function init() {
    document.getElementById('studentSwitcher').onchange = (e) => {
      db.activeStudentId = e.target.value;
      ui.activeMistakeId = null;
      ui.showSealCeremonyFor = null;
      ui.probeStep = 0;
      saveDB(db);
      renderView();
    };

    document.getElementById('themeBtn').onclick = () => {
      db.theme = db.theme === 'washi' ? 'obsidian' : 'washi';
      saveDB(db);
      renderView();
    };

    document.querySelectorAll('.dock-item').forEach(btn => {
      btn.onclick = () => {
        E.stopDictation();
        ui.dictationRunning = false;
        ui.tab = btn.dataset.tab;
        renderView();
      };
    });

    // Auto-recover from IndexedDB mirror if WebView localStorage was cleared
    if (P && P.recoverVaultIfMissing) {
      P.recoverVaultIfMissing(DB_KEY).then(recovered => {
        if (recovered && recovered.students) {
          db = recovered;
          showToast('已从本地防丢档镜像库无损恢复星图资产！');
          renderView();
        }
      });
    }
    renderView();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
