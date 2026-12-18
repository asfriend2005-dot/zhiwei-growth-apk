/* ==========================================================================
   知微 V2.0 · 十二年一体化（小学 / 初中 / 高中）学科管控配置 & 知识前置依赖图谱 (DAG)
   - 每个学段拥有独立的科目列表、身心基准线、防假会过关门槛
   - 三大类异构学科引擎：
       1) logic_chain       (数/理/化：抓前置依赖断链、卡点步骤、变式抗干扰)
       2) accumulation      (语/英：抓微颗粒度盲区词、长难句、原句vs升格句)
       3) structured_rubric (历/道/地/生：抓设问词→材料证据→教材术语→踩分点)
   ========================================================================== */
window.ZW_CURRICULUM = (function () {
  'use strict';

  // 1. 三学段战略管控规则
  const STAGES = {
    elem_low: {
      id: 'elem_low',
      label: '小学低段 (1–3年级)',
      shortLabel: '小低启蒙',
      goalHint: '保护好奇心与阅读兴趣 · 夯实算理数感 · 养成专注与运动微习惯',
      sleepTarget: 10.0,
      sportTarget: 60,
      dailyMistakeQuota: 2,
      requireVariantGate: false, // 小学低段口述讲通/重做对即过关
      hideRanking: true,
      subjects: ['数学', '语文', '英语', '科学探索'],
      promptTone: '当前学生为小学1-3年级儿童，请用温暖鼓励、生动比喻和简短对话引导，绝不制造排名焦虑。'
    },
    elem_high: {
      id: 'elem_high',
      label: '小学高段 (4–6年级)',
      shortLabel: '小升初衔接',
      goalHint: '严防假性高分 · 打穿分数比例建模与长文深度阅读 · 零暗伤衔接初中',
      sleepTarget: 9.5,
      sportTarget: 60,
      dailyMistakeQuota: 3,
      requireVariantGate: true,
      hideRanking: false,
      subjects: ['数学', '语文', '英语', '科学'],
      promptTone: '当前学生为小学4-6年级（小升初衔接关键期），重点抓算理建模、阅读信息提取与英语基础句法。'
    },
    junior: {
      id: 'junior',
      label: '初中阶段 (初一～初三)',
      shortLabel: '初中防偏科',
      goalHint: '木桶理论全科均衡无短板 · 理科抓前置链与模型变式 · 文科抓材料踩分与作文升格',
      sleepTarget: 9.0,
      sportTarget: 60,
      dailyMistakeQuota: 3,
      requireVariantGate: true, // 强制变式题通关防假会
      hideRanking: false,
      subjects: ['数学', '语文', '英语', '物理', '化学', '历史', '道法', '地理', '生物'],
      promptTone: '当前学生为初中阶段（目标重点高中），全科不能偏科；理科注重前置溯源与分类讨论，语英重升格批注，政史重材料踩分点。'
    },
    senior: {
      id: 'senior',
      label: '高中阶段 (高一～高三)',
      shortLabel: '高中深迁移',
      goalHint: '跨越初高断崖 · 追求 L4推导证明与 L5陌生情境迁移 · 监控 3+1+2 选科投入产出比',
      sleepTarget: 8.0,
      sportTarget: 45,
      dailyMistakeQuota: 3,
      requireVariantGate: true,
      hideRanking: false,
      subjects: ['数学', '语文', '英语', '物理', '化学', '生物', '历史', '政治', '地理'],
      promptTone: '当前学生为高中阶段（高考导向），杜绝死刷熟练度，紧扣概念本质推导、多步综合迁移与规范步骤抢分。'
    }
  };

  // 2. 学科底层分类（决定错题病理切片表单与 AI 诊断维度）
  const SUBJECT_TYPES = {
    '数学': 'logic_chain',
    '物理': 'logic_chain',
    '化学': 'logic_chain',
    '语文': 'accumulation',
    '英语': 'accumulation',
    '历史': 'structured_rubric',
    '道法': 'structured_rubric',
    '政治': 'structured_rubric',
    '地理': 'structured_rubric',
    '生物': 'structured_rubric',
    '科学': 'structured_rubric',
    '科学探索': 'structured_rubric'
  };

  const TYPE_TEMPLATES = {
    logic_chain: {
      name: '强逻辑链条学科（防断链）',
      causes: ['概念/定理本质偏差', '审题漏隐含条件/定义域', '运算/符号/移项失误', '模型/辅助线/分类讨论缺口'],
      sliceLabel: '卡点步骤与原解错处（第几步想歪了）',
      slicePlaceholder: '如：配方得到顶点 x=2 后，没看区间 [3,5] 直接代了 x=2 求最小值...',
      fixLabel: '一句话避坑口诀（自己总结才记得住）',
      fixPlaceholder: '如：二次函数求区间最值，先画对称轴看是否在区间内！'
    },
    accumulation: {
      name: '长周期积累学科（防温水煮青蛙）',
      causes: ['高频词汇/文言实词盲区', '长难句结构/语法时态偏差', '阅读定位偏差/过度脑补', '写作审题立意/细节衔接薄弱'],
      sliceLabel: '原答案 / 原作文失分句 & 盲区词记录',
      slicePlaceholder: '如：原句写了 "My mom picked me up, I was moved"，细节干瘪；或漏识生词 reluctant...',
      fixLabel: '对照升格句 / 核心词法锚点',
      fixPlaceholder: '如：改用动作+环境细节描写；记录词根词组搭配...'
    },
    structured_rubric: {
      name: '结构化踩分学科（防背了不得分）',
      causes: ['审错设问词（原因/意义/措施混淆）', '脱离材料原话纯靠默写', '教材标准术语张冠李戴', '漏角度/未分点规范作答'],
      sliceLabel: '我的原答 vs 漏掉的踩分角度',
      slicePlaceholder: '如：只答了经济意义，漏了材料第二段体现的政治制度与民族交融角度...',
      fixLabel: '设问词 → 材料关键词 → 教材术语映射',
      fixPlaceholder: '如：看到“影响/意义”先按主体（国家/社会/个人）圈材料再配术语分点写！'
    }
  };

  // 3. 十二年核心知识前置依赖图谱 (DAG: node.prereq 指向前置根基节点)
  // 当某节点连续出错触发红灯时，系统顺着 prereq 自动回溯定位“真正断掉的前置骨头”！
  const KNOWLEDGE_DAG = [
    // --- 小学数学 -> 初中数学 -> 高中数学 纵向主干链 ---
    { id: 'em_num20', stage: 'elem_low', subject: '数学', short: '破十算理', name: '20以内凑十破十算理', prereq: null },
    { id: 'em_muldiv', stage: 'elem_low', subject: '数学', short: '乘除算理', name: '乘除法意义与竖式算理', prereq: 'em_num20' },
    { id: 'em_frac', stage: 'elem_high', subject: '数学', short: '分数四则', name: '分数通分约分与四则运算', prereq: 'em_muldiv' },
    { id: 'em_ratio', stage: 'elem_high', subject: '数学', short: '比例建模', name: '比例关系与行程/工程应用题建模', prereq: 'em_frac' },
    { id: 'em_area', stage: 'elem_high', subject: '数学', short: '面积割补', name: '平面几何割补与面积转化', prereq: 'em_muldiv' },

    { id: 'jm_alg', stage: 'junior', subject: '数学', short: '整式分式', name: '有理数符号与整式分式化简', prereq: 'em_frac' },
    { id: 'jm_eq1', stage: 'junior', subject: '数学', short: '方程建模', name: '一元一次/二元一次方程组建模', prereq: 'em_ratio' },
    { id: 'jm_eq2', stage: 'junior', subject: '数学', short: '配方法', name: '一元二次方程配方法与求根公式', prereq: 'jm_alg' },
    { id: 'jm_fn1', stage: 'junior', subject: '数学', short: '一次反比', name: '一次函数与反比例函数图像性质', prereq: 'jm_eq1' },
    { id: 'jm_fn2', stage: 'junior', subject: '数学', short: '动轴最值', name: '二次函数对称轴、顶点与区间最值', prereq: 'jm_eq2' },
    { id: 'jm_tri', stage: 'junior', subject: '数学', short: '全等相似', name: '全等与相似三角形辅助线模型', prereq: 'em_area' },
    { id: 'jm_cir', stage: 'junior', subject: '数学', short: '圆与切线', name: '圆的性质、切线证明与隐圆最值', prereq: 'jm_tri' },
    { id: 'jm_trig', stage: 'junior', subject: '数学', short: '三角函数', name: '锐角三角函数与解直角三角形', prereq: 'jm_tri' },

    { id: 'sm_fn_prop', stage: 'senior', subject: '数学', short: '含参单调', name: '高中函数单调性、奇偶性与含参分类讨论', prereq: 'jm_fn2' },
    { id: 'sm_exp_log', stage: 'senior', subject: '数学', short: '指对幂函', name: '指对幂函数运算与复合函数图像', prereq: 'sm_fn_prop' },
    { id: 'sm_trig', stage: 'senior', subject: '数学', short: '三角恒等', name: '三角恒等变换、诱导公式与解三角形', prereq: 'jm_trig' },
    { id: 'sm_conic', stage: 'senior', subject: '数学', short: '圆锥曲线', name: '解析几何圆锥曲线联立与韦达定理', prereq: 'jm_cir' },
    { id: 'sm_deriv', stage: 'senior', subject: '数学', short: '导数极值', name: '导数单调性极值与恒成立压轴', prereq: 'sm_fn_prop' },

    // --- 初高中物理链 ---
    { id: 'jp_force', stage: 'junior', subject: '物理', short: '受力分析', name: '受力分析、二力平衡与摩擦力判别', prereq: null },
    { id: 'jp_press', stage: 'junior', subject: '物理', short: '压强浮力', name: '压强与浮力阿基米德综合分析', prereq: 'jp_force' },
    { id: 'jp_elec', stage: 'junior', subject: '物理', short: '动态电路', name: '串并联电路识别、欧姆定律与电功率动态电路', prereq: 'jm_eq1' },
    { id: 'sp_newton', stage: 'senior', subject: '物理', short: '牛顿定律', name: '正交分解与牛顿第二定律连接体模型', prereq: 'jp_force' },
    { id: 'sp_energy', stage: 'senior', subject: '物理', short: '动量能量', name: '动能定理、机械能守恒与动量碰撞综合', prereq: 'sp_newton' },
    { id: 'sp_field', stage: 'senior', subject: '物理', short: '电磁圆周', name: '带电粒子在电磁场中的圆周运动', prereq: 'sp_newton' },

    // --- 初高中化学链 ---
    { id: 'jc_chem_eq', stage: 'junior', subject: '化学', short: '化学配平', name: '化合价、化学式与方程式配平', prereq: null },
    { id: 'jc_acid', stage: 'junior', subject: '化学', short: '酸碱复分', name: '酸碱盐复分解反应与物质除杂推断', prereq: 'jc_chem_eq' },
    { id: 'sc_redox', stage: 'senior', subject: '化学', short: '氧化还原', name: '氧化还原电子守恒与离子方程式', prereq: 'jc_acid' },
    { id: 'sc_equil', stage: 'senior', subject: '化学', short: '平衡移动', name: '化学反应速率与勒夏特列平衡移动', prereq: 'sc_redox' },

    // --- 语文跨学段链 ---
    { id: 'ec_read1', stage: 'elem_low', subject: '语文', short: '识字朗读', name: '识字写字、自然段朗读与看图讲故事', prereq: null },
    { id: 'ec_read2', stage: 'elem_high', subject: '语文', short: '长文概括', name: '长文中心思想概括与记叙文细节五要素', prereq: 'ec_read1' },
    { id: 'jc_classic', stage: 'junior', subject: '语文', short: '文言实词', name: '文言文高频实词虚词课内外迁移', prereq: 'ec_read2' },
    { id: 'jc_modern', stage: 'junior', subject: '语文', short: '阅读踩分', name: '现代文阅读作用题/含义题文本证据踩分', prereq: 'ec_read2' },
    { id: 'jc_essay', stage: 'junior', subject: '语文', short: '记叙升格', name: '考场记叙文立意选材与动作环境细节升格', prereq: 'ec_read2' },
    { id: 'sc_arg', stage: 'senior', subject: '语文', short: '思辨议论', name: '高考议论文二元思辨立意与分论点论证链', prereq: 'jc_essay' },

    // --- 英语跨学段链 ---
    { id: 'ee_phonics', stage: 'elem_low', subject: '英语', short: '自然拼读', name: '自然拼读、日常听说语感与核心情景词', prereq: null },
    { id: 'ee_sent', stage: 'elem_high', subject: '英语', short: '基础时态', name: '基础时态（一般现在/过去/将来）与基础句型', prereq: 'ee_phonics' },
    { id: 'je_clause', stage: 'junior', subject: '英语', short: '完形从句', name: '完形高频辨析、宾语/定语从句长难句拆解', prereq: 'ee_sent' },
    { id: 'je_write', stage: 'junior', subject: '英语', short: '书面升格', name: '英语书面表达要点覆盖、逻辑衔接与高分句式升格', prereq: 'je_clause' },
    { id: 'se_read_wr', stage: 'senior', subject: '英语', short: '读后续写', name: '高考七选五逻辑链与读后续写情节情感协同', prereq: 'je_write' },

    // --- 历史 / 道法(政治) 主观材料题链 ---
    { id: 'jh_mat', stage: 'junior', subject: '历史', short: '材料踩分', name: '历史材料题时空定位、史料提取与背景影响多维作答', prereq: 'ec_read2' },
    { id: 'jd_rubric', stage: 'junior', subject: '道法', short: '道法踩分', name: '道法主观题设问辨析（原因/意义/做法）与材料观点融合', prereq: 'ec_read2' },
    { id: 'sh_essay', stage: 'senior', subject: '历史', short: '史论小文', name: '高考历史开放性小论文（拟定论题+史论结合叙事）', prereq: 'jh_mat' },
    { id: 'sp_pol', stage: 'senior', subject: '政治', short: '政治主观', name: '经济/政治/哲学模块主观题逻辑推导与术语踩分', prereq: 'jd_rubric' }
  ];

  const NODE_MAP = new Map(KNOWLEDGE_DAG.map((n) => [n.id, n]));

  function getStageConfig(stageId) {
    return STAGES[stageId] || STAGES.junior;
  }

  function getSubjectType(subject) {
    return SUBJECT_TYPES[subject] || 'structured_rubric';
  }

  function getTemplateForSubject(subject) {
    return TYPE_TEMPLATES[getSubjectType(subject)];
  }

  function getNodesFor(stageId, subject) {
    const exact = KNOWLEDGE_DAG.filter((n) => n.subject === subject && n.stage === stageId);
    if (exact.length) return exact;
    return KNOWLEDGE_DAG.filter((n) => n.subject === subject);
  }

  function tracePrerequisiteChain(nodeId) {
    const chain = [];
    let cur = NODE_MAP.get(nodeId);
    const seen = new Set();
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      chain.push(cur);
      cur = cur.prereq ? NODE_MAP.get(cur.prereq) : null;
    }
    return chain; // [currentNode, parentPrereq, grandparentPrereq...]
  }

  return {
    STAGES,
    SUBJECT_TYPES,
    TYPE_TEMPLATES,
    KNOWLEDGE_DAG,
    NODE_MAP,
    getStageConfig,
    getSubjectType,
    getTemplateForSubject,
    getNodesFor,
    tracePrerequisiteChain
  };
})();
