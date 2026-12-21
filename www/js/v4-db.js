/* ==========================================================================
   知微 V4.0 · 家庭真实数据库 + 薄弱点早期诊断引擎 + 三重防丢档容灾 (www/js/v4-db.js)
   原则：
   - 初始打开零强制假人，直接进入干净的「登记孩子档案」向导（保留可选演示样板一键导入/清空）
   - 所有诊断、预警、复习推送 100% 由真实录入的错题、考试成绩与睡眠运动日志实时计算
   ========================================================================== */
window.ZW4_DB = (function () {
  'use strict';

  const STORAGE_KEY = 'zhiwei_v4_prod_db';
  const IDB_NAME = 'ZhiWeiV4Vault';
  const IDB_STORE = 'kv';
  const REVIEW_INTERVALS = [2, 7, 15, 30]; // 变式初通后的第 2、7、15、30 天复查闭环

  function todayStr(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function daysBetween(d1, d2) {
    if (!d1 || !d2) return 0;
    const t1 = new Date(d1 + 'T00:00:00').getTime();
    const t2 = new Date(d2 + 'T00:00:00').getTime();
    if (isNaN(t1) || isNaN(t2)) return 0;
    return Math.round((t2 - t1) / 86400000);
  }

  function uid(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function createEmptyDB() {
    // Migrate API config from V3 if present so user doesn't have to re-type
    let migratedApi = {
      preset: 'ark',
      baseUrl: 'https://ark.cn-beijing.volces.com/api/v3/responses',
      apiKey: '',
      textModel: 'doubao-seed-2-1-lite-260915',
      visionModel: 'doubao-seed-2-1-lite-260915'
    };
    try {
      const old = JSON.parse(localStorage.getItem('zhiwei_v33_spatial_db') || localStorage.getItem('zhiwei_v3_spatial_db') || 'null');
      if (old && old.api && old.api.apiKey) {
        migratedApi = { ...migratedApi, ...old.api };
        if (migratedApi.preset === 'ark') {
          migratedApi.baseUrl = 'https://ark.cn-beijing.volces.com/api/v3/responses';
          migratedApi.textModel = 'doubao-seed-2-1-lite-260915';
          migratedApi.visionModel = 'doubao-seed-2-1-lite-260915';
        }
      }
    } catch (_) {}

    return {
      version: 40,
      theme: 'light', // 'light' (护眼微暖纸底默认) | 'dark' (夜间深墨)
      parentPin: '0000',
      role: 'student', // 'student' | 'parent'
      activeStudentId: '',
      api: migratedApi,
      students: []
    };
  }

  function createStudentRecord(params) {
    const C = window.ZW4_CURRICULUM;
    const K = window.ZW4_KMAP;
    const gInfo = C.getGradeInfo(params.gradeId || 'g7');
    const today = todayStr(0);
    const baseStu = {
      id: params.id || uid('stu'),
      name: (params.name || '孩子').trim(),
      gradeId: gInfo.id,
      subjects: Array.isArray(params.subjects) && params.subjects.length ? [...params.subjects] : [...gInfo.subjects],
      targetGoal: (params.targetGoal || '').trim(),
      nextExamDate: params.nextExamDate || '',
      sleepTarget: Number(params.sleepTarget || gInfo.sleep),
      sportTarget: Number(params.sportTarget || gInfo.sport),
      peTarget: gInfo.stage === 'junior' ? 185 : (gInfo.stage === 'senior' ? 170 : 145), // 1分钟跳绳达标参考线
      isDemo: Boolean(params.isDemo),
      createdAt: today,
      wellnessLogs: [
        { date: today, sleep: Number(params.sleepTarget || gInfo.sleep), sport: Number(params.sportTarget || gInfo.sport), peCount: 0, peNote: '', hwLoad: 'normal' }
      ],
      tasks: [],
      mistakes: [],
      exams: [],
      sessions: [],
      vocab: [],
      clozeCards: [],
      kgStatus: {},
      kgHistory: [],
      stageReports: []
    };
    if (K && typeof K.getInitialClozeCards === 'function') {
      baseStu.clozeCards = K.getInitialClozeCards(baseStu);
    }
    return baseStu;
  }

  // 可选的一键体验样板档案（仅在用户主动点击「载入体验样板」时生成，且可一键删除）
  function buildSampleStudent() {
    const today = todayStr(0);
    const stu = createStudentRecord({
      name: '示例·初一体验档案',
      gradeId: 'g7',
      subjects: ['语文', '数学', '英语', '物理', '历史', '道法', '生物', '地理'],
      targetGoal: '目标重点高中 · 全科均衡无短板',
      nextExamDate: todayStr(14),
      isDemo: true
    });
    stu.wellnessLogs = [
      { date: today, sleep: 9.0, sport: 55, peCount: 186, peNote: '1分钟跳绳186个(达标)', hwLoad: 'normal' },
      { date: todayStr(-1), sleep: 8.8, sport: 45, peCount: 180, peNote: '跳绳180个', hwLoad: 'normal' },
      { date: todayStr(-2), sleep: 8.0, sport: 35, peCount: 175, peNote: '校内作业多早睡保护', hwLoad: 'heavy' },
      { date: todayStr(-3), sleep: 9.2, sport: 60, peCount: 178, peNote: '户外慢跑+跳绳', hwLoad: 'light' }
    ];
    stu.tasks = [
      { id: uid('tk'), title: '完成校内数学作业并圈出卡壳题', category: '校内作业', done: false, date: today },
      { id: uid('tk'), title: '户外跳绳 185 个达标打卡', category: '运动健康', done: true, date: today }
    ];
    stu.mistakes = [
      {
        id: uid('m'),
        subject: '数学',
        topicId: 'cnm_236',
        nodeId: 'jm3',
        topic: '含参二次函数区间最值',
        cause: '辅助线/分类讨论没想到',
        cleanStem: '已知二次函数 y = (x - h)² - 1 在区间 [1, 4] 上的最小值为 3，求实数 h 的值。',
        rawErrorStep: '原解直接把左端点 x = 1 代入解出 h = 3，漏了检验 h = 3 时顶点 (3, -1) 其实落在区间 [1, 4] 内（此时最小值是 -1 而不是 3）。',
        prereqConcept: '配方法确定对称轴 + 动轴定区间三段分类讨论',
        photo: '',
        chatHistory: [
          { role: 'assistant', content: '我们先看你算出的 h = 3：当对称轴 x = 3 时，抛物线顶点落在 [1, 4] 区间里面还是外面？那这时候区间上的最小值应该是多少呢？' }
        ],
        variantQuestion: '同类变式：已知二次函数 y = (x - m)² + 1 在区间 [0, 3] 上的最小值为 5，请在草稿纸分情况求出实数 m 的所有可能值。',
        variantAnswer: 'm = -2（轴在区间左侧 m<0 时在 x=0 取最小）或 m = 5（轴在区间右侧 m>3 时在 x=3 取最小）。',
        variantAttempt: '',
        variantPassed: false,
        summaryNote: '遇含参对称轴先画轴左·轴中·轴右三段图，算完必代回验区间',
        status: 'pending',
        reviewStage: 0,
        nextReviewDate: today,
        relapseCount: 1,
        createdAt: todayStr(-2)
      },
      {
        id: uid('m'),
        subject: '历史',
        topicId: 'cnhi_j01',
        nodeId: 'jhi1',
        topic: '商鞅变法材料主观题踩分',
        cause: '脱离材料原话只死背书',
        cleanStem: '根据秦简史料“集小乡邑聚为县，置令丞”，结合所学指出该政治措施及其历史作用（4分）。',
        rawErrorStep: '只笼统默写了“商鞅变法使秦国富国强兵”，未针对材料中的“聚为县”答出“确立县制、加强中央集权”。',
        prereqConcept: '材料关键词提取 → 映射教材标准历史术语',
        photo: '',
        chatHistory: [],
        variantQuestion: '同类变式：材料“废井田，开阡陌，民得买卖”反映了商鞅变法的哪项经济措施？起了什么作用？（4分）',
        variantAnswer: '措施：废除井田制，允许土地自由买卖（确立封建土地私有制）；作用：调动生产积极性，促进封建经济发展。',
        variantAttempt: '',
        variantPassed: false,
        summaryNote: '看材料圈动词→翻译成课本制度专有名词→分政治/经济答作用',
        status: 'pending',
        reviewStage: 0,
        nextReviewDate: today,
        relapseCount: 0,
        createdAt: todayStr(-1)
      },
      {
        id: uid('m'),
        subject: '数学',
        topicId: 'cnm_221',
        nodeId: 'jm2',
        topic: '一元二次方程配方法常数项补偿',
        cause: '概念/公式理解偏差',
        cleanStem: '用配方法解方程 2x² - 8x + 3 = 0 时，配方化为 (x - h)² = k 的正确结果是？',
        rawErrorStep: '提取二次项系数 2 后，括号内加 4，括号外漏乘系数 2 导致常数项配错。',
        prereqConcept: '等式两边同除二次项系数再配方',
        photo: '',
        chatHistory: [],
        variantQuestion: '将 3x² - 12x + 5 = 0 化为 (x - h)² = k 形式。',
        variantAnswer: '(x - 2)² = 7/3',
        variantAttempt: '(x - 2)² = 7/3',
        variantPassed: true,
        summaryNote: '二次项系数不为1时，第一步先两边同除以a再配方最稳！',
        status: 'mastered',
        reviewStage: 4,
        nextReviewDate: '',
        relapseCount: 0,
        createdAt: todayStr(-18)
      }
    ];
    stu.exams = [
      {
        id: uid('ex'),
        title: '11月期中阶段考（示例）',
        date: todayStr(-7),
        scores: {
          '语文': { score: 103, full: 120 },
          '数学': { score: 110, full: 120 },
          '英语': { score: 113, full: 120 },
          '物理': { score: 89, full: 100 },
          '历史': { score: 75, full: 100 },
          '道法': { score: 86, full: 100 },
          '生物': { score: 91, full: 100 },
          '地理': { score: 88, full: 100 }
        },
        postMortem: { conceptLoss: 5, skillLoss: 7, carelessTimeLoss: 6 },
        note: '历史后面材料大题扣分较多，需针对性练提取材料踩分',
        aiPrescription: ''
      },
      {
        id: uid('ex'),
        title: '10月第一次月考（示例）',
        date: todayStr(-36),
        scores: {
          '语文': { score: 100, full: 120 },
          '数学': { score: 105, full: 120 },
          '英语': { score: 111, full: 120 },
          '物理': { score: 85, full: 100 },
          '历史': { score: 70, full: 100 },
          '道法': { score: 84, full: 100 },
          '生物': { score: 88, full: 100 },
          '地理': { score: 86, full: 100 }
        },
        postMortem: { conceptLoss: 8, skillLoss: 8, carelessTimeLoss: 7 },
        note: '初一首次月考基线，数学配方法已通过错题本修复涨了5分',
        aiPrescription: ''
      }
    ];
    stu.vocab = [
      { id: uid('vc'), subject: '英语', term: 'accommodate', note: '完形盲区词：容纳；为…提供住宿', createdAt: today },
      { id: uid('vc'), subject: '语文', term: '乃不知有汉', note: '文言实词：“乃”译为“竟然”，非“于是”', createdAt: today }
    ];
    stu.kgStatus = {
      cnm_001: { s: 'mastered', src: 'direct', updatedAt: todayStr(-30) },
      cnm_002: { s: 'mastered', src: 'direct', updatedAt: todayStr(-30) },
      cnm_003: { s: 'mastered', src: 'direct', updatedAt: todayStr(-20) },
      cnm_004: { s: 'mastered', src: 'direct', updatedAt: todayStr(-20) },
      cnm_005: { s: 'mastered', src: 'direct', updatedAt: todayStr(-10) },
      cnm_006: { s: 'mastered', src: 'direct', updatedAt: todayStr(-5) },
      cnm_221: { s: 'mastered', src: 'exam', updatedAt: todayStr(-7) },
      cnm_236: { s: 'weak', src: 'mistake', updatedAt: todayStr(-2) },
      cnhi_j01: { s: 'weak', src: 'mistake', updatedAt: todayStr(-1) }
    };
    stu.kgHistory = [
      { date: todayStr(-30), subject: '数学', mastered: 16, shaky: 2, weak: 3, total: 119, pct: 13 },
      { date: todayStr(-15), subject: '数学', mastered: 34, shaky: 3, weak: 2, total: 119, pct: 29 },
      { date: today, subject: '数学', mastered: 48, shaky: 2, weak: 1, total: 119, pct: 40 }
    ];
    return stu;
  }

  // --- IndexedDB + Native Filesystem 防丢档双写 ---
  function openIDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('No IDB'));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const d = e.target.result;
        if (!d.objectStoreNames.contains(IDB_STORE)) d.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version >= 40 && Array.isArray(parsed.students)) return parsed;
      }
    } catch (_) {}
    const fresh = createEmptyDB();
    saveDB(fresh);
    return fresh;
  }

  function saveDB(dbObj) {
    const json = JSON.stringify(dbObj);
    try {
      localStorage.setItem(STORAGE_KEY, json);
    } catch (_) {}
    openIDB().then(idb => {
      const tx = idb.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(json, 'latest');
    }).catch(() => {});

    try {
      const Cap = window.Capacitor;
      if (Cap && Cap.Plugins && Cap.Plugins.Filesystem) {
        Cap.Plugins.Filesystem.writeFile({
          path: 'zhiwei_v4_vault.json',
          data: json,
          directory: 'DOCUMENTS',
          encoding: 'utf8'
        }).catch(() => {});
      }
    } catch (_) {}
  }

  async function tryRecoverFromIDB() {
    const curRaw = localStorage.getItem(STORAGE_KEY);
    if (curRaw) {
      try {
        const cur = JSON.parse(curRaw);
        if (cur && cur.students && cur.students.length > 0) return null;
      } catch (_) {}
    }
    try {
      const idb = await openIDB();
      return await new Promise((resolve) => {
        const tx = idb.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get('latest');
        req.onsuccess = () => {
          if (req.result) {
            const parsed = JSON.parse(req.result);
            if (parsed && Array.isArray(parsed.students) && parsed.students.length > 0) {
              localStorage.setItem(STORAGE_KEY, req.result);
              return resolve(parsed);
            }
          }
          resolve(null);
        };
        req.onerror = () => resolve(null);
      });
    } catch (_) {
      return null;
    }
  }

  // --- 核心诊断大脑：及早发现偏科苗头、知识高频病灶与身心透支 ---
  function diagnoseStudent(stu) {
    const C = window.ZW4_CURRICULUM;
    const today = todayStr(0);
    const stageMeta = C.getStageMeta(stu.gradeId);
    const gInfo = C.getGradeInfo(stu.gradeId);
    const subjects = stu.subjects || gInfo.subjects;
    const mistakes = stu.mistakes || [];
    const exams = stu.exams || [];

    // 1. 今日与近 7 日身心负荷检查
    const logs = stu.wellnessLogs || [];
    const todayLog = logs.find(l => l.date === today) || logs[0] || { date: today, sleep: stu.sleepTarget, sport: stu.sportTarget, hwLoad: 'normal' };
    const sleepLow = Number(todayLog.sleep || 0) > 0 && Number(todayLog.sleep) < (stu.sleepTarget - 0.5);
    const hwHeavy = todayLog.hwLoad === 'heavy';
    const overloadProtected = sleepLow || hwHeavy;
    const recommendQuota = overloadProtected ? 1 : stageMeta.dailyQuotaNormal;

    let healthAdvice = `昨晚睡眠 ${todayLog.sleep}h（目标 ${stu.sleepTarget}h）· 运动 ${todayLog.sport} 分钟 · 状态平稳，今晚建议最多处理 ${recommendQuota} 道薄弱题。`;
    if (overloadProtected) {
      healthAdvice = `${sleepLow ? `昨晚睡眠仅 ${todayLog.sleep}h（低于 ${stu.sleepTarget}h 底线）` : '今天学校作业负担较重'}，已自动触发护心减量：今晚最多只看 1 道轻题或听写 5 分钟，其余薄弱题留到周末精力充沛时再做，请准时早睡！`;
    }

    // 2. 全科目均衡体检（每次考试全科扫描，抓早期偏科短板）
    const latestExam = exams[0] || null;
    const prevExam = exams[1] || null;
    const subjectStats = [];
    const validRates = [];

    subjects.forEach(sub => {
      const scObj = latestExam && latestExam.scores && latestExam.scores[sub];
      const prevObj = prevExam && prevExam.scores && prevExam.scores[sub];
      const pct = (scObj && Number(scObj.full) > 0) ? Math.round((Number(scObj.score) / Number(scObj.full)) * 100) : null;
      const prevPct = (prevObj && Number(prevObj.full) > 0) ? Math.round((Number(prevObj.score) / Number(prevObj.full)) * 100) : null;
      if (pct !== null) validRates.push(pct);

      const pendingCnt = mistakes.filter(m => m.subject === sub && m.status === 'pending').length;
      const reviewingCnt = mistakes.filter(m => m.subject === sub && m.status === 'reviewing').length;
      const masteredCnt = mistakes.filter(m => m.subject === sub && m.status === 'mastered').length;

      subjectStats.push({
        subject: sub,
        pct,
        rawText: scObj ? `${scObj.score}/${scObj.full}` : '未录成绩',
        delta: (pct !== null && prevPct !== null) ? (pct - prevPct) : null,
        pendingCnt,
        reviewingCnt,
        masteredCnt,
        status: 'normal', // 'red' | 'yellow' | 'green' | 'normal'
        flagText: ''
      });
    });

    const avgRate = validRates.length ? Math.round(validRates.reduce((a, b) => a + b, 0) / validRates.length) : null;

    // 3. 生成早期苗头预警清单 (alerts)
    const alerts = [];

    subjectStats.forEach(st => {
      if (st.pct !== null && avgRate !== null && !stageMeta.hideScorePressure) {
        const gap = avgRate - st.pct;
        if (gap >= 9 || (st.delta !== null && st.delta <= -8)) {
          st.status = 'red';
          st.flagText = gap >= 9 ? `低于个人均值 ${gap}%` : `较上次下滑 ${Math.abs(st.delta)}%`;
          alerts.push({
            level: 'red',
            subject: st.subject,
            title: `【${st.subject}】出现偏科掉队苗头（得分率 ${st.pct}%，个人全科均值 ${avgRate}%）`,
            advice: `切勿拖延！本周建议从优势科腾出 2 次 × 25 分钟专门攻克【${st.subject}】待解决的 ${st.pendingCnt} 道错题，趁差距还在个位数时拉回均线。`
          });
        } else if (gap >= 5 || st.pendingCnt >= 3) {
          st.status = 'yellow';
          st.flagText = st.pendingCnt >= 3 ? `积压 ${st.pendingCnt} 题` : `略低于均值 ${gap}%`;
        } else if (st.pct >= 88 && st.pendingCnt === 0) {
          st.status = 'green';
          st.flagText = '优势稳固';
        }
      } else if (st.pendingCnt >= 3) {
        st.status = 'yellow';
        st.flagText = `待攻克 ${st.pendingCnt} 题`;
      }
    });

    // 4. 扫描高频重复薄弱知识点与“假粗心”习惯苗头
    const activeMistakes = mistakes.filter(m => m.status !== 'mastered');
    const topicGroups = {};
    activeMistakes.forEach(m => {
      const key = `${m.subject}::${m.topic}`;
      if (!topicGroups[key]) topicGroups[key] = [];
      topicGroups[key].push(m);
    });

    Object.values(topicGroups).forEach(arr => {
      const sample = arr[0];
      const relapses = arr.reduce((s, x) => s + (x.relapseCount || 0), 0);
      if (arr.length >= 2 || relapses >= 1) {
        alerts.push({
          level: relapses >= 2 || arr.length >= 3 ? 'red' : 'yellow',
          subject: sample.subject,
          mistakeId: sample.id,
          title: `【${sample.subject} · ${sample.topic}】反复出错（累计 ${arr.length} 题 / 复发 ${relapses} 次）`,
          advice: sample.prereqConcept
            ? `根源多半在前置基础「${sample.prereqConcept}」没吃透。不要硬刷难题，先点开该题让 AI 从前置概念讲透并做对 1 道同类变式题。`
            : `同一个考点反复错不是偶然，请点进该错题完成「同类变式重练 + 一句话避坑总结」。`
        });
      }
    });

    const recent5 = mistakes.slice(0, 5);
    const carelessCnt = recent5.filter(m => /计算|符号|草稿|审题|漏看/.test(m.cause || '')).length;
    if (recent5.length >= 3 && carelessCnt >= 3) {
      alerts.push({
        level: 'yellow',
        subject: '学习习惯',
        title: `近 ${recent5.length} 道错题中有 ${carelessCnt} 道属于“审题漏条件 / 计算草稿失误”`,
        advice: '高频“粗心”本质是动作习惯漏洞：建议规定①读题必须用笔圈出限制词/定义域；②草稿纸对折分格标清题号，不跳步心算。'
      });
    }

    if (sleepLow) {
      alerts.push({
        level: 'yellow',
        subject: '身心健康',
        title: `睡眠不足预警：昨晚仅睡 ${todayLog.sleep} 小时（该年级建议 ≥ ${stu.sleepTarget} 小时）`,
        advice: '睡眠不足会导致次日课堂吸收率骤降，形成“上课听不懂→晚上熬夜补”的恶性循环。今晚务必优先保睡眠。'
      });
    }

    // 5. 今日最优先推送的错题（优先到期该复查的题 + 待攻克的高频错题，严格受 recommendQuota 限流！）
    const dueMistakes = mistakes
      .filter(m => m.status === 'pending' || (m.status === 'reviewing' && (!m.nextReviewDate || m.nextReviewDate <= today)))
      .sort((a, b) => {
        const aDue = a.status === 'reviewing' ? 1 : 0;
        const bDue = b.status === 'reviewing' ? 1 : 0;
        return (b.relapseCount || 0) - (a.relapseCount || 0) || bDue - aDue;
      });

    const todayRecommended = dueMistakes.slice(0, recommendQuota);

    return {
      today,
      gInfo,
      stageMeta,
      todayLog,
      overloadProtected,
      recommendQuota,
      healthAdvice,
      avgRate,
      subjectStats,
      alerts,
      dueTotalCount: dueMistakes.length,
      todayRecommended
    };
  }

  // 推进错题生命周期（变式通过 -> 定期复查 -> 彻底掌握）
  function advanceMistakeAfterVariant(mistake, passed, summaryNote) {
    const today = todayStr(0);
    if (summaryNote) mistake.summaryNote = summaryNote;
    if (!passed) {
      mistake.relapseCount = (mistake.relapseCount || 0) + 1;
      mistake.status = 'pending';
      mistake.variantPassed = false;
      mistake.nextReviewDate = todayStr(1);
      return mistake;
    }
    mistake.variantPassed = true;
    if (mistake.status === 'pending') {
      mistake.status = 'reviewing';
      mistake.reviewStage = 0;
      mistake.nextReviewDate = todayStr(REVIEW_INTERVALS[0]);
    } else if (mistake.status === 'reviewing') {
      mistake.reviewStage = (mistake.reviewStage || 0) + 1;
      if (mistake.reviewStage >= REVIEW_INTERVALS.length) {
        mistake.status = 'mastered';
        mistake.nextReviewDate = '';
      } else {
        mistake.nextReviewDate = todayStr(REVIEW_INTERVALS[mistake.reviewStage]);
      }
    }
    return mistake;
  }

  // ZW4: 微信双机同步口令（轻量无图快照，秒粘微信合并）
  function exportSyncCode(stu) {
    const slim = {
      v: 40,
      stu: {
        ...stu,
        mistakes: (stu.mistakes || []).slice(0, 40).map(m => ({ ...m, photo: '' })),
        sessions: (stu.sessions || []).slice(0, 10)
      }
    };
    return 'ZW4:' + btoa(unescape(encodeURIComponent(JSON.stringify(slim))));
  }

  function importSyncCode(codeStr) {
    const s = (codeStr || '').trim();
    if (!s.startsWith('ZW4:')) throw new Error('同步码格式错误（应以 ZW4: 开头）');
    const obj = JSON.parse(decodeURIComponent(escape(atob(s.slice(4)))));
    if (!obj || !obj.stu || !obj.stu.id) throw new Error('同步码数据不完整');
    return obj.stu;
  }

  function mergeStudent(oldStu, newStu) {
    if (!oldStu) return newStu;
    const photoMap = new Map((oldStu.mistakes || []).map(m => [m.id, m.photo]));
    const mMap = new Map((oldStu.mistakes || []).map(m => [m.id, m]));
    (newStu.mistakes || []).forEach(m => {
      mMap.set(m.id, { ...(mMap.get(m.id) || {}), ...m, photo: m.photo || photoMap.get(m.id) || '' });
    });
    const exMap = new Map((oldStu.exams || []).map(e => [e.id, e]));
    (newStu.exams || []).forEach(e => exMap.set(e.id, e));
    return {
      ...oldStu,
      ...newStu,
      mistakes: Array.from(mMap.values()),
      exams: Array.from(exMap.values())
    };
  }

  return {
    REVIEW_INTERVALS,
    todayStr,
    daysBetween,
    uid,
    loadDB,
    saveDB,
    tryRecoverFromIDB,
    createStudentRecord,
    buildSampleStudent,
    diagnoseStudent,
    advanceMistakeAfterVariant,
    exportSyncCode,
    importSyncCode,
    mergeStudent
  };
})();
