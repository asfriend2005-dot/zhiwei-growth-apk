/* ==========================================================================
   知微 V5.0 · 2264 节点全学段知识图谱桥接、跨学段先修回溯与真实掌握度追踪引擎
   (www/js/v4-knowledge-map.js)
   数据源：内置开源 CPdotgithub/cn-math-taxonomy (2222 节点 / 3453 边 / 8992 题)
          + 统编/人教其余学科章节主干图谱，由 DiagEngine 统一驱动无环图拓扑推理。
   ========================================================================== */
window.ZW4_KMAP = (function () {
  'use strict';

  const CN_TO_KG = {
    '数学': 'math',
    '英语': 'english',
    '物理': 'physics',
    '语文': 'chinese',
    '化学': 'chemistry',
    '历史': 'history',
    '道法': 'morality',
    '政治': 'politics',
    '生物': 'biology',
    '地理': 'geography',
    '科学': 'science'
  };

  const KG_TO_CN = Object.fromEntries(Object.entries(CN_TO_KG).map(([k, v]) => [v, k]));

  const SUBJECT_STRATEGY = {
    '数学': { type: 'stem', badge: '827点跨学段先修图谱', method: '自适应回溯查底层根因 → 苏格拉底启发 → 5分钟限时纸笔同类变式' },
    '物理': { type: 'stem', badge: '269点物理+数学联动图谱', method: '模型受力/电路状态分析 → 联动排查 mathLinks 数学卡点 → 变式验步' },
    '化学': { type: 'stem', badge: '守恒与实验脉络图谱', method: '微观粒子/电子守恒推导 → 实验控制变量遮罩背记 → 流程变式训练' },
    '英语': { type: 'lang', badge: '724点词汇语法读写图谱', method: '错题自动剥离盲区词入原生语音报默 → 语法先修回溯 → 作文原句升格' },
    '语文': { type: 'lang', badge: '412点统编读写古诗文图谱', method: '字词文言实词入听写库 → 现代文回原文圈证据 → 作文细节与思辨升格' },
    '历史': { type: 'hum',  badge: '时空史料实证脉络图谱', method: '时空主线遮罩自测 → 审设问词 → 圈史料关键词 → 映射教材术语分点' },
    '道法': { type: 'hum',  badge: '法治国情踩分脉络图谱', method: '核心观点遮罩背记 → 辨清原因/意义/做法设问 → 多主体结合材料作答' },
    '政治': { type: 'hum',  badge: '经济政治哲学逻辑图谱', method: '模块骨架遮罩自测 → 传导题严查直接因果 → 原理+方法论+材料演绎' },
    '生物': { type: 'hum',  badge: '生理遗传与实验图谱', method: '生理结构流程遮罩背图 → 单一变量对照设计 → 长句因果链规范表述' },
    '地理': { type: 'hum',  badge: '空间图表与区位因果图谱', method: '等值线气候图遮罩判读 → 自然+人文要素综合 → 微尺度因果链踩分' },
    '科学': { type: 'hum',  badge: '观察与对照探究图谱', method: '生活现象观察提问 → 控制单一变量对比实验 → 费曼口述科学原理' }
  };

  const SEED_CLOZE_CARDS = {
    elem: [
      { id: 'cl_e1', subject: '数学', title: '分数基本性质零除外铁律', prompt: '分数的分子和分母同时乘或除以相同的数（____除外），分数的大小不变。', answer: '0 除外（判断题高频陷阱！）' },
      { id: 'cl_e2', subject: '科学', title: '对照实验唯一变量原则', prompt: '探究种子发芽是否需要水时，两组除了____不同外，温度和空气必须____。', answer: '水分（自变量） / 完全相同' }
    ],
    junior: [
      { id: 'cl_j1', subject: '生物', title: '心脏四腔与肺静脉血液性质', prompt: '左心室把动脉血泵入____；肺静脉里流的是____血，汇入____。', answer: '主动脉 / 动脉血（勿误以为静脉都流静脉血） / 左心房' },
      { id: 'cl_j2', subject: '物理', title: '串联电路滑动变阻器动态判别', prompt: '串联电路滑片向阻值变大端移动时，电路总电流____，变阻器两端电压____。', answer: '变小 / 变大（串反并同）' },
      { id: 'cl_j3', subject: '历史', title: '商鞅变法政治与经济核心术语', prompt: '政治上“集小乡邑聚为县”答：____；经济上“废井田开阡陌”答：____。', answer: '确立县制，加强中央集权 / 废除井田制承认土地私有，促进封建经济发展' },
      { id: 'cl_j4', subject: '道法', title: '意义类主观题标准作答开头', prompt: '道法大题问“有何重要意义”，必须用“____”开头，按个人→社会→国家分点。', answer: '有利于…… / 推动了…… / 促进了……' },
      { id: 'cl_j5', subject: '地理', title: '等高线山谷与山脊判读口诀', prompt: '等高线向海拔高处凸出是____（集水发育河流）；向低处凸出是____（分水岭）。', answer: '山谷 / 山脊（凸高为谷，凸低为脊）' },
      { id: 'cl_j6', subject: '化学', title: '制取气体先检后装铁律', prompt: '任何制取气体的实验，装入药品前第一步必须先____。', answer: '检查装置的气密性' }
    ],
    senior: [
      { id: 'cl_s1', subject: '数学', title: '对数复合函数单调性第0步铁律', prompt: '求 f(x)=log_a(g(x)) 单调区间，落笔第0步必先解____；底数 0<a<1 时遵循____。', answer: '真数 g(x) > 0（忘求定义域直接零分） / 同增异减' },
      { id: 'cl_s2', subject: '物理', title: '楞次定律感应电流方向口诀', prompt: '感应电流的磁场总要____引起感应电流的____（口诀：增反减同、来拒去留）。', answer: '阻碍 / 磁通量的变化' },
      { id: 'cl_s3', subject: '化学', title: '原电池电子与离子移动铁律', prompt: '原电池外电路电子由____极流向____极，溶液中阳离子移向____极。', answer: '负 / 正 / 正（电子不下水，离子不上岸）' },
      { id: 'cl_s4', subject: '生物', title: '光合作用骤停光照 C3 瞬时变化', prompt: '光反应为暗反应提供____和____；突然停止光照瞬间，叶绿体中 C3 含量会____。', answer: 'ATP / NADPH / 上升（还原受阻而 CO₂ 固定短时继续）' }
    ]
  };

  let _graph = null;

  function getGraph() {
    if (_graph) return _graph;
    const raw = window.ZW5_KG_DATA;
    const DE = window.DiagEngine;
    if (!raw || !DE) return null;
    _graph = DE.buildGraph(raw.topics, raw.dependencies, raw.questions);
    return _graph;
  }

  function gradeNumOf(gradeId) {
    const n = parseInt(String(gradeId || 'g7').replace(/\D/g, ''), 10);
    return isNaN(n) || n < 1 ? 7 : n;
  }

  function getStageBucket(gradeId) {
    const n = gradeNumOf(gradeId);
    if (n <= 6) return 'elem';
    if (n <= 9) return 'junior';
    return 'senior';
  }

  function getSubjectStrategy(subjectCn) {
    return SUBJECT_STRATEGY[subjectCn] || SUBJECT_STRATEGY['数学'];
  }

  function getInitialClozeCards(stu) {
    const bucket = getStageBucket(stu.gradeId);
    const seeds = SEED_CLOZE_CARDS[bucket] || SEED_CLOZE_CARDS.junior;
    const enrolled = new Set(stu.subjects || []);
    return seeds.filter(c => enrolled.has(c.subject)).map(c => ({ ...c }));
  }

  // 获取某学生、某学科在指定范围 ('current' 本学年 | 'upstream' 含过往先修 | 'all' 全学段12年) 的全部真实图谱节点
  function getTopicsForSubject(stu, subjectCn, scopeMode = 'current') {
    const g = getGraph();
    if (!g) return [];
    const kgSub = CN_TO_KG[subjectCn] || 'math';
    const gNum = gradeNumOf(stu.gradeId);

    const allSubTopics = g.topics.filter(t => t.subject === kgSub);
    if (!allSubTopics.length) return [];

    if (scopeMode === 'all') return allSubTopics;

    if (scopeMode === 'upstream') {
      const maxG = gNum >= 10 ? 16 : gNum;
      const list = allSubTopics.filter(t => (t.grade || 7) <= maxG);
      return list.length ? list : allSubTopics;
    }

    // 'current': 精确匹配学生当前学年册次（高中 10->10..11, 11->11..13, 12->12..16；初一若超前选了物理/化学则自动展示该科起始年级）
    let matched = [];
    if (gNum >= 10) {
      if (gNum === 10) matched = allSubTopics.filter(t => t.grade >= 10 && t.grade <= 11);
      else if (gNum === 11) matched = allSubTopics.filter(t => t.grade >= 11 && t.grade <= 14);
      else matched = allSubTopics.filter(t => t.grade >= 10);
    } else {
      matched = allSubTopics.filter(t => t.grade === gNum);
    }

    // 若当前年级尚未开设该科（如初一超前勾选了八年级物理、九年级化学，或一二年级勾选了三年级起点英语），自动取最接近的起始年级
    if (!matched.length) {
      const gradesAvail = Array.from(new Set(allSubTopics.map(t => t.grade))).sort((a, b) => a - b);
      const nearest = gradesAvail.find(x => x >= gNum) || gradesAvail[gradesAvail.length - 1];
      matched = allSubTopics.filter(t => t.grade === nearest);
    }
    return matched;
  }

  // 按教材真实章节聚合知识点，并统计每个章节的已掌握 / 不稳复查 / 薄弱待补 / 未测数量
  function getChapterGroups(stu, subjectCn, scopeMode = 'current', searchQuery = '') {
    const g = getGraph();
    const DE = window.DiagEngine;
    if (!g || !DE) return { totalNodes: 0, masteredCnt: 0, shakyCnt: 0, weakCnt: 0, chapters: [] };

    let list = getTopicsForSubject(stu, subjectCn, scopeMode);
    const q = (searchQuery || '').trim().toLowerCase();
    if (q) {
      // 搜索时直接在全学段该学科下检索，方便跨年级查任意前置/超前考点！
      const fullPool = getTopicsForSubject(stu, subjectCn, 'all');
      list = fullPool.filter(t =>
        (t.name && t.name.toLowerCase().includes(q)) ||
        (t.chapter && t.chapter.toLowerCase().includes(q)) ||
        (t.description && t.description.toLowerCase().includes(q))
      );
    }

    const kgMap = stu.kgStatus || {};
    const mistakes = (stu.mistakes || []).filter(m => m.subject === subjectCn);

    let masteredCnt = 0, shakyCnt = 0, weakCnt = 0;
    const chMap = new Map();

    list.forEach(t => {
      const st = resolveTopicStatus(t.id, kgMap, mistakes);
      if (st === 'mastered') masteredCnt++;
      else if (st === 'shaky') shakyCnt++;
      else if (st === 'weak') weakCnt++;

      const parsed = DE.parseChapter(t.chapter || '');
      const chTitle = (parsed.volume || parsed.chapterNo)
        ? `${parsed.volume ? parsed.volume + ' · ' : ''}${parsed.chapterNo ? parsed.chapterNo + ' ' : ''}${parsed.chapterName || t.domain || subjectCn}`.trim()
        : (t.chapter || t.domain || subjectCn);

      if (!chMap.has(chTitle)) {
        chMap.set(chTitle, {
          title: chTitle,
          grade: t.grade,
          topics: [],
          mastered: 0,
          shaky: 0,
          weak: 0,
          unknown: 0
        });
      }
      const grp = chMap.get(chTitle);
      const linkedMistakes = mistakes.filter(m => m.topicId === t.id);
      grp.topics.push({
        ...t,
        status: st,
        mistakeCount: linkedMistakes.length,
        prereqCount: (g.prereqs[t.id] || []).length,
        dependentCount: (g.dependents[t.id] || []).length
      });
      if (st === 'mastered') grp.mastered++;
      else if (st === 'shaky') grp.shaky++;
      else if (st === 'weak') grp.weak++;
      else grp.unknown++;
    });

    return {
      totalNodes: list.length,
      masteredCnt,
      shakyCnt,
      weakCnt,
      chapters: Array.from(chMap.values())
    };
  }

  function resolveTopicStatus(topicId, kgMap, subMistakes) {
    const linked = (subMistakes || []).filter(m => m.topicId === topicId);
    if (linked.some(m => m.status === 'pending')) return 'weak';
    if (linked.some(m => m.status === 'reviewing')) return 'shaky';
    if (kgMap && kgMap[topicId] && kgMap[topicId].s) return kgMap[topicId].s;
    if (linked.some(m => m.status === 'mastered')) return 'mastered';
    return 'unknown';
  }

  // 查询单个图谱节点的完整上下游邻域 + 物理跨数学 mathLinks
  function getTopicNeighborhood(stu, topicId) {
    const g = getGraph();
    if (!g || !g.byId[topicId]) return null;
    const t = g.byId[topicId];
    const subjectCn = KG_TO_CN[t.subject] || '数学';
    const kgMap = stu.kgStatus || {};
    const allMistakes = stu.mistakes || [];

    const prereqs = (g.prereqs[topicId] || []).map(e => {
      const pt = g.byId[e.id];
      const pSubCn = pt ? (KG_TO_CN[pt.subject] || subjectCn) : subjectCn;
      return {
        id: e.id,
        name: pt ? pt.name : e.id,
        chapter: pt ? pt.chapter : '',
        grade: pt ? pt.grade : 0,
        strength: e.strength,
        reason: e.reason,
        status: resolveTopicStatus(e.id, kgMap, allMistakes.filter(m => m.subject === pSubCn))
      };
    });

    const dependents = (g.dependents[topicId] || []).map(e => {
      const dt = g.byId[e.id];
      const dSubCn = dt ? (KG_TO_CN[dt.subject] || subjectCn) : subjectCn;
      return {
        id: e.id,
        name: dt ? dt.name : e.id,
        chapter: dt ? dt.chapter : '',
        grade: dt ? dt.grade : 0,
        strength: e.strength,
        status: resolveTopicStatus(e.id, kgMap, allMistakes.filter(m => m.subject === dSubCn))
      };
    });

    const mathLinks = (t.mathLinks || []).map(ml => {
      const mt = g.byId[ml.id];
      return {
        id: ml.id,
        name: mt ? mt.name : ml.id,
        chapter: mt ? mt.chapter : '',
        reason: ml.reason || '',
        status: resolveTopicStatus(ml.id, kgMap, allMistakes.filter(m => m.subject === '数学'))
      };
    });

    let ancestorCount = 0;
    try {
      ancestorCount = window.DiagEngine.ancestors(g, [topicId]).size;
    } catch (_) {}

    return {
      topic: t,
      subjectCn,
      status: resolveTopicStatus(topicId, kgMap, allMistakes.filter(m => m.subject === subjectCn)),
      prereqs,
      dependents,
      mathLinks,
      ancestorCount,
      linkedMistakes: allMistakes.filter(m => m.topicId === topicId)
    };
  }

  // 智能将日常拍/录的错题匹配到最贴切的真实教材微知识点节点
  function matchBestTopicId(stu, subjectCn, topicText, stemText) {
    const candidates = getTopicsForSubject(stu, subjectCn, 'upstream');
    if (!candidates.length) return '';
    const query = `${topicText || ''} ${stemText || ''}`.trim();
    if (!query) return candidates[0].id;

    const gNum = gradeNumOf(stu.gradeId);
    let bestId = '';
    let bestScore = -1;

    candidates.forEach(t => {
      let sc = 0;
      if (t.grade === gNum) sc += 2;
      const name = t.name || '';
      if (name && query.includes(name)) sc += 30;
      // 双字词片段重合打分
      for (let i = 0; i < name.length - 1; i++) {
        const bi = name.slice(i, i + 2);
        if (!/[的与和及在用]/.test(bi) && query.includes(bi)) sc += 4;
      }
      if (t.description) {
        for (let i = 0; i < Math.min(18, query.length - 1); i++) {
          const bi = query.slice(i, i + 2);
          if (/[\u4e00-\u9fa5]{2}/.test(bi) && t.description.includes(bi)) sc += 1;
        }
      }
      if (sc > bestScore) {
        bestScore = sc;
        bestId = t.id;
      }
    });

    return bestScore >= 4 ? bestId : candidates[0].id;
  }

  // 同步错题或自适应筛查状态到学生的图谱档案，并追加阶段成长曲线快照点 (stu.kgHistory)
  function syncNodeStatusAndSnapshot(stu, subjectCn, updatesMap, todayDate) {
    if (!stu.kgStatus) stu.kgStatus = {};
    if (!Array.isArray(stu.kgHistory)) stu.kgHistory = [];

    Object.entries(updatesMap || {}).forEach(([tid, stObj]) => {
      const prev = stu.kgStatus[tid];
      // 直接实测/错题实证优先级高于祖先推断 inferred
      if (prev && prev.src !== 'inferred' && stObj.src === 'inferred') return;
      stu.kgStatus[tid] = {
        s: stObj.s,
        src: stObj.src || 'direct',
        updatedAt: todayDate
      };
    });

    // 重新计算当前学年该学科的真实点亮数并记录阶段快照（同日同科覆盖更新，跨日形成真实成长曲线！）
    const summary = getChapterGroups(stu, subjectCn, 'current', '');
    if (summary.totalNodes > 0) {
      const pct = Math.round((summary.masteredCnt / summary.totalNodes) * 100);
      const existingIdx = stu.kgHistory.findIndex(h => h.date === todayDate && h.subject === subjectCn);
      const snap = {
        date: todayDate,
        subject: subjectCn,
        mastered: summary.masteredCnt,
        shaky: summary.shakyCnt,
        weak: summary.weakCnt,
        total: summary.totalNodes,
        pct
      };
      if (existingIdx >= 0) stu.kgHistory[existingIdx] = snap;
      else stu.kgHistory.push(snap);
    }
  }

  function getAttributionMeta() {
    return (window.ZW5_KG_DATA && window.ZW5_KG_DATA.meta) || {
      topicCount: 2264,
      edgeCount: 3492,
      questionCount: 9076
    };
  }

  return {
    CN_TO_KG,
    KG_TO_CN,
    getGraph,
    gradeNumOf,
    getStageBucket,
    getSubjectStrategy,
    getInitialClozeCards,
    getTopicsForSubject,
    getChapterGroups,
    getTopicNeighborhood,
    matchBestTopicId,
    syncNodeStatusAndSnapshot,
    getAttributionMeta
  };
})();
