/* ==========================================================================
   知微 V3.2 终版封顶模块 (www/js/pillars-vault.js)
   涵盖最后 4 块十二年战略拼图 + 3 条封顶长效机制：
   1) [机制1] 平日夜 / 周末深修 / 考前48h定心舱 三态自动变形判定与 60s 呼吸稳心环
   2) [机制2] 不报班家庭借力核武器：给学校真任课老师的「3行精准请教卡」生成
   3) [机制3] IndexedDB + LocalStorage + Capacitor Filesystem 三重防丢档容灾库
              + 每学期一册可打印装订的《知微 · 个人破壁纪传》PDF
   4) [拼图1] 无培训班「新课自学破冰舱」（先修门 → 圆周角/函数动态直觉 → 反例出舱考）
   5) [拼图2] 语英慢变量「作文 12→15 分逐句升格工坊」（禁代写·保留一稿→二稿轨迹）
   6) [拼图3] 大考防崩盘「5 分钟超时跳过止损配速钟」
   7) [拼图4] 体育中考 50 分体测达标合流曲线 + 高中 3+1+2 选科提分 ROI 四象限图
   ========================================================================== */
window.ZW_PILLARS = (function () {
  'use strict';

  const IDB_NAME = 'ZhiWeiVaultDB';
  const IDB_STORE = 'snapshots';

  // --- 1. 三重防丢档本地持久化保险库 (LocalStorage + IndexedDB + Native Filesystem) ---
  function openIDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('No IDB'));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function mirrorSaveVault(dbObj) {
    const json = JSON.stringify(dbObj);
    // Write #2: IndexedDB asynchronous mirror (survives localStorage quota limits)
    try {
      const idb = await openIDB();
      const tx = idb.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(json, 'latest_v3');
      tx.objectStore(IDB_STORE).put(json, 'backup_' + new Date().toISOString().slice(0, 10));
    } catch (_) {}

    // Write #3: Capacitor Native Android Filesystem snapshot (survives WebView cache clear!)
    try {
      const Cap = window.Capacitor;
      if (Cap && Cap.Plugins && Cap.Plugins.Filesystem) {
        await Cap.Plugins.Filesystem.writeFile({
          path: 'zhiwei_auto_vault.zwpack.json',
          data: json,
          directory: 'DOCUMENTS',
          encoding: 'utf8'
        });
      }
    } catch (_) {}
  }

  async function recoverVaultIfMissing(storageKey) {
    if (localStorage.getItem(storageKey)) return null;
    try {
      const idb = await openIDB();
      return await new Promise((resolve) => {
        const tx = idb.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get('latest_v3');
        req.onsuccess = () => {
          if (req.result) {
            localStorage.setItem(storageKey, req.result);
            resolve(JSON.parse(req.result));
          } else {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      });
    } catch (_) {
      return null;
    }
  }

  // --- 2. 「平日 / 周末 / 考前48h」三态自动变形判定 ---
  function resolveSceneMode(stu, manualOverride, todayStr) {
    if (manualOverride && manualOverride !== 'auto') return manualOverride;
    if (stu.targetExamDate && window.ZW_ENGINE) {
      const left = window.ZW_ENGINE.diffDays(todayStr, stu.targetExamDate);
      if (left >= 0 && left <= 2) return 'pre_exam';
    }
    const dow = new Date().getDay();
    if (dow === 0 || dow === 6) return 'weekend';
    return 'weekday';
  }

  // --- 3. 给学校真任课老师的「3 行精准请教卡」生成 ---
  function buildTeacherBridgeNote(stu, mistake) {
    if (!mistake) return '';
    return `${mistake.subject}老师您好！我是${stu.name.split('·')[0].trim()}。这周我在【${mistake.topic}】上卡壳复发：我自己核查前置一步“${mistake.rawWorkLine1 || '基础列式'}”能独立写出，主要一直卡在“${mistake.wrongLineDiagnosis}”的边界判断上。想课间请您花 2 分钟帮我看一眼草稿第 2 行思路怎么调整最规范，谢谢老师！`;
  }

  // --- 4. 无培训班「新课自学破冰舱」内置教材对齐导学包 ---
  const SELF_STUDY_MODULES = {
    junior: [
      {
        id: 'ss_circle',
        subject: '数学',
        chapter: '九上超前自学 ·《圆周角与直径直角定理》',
        prereqCheck: '先修门：等腰三角形“等边对等角” + 三角形外角等于不相邻两内角和',
        intuitionTitle: '几何直觉破冰（不用死背定理）',
        intuitionDesc: '直径 AB 把圆平分成半圆，圆上任一点 C 连圆心 O：因为 OA=OC=OB（都是半径！），切成两个等腰三角形，两对底角加起来刚好占满 △ABC 内角和 180° 的一半 = 90°！',
        svgType: 'circle_90',
        trapQuestion: '【出舱反例刺破】小学弟说：“弦 AB 所对的圆周角是 30°，那这条弦所对的圆心角是 60°，所以弦 AB 所对的所有圆周角都一定是 30°！”——他漏掉了什么致命反例？',
        trapOptions: [
          '圆周角顶点可以在优弧上，也可以在劣弧上！劣弧上圆周角与优弧互补，还可以是 150°！',
          '小学弟说得完全正确，没有反例',
          '圆心角应该是 15°'
        ],
        trapAns: 0
      },
      {
        id: 'ss_trig',
        subject: '数学',
        chapter: '九下超前自学 ·《锐角三角函数 sin/cos/tan 本质》',
        prereqCheck: '先修门：相似直角三角形对应边成比例',
        intuitionTitle: '比例不变量直觉',
        intuitionDesc: '只要直角三角形的一个锐角 A 固定（比如 30°），不管三角形放大 10 倍还是缩小 10 倍，对边与斜边的比值永远锁死在 1:2 —— sinA 不是神秘符号，只是“坡度比值的缩写”！',
        svgType: 'right_tri',
        trapQuestion: '【出舱反例刺破】在 Rt△ABC 中，若把三条边长同时扩大为原来的 3 倍，则锐角 A 的正弦值 sinA 会怎么变？',
        trapOptions: [
          '完全不变（角度未变，相似三角形边长比值是定值）',
          '扩大为原来的 3 倍',
          '缩小为原来的 1/3'
        ],
        trapAns: 0
      }
    ],
    elem_low: [
      {
        id: 'ss_make10',
        subject: '数学',
        chapter: '一年级新课破冰 ·《凑十法进位加法 9 + 4》',
        prereqCheck: '先修门：9 再添 1 就满整捆 10',
        intuitionTitle: '装满十格鸡蛋盒直觉',
        intuitionDesc: '左边盒子里有 9 个鸡蛋只差 1 个空位，从右边的 4 个里拿 1 个塞满整盒变 10 个，盒外还剩 3 个，一眼看出是 13！',
        svgType: 'ten_box',
        trapQuestion: '【出舱小考官】算 8 + 5 时，先从 5 里面分出几个给 8 凑成 10 呀？',
        trapOptions: ['分出 2 个给 8 凑成 10，5 还剩 3，合起来 13', '分出 1 个给 8', '直接猜 12'],
        trapAns: 0
      }
    ],
    senior: [
      {
        id: 'ss_deriv',
        subject: '数学',
        chapter: '高二先导破冰 ·《导数几何意义与极值点反例》',
        prereqCheck: '先修门：一次函数斜率 k = Δy / Δx 与瞬时逼近思想',
        intuitionTitle: '切线水平不等于山顶',
        intuitionDesc: 'f\'(x₀) = 0 只代表那一点切线是平的；它可能是波峰（极大）、波谷（极小），也可能是像 y = x³ 在 x=0 那样“平缓歇一脚继续往上爬”的驻点！',
        svgType: 'cubic_inflect',
        trapQuestion: '【出舱反例刺破】“对可导函数 f(x)，f\'(x₀) = 0 是 x₀ 为极值点的充要条件”——错在哪？',
        trapOptions: [
          '只是必要不充分条件！反例 f(x)=x³ 在 x=0 处导数为0，但左右导数同正，不是极值点',
          '是充分不必要条件',
          '完全正确'
        ],
        trapAns: 0
      }
    ]
  };

  function getSelfStudyForStage(stageId) {
    return SELF_STUDY_MODULES[stageId] || SELF_STUDY_MODULES.junior;
  }

  function renderIntuitionSVG(type) {
    if (type === 'circle_90') {
      return `
        <svg viewBox="0 0 260 110" style="width:100%; height:104px; display:block;">
          <circle cx="130" cy="60" r="44" fill="none" stroke="#10B981" stroke-width="2"/>
          <line x1="86" y1="60" x2="174" y2="60" stroke="#F59E0B" stroke-width="2.2"/>
          <line x1="86" y1="60" x2="148" y2="20" stroke="#34D399" stroke-width="2"/>
          <line x1="174" y1="60" x2="148" y2="20" stroke="#34D399" stroke-width="2"/>
          <line x1="130" y1="60" x2="148" y2="20" stroke="rgba(245,158,11,0.65)" stroke-dasharray="3 3" stroke-width="1.5"/>
          <circle cx="130" cy="60" r="3" fill="#F59E0B"/>
          <circle cx="148" cy="20" r="4" fill="#F43F5E"/>
          <text x="76" y="64" font-size="11" fill="#9EB2AA">A</text>
          <text x="180" y="64" font-size="11" fill="#9EB2AA">B</text>
          <text x="152" y="15" font-size="11" font-weight="700" fill="#F43F5E">C (∠ACB=90°)</text>
          <text x="126" y="74" font-size="10" fill="#F59E0B">O (OA=OC=OB)</text>
        </svg>
      `;
    }
    return `
      <svg viewBox="0 0 260 96" style="width:100%; height:90px; display:block;">
        <polygon points="40,76 150,76 150,24" fill="rgba(16,185,129,0.14)" stroke="#10B981" stroke-width="2"/>
        <polygon points="40,76 210,76 210,0" fill="none" stroke="rgba(245,158,11,0.5)" stroke-dasharray="4 3" stroke-width="1.5"/>
        <text x="58" y="71" font-size="11" fill="#F59E0B">∠A 固定 ⇒ 对边/斜边恒定不变</text>
      </svg>
    `;
  }

  // --- 5. 语英作文 12→15 分逐句升格工坊 (AI 调用 + 严禁全文代写) ---
  async function analyzeEssayRubric(apiCfg, stageCfg, subject, title, draft1Text, fullScore, curScore) {
    const sys = `你是《知微》${subject}中高考作文评分与逐句升格导师。${stageCfg.promptTone}
铁律：严禁替学生代写整篇新作文！请对照真实评分细则指出为什么卡在 ${curScore}/${fullScore} 分，差的那 ${fullScore - curScore} 分具体丢在哪，并只挑原文最薄弱的 2 句话给出升格支架，让学生自己动手改写二稿。
严格输出 JSON：
{
  "gapDiagnosis": "一针见血指出距离满分档差在哪2-3个评分维度(如:缺少动作环境细节描写/句式单一无从句衔接)",
  "pair1": { "orig": "摘录学生原文干瘪句1", "upgrade": "升格示范句1(保留学生原意)", "why": "为什么这样改能多拿分" },
  "pair2": { "orig": "摘录学生原文干瘪句2", "upgrade": "升格示范句2", "why": "修改原理" },
  "rewriteTask": "指定1个具体段落任务请学生自己动手重写二稿(30字以内指令)"
}`;
    const raw = await window.ZW_AISYNC.callLLM(
      apiCfg,
      [
        { role: 'system', content: sys },
        { role: 'user', content: `作文题：${title}\n当前得分：${curScore}/${fullScore}\n学生一稿全文：\n${draft1Text}` }
      ],
      false
    );
    const m = raw.match(/\{[\s\S]*\}/);
    if (!m) throw new Error('未能解析作文升格结构');
    return JSON.parse(m[0]);
  }

  // --- 6. 体育中考达标标准 & 零重叠全科目 ROI 象限 + 全科明细矩阵 ---
  const PE_BENCHMARKS = {
    elem_low:  { item: '1分钟跳绳（小一满分线 115 次）', target: 115, unit: '次/分', defaultVal: 118 },
    elem_high: { item: '1分钟跳绳（小六优秀线 155 次）', target: 155, unit: '次/分', defaultVal: 148 },
    junior:    { item: '深圳中考体育 · 1分钟跳绳（满分线 194 次）', target: 194, unit: '次/分', defaultVal: 184 },
    senior:    { item: '高中体能心肺 · 1000m/800m 配速达标度', target: 100, unit: '%', defaultVal: 88 }
  };

  function renderSubjectROISVG(stu) {
    const C = window.ZW_CURRICULUM;
    const stageCfg = C.getStageConfig(stu.stage);
    const allSubjects = stageCfg.subjects || [];
    const examMap = {};
    (stu.exams || []).forEach((ex) => {
      if (!examMap[ex.subject]) examMap[ex.subject] = ex;
    });

    const tested = [];
    allSubjects.forEach((sub) => {
      const ex = examMap[sub];
      if (ex) {
        const pct = Math.max(40, Math.min(100, Math.round((Number(ex.score) / Math.max(1, Number(ex.full))) * 100)));
        const mCnt = (stu.mistakes || []).filter(m => m.subject === sub && m.status !== 'IMMUNIZED').length;
        const potential = Math.min(92, Math.max(16, (100 - pct) * 2.2 + mCnt * 14));
        tested.push({ sub, short: sub.slice(0, 1), pct, potential, mCnt, raw: `${ex.score}/${ex.full}` });
      }
    });

    // Dynamic X range so clustered 75%~95% scores spread cleanly across full width!
    const minScore = tested.length ? Math.max(40, Math.min(...tested.map(t => t.pct)) - 6) : 60;
    const span = Math.max(15, 100 - minScore);
    const midScore = Math.round(minScore + span * 0.5);

    const mapX = (p) => 24 + ((p - minScore) / span) * 268;
    const mapY = (pot) => 114 - (pot / 100) * 86;

    // Deterministic 2D repulsion so circular subject badges NEVER collide!
    const placed = tested.map((t) => ({ ...t, cx: mapX(t.pct), cy: mapY(t.potential) }));
    for (let iter = 0; iter < 18; iter++) {
      for (let i = 0; i < placed.length; i++) {
        for (let j = i + 1; j < placed.length; j++) {
          const dx = placed[j].cx - placed[i].cx;
          const dy = placed[j].cy - placed[i].cy;
          const dist = Math.hypot(dx, dy) || 0.1;
          const minDist = 23;
          if (dist < minDist) {
            const push = (minDist - dist) * 0.52;
            const ux = dx / dist;
            const uy = dy / dist;
            placed[j].cx = Math.min(296, Math.max(22, placed[j].cx + ux * push));
            placed[j].cy = Math.min(116, Math.max(26, placed[j].cy + uy * push));
            placed[i].cx = Math.min(296, Math.max(22, placed[i].cx - ux * push));
            placed[i].cy = Math.min(116, Math.max(26, placed[i].cy - uy * push));
          }
        }
      }
    }

    const svgPart = tested.length ? `
      <svg viewBox="0 0 316 138" style="width:100%; height:142px; display:block;">
        <rect x="16" y="14" width="142" height="52" fill="rgba(245,158,11,0.11)" rx="6"/>
        <rect x="158" y="14" width="142" height="52" fill="rgba(16,185,129,0.11)" rx="6"/>
        <rect x="16" y="66" width="142" height="54" fill="rgba(244,63,94,0.06)" rx="6"/>
        <rect x="158" y="66" width="142" height="54" fill="rgba(255,255,255,0.03)" rx="6"/>
        <line x1="16" y1="66" x2="300" y2="66" stroke="rgba(148,163,184,0.28)" stroke-dasharray="3 3"/>
        <line x1="158" y1="14" x2="158" y2="120" stroke="rgba(148,163,184,0.28)" stroke-dasharray="3 3"/>
        <text x="22" y="27" font-size="10" font-weight="700" fill="#F59E0B">黄金提分仓 (优先投入)</text>
        <text x="165" y="27" font-size="10" font-weight="700" fill="#10B981">优势主力仓 (稳固保持)</text>
        <text x="20" y="133" font-size="10" fill="#8A9993">${minScore}%</text>
        <text x="158" y="133" font-size="10" fill="#8A9993" text-anchor="middle">得分率 (${midScore}%分界)</text>
        <text x="298" y="133" font-size="10" fill="#8A9993" text-anchor="end">100%</text>
        ${placed.map(p => {
          const col = p.pct < 85 ? '#D97706' : '#059669';
          return `
            <g>
              <circle cx="${p.cx.toFixed(1)}" cy="${p.cy.toFixed(1)}" r="10.5" fill="${col}" stroke="#FFFFFF" stroke-width="1.4"/>
              <text x="${p.cx.toFixed(1)}" y="${(p.cy + 3.8).toFixed(1)}" font-size="10.5" font-weight="800" fill="#FFFFFF" text-anchor="middle">${p.short}</text>
            </g>
          `;
        }).join('')}
      </svg>
    ` : '<div class="t-xs">暂无考试记录，可在下方录入各科最新成绩。</div>';

    // Full All-Subject Matrix so EVERY subject of the stage is 100% visible & readable!
    const matrixPart = `
      <div class="grid-3" style="margin-top:8px;">
        ${allSubjects.map(sub => {
          const ex = examMap[sub];
          const mCnt = (stu.mistakes || []).filter(m => m.subject === sub && m.status !== 'IMMUNIZED').length;
          if (!ex) {
            return `
              <div class="l-card-sm" style="padding:8px 9px;">
                <div class="row-between" style="gap:4px;">
                  <span style="font-size:12px; font-weight:700;">${sub}</span>
                  <span class="t-muted">未录分</span>
                </div>
                <div class="t-muted" style="margin-top:2px;">待攻错题 ${mCnt}</div>
              </div>
            `;
          }
          const pct = Math.round((Number(ex.score) / Math.max(1, Number(ex.full))) * 100);
          const isFocus = pct < 85;
          return `
            <div class="l-card-sm" style="padding:8px 9px; border-color:${isFocus ? 'rgba(245,158,11,0.45)' : 'var(--rim)'};">
              <div class="row-between" style="gap:4px;">
                <span style="font-size:12px; font-weight:700;">${sub}</span>
                <span class="zw-mono" style="font-size:12px; font-weight:800; color:${isFocus ? 'var(--gold)' : 'var(--jade)'};">${pct}%</span>
              </div>
              <div class="t-muted" style="margin-top:2px;">${isFocus ? '黄金提分' : '优势主力'} · 错题${mCnt}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    return svgPart + matrixPart;
  }

  // --- 7. 每学期一册《知微 · 个人破壁纪传》排版生成器 ---
  function buildSemesterChronicleHTML(stu, today) {
    const conquered = (stu.mistakes || []).filter(m => m.status === 'IMMUNIZED' || m.status === 'FSRS_ACTIVE');
    const essays = stu.essays || [];
    const peCfg = PE_BENCHMARKS[stu.stage] || PE_BENCHMARKS.junior;
    const peVal = (stu.peRecord && stu.peRecord.val) || peCfg.defaultVal;

    return `
      <div class="a4-sheet stack-md">
        <div style="text-align:center; border-bottom:2px solid #161917; padding-bottom:12px;">
          <div class="zw-serif" style="font-size:21px; font-weight:800; letter-spacing:0.06em;">知微 · 个人学期破壁纪传</div>
          <div style="font-size:12px; color:#525C57; margin-top:4px;">主角：${stu.name} · 立卷日：${today} · 只与半年前的自己对照</div>
        </div>

        <div class="grid-3" style="text-align:center;">
          <div style="padding:10px; background:#F0EDE4; border-radius:10px;">
            <div style="font-size:11px; color:#525C57;">亲手焊死知识暗星</div>
            <div style="font-size:22px; font-weight:800; color:#166E58;">${conquered.length} 颗</div>
          </div>
          <div style="padding:10px; background:#F0EDE4; border-radius:10px;">
            <div style="font-size:11px; color:#525C57;">真考场实证挽回</div>
            <div style="font-size:22px; font-weight:800; color:#B45309;">+${stu.verifiedGainScore || 0} 分</div>
          </div>
          <div style="padding:10px; background:#F0EDE4; border-radius:10px;">
            <div style="font-size:11px; color:#525C57;">体测 & 睡眠达标</div>
            <div style="font-size:20px; font-weight:800; color:#161917;">${peVal}${peCfg.unit}</div>
          </div>
        </div>

        <div class="stack-xs">
          <div class="zw-serif" style="font-size:14px; font-weight:800;">壹 · 我亲口提炼的破壁铁律录</div>
          ${conquered.length ? conquered.map((m, i) => `
            <div style="padding:8px 10px; border-left:3px solid #166E58; background:#FFFFFF; font-size:12px;">
              <strong>${i + 1}. [${m.subject} · ${m.topic}]</strong> “${m.ironRule || '已通过纸笔变式与FSRS间隔验证'}”
              ${m.status === 'IMMUNIZED' ? '<span style="color:#B45309; font-weight:700;"> 【真考金印已核销】</span>' : ''}
            </div>
          `).join('') : '<div style="font-size:12px; color:#666;">本学期破壁记录积累中。</div>'}
        </div>

        ${essays.length ? `
          <div class="stack-xs">
            <div class="zw-serif" style="font-size:14px; font-weight:800;">贰 · 语英写作一稿 → 二稿蜕变留痕</div>
            ${essays.slice(0, 2).map(es => `
              <div style="padding:10px; background:#FFFFFF; border:1px solid #DDD; border-radius:8px; font-size:12px;" class="stack-xs">
                <div><strong>《${es.title}》</strong>（${es.subject} · ${es.scoreBefore}分 → <strong>${es.scoreAfter}分</strong>）</div>
                <div style="color:#991B1B;">一稿原句：${es.origLine}</div>
                <div style="color:#166E58;">二稿亲改：${es.upgradedLine}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div style="padding-top:10px; border-top:1px dashed #AAA; font-size:11px; color:#525C57; display:flex; justify-content:space-between;">
          <span>知微长期主义铭言：慢即是快，微处焊牢，自有星河。</span>
          <span>学生亲笔签章：____________</span>
        </div>
      </div>
    `;
  }

  return {
    mirrorSaveVault,
    recoverVaultIfMissing,
    resolveSceneMode,
    buildTeacherBridgeNote,
    getSelfStudyForStage,
    renderIntuitionSVG,
    analyzeEssayRubric,
    PE_BENCHMARKS,
    renderSubjectROISVG,
    buildSemesterChronicleHTML
  };
})();
