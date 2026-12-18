/* ==========================================================================
   知微 (ZhiWei) · 离线优先多学段 AI 错题诊断与身心成长伴侣
   - 多学生独立档案（小一启蒙 / 初一精进 / 高一冲刺）+ 学生/家长双视角
   - 身心负荷护栏（运动 + 睡眠自动减量提醒）
   - 拍题压缩 + AI 4类归因 + 1/2/4/7/14天间隔复测 + A4 巩固卷打印
   - 内置 4 大 AI 教学 Skill（严禁直接代写/抄答案）
   - 单 Key 双引擎国内直连预设（阿里云百炼 / 硅基流动 / 火山方舟豆包 / DeepSeek / Gemini）
   ========================================================================== */
(function () {
  'use strict';

  const DB_KEY = 'zhiwei_growth_db_v1';
  const INTERVALS = [1, 2, 4, 7, 14]; // Spaced repetition days
  const CAUSES = ['概念不清', '审题遗漏', '计算失误', '模型思路缺口'];

  const API_PRESETS = {
    bailian: {
      name: '阿里云百炼',
      baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      textModel: 'deepseek-v3',
      visionModel: 'qwen-vl-max'
    },
    siliconflow: {
      name: '硅基流动 SiliconFlow',
      baseUrl: 'https://api.siliconflow.cn/v1',
      textModel: 'deepseek-ai/DeepSeek-V3',
      visionModel: 'Qwen/Qwen2.5-VL-72B-Instruct'
    },
    ark: {
      name: '火山方舟 · 豆包',
      baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
      textModel: 'deepseek-v3-250324',
      visionModel: 'doubao-1-5-vision-pro-32k-250115'
    },
    deepseek: {
      name: 'DeepSeek 官方',
      baseUrl: 'https://api.deepseek.com/v1',
      textModel: 'deepseek-chat',
      visionModel: 'deepseek-chat'
    },
    gemini: {
      name: 'Gemini / 自定义 OpenAI',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
      textModel: 'gemini-2.5-flash',
      visionModel: 'gemini-2.5-flash'
    }
  };

  const SKILL_PROMPTS = {
    socratic:
      '你是【知微 · 苏格拉底讲题教练】。铁律：严禁在第一轮直接给出最终答案或完整解题步骤！先肯定孩子的思路，每次只提 1 个启发式引导问题或最小脚手架提示；等孩子想通后，请孩子用自己的话复述关键一步。',
    variant:
      '你是【知微 · 错因归因与变式教练】。请严格按以下结构输出：1) 考点与当前掌握度评估；2) 强制归入4类错因之一（概念不清/审题遗漏/计算失误/模型思路缺口）并说明依据；3) 给出2道同知识点难度递增的同类变式题（先不给答案，自行验算确保有解）。',
    feynman:
      '你是【知微 · 费曼学习法“小学弟”】。请扮演一个聪明但有点糊涂、爱问为什么的小学弟，让孩子把刚学的概念或定理讲给你听。专门针对孩子表述模糊、跳步、死背结论的地方每次追问 1 个核心“为什么”，直到他讲通。',
    writing:
      '你是【知微 · 作文与文科材料题教练】。严禁代写全文！语文/英语作文请用「原句 vs 修改建议 + 修改理由」对照批注，保留孩子原风格；历史/道法主观大题请对照设问、材料原话与教材观点，拆解「已得分点」与「漏得分点」，给出改写提示让孩子独立重写。'
  };

  const STAGE_INFO = {
    g1: { label: '小学一年级 · 启蒙模式', sleepTarget: 10, sportTarget: 60, promptHint: '当前学生为小学一年级，请用温暖鼓励、生活化比喻和短句互动，不提排名和考试压力。' },
    j1: { label: '初中一年级 · 精进模式', sleepTarget: 9,  sportTarget: 60, promptHint: '当前学生为初一，数学自学超前、英语较好，目标冲刺重点高中，请重逻辑深度与错因归因。' },
    s1: { label: '高中一年级 · 冲刺模式', sleepTarget: 8,  sportTarget: 45, promptHint: '当前学生为高一，请紧扣课标、综合迁移与规范得分点。' }
  };

  function todayStr(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function defaultDB() {
    return {
      activeStudentId: 'stu_j1',
      role: 'student', // 'student' | 'parent'
      api: {
        preset: 'bailian',
        baseUrl: API_PRESETS.bailian.baseUrl,
        apiKey: '',
        textModel: API_PRESETS.bailian.textModel,
        visionModel: API_PRESETS.bailian.visionModel
      },
      students: [
        {
          id: 'stu_j1',
          name: '学生B · 初一',
          stage: 'j1',
          goal: '夯实校内 + 深化数学思维与文科材料题 · 兼顾运动睡眠',
          wellness: { date: todayStr(), sport: 45, sleep: 9, mood: 'good' },
          tasks: [
            { id: 't1', title: '二次函数区间最值变式 2 题', subject: '数学', done: false },
            { id: 't2', title: '英语阅读精读 1 篇 + 记生词', subject: '英语', done: true },
            { id: 't3', title: '户外跑步 / 跳绳 40 分钟', subject: '阅读/运动', done: false }
          ],
          mistakes: [
            {
              id: 'm_demo_1',
              subject: '数学',
              cause: '审题遗漏',
              topic: '二次函数区间最值',
              level: 2,
              text: '已知 y = x² - 4x + 3，在区间 [3, 5] 上求最大值与最小值。（原解直接用了顶点 x=2 导致最小值算错）',
              analysis: '关键提醒：先看对称轴 x=2 是否落在给定区间 [3, 5] 内！本题对称轴在区间左侧，函数在 [3, 5] 上单调递增，最小值在 x=3 处取得。',
              photo: '',
              stageIdx: 0,
              nextReview: todayStr(0),
              createdAt: todayStr(-1)
            }
          ],
          exams: [
            { id: 'e1', title: '初一阶段自测', subject: '数学', score: 91, full: 100, note: '压轴分类讨论漏一种情况', date: todayStr(-7) },
            { id: 'e2', title: '英语作文专项', subject: '英语', score: 12, full: 15, note: '衔接词偏少，细节表达可更自然', date: todayStr(-4) }
          ]
        },
        {
          id: 'stu_g1',
          name: '学生A · 小一',
          stage: 'g1',
          goal: '保护好奇心与阅读兴趣 · 每天 10 小时睡眠与充足运动',
          wellness: { date: todayStr(), sport: 60, sleep: 10, mood: 'good' },
          tasks: [
            { id: 't_g1', title: '亲子朗读绘本故事 15 分钟', subject: '语文', done: false },
            { id: 't_g2', title: '生活数感小游戏（凑十法）', subject: '数学', done: false }
          ],
          mistakes: [],
          exams: []
        },
        {
          id: 'stu_s1',
          name: '学生C · 高一',
          stage: 's1',
          goal: '建立高中知识体系 · 精准定位薄弱科与选科方向',
          wellness: { date: todayStr(), sport: 40, sleep: 8, mood: 'normal' },
          tasks: [
            { id: 't_s1', title: '整理本周物理受力分析错题', subject: '物理', done: false }
          ],
          mistakes: [],
          exams: []
        }
      ]
    };
  }

  let db = loadDB();
  let currentSkill = 'socratic';
  let chatHistory = [];
  let pendingMistakePhoto = '';
  let pendingChatPhoto = '';

  function loadDB() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (!raw) return defaultDB();
      const parsed = JSON.parse(raw);
      if (!parsed.students || !parsed.students.length) return defaultDB();
      return parsed;
    } catch (_) {
      return defaultDB();
    }
  }

  function saveDB() {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch (e) {
      toast('本地存储空间接近上限，请先导出备份并清理旧大图');
    }
  }

  function getStu() {
    return db.students.find((s) => s.id === db.activeStudentId) || db.students[0];
  }

  const $ = (id) => document.getElementById(id);
  let toastTimer = 0;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
  }

  // Image compression helper (keeps offline storage lean & fast for Vision API)
  function compressImage(file, maxEdge = 1280, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let w = img.width, h = img.height;
          if (Math.max(w, h) > maxEdge) {
            const scale = maxEdge / Math.max(w, h);
            w = Math.round(w * scale);
            h = Math.round(h * scale);
          }
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(cv.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // OpenAI-compatible AI call (supports Vision + Text dual models)
  async function callAI(messages, useVision = false) {
    const { baseUrl, apiKey, textModel, visionModel } = db.api;
    if (!apiKey || !baseUrl) {
      throw new Error('请先到「设置」页填入你的 AI API Key（推荐阿里云百炼或硅基流动，国内免翻墙直连）');
    }
    const model = useVision ? (visionModel || textModel) : (textModel || visionModel);
    const endpoint = baseUrl.replace(/\/+$/, '') + '/chat/completions';
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + apiKey.trim()
      },
      body: JSON.stringify({ model, messages, temperature: 0.4 })
    });
    if (!resp.ok) {
      const errTxt = await resp.text().catch(() => '');
      throw new Error(`API 返回 ${resp.status}：${errTxt.slice(0, 140)}`);
    }
    const json = await resp.json();
    return (json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content) || '';
  }

  // --- Render Header & Global Mode ---
  function renderHeader() {
    const stu = getStu();
    const info = STAGE_INFO[stu.stage] || STAGE_INFO.j1;
    document.body.classList.toggle('stage-g1', stu.stage === 'g1');
    $('brandSub').textContent = `${info.label} · ${db.role === 'parent' ? '家长支持视角' : '学生自主视角'}`;

    const sel = $('studentSelect');
    sel.innerHTML = db.students.map((s) =>
      `<option value="${s.id}" ${s.id === stu.id ? 'selected' : ''}>${s.name}</option>`
    ).join('');

    const rBtn = $('roleToggle');
    rBtn.textContent = db.role === 'parent' ? '家长端' : '学生端';
    rBtn.classList.toggle('parent', db.role === 'parent');
  }

  // --- Render TAB 1: Today & Wellness Guard ---
  function renderToday() {
    const stu = getStu();
    const info = STAGE_INFO[stu.stage] || STAGE_INFO.j1;
    const w = stu.wellness || { sport: 0, sleep: info.sleepTarget, mood: 'normal' };

    $('sleepTargetBadge').textContent = `建议睡眠 ${info.sleepTarget}h`;
    $('inSport').value = w.sport ?? '';
    $('inSleep').value = w.sleep ?? '';
    $('inMood').value = w.mood || 'normal';

    const lowSleep = Number(w.sleep || 0) > 0 && Number(w.sleep) < info.sleepTarget - 0.5;
    const isTired = w.mood === 'tired';
    const banner = $('wellnessBanner');
    if (lowSleep || isTired) {
      banner.className = 'guard-banner guard-warn';
      banner.innerHTML = `<span>🛡️</span><div><b>身心负荷护栏已触发：</b>检测到${lowSleep ? `昨晚睡眠（${w.sleep}h）低于本学段建议（${info.sleepTarget}h）` : '今日状态偏累'}。<b>建议今晚只完成校内必做与 1 道核心错题，不额外加量，优先恢复体能与睡眠！</b></div>`;
    } else {
      banner.className = 'guard-banner guard-ok';
      banner.innerHTML = `<span>🌱</span><div><b>${stu.name}</b> · ${db.role === 'parent' ? '家长提示：多肯定有效方法，不盲目加量。' : stu.goal}</div>`;
    }

    // Due spaced-repetition mistakes
    const today = todayStr();
    const due = (stu.mistakes || []).filter((m) => (m.level || 1) < 4 && (!m.nextReview || m.nextReview <= today));
    $('dueCountBadge').textContent = `${due.length} 题待复测`;
    $('dueReviewList').innerHTML = due.length
      ? due.slice(0, 5).map((m) => `
          <div class="list-item">
            <div class="tag-row">
              <span class="badge badge-primary">${m.subject}</span>
              <span class="badge badge-accent">${m.cause}</span>
              <span class="badge badge-indigo">${m.topic || '未分类考点'} · L${m.level}</span>
            </div>
            <div style="font-size:13px;margin:4px 0">${escapeHtml(m.text).slice(0, 90)}${m.text.length > 90 ? '...' : ''}</div>
            <div class="btn-row">
              <button type="button" class="btn btn-primary btn-sm" onclick="window.__zwReview('${m.id}', true)">✓ 独立重做通过</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="window.__zwReview('${m.id}', false)">✗ 仍有卡壳</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="window.__zwAskCoach('${m.id}')">🧭 问AI教练</button>
            </div>
          </div>
        `).join('')
      : `<div style="font-size:12.5px;color:var(--ink-soft)">今日没有积压的复测错题，继续保持节奏！</div>`;

    // Tasks
    const tasks = stu.tasks || [];
    const doneCnt = tasks.filter((t) => t.done).length;
    $('taskDoneBadge').textContent = `${doneCnt} / ${tasks.length}`;
    $('taskList').innerHTML = tasks.length
      ? tasks.map((t) => `
          <div class="list-item task-row">
            <input type="checkbox" class="task-check" ${t.done ? 'checked' : ''} onchange="window.__zwToggleTask('${t.id}')" />
            <div style="flex:1">
              <div class="${t.done ? 'task-done' : ''}" style="font-weight:600">${escapeHtml(t.title)}</div>
              <span class="badge badge-indigo" style="margin-top:3px">${t.subject}</span>
            </div>
            <button type="button" class="btn btn-outline btn-sm" onclick="window.__zwDelTask('${t.id}')">删</button>
          </div>
        `).join('')
      : `<div style="font-size:12.5px;color:var(--ink-soft)">还没有今日任务，保持轻盈起步，添加 2–3 项核心小目标即可。</div>`;
  }

  // --- Render TAB 2: Mistakes ---
  function renderMistakes() {
    const stu = getStu();
    const fSub = $('filterSub').value;
    const fCause = $('filterCause').value;
    const list = (stu.mistakes || []).filter((m) =>
      (fSub === 'ALL' || m.subject === fSub) && (fCause === 'ALL' || m.cause === fCause)
    );
    $('mistakeList').innerHTML = list.length
      ? list.map((m) => `
          <div class="list-item">
            <div class="tag-row">
              <span class="badge badge-primary">${m.subject}</span>
              <span class="badge badge-accent">${m.cause}</span>
              <span class="badge badge-indigo">${escapeHtml(m.topic || '通用考点')}</span>
              <span class="badge badge-gold">L${m.level} · 下次复测 ${m.nextReview || '随时'}</span>
            </div>
            ${m.photo ? `<img class="mistake-img" src="${m.photo}" alt="错题图" />` : ''}
            <div style="font-size:13.5px;font-weight:600;margin:4px 0;white-space:pre-wrap">${escapeHtml(m.text)}</div>
            ${m.analysis ? `<div style="font-size:12.5px;color:var(--ink-soft);background:#F6F2E9;padding:8px;border-radius:8px;margin-top:6px;white-space:pre-wrap">${escapeHtml(m.analysis)}</div>` : ''}
            <div class="btn-row">
              <button type="button" class="btn btn-primary btn-sm" onclick="window.__zwReview('${m.id}', true)">✓ 复测通过</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="window.__zwAskCoach('${m.id}')">🧭 苏格拉底追问</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="window.__zwDelMistake('${m.id}')">删除</button>
            </div>
          </div>
        `).join('')
      : `<div style="font-size:12.5px;color:var(--ink-soft)">当前筛选条件下暂无错题。</div>`;
  }

  // --- Render TAB 3: AI Coach ---
  function renderChat() {
    const box = $('chatBox');
    if (!chatHistory.length) {
      const stu = getStu();
      box.innerHTML = `<div class="msg msg-ai">你好，${escapeHtml(stu.name)}！我是你的知微私人教练。\n\n请选择上方 4 种辅导模式之一，发来题目照片、卡壳步骤或作文段落——我会一步步启发你，绝不让你靠抄答案应付。</div>`;
      return;
    }
    box.innerHTML = chatHistory.map((m) => `
      <div class="msg ${m.role === 'user' ? 'msg-user' : 'msg-ai'}">
        ${m.photo ? `<img src="${m.photo}" alt="附图" />` : ''}
        ${escapeHtml(m.text)}
      </div>
    `).join('');
    box.scrollTop = box.scrollHeight;
  }

  // --- Render TAB 4: Stats & Weak-Spot Radar ---
  function renderStats() {
    const stu = getStu();
    const ms = stu.mistakes || [];
    const mastered = ms.filter((m) => (m.level || 1) >= 4).length;
    $('statTotalM').textContent = ms.length;
    $('statMastered').textContent = mastered;

    const exams = stu.exams || [];
    if (exams.length) {
      const latest = exams[0];
      const rate = Math.round((Number(latest.score) / Math.max(1, Number(latest.full))) * 100);
      $('statAvgRate').textContent = rate + '%';
    } else {
      $('statAvgRate').textContent = '待评估';
    }

    // 4-cause bar chart
    const maxC = Math.max(1, ...CAUSES.map((c) => ms.filter((m) => m.cause === c).length));
    $('causeBars').innerHTML = CAUSES.map((c) => {
      const cnt = ms.filter((m) => m.cause === c).length;
      const pct = Math.round((cnt / maxC) * 100);
      return `
        <div class="bar-row">
          <div class="bar-label"><span>${c}</span><b>${cnt} 题</b></div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${cnt ? 'var(--accent)' : '#D5CCB8'}"></div></div>
        </div>
      `;
    }).join('');

    // Topic L1-L5 Mastery Map
    const topicMap = new Map();
    ms.forEach((m) => {
      const key = `${m.subject} · ${m.topic || '未分类考点'}`;
      const prev = topicMap.get(key) || { count: 0, minLevel: 5 };
      prev.count++;
      prev.minLevel = Math.min(prev.minLevel, m.level || 1);
      topicMap.set(key, prev);
    });
    const topics = Array.from(topicMap.entries()).sort((a, b) => a[1].minLevel - b[1].minLevel || b[1].count - a[1].count);
    $('topicMap').innerHTML = topics.length
      ? topics.map(([k, v]) => `
          <div class="bar-row">
            <div class="bar-label"><span>${escapeHtml(k)}（${v.count}题证据）</span><b>L${v.minLevel} / L5</b></div>
            <div class="bar-track"><div class="bar-fill" style="width:${v.minLevel * 20}%;background:${v.minLevel <= 2 ? 'var(--accent)' : 'var(--primary)'}"></div></div>
          </div>
        `).join('')
      : `<div style="font-size:12.5px;color:var(--ink-soft)">暂无足够错题证据，当前标为「待评估」，不预先贴标签。</div>`;

    // Exams
    $('examList').innerHTML = exams.length
      ? exams.map((e) => {
          const pct = Math.round((Number(e.score) / Math.max(1, Number(e.full))) * 100);
          return `
            <div class="list-item">
              <div class="card-title-row" style="margin-bottom:4px">
                <b>${escapeHtml(e.title)} · ${e.subject}</b>
                <span class="badge badge-primary">${e.score} / ${e.full}（${pct}%）</span>
              </div>
              <div style="font-size:12px;color:var(--ink-soft)">${e.date} · ${escapeHtml(e.note || '无备注')}</div>
            </div>
          `;
        }).join('')
      : `<div style="font-size:12.5px;color:var(--ink-soft)">尚未录入考试成绩。</div>`;
  }

  // --- Render TAB 5: Settings ---
  function renderSettings() {
    document.querySelectorAll('#presetGrid .preset-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.preset === db.api.preset);
    });
    $('cfgBaseUrl').value = db.api.baseUrl || '';
    $('cfgApiKey').value = db.api.apiKey || '';
    $('cfgTextModel').value = db.api.textModel || '';
    $('cfgVisionModel').value = db.api.visionModel || '';
  }

  function renderAll() {
    renderHeader();
    renderToday();
    renderMistakes();
    renderChat();
    renderStats();
    renderSettings();
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // --- Global Action Handlers ---
  window.__zwToggleTask = (id) => {
    const stu = getStu();
    const t = stu.tasks.find((x) => x.id === id);
    if (t) { t.done = !t.done; saveDB(); renderToday(); }
  };
  window.__zwDelTask = (id) => {
    const stu = getStu();
    stu.tasks = stu.tasks.filter((x) => x.id !== id);
    saveDB(); renderToday();
  };
  window.__zwReview = (id, passed) => {
    const stu = getStu();
    const m = stu.mistakes.find((x) => x.id === id);
    if (!m) return;
    if (passed) {
      m.stageIdx = Math.min(INTERVALS.length - 1, (m.stageIdx || 0) + 1);
      m.level = Math.min(5, (m.level || 1) + 1);
      const days = INTERVALS[m.stageIdx];
      m.nextReview = todayStr(days);
      toast(`已通过！掌握度升至 L${m.level}，${days} 天后间隔复测`);
    } else {
      m.stageIdx = 0;
      m.level = Math.max(1, (m.level || 2) - 1);
      m.nextReview = todayStr(1);
      toast('没关系，已重置为明天复测，建议用 AI 教练再拆解一次');
    }
    saveDB(); renderAll();
  };
  window.__zwDelMistake = (id) => {
    const stu = getStu();
    stu.mistakes = stu.mistakes.filter((x) => x.id !== id);
    saveDB(); renderAll(); toast('已移除该错题');
  };
  window.__zwAskCoach = (id) => {
    const stu = getStu();
    const m = stu.mistakes.find((x) => x.id === id);
    if (!m) return;
    switchTab('coach');
    $('chatInput').value = `这道【${m.subject} · ${m.topic}】错题我卡壳了（归因：${m.cause}）：\n${m.text}\n请不要直接告诉我答案，用苏格拉底方式一步步引导我！`;
    if (m.photo) pendingChatPhoto = m.photo;
    toast('已将错题载入 AI 教练输入框，点击发送即可开始引导');
  };

  function switchTab(tabName) {
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabName}`));
    document.querySelectorAll('.nav-item').forEach((n) => n.classList.toggle('active', n.dataset.tab === tabName));
  }

  // --- Wire Events ---
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.onclick = () => switchTab(btn.dataset.tab);
  });

  $('studentSelect').onchange = (e) => {
    db.activeStudentId = e.target.value;
    chatHistory = [];
    saveDB();
    renderAll();
    toast('已切换至：' + getStu().name);
  };

  $('roleToggle').onclick = () => {
    db.role = db.role === 'student' ? 'parent' : 'student';
    saveDB();
    renderAll();
    toast(db.role === 'parent' ? '已切换至家长支持视角' : '已切换至学生自主视角');
  };

  $('btnSaveWellness').onclick = () => {
    const stu = getStu();
    stu.wellness = {
      date: todayStr(),
      sport: Number($('inSport').value || 0),
      sleep: Number($('inSleep').value || 0),
      mood: $('inMood').value
    };
    saveDB();
    renderToday();
    toast('今日身心节律已记录');
  };

  $('btnAddTask').onclick = () => {
    const title = $('newTaskTitle').value.trim();
    if (!title) return toast('请输入任务内容');
    getStu().tasks.unshift({ id: 't_' + Date.now(), title, subject: $('newTaskSubject').value, done: false });
    $('newTaskTitle').value = '';
    saveDB(); renderToday();
  };

  $('mPhotoInput').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    pendingMistakePhoto = await compressImage(f);
    $('mPhotoPreview').src = pendingMistakePhoto;
    $('mPhotoPreview').style.display = 'block';
    toast('图片已压缩就绪，可点「AI 视觉识题与归因」');
  };

  $('btnAiAnalyzeMistake').onclick = async () => {
    const rawTxt = $('mText').value.trim();
    if (!pendingMistakePhoto && !rawTxt) return toast('请先拍照上传错题图或输入题干文字');
    const btn = $('btnAiAnalyzeMistake');
    btn.disabled = true; btn.textContent = 'AI 识别归因中...';
    try {
      const stu = getStu();
      const sys = `你是【知微】错题视觉归因助手。${(STAGE_INFO[stu.stage] || STAGE_INFO.j1).promptHint}
请严格只输出 JSON（不要 markdown 代码块），字段如下：
{"subject":"数学/语文/英语/历史/道法/物理/化学","topic":"简短考点名","cause":"概念不清/审题遗漏/计算失误/模型思路缺口","text":"识别出的完整题干","analysis":"关键解题思路提示（启发为主）+ 1道同考点变式巩固题（先不写变式答案）"}`;
      const userContent = pendingMistakePhoto
        ? [
            { type: 'text', text: rawTxt ? `补充说明：${rawTxt}\n请识别图片中的错题并输出JSON。` : '请识别图片中的错题并按要求输出JSON。' },
            { type: 'image_url', image_url: { url: pendingMistakePhoto } }
          ]
        : `题目内容：${rawTxt}\n请按要求输出JSON。`;
      const reply = await callAI([{ role: 'system', content: sys }, { role: 'user', content: userContent }], !!pendingMistakePhoto);
      const match = reply.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        if (parsed.subject) $('mSubject').value = parsed.subject;
        if (parsed.cause && CAUSES.includes(parsed.cause)) $('mCause').value = parsed.cause;
        if (parsed.topic) $('mTopic').value = parsed.topic;
        if (parsed.text) $('mText').value = parsed.text;
        if (parsed.analysis) $('mAnalysis').value = parsed.analysis;
        toast('AI 识题与 4 类归因完成，请核对后保存');
      } else {
        $('mAnalysis').value = reply;
        toast('AI 已返回解析，请核对后保存');
      }
    } catch (err) {
      toast(err.message);
    } finally {
      btn.disabled = false; btn.textContent = '✨ AI 视觉识题与归因';
    }
  };

  $('btnSaveMistake').onclick = () => {
    const text = $('mText').value.trim();
    if (!text && !pendingMistakePhoto) return toast('请至少填写题干或上传一张错题图');
    getStu().mistakes.unshift({
      id: 'm_' + Date.now(),
      subject: $('mSubject').value,
      cause: $('mCause').value,
      topic: $('mTopic').value.trim() || '综合薄弱点',
      level: Number($('mLevel').value || 2),
      text: text || '（见错题原图）',
      analysis: $('mAnalysis').value.trim(),
      photo: pendingMistakePhoto,
      stageIdx: 0,
      nextReview: todayStr(1),
      createdAt: todayStr()
    });
    $('mText').value = ''; $('mTopic').value = ''; $('mAnalysis').value = '';
    $('mPhotoInput').value = ''; $('mPhotoPreview').style.display = 'none';
    pendingMistakePhoto = '';
    saveDB(); renderAll();
    toast('已收入错题本，明天自动提醒首次复测');
  };

  $('filterSub').onchange = renderMistakes;
  $('filterCause').onchange = renderMistakes;

  $('btnPrintSheet').onclick = () => {
    const stu = getStu();
    const fSub = $('filterSub').value;
    const fCause = $('filterCause').value;
    const hideAns = $('chkHideAns').checked;
    const list = (stu.mistakes || []).filter((m) =>
      (fSub === 'ALL' || m.subject === fSub) && (fCause === 'ALL' || m.cause === fCause)
    );
    if (!list.length) return toast('当前筛选没有可导出的错题');
    $('printSheet').innerHTML = `
      <h2 style="text-align:center;margin-bottom:4mm">《知微》薄弱点专项巩固卷 · ${escapeHtml(stu.name)}</h2>
      <p style="text-align:center;font-size:12px;margin-bottom:6mm">生成日期：${todayStr()} ｜ 共 ${list.length} 题 ｜ 独立重做后请对照复测</p>
      ${list.map((m, i) => `
        <div class="print-q">
          <div><b>第 ${i + 1} 题</b> [${m.subject} · ${escapeHtml(m.topic)} · 归因：${m.cause}]</div>
          ${m.photo ? `<img src="${m.photo}" />` : ''}
          <div style="margin-top:4px;white-space:pre-wrap">${escapeHtml(m.text)}</div>
          ${!hideAns && m.analysis ? `<div style="margin-top:6px;padding:6px;background:#f5f5f5;font-size:12px;white-space:pre-wrap"><b>精讲与变式：</b>${escapeHtml(m.analysis)}</div>` : '<div style="height:26mm"></div>'}
        </div>
      `).join('')}
    `;
    window.print();
  };

  // Coach Skill Switch
  $('skillChips').addEventListener('click', (e) => {
    const btn = e.target.closest('.skill-chip');
    if (!btn) return;
    currentSkill = btn.dataset.skill;
    document.querySelectorAll('#skillChips .skill-chip').forEach((b) => b.classList.toggle('active', b === btn));
    toast('已切换教练模式：' + btn.querySelector('b').textContent);
  });

  $('chatPhotoInput').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    pendingChatPhoto = await compressImage(f);
    toast('照片已附加，发送即可让 AI 视觉辅导');
  };

  $('btnSendChat').onclick = async () => {
    const text = $('chatInput').value.trim();
    if (!text && !pendingChatPhoto) return toast('请输入问题或附上照片');
    const stu = getStu();
    const userMsg = { role: 'user', text: text || '请看这张照片，按当前教学模式辅导我。', photo: pendingChatPhoto };
    chatHistory.push(userMsg);
    $('chatInput').value = ''; $('chatPhotoInput').value = '';
    const hasImg = !!pendingChatPhoto;
    pendingChatPhoto = '';
    renderChat();

    const btn = $('btnSendChat');
    btn.disabled = true; btn.textContent = '知微思考中...';
    try {
      const sys = `${SKILL_PROMPTS[currentSkill]}\n${(STAGE_INFO[stu.stage] || STAGE_INFO.j1).promptHint}`;
      const apiMsgs = [{ role: 'system', content: sys }];
      chatHistory.slice(-8).forEach((m) => {
        if (m.role === 'user' && m.photo) {
          apiMsgs.push({
            role: 'user',
            content: [{ type: 'text', text: m.text }, { type: 'image_url', image_url: { url: m.photo } }]
          });
        } else {
          apiMsgs.push({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text });
        }
      });
      const reply = await callAI(apiMsgs, hasImg);
      chatHistory.push({ role: 'ai', text: reply });
      renderChat();
    } catch (err) {
      chatHistory.push({ role: 'ai', text: '⚠️ ' + err.message });
      renderChat();
    } finally {
      btn.disabled = false; btn.textContent = '发送给知微教练';
    }
  };

  $('btnClearChat').onclick = () => { chatHistory = []; renderChat(); toast('已开启新辅导对话'); };

  $('btnAddExam').onclick = () => {
    const title = $('exTitle').value.trim();
    const score = Number($('exScore').value);
    const full = Number($('exFull').value || 100);
    if (!title || isNaN(score)) return toast('请填写考试名称与实得分');
    getStu().exams.unshift({
      id: 'ex_' + Date.now(), title, subject: $('exSubject').value,
      score, full, note: $('exNote').value.trim(), date: todayStr()
    });
    $('exTitle').value = ''; $('exScore').value = ''; $('exNote').value = '';
    saveDB(); renderStats(); toast('已归档本次考试成绩');
  };

  // Settings Presets
  $('presetGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('.preset-btn');
    if (!btn) return;
    const p = API_PRESETS[btn.dataset.preset];
    if (!p) return;
    db.api.preset = btn.dataset.preset;
    $('cfgBaseUrl').value = p.baseUrl;
    $('cfgTextModel').value = p.textModel;
    $('cfgVisionModel').value = p.visionModel;
    renderSettings();
    toast(`已填入 ${p.name} 预设，粘贴你的 API Key 保存即可`);
  });

  $('btnSaveApi').onclick = () => {
    db.api.baseUrl = $('cfgBaseUrl').value.trim();
    db.api.apiKey = $('cfgApiKey').value.trim();
    db.api.textModel = $('cfgTextModel').value.trim();
    db.api.visionModel = $('cfgVisionModel').value.trim();
    saveDB();
    toast('AI 接口配置已安全保存到本机');
  };

  $('btnTestApi').onclick = async () => {
    $('btnSaveApi').click();
    const st = $('apiTestStatus');
    st.textContent = '正在测试连通性...';
    try {
      const r = await callAI([{ role: 'user', content: '请只回复两个字：连通' }], false);
      st.style.color = 'var(--ok)';
      st.textContent = `✓ 连接成功！模型返回：${r.slice(0, 40)}`;
    } catch (err) {
      st.style.color = 'var(--danger)';
      st.textContent = `✗ 测试失败：${err.message}`;
    }
  };

  $('btnAddStudent').onclick = () => {
    const name = $('newStuName').value.trim();
    if (!name) return toast('请输入学生昵称');
    const id = 'stu_' + Date.now();
    db.students.push({
      id, name, stage: $('newStuStage').value,
      goal: $('newStuGoal').value.trim() || '稳步查漏补缺，保护兴趣与健康',
      wellness: { date: todayStr(), sport: 45, sleep: STAGE_INFO[$('newStuStage').value].sleepTarget, mood: 'good' },
      tasks: [], mistakes: [], exams: []
    });
    db.activeStudentId = id;
    $('newStuName').value = ''; $('newStuGoal').value = '';
    saveDB(); renderAll(); toast(`已新建并切换到档案：${name}`);
  };

  $('btnExportBackup').onclick = async () => {
    const payload = JSON.stringify(db, null, 2);
    const fname = `知微成长备份_${todayStr()}.json`;
    try {
      const cap = window.Capacitor;
      if (cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins.Filesystem && cap.Plugins.Share) {
        const res = await cap.Plugins.Filesystem.writeFile({ path: fname, data: payload, directory: 'CACHE', encoding: 'utf8' });
        await cap.Plugins.Share.share({ title: '知微 · 全库成长备份', url: res.uri, dialogTitle: '保存或分享备份文件' });
        return toast('已调用系统分享导出备份');
      }
      const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = fname;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 20000);
      toast('已导出全库备份 JSON');
    } catch (err) {
      toast('导出失败：' + err.message);
    }
  };

  $('inImportBackup').onchange = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result);
        if (!imported.students || !Array.isArray(imported.students)) throw new Error('备份格式无效');
        db = imported;
        saveDB(); renderAll();
        toast('备份已成功导入恢复！');
      } catch (err) {
        toast('导入失败：' + err.message);
      }
    };
    reader.readAsText(f);
  };

  // Capacitor Native Back Button & StatusBar
  (function initNative() {
    const cap = window.Capacitor;
    if (!cap || !cap.Plugins) return;
    const { App, StatusBar } = cap.Plugins;
    if (StatusBar) {
      try { StatusBar.setBackgroundColor({ color: '#1B4332' }); StatusBar.setStyle({ style: 'DARK' }); } catch (_) {}
    }
    if (App) {
      let lastBack = 0;
      App.addListener('backButton', () => {
        const now = Date.now();
        if (now - lastBack < 2000) App.exitApp();
        else { lastBack = now; toast('再按一次返回键退出《知微》'); }
      });
    }
  })();

  renderAll();
})();
