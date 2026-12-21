/* ==========================================================================
   知微 V5.0 · 核心应用主控制器 (www/js/v4-app.js)
   完整有机闭环：
   1. 真实 12 年级建档（零强制假人）+ 学生端/家长端（4位密码锁）物理隔离
   2. 深度融合 CPdotgithub/cn-math-taxonomy 2264 节点课标知识图谱 + 9076 题自适应先修回溯筛查 (DiagEngine)
   3. 错题自动落图 → 上游先修/跨科 mathLinks 溯源 → 苏格拉底启发 & 3行问老师卡 → 5分钟限时纸笔变式 → 2/7/15/30天复查
   4. 四大真实历史阶段成长曲线（课标图谱点亮曲线 / 历次考试走势与三盘账环 / 全科雷达与ROI象限 / 睡眠与体测曲线）+ AI 全环节阶段复盘
   ========================================================================== */
(function () {
  'use strict';

  const C = window.ZW4_CURRICULUM;
  const K = window.ZW4_KMAP;
  const DB = window.ZW4_DB;
  const AI = window.ZW4_AI;
  const CH = window.ZW4_CHARTS;
  const DE = window.DiagEngine;

  let db = DB.loadDB();

  const ui = {
    studentTab: 's_today',      // s_today | s_mistakes | s_coach | s_notebook
    parentTab: 'p_radar',       // p_radar | p_exams | p_print | p_settings
    todayAiTip: '',
    mistakeViewMode: 'list',    // 'list' (错题攻坚库) | 'kg' (课标知识图谱与回溯筛查)
    mistakeSubFilter: 'ALL',
    mistakeStatusFilter: 'pending',
    kgSubject: '',
    kgScope: 'current',         // 'current' | 'upstream' | 'all'
    kgSearch: '',
    kgOpenChapters: {},
    openMistakeId: '',
    showVariantAns: false,
    variantScratchPhoto: '',
    varTimerSec: 300,
    varTimerRunning: false,
    coachMode: 'socratic',
    activeSessionId: '',
    coachPendingPhotos: [],
    coachSending: false,
    coachElapsedSec: 0,
    coachError: '',
    notebookSubTab: 'summary',  // summary | vocab | cloze | growth
    clozeRevealed: {},
    clozeRevealAll: false,
    dictating: false,
    examTrendSubject: 'ALL',
    printSubFilter: 'ALL',
    printSelectedIds: {},
    printIncludeVariant: true,
    printIncludeAnswer: true
  };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getActiveStudent() {
    if (!db.students || !db.students.length) return null;
    let stu = db.students.find(s => s.id === db.activeStudentId);
    if (!stu) {
      stu = db.students[0];
      db.activeStudentId = stu.id;
      DB.saveDB(db);
    }
    if (!Array.isArray(stu.clozeCards) || !stu.clozeCards.length) {
      stu.clozeCards = K.getInitialClozeCards(stu);
    }
    if (!stu.kgStatus) stu.kgStatus = {};
    if (!Array.isArray(stu.kgHistory)) stu.kgHistory = [];
    if (!Array.isArray(stu.stageReports)) stu.stageReports = [];
    return stu;
  }

  function persist() {
    DB.saveDB(db);
  }

  let toastTimer = null;
  let varCountdownInterval = null;
  let coachElapsedInterval = null;

  function stopCoachTimer() {
    if (coachElapsedInterval) {
      clearInterval(coachElapsedInterval);
      coachElapsedInterval = null;
    }
    ui.coachElapsedSec = 0;
  }

  function stopVariantTimer() {
    if (varCountdownInterval) {
      clearInterval(varCountdownInterval);
      varCountdownInterval = null;
    }
    ui.varTimerRunning = false;
  }

  function showToast(msg, duration = 2600) {
    const el = document.getElementById('toast-box');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), duration);
  }

  function openModal(html) {
    const mask = document.getElementById('modal-mask');
    const sheet = document.getElementById('modal-sheet');
    if (!mask || !sheet) return;
    sheet.innerHTML = html;
    mask.classList.add('open');
  }

  function closeModal() {
    const mask = document.getElementById('modal-mask');
    const sheet = document.getElementById('modal-sheet');
    if (mask) mask.classList.remove('open');
    if (sheet) sheet.innerHTML = '';
  }

  function confirmAction(title, desc, confirmLabel, onConfirm) {
    openModal(`
      <div class="modal-head">
        <h3 class="modal-title">${esc(title)}</h3>
        <button type="button" class="btn btn-sm" id="btn-modal-cancel">取消</button>
      </div>
      <p style="margin:0 0 16px;color:var(--text-2);font-size:14px;">${esc(desc)}</p>
      <div class="grid-2">
        <button type="button" class="btn" id="btn-confirm-no">再想想</button>
        <button type="button" class="btn btn-danger" id="btn-confirm-yes">${esc(confirmLabel || '确认删除')}</button>
      </div>
    `);
    document.getElementById('btn-modal-cancel').onclick = closeModal;
    document.getElementById('btn-confirm-no').onclick = closeModal;
    document.getElementById('btn-confirm-yes').onclick = () => {
      closeModal();
      onConfirm();
    };
  }

  function copyTextSafe(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('已复制到剪贴板')).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('已复制到剪贴板');
    } catch (_) {
      showToast('请长按文本框手动复制');
    }
    document.body.removeChild(ta);
  }

  async function exportOrShareFile(filename, content, mimeType) {
    try {
      const Cap = window.Capacitor;
      if (Cap && Cap.isNativePlatform && Cap.isNativePlatform() && Cap.Plugins.Filesystem && Cap.Plugins.Share) {
        const res = await Cap.Plugins.Filesystem.writeFile({
          path: filename,
          data: content,
          directory: 'CACHE',
          encoding: 'utf8'
        });
        await Cap.Plugins.Share.share({
          title: filename,
          text: '知微导出文件',
          url: res.uri,
          dialogTitle: '保存或发送到微信'
        });
        return;
      }
    } catch (_) {}

    const blob = new Blob([content], { type: mimeType || 'application/octet-stream;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast(`已导出 ${filename}`);
  }

  // =========================================================================
  // 顶栏、深浅全屏底衬锁、双端物理隔离导航
  // =========================================================================
  function applyThemeAndModeClasses() {
    const isDark = db.theme === 'dark';
    document.documentElement.classList.toggle('theme-dark', isDark);
    document.body.classList.toggle('theme-dark', isDark);
    document.documentElement.style.backgroundColor = isDark ? '#0C1211' : '#F4F2EA';
    document.body.style.backgroundColor = isDark ? '#0C1211' : '#F4F2EA';
    document.body.classList.toggle('mode-parent', db.role === 'parent' && db.students.length > 0);

    const themeBtn = document.getElementById('btn-theme-toggle');
    if (themeBtn) themeBtn.textContent = isDark ? '纸底' : '夜间';

    try {
      const Cap = window.Capacitor;
      if (Cap && Cap.Plugins && Cap.Plugins.StatusBar) {
        Cap.Plugins.StatusBar.setBackgroundColor({ color: isDark ? '#151E1C' : '#FFFFFF' }).catch(() => {});
        Cap.Plugins.StatusBar.setStyle({ style: isDark ? 'DARK' : 'LIGHT' }).catch(() => {});
      }
    } catch (_) {}
  }

  function renderChrome() {
    applyThemeAndModeClasses();
    const stu = getActiveStudent();
    const topbar = document.getElementById('app-topbar');
    const bottomNav = document.getElementById('app-bottom-nav');
    const lblChild = document.getElementById('lbl-active-child');
    const roleBtn = document.getElementById('btn-role-toggle');

    if (!stu) {
      if (lblChild) lblChild.textContent = '首次建档';
      if (roleBtn) roleBtn.style.display = 'none';
      if (bottomNav) bottomNav.style.display = 'none';
      if (topbar) topbar.style.display = 'block';
      return;
    }

    if (roleBtn) roleBtn.style.display = 'inline-flex';
    if (bottomNav) bottomNav.style.display = 'block';

    const gInfo = C.getGradeInfo(stu.gradeId);
    const shortGrade = gInfo.label.replace('小学', '小').replace('初中', '初').replace('高中', '高').replace('年级', '');
    if (lblChild) lblChild.textContent = `${stu.name}·${shortGrade}`;

    if (db.role === 'parent') {
      roleBtn.innerHTML = `回学生端`;
      const tabs = [
        { id: 'p_radar',    icon: CH.icon('radar'),    label: '学情雷达' },
        { id: 'p_exams',    icon: CH.icon('trend'),    label: '成绩档案' },
        { id: 'p_print',    icon: CH.icon('print'),    label: '代拍打印' },
        { id: 'p_settings', icon: CH.icon('settings'), label: '档案设置' }
      ];
      bottomNav.innerHTML = `<div class="bottom-nav-inner">${tabs.map(t => `
        <button type="button" class="nav-item ${ui.parentTab === t.id ? 'active' : ''}" data-ptab="${t.id}">
          ${t.icon}
          <span class="nav-lbl">${t.label}</span>
        </button>
      `).join('')}</div>`;
      bottomNav.querySelectorAll('[data-ptab]').forEach(btn => {
        btn.onclick = () => {
          AI.stopVoice();
          stopVariantTimer();
          ui.parentTab = btn.getAttribute('data-ptab');
          renderAll();
          window.scrollTo(0, 0);
        };
      });
    } else {
      roleBtn.innerHTML = `${CH.icon('lock')}<span>家长端</span>`;
      const tabs = [
        { id: 's_today',    icon: CH.icon('today'), label: '今日' },
        { id: 's_mistakes', icon: CH.icon('map'),   label: '图谱错题' },
        { id: 's_coach',    icon: CH.icon('coach'), label: 'AI导师' },
        { id: 's_notebook', icon: CH.icon('book'),  label: '总结成长' }
      ];
      bottomNav.innerHTML = `<div class="bottom-nav-inner">${tabs.map(t => `
        <button type="button" class="nav-item ${ui.studentTab === t.id ? 'active' : ''}" data-stab="${t.id}">
          ${t.icon}
          <span class="nav-lbl">${t.label}</span>
        </button>
      `).join('')}</div>`;
      bottomNav.querySelectorAll('[data-stab]').forEach(btn => {
        btn.onclick = () => {
          AI.stopVoice();
          stopVariantTimer();
          ui.dictating = false;
          ui.openMistakeId = '';
          ui.studentTab = btn.getAttribute('data-stab');
          renderAll();
          window.scrollTo(0, 0);
        };
      });
    }
  }

  function renderAll() {
    renderChrome();
    const main = document.getElementById('app-main');
    if (!main) return;
    const stu = getActiveStudent();
    if (!stu) {
      renderFirstOnboarding(main);
      return;
    }
    if (!ui.kgSubject || !stu.subjects.includes(ui.kgSubject)) {
      ui.kgSubject = stu.subjects.includes('数学') ? '数学' : stu.subjects[0];
    }
    if (db.role === 'parent') {
      if (ui.parentTab === 'p_radar') renderParentRadar(main, stu);
      else if (ui.parentTab === 'p_exams') renderParentExams(main, stu);
      else if (ui.parentTab === 'p_print') renderParentPrint(main, stu);
      else renderParentSettings(main, stu);
    } else {
      if (ui.studentTab === 's_today') renderStudentToday(main, stu);
      else if (ui.studentTab === 's_mistakes') renderStudentMistakesAndKG(main, stu);
      else if (ui.studentTab === 's_coach') renderStudentCoach(main, stu);
      else renderStudentNotebook(main, stu);
    }
  }

  // =========================================================================
  // 0. 首次建档向导 & 孩子档案编辑
  // =========================================================================
  function buildChildFormHTML(editStu, isFirstBoot) {
    const initGrade = editStu ? editStu.gradeId : 'g7';
    const gInfo = C.getGradeInfo(initGrade);
    const sMeta = C.getStageMeta(initGrade);
    const candidates = C.getAllCandidateSubjects(initGrade);
    const selectedSubs = editStu ? [...editStu.subjects] : [...gInfo.subjects];

    return `
      <div class="form-group">
        <label class="form-label" for="cf-name">孩子姓名或小名 *</label>
        <input id="cf-name" class="input" type="text" maxlength="20" placeholder="如：航航 / 知行" value="${esc(editStu ? editStu.name : '')}" />
      </div>

      <div class="form-group">
        <label class="form-label" for="cf-grade">当前就读年级（小学一年级 至 高中三年级）*</label>
        <select id="cf-grade" class="select">
          ${C.GRADES.map(g => `<option value="${g.id}" ${g.id === initGrade ? 'selected' : ''}>${esc(g.label)}</option>`).join('')}
        </select>
      </div>

      <div class="form-group">
        <label class="form-label">本学期在学科目（点击可自由增减，含超前自学科目）*</label>
        <div id="cf-subjects-box" class="chip-wrap">
          ${candidates.map(sub => `
            <button type="button" class="chip js-cf-sub ${selectedSubs.includes(sub) ? 'active' : ''}" data-sub="${esc(sub)}">${esc(sub)}</button>
          `).join('')}
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="cf-goal">阶段升学核心目标</label>
        <input id="cf-goal" class="input" type="text" maxlength="60" placeholder="如：考入重点高中 · 全科均衡无短板" value="${esc(editStu ? editStu.targetGoal : sMeta.stageGoal.replace('升学锚点：', ''))}" />
      </div>

      <div class="grid-2">
        <div class="form-group">
          <label class="form-label" for="cf-sleep">每日睡眠红线 (小时)</label>
          <input id="cf-sleep" class="input" type="number" step="0.5" min="5" max="13" value="${esc(editStu ? editStu.sleepTarget : gInfo.sleep)}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="cf-sport">每日运动目标 (分钟)</label>
          <input id="cf-sport" class="input" type="number" step="5" min="10" max="180" value="${esc(editStu ? editStu.sportTarget : gInfo.sport)}" />
        </div>
      </div>

      <div class="grid-2">
        <div class="form-group">
          <label class="form-label" for="cf-examdate">下次大考日期 (选填)</label>
          <input id="cf-examdate" class="input" type="date" value="${esc(editStu ? (editStu.nextExamDate || '') : '')}" />
        </div>
        ${isFirstBoot ? `
        <div class="form-group">
          <label class="form-label" for="cf-pin">家长端4位密码</label>
          <input id="cf-pin" class="input" type="tel" maxlength="4" placeholder="默认 0000" value="${esc(db.parentPin || '0000')}" />
        </div>
        ` : `<div class="form-group"></div>`}
      </div>
    `;
  }

  function wireChildFormEvents(container, editStu) {
    const gradeSel = container.querySelector('#cf-grade');
    const subsBox = container.querySelector('#cf-subjects-box');
    const sleepInp = container.querySelector('#cf-sleep');
    const sportInp = container.querySelector('#cf-sport');
    const goalInp = container.querySelector('#cf-goal');

    function bindPills() {
      subsBox.querySelectorAll('.js-cf-sub').forEach(btn => {
        btn.onclick = () => btn.classList.toggle('active');
      });
    }
    bindPills();

    gradeSel.onchange = () => {
      const g = C.getGradeInfo(gradeSel.value);
      const sm = C.getStageMeta(gradeSel.value);
      const cands = C.getAllCandidateSubjects(gradeSel.value);
      subsBox.innerHTML = cands.map(sub => `
        <button type="button" class="chip js-cf-sub ${g.subjects.includes(sub) ? 'active' : ''}" data-sub="${esc(sub)}">${esc(sub)}</button>
      `).join('');
      bindPills();
      sleepInp.value = g.sleep;
      sportInp.value = g.sport;
      if (!editStu) {
        goalInp.value = sm.stageGoal.replace('升学锚点：', '');
      }
    };
  }

  function readAndSaveChildForm(container, editStu, isFirstBoot) {
    const name = (container.querySelector('#cf-name').value || '').trim();
    if (!name) {
      showToast('请先输入孩子的姓名或小名');
      container.querySelector('#cf-name').focus();
      return false;
    }
    const gradeId = container.querySelector('#cf-grade').value;
    const subjects = Array.from(container.querySelectorAll('.js-cf-sub.active')).map(b => b.getAttribute('data-sub'));
    if (!subjects.length) {
      showToast('请至少勾选 1 门在学科目');
      return false;
    }
    const targetGoal = (container.querySelector('#cf-goal').value || '').trim();
    const sleepTarget = Math.max(5, Math.min(13, Number(container.querySelector('#cf-sleep').value) || 9));
    const sportTarget = Math.max(10, Math.min(180, Number(container.querySelector('#cf-sport').value) || 60));
    const nextExamDate = container.querySelector('#cf-examdate').value || '';

    if (isFirstBoot) {
      const pinVal = (container.querySelector('#cf-pin').value || '').trim();
      if (/^\d{4}$/.test(pinVal)) db.parentPin = pinVal;
    }

    if (editStu) {
      editStu.name = name;
      editStu.gradeId = gradeId;
      editStu.subjects = subjects;
      editStu.targetGoal = targetGoal;
      editStu.sleepTarget = sleepTarget;
      editStu.sportTarget = sportTarget;
      editStu.nextExamDate = nextExamDate;
      editStu.isDemo = false;
      persist();
      showToast(`已更新「${name}」档案`);
    } else {
      const created = DB.createStudentRecord({
        name,
        gradeId,
        subjects,
        targetGoal,
        sleepTarget,
        sportTarget,
        nextExamDate
      });
      db.students.push(created);
      db.activeStudentId = created.id;
      persist();
      showToast(`已建立「${name}」成长档案`);
    }
    return true;
  }

  function renderFirstOnboarding(main) {
    const kgMeta = K.getAttributionMeta();
    main.innerHTML = `
      <div class="hero-card">
        <span class="hero-pill">知微 V5.0 · 内置 ${kgMeta.topicCount} 课标节点与 ${kgMeta.questionCount} 道回溯诊断题</span>
        <h2 class="hero-title">登记孩子真实成长档案</h2>
        <p class="hero-sub">守住睡眠与运动底盘 · 顺着课标先修图谱早发现早补漏 · 小学→好初中 / 初中→好高中 / 高中→好大学</p>
      </div>

      <div class="card">
        <div id="first-onboard-form">
          ${buildChildFormHTML(null, true)}
        </div>
        <button type="button" id="btn-create-first-stu" class="btn btn-primary btn-block" style="height:42px;font-size:15px;margin-top:4px;">
          建立孩子档案 · 开启知微闭环
        </button>
        <div style="margin-top:12px;padding-top:12px;border-top:1px dashed var(--border);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="font-size:12px;color:var(--text-3);">想先体验全套图表与回溯图谱？</span>
          <div class="btn-row">
            <button type="button" id="btn-load-demo-first" class="btn btn-sm">载入示例体验</button>
            <label class="btn btn-sm" style="cursor:pointer;">
              导入备份
              <input id="inp-first-restore" type="file" accept=".json,application/json" style="display:none;" />
            </label>
          </div>
        </div>
      </div>
    `;

    const formBox = document.getElementById('first-onboard-form');
    wireChildFormEvents(formBox, null);

    document.getElementById('btn-create-first-stu').onclick = () => {
      if (readAndSaveChildForm(formBox, null, true)) {
        db.role = 'student';
        ui.studentTab = 's_today';
        persist();
        renderAll();
      }
    };

    document.getElementById('btn-load-demo-first').onclick = () => {
      const sample = DB.buildSampleStudent();
      db.students.push(sample);
      db.activeStudentId = sample.id;
      db.role = 'student';
      persist();
      showToast('已载入示例档案（可在家长端随时删除）');
      renderAll();
    };

    document.getElementById('inp-first-restore').onchange = (e) => handleBackupFileImport(e.target.files && e.target.files[0]);
  }

  function openChildFormModal(editStu) {
    openModal(`
      <div class="modal-head">
        <h3 class="modal-title">${editStu ? `编辑档案 · ${esc(editStu.name)}` : '新增孩子档案'}</h3>
        <button type="button" class="btn btn-sm" id="btn-cf-close">关闭</button>
      </div>
      <div id="modal-cf-body">
        ${buildChildFormHTML(editStu, false)}
      </div>
      <button type="button" id="btn-cf-save" class="btn btn-primary btn-block" style="height:40px;">保存档案</button>
    `);
    document.getElementById('btn-cf-close').onclick = closeModal;
    const body = document.getElementById('modal-cf-body');
    wireChildFormEvents(body, editStu);
    document.getElementById('btn-cf-save').onclick = () => {
      if (readAndSaveChildForm(body, editStu, false)) {
        closeModal();
        renderAll();
      }
    };
  }

  function openChildSwitcherModal() {
    const stu = getActiveStudent();
    if (!stu) return;
    openModal(`
      <div class="modal-head">
        <h3 class="modal-title">切换或新增孩子档案</h3>
        <button type="button" class="btn btn-sm" id="btn-sw-close">关闭</button>
      </div>
      <div>
        ${db.students.map(s => {
          const g = C.getGradeInfo(s.gradeId);
          const isCur = s.id === stu.id;
          return `
            <div class="list-item" style="display:flex;align-items:center;justify-content:space-between;gap:8px;border-color:${isCur ? 'var(--brand)' : 'var(--border)'};">
              <div style="min-width:0;">
                <div style="font-weight:700;font-size:14.5px;">
                  ${esc(s.name)}
                  <span class="badge badge-brand">${esc(g.label)}</span>
                  ${s.isDemo ? '<span class="badge badge-warn">示例</span>' : ''}
                </div>
                <div style="font-size:12px;color:var(--text-2);margin-top:3px;">
                  在学 ${s.subjects.length} 科 · 错题 ${(s.mistakes || []).length} 道 · 考试 ${(s.exams || []).length} 次
                </div>
              </div>
              <button type="button" class="btn btn-sm ${isCur ? 'btn-primary' : ''}" data-pick-stu="${esc(s.id)}">
                ${isCur ? '当前' : '切换'}
              </button>
            </div>
          `;
        }).join('')}
      </div>
      <div style="margin-top:12px;">
        <button type="button" id="btn-sw-add" class="btn btn-outline-brand btn-block">+ 新增另一个孩子档案</button>
      </div>
    `);
    document.getElementById('btn-sw-close').onclick = closeModal;
    document.querySelectorAll('[data-pick-stu]').forEach(btn => {
      btn.onclick = () => {
        db.activeStudentId = btn.getAttribute('data-pick-stu');
        ui.openMistakeId = '';
        ui.mistakeSubFilter = 'ALL';
        ui.activeSessionId = '';
        ui.todayAiTip = '';
        persist();
        closeModal();
        renderAll();
      };
    });
    document.getElementById('btn-sw-add').onclick = () => {
      closeModal();
      openChildFormModal(null);
    };
  }

  function openParentPinModal() {
    openModal(`
      <div class="modal-head">
        <h3 class="modal-title">解锁家长管理端</h3>
        <button type="button" class="btn btn-sm" id="btn-pin-close">取消</button>
      </div>
      <p style="margin:0 0 10px;font-size:13px;color:var(--text-2);">
        查看全科偏科雷达、ROI 提分象限、阶段成绩曲线、A4 组卷打印与 AI 引擎配置（初始默认密码 <strong>0000</strong>）。
      </p>
      <div class="form-group">
        <input id="inp-pin-unlock" class="input" type="password" inputmode="numeric" maxlength="4" placeholder="输入 4 位数字密码" style="font-size:18px;letter-spacing:6px;text-align:center;" />
      </div>
      <button type="button" id="btn-pin-confirm" class="btn btn-parent btn-block" style="height:40px;">进入家长端</button>
    `);
    document.getElementById('btn-pin-close').onclick = closeModal;
    const inp = document.getElementById('inp-pin-unlock');
    setTimeout(() => inp && inp.focus(), 60);
    const verify = () => {
      const val = (inp.value || '').trim();
      if (val === (db.parentPin || '0000')) {
        db.role = 'parent';
        persist();
        closeModal();
        renderAll();
        window.scrollTo(0, 0);
        showToast('已切换至家长管理端');
      } else {
        showToast('密码不正确，请重试');
        inp.value = '';
        inp.focus();
      }
    };
    document.getElementById('btn-pin-confirm').onclick = verify;
    inp.onkeydown = (e) => { if (e.key === 'Enter') verify(); };
  }

  // =========================================================================
  // 学生端 Tab 1：今日（书院铭牌 + SVG 三环护心仪表 + 睡眠体测成长曲线 + AI 节律派单）
  // =========================================================================
  function renderStudentToday(main, stu) {
    const diag = DB.diagnoseStudent(stu);
    const today = diag.today;
    const examDaysLeft = stu.nextExamDate ? DB.daysBetween(today, stu.nextExamDate) : null;
    const todayTasks = (stu.tasks || []).filter(t => !t.date || t.date === today);
    const mathKg = K.getChapterGroups(stu, stu.subjects[0] || '数学', 'current', '');

    main.innerHTML = `
      <!-- 书院松烟青铭牌主视觉 -->
      <div class="hero-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span class="hero-pill">${esc(diag.gInfo.label)} · 学生空间</span>
          ${examDaysLeft !== null && examDaysLeft >= 0 ? `<span class="hero-pill hero-pill-amber">距下次大考 ${examDaysLeft} 天</span>` : ''}
        </div>
        <h2 class="hero-title">${esc(stu.targetGoal || diag.stageMeta.stageGoal)}</h2>
        <p class="hero-sub">${esc(diag.stageMeta.focusTip)}</p>
        ${(examDaysLeft !== null && examDaysLeft >= 0 && examDaysLeft <= 2) ? `
          <div style="background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.3);border-radius:10px;padding:8px 10px;margin-top:9px;font-size:12px;">
            <strong>考前 48 小时定心模式已激活</strong>：临考不刷生僻新难题！今晚只用 15 分钟翻阅「总结成长」里的避坑铁律与遮罩卡，早睡蓄能稳稳拿分。
          </div>
        ` : ''}
      </div>

      <!-- 1. SVG 三环身心仪表盘 + 阶段睡眠体测曲线 -->
      <div class="card ${diag.overloadProtected ? 'card-warn' : ''}">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">${CH.icon('heart')}<span>身心节律与体育达标护航</span></h3>
            <p class="sec-sub">睡眠与体魄是高效听课的底座，超负荷自动减量熔断</p>
          </div>
          <span class="badge ${diag.overloadProtected ? 'badge-warn' : 'badge-ok'}">
            ${diag.overloadProtected ? '护心减量中' : '精力充沛'}
          </span>
        </div>

        <div class="wellness-rings-wrap">
          <div class="rings-svg-box">
            ${CH.renderWellnessThreeRingsSVG(diag.todayLog.sleep, stu.sleepTarget, diag.todayLog.sport, stu.sportTarget, !diag.overloadProtected)}
          </div>
          <div class="rings-legend">
            <div><span class="ring-dot" style="background:var(--ok);"></span>外环睡眠：<strong>${esc(diag.todayLog.sleep)}h</strong> / 目标 ${stu.sleepTarget}h</div>
            <div><span class="ring-dot" style="background:#E5951A;"></span>中环运动：<strong>${esc(diag.todayLog.sport)}分</strong> / 目标 ${stu.sportTarget}分</div>
            <div><span class="ring-dot" style="background:var(--brand);"></span>内环负荷：今晚限推 <strong>≤ ${diag.recommendQuota} 道</strong>薄弱题</div>
          </div>
        </div>

        <div class="grid-3" style="margin-bottom:9px;">
          <div>
            <label class="form-label" for="td-sleep">昨晚睡眠(h)</label>
            <input id="td-sleep" class="input" type="number" step="0.5" min="3" max="14" value="${esc(diag.todayLog.sleep)}" />
          </div>
          <div>
            <label class="form-label" for="td-sport">运动(分钟)</label>
            <input id="td-sport" class="input" type="number" step="5" min="0" max="240" value="${esc(diag.todayLog.sport)}" />
          </div>
          <div>
            <label class="form-label" for="td-pe">1分钟跳绳(个)</label>
            <input id="td-pe" class="input" type="number" step="1" min="0" max="320" placeholder="选填" value="${diag.todayLog.peCount ? esc(diag.todayLog.peCount) : ''}" />
          </div>
        </div>

        <div class="seg-bar" id="td-hw-bar">
          <button type="button" class="seg-btn ${diag.todayLog.hwLoad === 'light' ? 'active' : ''}" data-hw="light">校内轻松</button>
          <button type="button" class="seg-btn ${diag.todayLog.hwLoad !== 'light' && diag.todayLog.hwLoad !== 'heavy' ? 'active' : ''}" data-hw="normal">作业正常</button>
          <button type="button" class="seg-btn ${diag.todayLog.hwLoad === 'heavy' ? 'active' : ''}" data-hw="heavy">作业很重</button>
        </div>

        <div style="background:${diag.overloadProtected ? 'var(--warn-soft)' : 'var(--brand-soft)'};color:${diag.overloadProtected ? 'var(--warn)' : 'var(--brand)'};padding:8px 10px;border-radius:9px;font-size:12.5px;margin-bottom:9px;">
          ${esc(diag.healthAdvice)}
        </div>

        <div class="btn-row" style="margin-bottom:10px;">
          <button type="button" id="btn-save-wellness" class="btn btn-sm btn-primary">保存今日节律</button>
          <button type="button" id="btn-today-ai-plan" class="btn btn-sm btn-outline-brand">${CH.icon('spark')}<span>AI 今晚15分钟安排</span></button>
        </div>

        ${ui.todayAiTip ? `
          <div style="background:var(--surface-3);border:1px solid var(--brand);border-radius:10px;padding:9px 11px;margin-bottom:10px;font-size:12.5px;line-height:1.55;white-space:pre-wrap;">${esc(ui.todayAiTip)}</div>
        ` : ''}

        <!-- 真实历史阶段睡眠与体测曲线 -->
        <div style="padding-top:8px;border-top:1px dashed var(--border);">
          ${CH.renderWellnessTrendSVG(stu)}
        </div>
      </div>

      <!-- 2. 今日靶向查漏补缺 + 课标图谱快速入口 -->
      <div class="card">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">${CH.icon('map')}<span>今日靶向补漏（推 ${diag.todayRecommended.length} 题 / 待办 ${diag.dueTotalCount}）</span></h3>
            <p class="sec-sub">${esc(stu.subjects[0] || '数学')}本册课标图谱已点亮 ${mathKg.masteredCnt}/${mathKg.totalNodes} 节点</p>
          </div>
          <div class="btn-row">
            <button type="button" id="btn-today-go-kg" class="btn btn-sm btn-outline-brand">测图谱</button>
            <button type="button" id="btn-today-add-mistake" class="btn btn-sm btn-primary">+ 录错题</button>
          </div>
        </div>

        ${diag.todayRecommended.length ? diag.todayRecommended.map(m => `
          <div class="list-item" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                <span class="badge badge-brand">${esc(m.subject)}</span>
                <span class="badge ${m.status === 'reviewing' ? 'badge-warn' : 'badge-danger'}">
                  ${m.status === 'reviewing' ? '到期复查' : '待攻克'}
                </span>
                ${m.relapseCount > 0 ? `<span class="badge badge-danger">复发${m.relapseCount}</span>` : ''}
              </div>
              <div style="font-weight:700;font-size:14px;margin-top:4px;">${esc(m.topic || '未命名错题')}</div>
              <div style="font-size:12px;color:var(--text-2);margin-top:2px;">错因：${esc(m.cause || '待分析')}</div>
            </div>
            <button type="button" class="btn btn-sm btn-primary" data-jump-mistake="${esc(m.id)}">去攻克</button>
          </div>
        `).join('') : `
          <div class="empty-box">
            今天没有急需攻克或到期复查的错题。<br/>可点右上角「测图谱」用离线自适应题库花 5 分钟顺藤摸瓜排查章节漏洞！
          </div>
        `}
      </div>

      <!-- 3. 今日学习与运动清单 -->
      <div class="card">
        <div class="sec-head">
          <h3 class="sec-title"><span>今日打卡清单</span></h3>
          <span class="badge">${todayTasks.filter(t => t.done).length}/${todayTasks.length} 完成</span>
        </div>

        <div style="display:flex;gap:6px;margin-bottom:10px;">
          <input id="inp-new-task" class="input" type="text" maxlength="50" placeholder="添加任务（如：完成数学作业 / 跳绳185个）" />
          <button type="button" id="btn-add-task" class="btn btn-primary">添加</button>
        </div>

        ${todayTasks.length ? todayTasks.map(tk => `
          <div class="task-row">
            <input type="checkbox" class="task-check" data-toggle-task="${esc(tk.id)}" ${tk.done ? 'checked' : ''} />
            <span class="task-title ${tk.done ? 'done' : ''}">${esc(tk.title)}</span>
            <button type="button" class="btn btn-sm" data-del-task="${esc(tk.id)}">删除</button>
          </div>
        `).join('') : `<div class="empty-box">暂无自定义任务，可在上方随手添加。</div>`}
      </div>
    `;

    let pickedHw = diag.todayLog.hwLoad || 'normal';
    main.querySelectorAll('#td-hw-bar [data-hw]').forEach(btn => {
      btn.onclick = () => {
        pickedHw = btn.getAttribute('data-hw');
        main.querySelectorAll('#td-hw-bar [data-hw]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      };
    });

    document.getElementById('btn-save-wellness').onclick = () => {
      const sleep = Math.max(3, Math.min(14, Number(document.getElementById('td-sleep').value) || stu.sleepTarget));
      const sport = Math.max(0, Math.min(240, Number(document.getElementById('td-sport').value) || 0));
      const peCount = Math.max(0, Math.min(350, Number(document.getElementById('td-pe').value) || 0));
      if (!Array.isArray(stu.wellnessLogs)) stu.wellnessLogs = [];
      const existing = stu.wellnessLogs.find(l => l.date === today);
      if (existing) {
        existing.sleep = sleep;
        existing.sport = sport;
        existing.peCount = peCount;
        existing.hwLoad = pickedHw;
      } else {
        stu.wellnessLogs.unshift({ date: today, sleep, sport, peCount, hwLoad: pickedHw });
      }
      persist();
      renderAll();
      showToast('今日睡眠、运动与体测数据已记入阶段曲线');
    };

    const aiPlanBtn = document.getElementById('btn-today-ai-plan');
    aiPlanBtn.onclick = async () => {
      aiPlanBtn.disabled = true;
      aiPlanBtn.textContent = 'AI 规划中...';
      try {
        ui.todayAiTip = await AI.reviewStageGrowth(db.api, stu, diag, 'student');
        renderAll();
      } catch (err) {
        showToast(err.message);
        aiPlanBtn.disabled = false;
        aiPlanBtn.textContent = 'AI 今晚15分钟安排';
      }
    };

    document.getElementById('btn-today-go-kg').onclick = () => {
      ui.studentTab = 's_mistakes';
      ui.mistakeViewMode = 'kg';
      renderAll();
      window.scrollTo(0, 0);
    };

    document.getElementById('btn-today-add-mistake').onclick = () => openMistakeFormModal(stu, null);

    main.querySelectorAll('[data-jump-mistake]').forEach(btn => {
      btn.onclick = () => {
        ui.openMistakeId = btn.getAttribute('data-jump-mistake');
        ui.showVariantAns = false;
        ui.variantScratchPhoto = '';
        ui.varTimerSec = 300;
        ui.studentTab = 's_mistakes';
        renderAll();
        window.scrollTo(0, 0);
      };
    });

    const addTask = () => {
      const inp = document.getElementById('inp-new-task');
      const title = (inp.value || '').trim();
      if (!title) return;
      if (!Array.isArray(stu.tasks)) stu.tasks = [];
      stu.tasks.push({ id: DB.uid('tk'), title, done: false, date: today });
      persist();
      renderAll();
    };
    document.getElementById('btn-add-task').onclick = addTask;
    document.getElementById('inp-new-task').onkeydown = (e) => { if (e.key === 'Enter') addTask(); };

    main.querySelectorAll('[data-toggle-task]').forEach(chk => {
      chk.onchange = () => {
        const t = (stu.tasks || []).find(x => x.id === chk.getAttribute('data-toggle-task'));
        if (t) { t.done = chk.checked; persist(); renderAll(); }
      };
    });

    main.querySelectorAll('[data-del-task]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-del-task');
        stu.tasks = (stu.tasks || []).filter(x => x.id !== id);
        persist();
        renderAll();
      };
    });
  }

  // =========================================================================
  // 学生端 Tab 2：图谱错题（2264节点课标知识图谱 + 自适应先修回溯筛查 + 错题四步销项）
  // =========================================================================
  function renderStudentMistakesAndKG(main, stu) {
    if (ui.openMistakeId) {
      const target = (stu.mistakes || []).find(m => m.id === ui.openMistakeId);
      if (target) {
        renderMistakeDetail(main, stu, target);
        return;
      }
      ui.openMistakeId = '';
    }

    const mistakes = stu.mistakes || [];

    main.innerHTML = `
      <!-- 顶部双核切换：错题攻坚库 ⇄ 2264点课标知识图谱与回溯筛查 -->
      <div class="seg-bar" style="grid-template-columns:repeat(2,minmax(0,1fr));">
        <button type="button" class="seg-btn ${ui.mistakeViewMode === 'list' ? 'active' : ''}" id="btn-mv-list">
          错题攻坚库 (${mistakes.length})
        </button>
        <button type="button" class="seg-btn ${ui.mistakeViewMode === 'kg' ? 'active' : ''}" id="btn-mv-kg">
          课标知识图谱 & 回溯筛查
        </button>
      </div>
      <div id="mv-stage-body"></div>
    `;

    document.getElementById('btn-mv-list').onclick = () => {
      ui.mistakeViewMode = 'list';
      renderAll();
    };
    document.getElementById('btn-mv-kg').onclick = () => {
      ui.mistakeViewMode = 'kg';
      renderAll();
    };

    const stageBody = document.getElementById('mv-stage-body');
    if (ui.mistakeViewMode === 'kg') {
      renderKGExplorerBody(stageBody, stu);
    } else {
      renderMistakeListBody(stageBody, stu);
    }
  }

  // 视图 A：错题攻坚库（修正标签换行排版，关联图谱微知识点角标）
  function renderMistakeListBody(box, stu) {
    const mistakes = stu.mistakes || [];
    const subFiltered = ui.mistakeSubFilter === 'ALL'
      ? mistakes
      : mistakes.filter(m => m.subject === ui.mistakeSubFilter);

    const cntPending = subFiltered.filter(m => m.status === 'pending').length;
    const cntReviewing = subFiltered.filter(m => m.status === 'reviewing').length;
    const cntMastered = subFiltered.filter(m => m.status === 'mastered').length;
    const list = subFiltered.filter(m => m.status === ui.mistakeStatusFilter);
    const graph = K.getGraph();

    box.innerHTML = `
      <div class="card">
        <div class="sec-head">
          <div>
            <h3 class="sec-title"><span>错题查漏攻坚库</span></h3>
            <p class="sec-sub">每道题自动挂接课标图谱节点，过「同类变式+间隔复查」才算真消灭</p>
          </div>
          <button type="button" id="btn-add-mistake" class="btn btn-sm btn-primary">+ 录错题</button>
        </div>

        <div class="chip-scroll">
          <button type="button" class="chip ${ui.mistakeSubFilter === 'ALL' ? 'active' : ''}" data-msub="ALL">
            全部 (${mistakes.length})
          </button>
          ${stu.subjects.map(sub => {
            const c = mistakes.filter(m => m.subject === sub && m.status !== 'mastered').length;
            return `<button type="button" class="chip ${ui.mistakeSubFilter === sub ? 'active' : ''}" data-msub="${esc(sub)}">
              ${esc(sub)}${c ? ` (${c})` : ''}
            </button>`;
          }).join('')}
        </div>

        <div class="seg-bar">
          <button type="button" class="seg-btn ${ui.mistakeStatusFilter === 'pending' ? 'active' : ''}" data-mstat="pending">
            待攻克 (${cntPending})
          </button>
          <button type="button" class="seg-btn ${ui.mistakeStatusFilter === 'reviewing' ? 'active' : ''}" data-mstat="reviewing">
            待复查 (${cntReviewing})
          </button>
          <button type="button" class="seg-btn ${ui.mistakeStatusFilter === 'mastered' ? 'active' : ''}" data-mstat="mastered">
            已掌握 (${cntMastered})
          </button>
        </div>

        ${list.length ? list.map(m => {
          const linkedNode = (graph && m.topicId && graph.byId[m.topicId]) ? graph.byId[m.topicId] : null;
          return `
            <div class="list-item" style="cursor:pointer;" data-open-m="${esc(m.id)}">
              <!-- 顶行严格只放短徽章与右侧详情，彻底告别窄屏双行折行错位 -->
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <div style="display:flex;align-items:center;gap:5px;min-width:0;overflow:hidden;">
                  <span class="badge badge-brand">${esc(m.subject)}</span>
                  ${m.relapseCount > 0 ? `<span class="badge badge-danger">复发${m.relapseCount}次</span>` : ''}
                  ${linkedNode ? `<span class="badge" style="max-width:130px;overflow:hidden;text-overflow:ellipsis;">图谱:${esc(linkedNode.name)}</span>` : ''}
                </div>
                <span style="font-size:12px;color:var(--brand);font-weight:700;white-space:nowrap;flex-shrink:0;">攻克 →</span>
              </div>
              <div style="font-weight:700;font-size:14.5px;margin-top:6px;">${esc(m.topic || '未命名考点')}</div>
              <div style="font-size:12px;color:var(--text-3);margin-top:2px;">错因：${esc(m.cause || '待归因')}</div>
              <div style="font-size:13px;color:var(--text-2);margin-top:4px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
                ${esc(m.cleanStem || m.rawErrorStep || '点击查看原题照片与同类变式训练')}
              </div>
              ${m.status === 'reviewing' && m.nextReviewDate ? `
                <div style="font-size:11.5px;color:var(--warn);margin-top:5px;">
                  第 ${(m.reviewStage || 0) + 1}/4 轮抗遗忘复查日：${esc(m.nextReviewDate)}
                </div>
              ` : ''}
            </div>
          `;
        }).join('') : `
          <div class="empty-box">
            当前列表暂无错题。<br/>可点右上角「+ 录错题」拍照让 AI 找病灶，或切到上方「课标知识图谱」做章节自适应回溯筛查！
          </div>
        `}
      </div>
    `;

    document.getElementById('btn-add-mistake').onclick = () => {
      const defSub = ui.mistakeSubFilter !== 'ALL' ? ui.mistakeSubFilter : stu.subjects[0];
      openMistakeFormModal(stu, null, defSub);
    };
    box.querySelectorAll('[data-msub]').forEach(btn => {
      btn.onclick = () => {
        ui.mistakeSubFilter = btn.getAttribute('data-msub');
        if (ui.mistakeSubFilter !== 'ALL') ui.kgSubject = ui.mistakeSubFilter;
        renderAll();
      };
    });
    box.querySelectorAll('[data-mstat]').forEach(btn => {
      btn.onclick = () => { ui.mistakeStatusFilter = btn.getAttribute('data-mstat'); renderAll(); };
    });
    box.querySelectorAll('[data-open-m]').forEach(card => {
      card.onclick = () => {
        ui.openMistakeId = card.getAttribute('data-open-m');
        ui.showVariantAns = false;
        ui.variantScratchPhoto = '';
        ui.varTimerSec = 300;
        renderAll();
        window.scrollTo(0, 0);
      };
    });
  }

  // 视图 B：2264 节点课标知识图谱浏览器 & DiagEngine 离线自适应先修回溯筛查
  function renderKGExplorerBody(box, stu) {
    const sub = ui.kgSubject || stu.subjects[0] || '数学';
    const strat = K.getSubjectStrategy(sub);
    const kgData = K.getChapterGroups(stu, sub, ui.kgScope, ui.kgSearch);
    const kgCurveSummary = (ui.kgScope === 'current' && !ui.kgSearch)
      ? kgData
      : K.getChapterGroups(stu, sub, 'current', '');

    // 默认自动展开第 1 个章节（或有薄弱点的章节）
    if (kgData.chapters.length && Object.keys(ui.kgOpenChapters).length === 0) {
      ui.kgOpenChapters[kgData.chapters[0].title] = true;
      kgData.chapters.forEach(ch => { if (ch.weak > 0) ui.kgOpenChapters[ch.title] = true; });
    }

    box.innerHTML = `
      <div class="card">
        <!-- 学科选择 -->
        <div class="chip-scroll">
          ${stu.subjects.map(s => `
            <button type="button" class="chip ${s === sub ? 'active' : ''}" data-kgsub="${esc(s)}">${esc(s)}</button>
          `).join('')}
        </div>

        <!-- 该科专属方法论与一键整册先修回溯筛查 -->
        <div class="lineage-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span class="badge badge-brand">${esc(sub)} · ${esc(strat.badge)}</span>
            <button type="button" id="btn-kg-screen-book" class="btn btn-sm btn-primary">启动本册回溯筛查</button>
          </div>
          <div style="font-size:12px;color:var(--text-2);margin-top:6px;">
            <strong>串联治法：</strong>${esc(strat.method)}
          </div>
          <div style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--border);">
            ${CH.renderKGMasteryGrowthSVG(stu, sub, kgCurveSummary)}
          </div>
        </div>

        <!-- 范围与跨年级搜索 -->
        <div class="seg-bar">
          <button type="button" class="seg-btn ${ui.kgScope === 'current' ? 'active' : ''}" data-kgscope="current">本学年册次</button>
          <button type="button" class="seg-btn ${ui.kgScope === 'upstream' ? 'active' : ''}" data-kgscope="upstream">含过往先修</button>
          <button type="button" class="seg-btn ${ui.kgScope === 'all' ? 'active' : ''}" data-kgscope="all">12年全学段</button>
        </div>

        <div style="display:flex;gap:6px;margin-bottom:10px;">
          <input id="inp-kg-search" class="input" type="text" placeholder="跨年级搜知识点（如：配方法 / 欧姆定律 / 完成时）" value="${esc(ui.kgSearch)}" />
          ${ui.kgSearch ? `<button type="button" id="btn-kg-clear-s" class="btn btn-sm">清空</button>` : ''}
        </div>

        <div style="font-size:12px;color:var(--text-3);margin-bottom:8px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;">
          <span>共 <strong>${kgData.totalNodes}</strong> 个课标节点</span>
          <span>绿:已掌握 ${kgData.masteredCnt} · 黄:复查 ${kgData.shakyCnt} · 红:薄弱 ${kgData.weakCnt}</span>
        </div>

        <!-- 按真实教材章节分组的纵向脉络树 -->
        ${kgData.chapters.length ? kgData.chapters.map(ch => {
          const isOpen = Boolean(ui.kgOpenChapters[ch.title] || ui.kgSearch);
          return `
            <div class="list-item" style="padding:10px 11px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;" data-toggle-ch="${esc(ch.title)}">
                <div style="min-width:0;">
                  <div style="font-weight:700;font-size:13.8px;">${esc(ch.title)}</div>
                  <div style="font-size:11.5px;color:var(--text-2);margin-top:2px;">
                    已点亮 ${ch.mastered}/${ch.topics.length}
                    ${ch.weak ? ` · <span style="color:var(--danger);font-weight:700;">薄弱 ${ch.weak}</span>` : ''}
                    ${ch.shaky ? ` · <span style="color:var(--warn);">复查 ${ch.shaky}</span>` : ''}
                  </div>
                </div>
                <div class="btn-row">
                  <button type="button" class="btn btn-sm" data-diag-ch="${esc(ch.title)}">测本章</button>
                  <span style="font-size:12px;color:var(--text-3);">${isOpen ? '▴' : '▾'}</span>
                </div>
              </div>

              ${isOpen ? `
                <div class="lineage-rail" style="margin-top:10px;">
                  ${ch.topics.map(tp => {
                    const orbCls = tp.status === 'weak' ? 'danger' : (tp.status === 'shaky' ? 'warn' : (tp.status === 'mastered' ? 'ok' : ''));
                    const stBadge = tp.status === 'weak'
                      ? '<span class="badge badge-danger">薄弱</span>'
                      : (tp.status === 'shaky' ? '<span class="badge badge-warn">复查中</span>' : (tp.status === 'mastered' ? '<span class="badge badge-ok">已点亮</span>' : '<span class="badge">未测</span>'));
                    return `
                      <div class="lineage-node" data-open-topic="${esc(tp.id)}">
                        <span class="node-orb ${orbCls}"></span>
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                          <strong style="font-size:13.5px;min-width:0;">${esc(tp.name)}</strong>
                          ${stBadge}
                        </div>
                        <div style="font-size:11.5px;color:var(--text-3);margin-top:3px;">
                          先修依赖 ${tp.prereqCount} 项 · 影响后续 ${tp.dependentCount} 项
                          ${tp.mistakeCount ? ` · <strong style="color:var(--danger);">关联错题 ${tp.mistakeCount} 道</strong>` : ''}
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : ''}
            </div>
          `;
        }).join('') : `<div class="empty-box">未找到匹配的知识点，请换个关键词试试。</div>`}
      </div>
    `;

    box.querySelectorAll('[data-kgsub]').forEach(btn => {
      btn.onclick = () => {
        ui.kgSubject = btn.getAttribute('data-kgsub');
        ui.kgOpenChapters = {};
        renderAll();
      };
    });

    box.querySelectorAll('[data-kgscope]').forEach(btn => {
      btn.onclick = () => {
        ui.kgScope = btn.getAttribute('data-kgscope');
        renderAll();
      };
    });

    const searchInp = document.getElementById('inp-kg-search');
    searchInp.onchange = () => { ui.kgSearch = searchInp.value; renderAll(); };
    searchInp.onkeydown = (e) => { if (e.key === 'Enter') { ui.kgSearch = searchInp.value; renderAll(); } };
    const clearS = document.getElementById('btn-kg-clear-s');
    if (clearS) clearS.onclick = () => { ui.kgSearch = ''; renderAll(); };

    box.querySelectorAll('[data-toggle-ch]').forEach(el => {
      el.onclick = (e) => {
        if (e.target.closest('[data-diag-ch]')) return;
        const k = el.getAttribute('data-toggle-ch');
        ui.kgOpenChapters[k] = !ui.kgOpenChapters[k];
        renderAll();
      };
    });

    // 启动整册筛查（带跨低年级祖先回溯池！）
    document.getElementById('btn-kg-screen-book').onclick = () => {
      const curNodes = K.getTopicsForSubject(stu, sub, 'current');
      if (!curNodes.length) { showToast('当前范围暂无可测题目'); return; }
      const targetIds = curNodes.map(t => t.id);
      const upNodes = K.getTopicsForSubject(stu, sub, 'upstream').map(t => t.id).filter(id => !targetIds.includes(id));
      openAdaptiveDiagModal(stu, sub, targetIds, `${sub}·本学年先修回溯筛查`, { mode: 'screen', base: upNodes, limit: 12 });
    };

    // 启动单章筛查
    box.querySelectorAll('[data-diag-ch]').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const chTitle = btn.getAttribute('data-diag-ch');
        const chObj = kgData.chapters.find(c => c.title === chTitle);
        if (!chObj || !chObj.topics.length) return;
        openAdaptiveDiagModal(stu, sub, chObj.topics.map(t => t.id), `${chTitle} · 回溯诊断`, { limit: 10 });
      };
    });

    // 点击单个课标微知识点：查看上下游先修链 + 物理跨数学 mathLinks + 一键回溯诊断 / 自学破冰 / 录错题
    box.querySelectorAll('[data-open-topic]').forEach(el => {
      el.onclick = () => openKGNodeModal(stu, el.getAttribute('data-open-topic'));
    });
  }

  // 单个知识图谱节点的上下游关系详情弹窗（真正把各科前后章节串起来！）
  function openKGNodeModal(stu, topicId) {
    const info = K.getTopicNeighborhood(stu, topicId);
    if (!info) return;
    const t = info.topic;
    const stMap = {
      mastered: '<span class="badge badge-ok">已点亮掌握</span>',
      shaky: '<span class="badge badge-warn">复查巩固中</span>',
      weak: '<span class="badge badge-danger">薄弱待补</span>',
      unknown: '<span class="badge">尚未检测</span>'
    };

    openModal(`
      <div class="modal-head">
        <div style="min-width:0;">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-bottom:3px;">
            <span class="badge badge-brand">${esc(info.subjectCn)}</span>
            ${stMap[info.status] || stMap.unknown}
            <span class="badge">${t.src === 'cn-math-taxonomy' ? '课标图谱节点' : '教材主干节点'}</span>
          </div>
          <h3 class="modal-title">${esc(t.name)}</h3>
        </div>
        <button type="button" class="btn btn-sm" id="btn-kgn-close">关闭</button>
      </div>

      <div style="font-size:12px;color:var(--text-3);margin-bottom:8px;">教材定位：${esc(t.chapter || info.subjectCn)}（跨学段累计上游基石 ${info.ancestorCount} 个）</div>

      ${t.description ? `
        <div style="background:var(--surface-3);border:1px solid var(--border);border-radius:10px;padding:9px 11px;font-size:13px;margin-bottom:10px;">
          ${esc(t.description)}
          ${(t.mastery_criteria && t.mastery_criteria.length) ? `<div style="margin-top:5px;font-size:12px;color:var(--brand);"><strong>掌握标准：</strong>${esc(t.mastery_criteria.join('；'))}</div>` : ''}
        </div>
      ` : ''}

      <!-- 跨学科物理 -> 数学 mathLinks 联动 -->
      ${info.mathLinks.length ? `
        <div style="background:var(--warn-soft);border:1px solid var(--warn);border-radius:10px;padding:9px 11px;margin-bottom:10px;font-size:12.5px;">
          <strong style="color:var(--warn);">跨学科根因提示（物理用到的数学基石）：</strong>
          ${info.mathLinks.map(ml => `
            <div style="margin-top:5px;display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span>【数学·${esc(ml.name)}】${esc(ml.reason)}</span>
              <button type="button" class="btn btn-sm" data-jump-kgnode="${esc(ml.id)}">查该数学点</button>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <!-- 上游直接先修基础（顺藤摸瓜） -->
      <div style="margin-bottom:10px;">
        <div class="form-label">上游先修基础（若本节听不懂，根子往往在下面这几节）</div>
        ${info.prereqs.length ? info.prereqs.map(p => `
          <div class="list-item" style="padding:8px 10px;cursor:pointer;" data-jump-kgnode="${esc(p.id)}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong style="font-size:13px;">↑ ${esc(p.name)}</strong>
              <span class="badge ${p.strength === 'hard' ? 'badge-danger' : ''}">${p.strength === 'hard' ? '硬先修' : '软先修'}</span>
            </div>
            ${p.reason ? `<div style="font-size:11.5px;color:var(--text-2);margin-top:2px;">${esc(p.reason)}</div>` : ''}
          </div>
        `).join('') : `<div style="font-size:12px;color:var(--text-3);">本节点为该领域起点基石，无更早先修依赖。</div>`}
      </div>

      <!-- 下游受影响的高年级章节 -->
      ${info.dependents.length ? `
        <div style="margin-bottom:12px;">
          <div class="form-label">下游关联章节（本节不扎实会直接卡住后续 ${info.dependents.length} 个考点）</div>
          <div class="chip-wrap">
            ${info.dependents.slice(0, 8).map(d => `
              <button type="button" class="chip" data-jump-kgnode="${esc(d.id)}">↓ ${esc(d.name)}</button>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- 四大闭环操作 -->
      <div class="grid-2" style="margin-bottom:8px;">
        <button type="button" id="btn-kgn-diag" class="btn btn-primary">先修回溯测此点</button>
        <button type="button" id="btn-kgn-prestudy" class="btn btn-outline-brand">新课自学破冰</button>
      </div>
      <button type="button" id="btn-kgn-addm" class="btn btn-block">+ 在此知识点下录入错题</button>
    `);

    document.getElementById('btn-kgn-close').onclick = closeModal;
    document.querySelectorAll('[data-jump-kgnode]').forEach(el => {
      el.onclick = () => openKGNodeModal(stu, el.getAttribute('data-jump-kgnode'));
    });

    document.getElementById('btn-kgn-diag').onclick = () => {
      closeModal();
      openAdaptiveDiagModal(stu, info.subjectCn, [t.id], `${t.name} · 跨级先修回溯诊断`, { limit: 10 });
    };

    document.getElementById('btn-kgn-prestudy').onclick = () => {
      closeModal();
      ui.coachMode = 'selfstudy';
      const sess = {
        id: DB.uid('ss'),
        mode: 'selfstudy',
        title: `预习破冰：${t.name}`,
        messages: []
      };
      if (!Array.isArray(stu.sessions)) stu.sessions = [];
      stu.sessions.unshift(sess);
      ui.activeSessionId = sess.id;
      ui.studentTab = 's_coach';
      persist();
      renderAll();
      const inp = document.getElementById('inp-coach-msg');
      const prereqNames = info.prereqs.slice(0, 3).map(p => p.name).join('、');
      if (inp) {
        inp.value = `我想自学破冰【${info.subjectCn} · ${t.chapter} · ${t.name}】${prereqNames ? `（上游先修：${prereqNames}）` : ''}。请先出1-2道先修小问题测测我的地基，再带我推导核心原理并用反例考我！`;
      }
    };

    document.getElementById('btn-kgn-addm').onclick = () => {
      closeModal();
      openMistakeFormModal(stu, null, info.subjectCn, t.id);
    };
  }

  // DiagEngine 离线自适应先修回溯筛查实战弹窗（9076 题离线秒测 + 发现底层 Root Cause + 一键转错题攻坚）
  function openAdaptiveDiagModal(stu, subjectCn, targetIds, title, opts = {}) {
    const graph = K.getGraph();
    if (!graph || !DE) { showToast('知识图谱未就绪'); return; }

    const testableTargets = targetIds.filter(id => DE.isTestable(graph, id));
    if (!testableTargets.length) {
      showToast('该章节暂无内置离线题，已为您切到 AI 导师现场出题摸底');
      return;
    }

    let session = DE.createSession(graph, testableTargets, {
      mode: opts.mode || 'target',
      base: opts.base || [],
      limit: opts.limit || 10,
      seed: String(Date.now())
    });
    let lastFeedback = null;
    let aiExplainText = '';

    function saveSessionMasteryToStudent() {
      const updates = {};
      Object.entries(session.status || {}).forEach(([tid, stObj]) => {
        updates[tid] = { s: stObj.s, src: stObj.src };
      });
      K.syncNodeStatusAndSnapshot(stu, subjectCn, updates, DB.todayStr(0));
      persist();
    }

    function renderStep() {
      const item = lastFeedback ? null : DE.nextItem(graph, session);

      // 情况 1：刚答完一题，展示本题即时解析与先修回溯动向
      if (lastFeedback) {
        const fb = lastFeedback;
        const tp = graph.byId[fb.topicId];
        openModal(`
          <div class="modal-head">
            <h3 class="modal-title">${esc(title)}</h3>
            <button type="button" class="btn btn-sm" id="btn-dg-finish-early">查看报告</button>
          </div>
          <div style="background:${fb.correct ? 'var(--ok-soft)' : 'var(--danger-soft)'};color:${fb.correct ? 'var(--ok)' : 'var(--danger)'};padding:11px 12px;border-radius:11px;margin-bottom:10px;font-size:13.5px;">
            <strong>${fb.correct ? '回答正确！' : '这道题没答对'}</strong>
            <div style="margin-top:4px;font-size:12.5px;">
              考察节点：【${esc(tp ? tp.chapter : '')} · ${esc(tp ? tp.name : '')}】<br/>
              标准答案：<strong>${esc(fb.refAnswer)}</strong>
              ${fb.explanation ? `<br/>解析：${esc(fb.explanation)}` : ''}
            </div>
            ${fb.backtrackHint ? `<div style="margin-top:6px;font-weight:700;">🧭 ${esc(fb.backtrackHint)}</div>` : ''}
          </div>
          <button type="button" id="btn-dg-next" class="btn btn-primary btn-block" style="height:40px;">下一题 →</button>
        `);
        document.getElementById('btn-dg-finish-early').onclick = () => { lastFeedback = null; renderSummaryReport(); };
        document.getElementById('btn-dg-next').onclick = () => { lastFeedback = null; aiExplainText = ''; renderStep(); };
        return;
      }

      // 情况 2：筛查结束，生成根因薄弱点 + 拓扑补漏路径 + 一键转错题单
      if (!item) {
        renderSummaryReport();
        return;
      }

      // 情况 3：正在作答当前题目
      const tp = graph.byId[item.topicId];
      const q = item.question;
      const isBacktracking = !testableTargets.includes(item.topicId);

      openModal(`
        <div class="modal-head">
          <div style="min-width:0;">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <span class="badge badge-brand">第 ${session.answers.length + 1}/${session.limit} 题</span>
              ${isBacktracking ? '<span class="badge badge-warn">顺藤摸瓜回查先修基石</span>' : `<span class="badge">${item.attempt === 2 ? '第2题复核确认' : '节点摸底'}</span>`}
            </div>
            <div style="font-size:12px;color:var(--text-3);margin-top:3px;">${esc(tp.chapter || subjectCn)} · <strong>${esc(tp.name)}</strong></div>
          </div>
          <button type="button" class="btn btn-sm" id="btn-dg-stop">结束看报告</button>
        </div>

        <div style="background:var(--surface-3);border:1px solid var(--border);border-radius:12px;padding:12px;font-size:14.5px;line-height:1.58;margin-bottom:11px;white-space:pre-wrap;">${esc(q.prompt)}</div>

        ${(q.type === 'choice' && Array.isArray(q.choices)) ? `
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">
            ${q.choices.map(c => `
              <button type="button" class="list-item" style="text-align:left;cursor:pointer;margin:0;font-size:14px;" data-pick-choice="${esc(c.key)}">
                <strong>${esc(c.key)}.</strong> ${esc(c.text)}
              </button>
            `).join('')}
          </div>
        ` : `
          <div style="display:flex;gap:6px;margin-bottom:10px;">
            <input id="inp-dg-ans" class="input" type="text" placeholder="在草稿纸算完输入答案..." />
            <button type="button" id="btn-dg-submit" class="btn btn-primary">提交</button>
          </div>
        `}

        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <button type="button" id="btn-dg-ai-help" class="btn btn-sm btn-outline-brand">${CH.icon('spark')}<span>AI 点拨/核验此题</span></button>
          <button type="button" id="btn-dg-skip" class="btn btn-sm">不会做(追查上游先修)</button>
        </div>
        ${aiExplainText ? `<div style="background:var(--brand-soft);color:var(--brand);border-radius:9px;padding:8px 10px;margin-top:8px;font-size:12.5px;white-space:pre-wrap;">${esc(aiExplainText)}</div>` : ''}
      `);

      document.getElementById('btn-dg-stop').onclick = () => renderSummaryReport();

      function handleVerdict(isCorrect, userText) {
        const prevWeakCount = Object.values(session.status).filter(v => v.s === 'weak').length;
        session = DE.applyAnswer(graph, session, item.topicId, isCorrect ? 'correct' : 'wrong', { text: userText });
        saveSessionMasteryToStudent();

        const newSt = session.status[item.topicId] && session.status[item.topicId].s;
        let backtrackHint = '';
        if (isCorrect && item.attempt === 1) {
          backtrackHint = '首题即对！已点亮该节点并自动豁免其上游基础先修点。';
        } else if (!isCorrect && item.attempt === 1 && !newSt) {
          backtrackHint = '先别急，再出一道基础题确认是偶发粗心还是概念盲区。';
        } else if (newSt === 'weak') {
          const prereqList = (graph.prereqs[item.topicId] || []).map(p => graph.byId[p.id] && graph.byId[p.id].name).filter(Boolean);
          if (prereqList.length) {
            backtrackHint = `确认薄弱！系统正自动顺着先修链回溯检查上游基础：【${prereqList.slice(0, 2).join('、')}】`;
          }
        }

        let refAns = q.answer;
        if (q.type === 'choice' && Array.isArray(q.choices)) {
          const hit = q.choices.find(c => c.key === q.answer);
          if (hit) refAns = `${hit.key}. ${hit.text}`;
        }

        lastFeedback = {
          topicId: item.topicId,
          correct: isCorrect,
          refAnswer: refAns,
          explanation: q.explanation || '',
          backtrackHint
        };
        renderStep();
      }

      document.querySelectorAll('[data-pick-choice]').forEach(btn => {
        btn.onclick = () => {
          const key = btn.getAttribute('data-pick-choice');
          const verdict = DE.judgeQuestion(q, key);
          handleVerdict(verdict.verdict === 'correct', key);
        };
      });

      const subBtn = document.getElementById('btn-dg-submit');
      if (subBtn) {
        const ansInp = document.getElementById('inp-dg-ans');
        const submitNum = () => {
          const val = (ansInp.value || '').trim();
          if (!val) return;
          const v = DE.judgeQuestion(q, val);
          handleVerdict(v.verdict === 'correct', val);
        };
        subBtn.onclick = submitNum;
        ansInp.onkeydown = (e) => { if (e.key === 'Enter') submitNum(); };
      }

      document.getElementById('btn-dg-skip').onclick = () => {
        session = DE.applyAnswer(graph, session, item.topicId, 'skip');
        saveSessionMasteryToStudent();
        let refAns = q.answer;
        if (q.type === 'choice' && Array.isArray(q.choices)) {
          const hit = q.choices.find(c => c.key === q.answer);
          if (hit) refAns = `${hit.key}. ${hit.text}`;
        }
        lastFeedback = {
          topicId: item.topicId,
          correct: false,
          refAnswer: refAns,
          explanation: q.explanation || '',
          backtrackHint: '已标记不会做，自动压入上游先修基石进行回溯排查。'
        };
        renderStep();
      };

      const aiHelpBtn = document.getElementById('btn-dg-ai-help');
      aiHelpBtn.onclick = async () => {
        aiHelpBtn.disabled = true;
        aiHelpBtn.textContent = 'AI 分析中...';
        try {
          aiExplainText = await AI.chatInStudio(db.api, stu, 'socratic', [
            { role: 'user', text: `我正在做【${tp.name}】的诊断题：“${q.prompt}”，请给我一步关键提示（不要直接报答案），顺便检查这道题条件是否严密。` }
          ]);
          renderStep();
        } catch (err) {
          showToast(err.message);
          aiHelpBtn.disabled = false;
          aiHelpBtn.textContent = 'AI 点拨/核验此题';
        }
      };
    }

    function renderSummaryReport() {
      saveSessionMasteryToStudent();
      const sum = DE.summarize(graph, session);
      const rootNodes = sum.roots.map(r => graph.byId[r.id]).filter(Boolean);
      const pathNodes = sum.path.map(p => ({ ...p, topic: graph.byId[p.id] })).filter(p => p.topic);

      openModal(`
        <div class="modal-head">
          <h3 class="modal-title">先修回溯诊断报告（共测 ${sum.asked} 题）</h3>
          <button type="button" class="btn btn-sm" id="btn-dgr-close">完成</button>
        </div>

        <div class="grid-3" style="margin-bottom:11px;">
          <div class="stat-box">
            <div class="stat-val" style="color:var(--ok);">${sum.mastered.length}</div>
            <div class="stat-lbl">已确认掌握</div>
          </div>
          <div class="stat-box">
            <div class="stat-val" style="color:var(--warn);">${sum.shaky.length}</div>
            <div class="stat-lbl">偶发不稳</div>
          </div>
          <div class="stat-box">
            <div class="stat-val" style="color:var(--danger);">${rootNodes.length}</div>
            <div class="stat-lbl">底层根因漏洞</div>
          </div>
        </div>

        ${rootNodes.length ? `
          <div style="background:var(--danger-soft);border:1px solid var(--danger);border-radius:11px;padding:10px 12px;margin-bottom:10px;">
            <strong style="color:var(--danger);font-size:13.5px;">揪出的源头根因知识点（最该优先补的底座）：</strong>
            ${rootNodes.map(rt => `
              <div style="margin-top:6px;font-size:13px;">
                • <strong>【${esc(rt.chapter)} · ${esc(rt.name)}】</strong>：${esc(rt.description || '')}
              </div>
            `).join('')}
          </div>

          <div style="margin-bottom:11px;">
            <div class="form-label">按先修从低到高排出的靶向补漏顺序：</div>
            ${pathNodes.slice(0, 6).map((p, idx) => `
              <div style="font-size:12.5px;padding:5px 0;border-bottom:1px dashed var(--border);">
                <strong>第 ${idx + 1} 步</strong> ${p.isRoot ? '<span class="badge badge-danger">根因</span>' : '<span class="badge badge-warn">受牵连</span>'}
                ${esc(p.topic.chapter)} · <strong>${esc(p.topic.name)}</strong>
              </div>
            `).join('')}
          </div>

          <button type="button" id="btn-dgr-to-mistakes" class="btn btn-primary btn-block" style="margin-bottom:8px;">
            将 ${rootNodes.length} 个根因薄弱点一键转入错题攻坚单
          </button>
        ` : `
          <div class="empty-box" style="margin-bottom:10px;color:var(--ok);">
            本次检测范围内未发现底层薄弱根因，已点亮节点已计入本册阶段成长曲线！
          </div>
        `}

        <button type="button" id="btn-dgr-done" class="btn btn-block">返回图谱查看最新点亮进度</button>
      `);

      const finishClose = () => { closeModal(); renderAll(); };
      document.getElementById('btn-dgr-close').onclick = finishClose;
      document.getElementById('btn-dgr-done').onclick = finishClose;

      const addRootsBtn = document.getElementById('btn-dgr-to-mistakes');
      if (addRootsBtn) {
        addRootsBtn.onclick = () => {
          if (!Array.isArray(stu.mistakes)) stu.mistakes = [];
          let added = 0;
          rootNodes.forEach(rt => {
            if (stu.mistakes.some(m => m.topicId === rt.id && m.status !== 'mastered')) return;
            const dq = rt.diagnostic_question || {};
            const bankQs = graph.bank[rt.id] || [];
            const vq = bankQs[1] || bankQs[0];
            stu.mistakes.unshift({
              id: DB.uid('m'),
              subject: subjectCn,
              topicId: rt.id,
              topic: rt.name,
              cause: '前置基础知识点断层',
              cleanStem: dq.question || (vq ? vq.prompt : rt.description),
              rawErrorStep: `在先修回溯筛查中定位为底层根因薄弱点（${rt.chapter}）`,
              prereqConcept: (rt.mastery_criteria || []).join('；') || rt.description,
              photo: '',
              chatHistory: [],
              variantQuestion: vq ? `同类巩固：${vq.prompt}${vq.choices ? '\n' + vq.choices.map(c => c.key + '. ' + c.text).join('   ') : ''}` : '',
              variantAnswer: vq ? `${vq.answer}${vq.explanation ? '（' + vq.explanation + '）' : ''}` : (dq.answer || ''),
              variantAttempt: '',
              variantPassed: false,
              summaryNote: '',
              status: 'pending',
              reviewStage: 0,
              nextReviewDate: DB.todayStr(0),
              relapseCount: 0,
              createdAt: DB.todayStr(0)
            });
            added++;
          });
          persist();
          closeModal();
          ui.mistakeViewMode = 'list';
          ui.mistakeStatusFilter = 'pending';
          renderAll();
          showToast(`已将 ${added} 个根因节点加入错题攻坚库！`);
        };
      }
    }

    renderStep();
  }

  // 四步错题彻底销项详情页（有机串入课标图谱上下游节点 + 5分钟限时沙漏 + 3行问老师请教卡 + 转遮罩卡）
  function renderMistakeDetail(main, stu, m) {
    const statusLabel = m.status === 'mastered'
      ? '已彻底掌握'
      : (m.status === 'reviewing' ? `待复查（下次 ${m.nextReviewDate || '随时'}）` : '待攻克');
    const statusCls = m.status === 'mastered' ? 'badge-ok' : (m.status === 'reviewing' ? 'badge-warn' : 'badge-danger');
    const kgInfo = m.topicId ? K.getTopicNeighborhood(stu, m.topicId) : null;

    main.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
        <button type="button" id="btn-m-back" class="btn btn-sm">← 返回列表</button>
        <div class="btn-row">
          <button type="button" id="btn-m-to-cloze" class="btn btn-sm">转遮罩卡</button>
          <button type="button" id="btn-m-edit" class="btn btn-sm">编辑</button>
          <button type="button" id="btn-m-del" class="btn btn-sm btn-danger">删除</button>
        </div>
      </div>

      <!-- 第一步：病灶与课标图谱上下游溯源 -->
      <div class="card card-brand">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
          <span class="badge badge-brand">${esc(m.subject)}</span>
          <span class="badge ${statusCls}">${esc(statusLabel)}</span>
          ${m.relapseCount > 0 ? `<span class="badge badge-danger">复发 ${m.relapseCount} 次</span>` : ''}
        </div>
        <h3 class="sec-title" style="font-size:16px;">① 考点：${esc(m.topic || '未命名错题')}</h3>
        <div style="font-size:12px;color:var(--text-3);margin-top:2px;">错因归类：${esc(m.cause || '待归因')}</div>

        ${kgInfo ? `
          <div style="background:var(--brand-soft);border-radius:10px;padding:9px 11px;margin-top:8px;font-size:12.5px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
              <strong>课标图谱定位：${esc(kgInfo.topic.chapter)} · ${esc(kgInfo.topic.name)}</strong>
              <button type="button" class="btn btn-sm" id="btn-m-open-kg" style="height:26px;font-size:11.5px;">查上下游回溯</button>
            </div>
            ${kgInfo.prereqs.length ? `<div style="margin-top:4px;color:var(--text-2);">↑ 上游先修基石：${esc(kgInfo.prereqs.map(p => p.name).join('、'))}</div>` : ''}
            ${kgInfo.mathLinks.length ? `<div style="margin-top:3px;color:var(--warn);">🔗 关联数学卡点：${esc(kgInfo.mathLinks.map(x => x.name).join('、'))}</div>` : ''}
          </div>
        ` : ''}

        ${m.photo ? `<img src="${m.photo}" alt="原错题照片" class="mistake-photo" />` : ''}

        <div style="background:var(--surface-3);border:1px solid var(--border);border-radius:10px;padding:10px 12px;margin-top:8px;font-size:14px;white-space:pre-wrap;"><strong>【原题干】</strong>${esc(m.cleanStem || '（未填文字题干，请看上方照片或点编辑补充）')}</div>

        ${m.rawErrorStep ? `
          <div style="background:var(--danger-soft);color:var(--danger);border-radius:10px;padding:9px 11px;margin-top:8px;font-size:13px;">
            <strong>【当时错在哪】</strong>${esc(m.rawErrorStep)}
          </div>
        ` : ''}

        ${m.prereqConcept ? `
          <div style="background:var(--warn-soft);color:var(--warn);border-radius:10px;padding:9px 11px;margin-top:8px;font-size:13px;">
            <strong>【需补前置基础】</strong>${esc(m.prereqConcept)}
          </div>
        ` : ''}
      </div>

      <!-- 第二步：单题内嵌启发追问 + 学校老师 3 行请教卡 -->
      <div class="card">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">② 苏格拉底启发追问（卡3轮自动降维讲透）</h3>
          </div>
        </div>

        <div id="m-chat-box" class="chat-stream" style="margin-bottom:8px;">
          ${(m.chatHistory && m.chatHistory.length) ? m.chatHistory.map(ch => `
            <div class="chat-msg ${ch.role === 'user' ? 'user' : 'assistant'}">${esc(ch.content)}</div>
          `).join('') : `
            <div style="font-size:12.5px;color:var(--text-3);padding:4px 2px;">
              可输入“第一步怎么切入？”或“把前置概念给我讲讲”，AI 会针对本题带你理顺。
            </div>
          `}
        </div>

        <div style="display:flex;gap:6px;margin-bottom:8px;">
          <input id="inp-m-ask" class="input" type="text" placeholder="输入你卡住的地方..." />
          <button type="button" id="btn-m-ask" class="btn btn-primary">追问</button>
        </div>

        <button type="button" id="btn-teacher-bridge" class="btn btn-sm btn-block">
          生成「问学校任课老师的 3 行精准请教条」
        </button>
        <div id="teacher-bridge-box"></div>
      </div>

      <!-- 第三步：5分钟配速限时 + 同类变式纸笔重练 -->
      <div class="card">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">③ 同类变式纸笔验真（防看懂答案假掌握）</h3>
            <p class="sec-sub">独立在草稿纸算对才进入 2/7/15/30 天复查</p>
          </div>
          ${m.variantQuestion ? `
            <button type="button" id="btn-var-timer" class="btn btn-sm btn-warn">
              限时 <span id="var-timer-lbl">${String(Math.floor(ui.varTimerSec / 60)).padStart(2, '0')}:${String(ui.varTimerSec % 60).padStart(2, '0')}</span>
            </button>
          ` : ''}
        </div>

        ${m.variantQuestion ? `
          <div style="background:var(--brand-soft);border-radius:10px;padding:11px 12px;font-size:14px;white-space:pre-wrap;margin-bottom:10px;">${esc(m.variantQuestion)}</div>

          <div class="form-group">
            <label class="form-label" for="inp-var-ans">草稿纸算完后输入答案步骤（或拍草稿纸验步）：</label>
            <textarea id="inp-var-ans" class="textarea" placeholder="写下你的最终结果与关键步骤...">${esc(m.variantAttempt || '')}</textarea>
          </div>

          ${ui.variantScratchPhoto ? `<div style="margin-bottom:8px;"><img src="${ui.variantScratchPhoto}" alt="草稿纸" class="chat-photo" /></div>` : ''}

          <div class="btn-row" style="margin-bottom:10px;">
            <label class="btn btn-sm" style="cursor:pointer;">
              拍草稿纸
              <input id="inp-var-photo" type="file" accept="image/*" style="display:none;" />
            </label>
            <button type="button" id="btn-var-ai-check" class="btn btn-sm btn-primary">AI 批改变式</button>
            <button type="button" id="btn-var-toggle-ans" class="btn btn-sm">
              ${ui.showVariantAns ? '收起答案' : '离线对答案自评'}
            </button>
          </div>

          <div id="var-ai-feedback-box"></div>

          ${ui.showVariantAns ? `
            <div style="background:var(--surface-3);border:1px solid var(--border);border-radius:10px;padding:10px 12px;margin-top:8px;font-size:13.5px;white-space:pre-wrap;"><strong>【变式参考答案】</strong>
${esc(m.variantAnswer || '（暂无预设答案，可使用 AI 批改或点编辑补充）')}
              <div class="grid-2" style="margin-top:10px;white-space:normal;">
                <button type="button" id="btn-self-fail" class="btn btn-sm btn-danger">做错了·记复发</button>
                <button type="button" id="btn-self-pass" class="btn btn-sm btn-ok">独立做对·过关</button>
              </div>
            </div>
          ` : ''}
        ` : `
          <div class="empty-box" style="margin-bottom:8px;">本题尚未配置同类变式题。</div>
          <button type="button" id="btn-gen-variant-now" class="btn btn-outline-brand btn-block">让 AI 根据原题生成 1 道同类变式题</button>
        `}
      </div>

      <!-- 第四步：一句话避坑总结 & 真考销项点亮图谱 -->
      <div class="card">
        <h3 class="sec-title" style="margin-bottom:6px;">④ 一句话避坑铁律（自动汇入考前总结本）</h3>
        <div style="display:flex;gap:6px;margin-bottom:10px;">
          <input id="inp-m-summary" class="input" type="text" maxlength="80" placeholder="提炼触发信号 → 避坑动作..." value="${esc(m.summaryNote || '')}" />
          <button type="button" id="btn-save-summary" class="btn btn-primary">保存</button>
        </div>
        ${m.status !== 'mastered' ? `
          <button type="button" id="btn-mark-mastered" class="btn btn-ok btn-block">
            学校真考已遇同类题拿满分 · 彻底销项并点亮图谱
          </button>
        ` : `
          <button type="button" id="btn-reopen-mistake" class="btn btn-block">
            重新移回「待攻克」再练一遍
          </button>
        `}
      </div>
    `;

    function syncMistakeToKG() {
      if (!m.topicId) return;
      const kgSt = m.status === 'mastered' ? 'mastered' : (m.status === 'reviewing' ? 'shaky' : 'weak');
      K.syncNodeStatusAndSnapshot(stu, m.subject, { [m.topicId]: { s: kgSt, src: 'mistake' } }, DB.todayStr(0));
    }

    document.getElementById('btn-m-back').onclick = () => {
      stopVariantTimer();
      ui.varTimerSec = 300;
      ui.openMistakeId = '';
      renderAll();
    };

    const openKgBtn = document.getElementById('btn-m-open-kg');
    if (openKgBtn && m.topicId) {
      openKgBtn.onclick = () => openKGNodeModal(stu, m.topicId);
    }

    document.getElementById('btn-m-to-cloze').onclick = () => {
      if (!Array.isArray(stu.clozeCards)) stu.clozeCards = [];
      stu.clozeCards.unshift({
        id: DB.uid('cl'),
        subject: m.subject,
        title: m.topic,
        prompt: m.cleanStem || `回忆【${m.topic}】的核心避坑条件与公式：____`,
        answer: m.summaryNote || m.prereqConcept || m.variantAnswer || m.rawErrorStep || '见原错题解析'
      });
      persist();
      showToast('已加入「总结成长 → 遮罩自测」翻翻卡！');
    };

    document.getElementById('btn-m-edit').onclick = () => openMistakeFormModal(stu, m);
    document.getElementById('btn-m-del').onclick = () => {
      confirmAction('删除错题', `确定删除「${m.topic || m.subject}」吗？`, '确认删除', () => {
        stu.mistakes = (stu.mistakes || []).filter(x => x.id !== m.id);
        ui.openMistakeId = '';
        persist();
        renderAll();
        showToast('错题已删除');
      });
    };

    const askBtn = document.getElementById('btn-m-ask');
    const askInp = document.getElementById('inp-m-ask');
    const sendAsk = async () => {
      const q = (askInp.value || '').trim();
      if (!q) return;
      askBtn.disabled = true;
      askBtn.textContent = '思考中...';
      try {
        const reply = await AI.chatOnMistake(db.api, stu, m, q);
        if (!Array.isArray(m.chatHistory)) m.chatHistory = [];
        m.chatHistory.push({ role: 'user', content: q });
        m.chatHistory.push({ role: 'assistant', content: reply });
        persist();
        renderAll();
      } catch (err) {
        showToast(err.message);
        askBtn.disabled = false;
        askBtn.textContent = '追问';
      }
    };
    askBtn.onclick = sendAsk;
    askInp.onkeydown = (e) => { if (e.key === 'Enter') sendAsk(); };

    document.getElementById('btn-teacher-bridge').onclick = () => {
      const noteText = `${m.subject}老师您好！这道关于【${m.topic || m.subject}】的题我重做时，前置的【${m.prereqConcept || '基本概念'}】已经理顺了，但卡在【${m.rawErrorStep || m.cause || '关键条件转化'}】这一步拿不准边界，想请您花 2 分钟帮我看一眼草稿纸第 2 步思路对不对？`;
      const box = document.getElementById('teacher-bridge-box');
      box.innerHTML = `
        <div style="background:var(--surface-3);border:1px solid var(--border);border-radius:10px;padding:10px 11px;margin-top:8px;font-size:13px;">
          <div style="font-weight:700;margin-bottom:4px;">办公室 2 分钟请教话术：</div>
          <div style="color:var(--text-2);line-height:1.5;">${esc(noteText)}</div>
          <button type="button" id="btn-copy-tbridge" class="btn btn-sm btn-outline-brand" style="margin-top:7px;">复制请教话术</button>
        </div>
      `;
      document.getElementById('btn-copy-tbridge').onclick = () => copyTextSafe(noteText);
    };

    const varTimerBtn = document.getElementById('btn-var-timer');
    if (varTimerBtn) {
      varTimerBtn.onclick = () => {
        if (ui.varTimerRunning) {
          stopVariantTimer();
          showToast('已暂停限时');
          return;
        }
        if (ui.varTimerSec <= 0) ui.varTimerSec = 300;
        ui.varTimerRunning = true;
        showToast('已开启 5 分钟配速限时（超时果断做记号防考场死磕）');
        varCountdownInterval = setInterval(() => {
          ui.varTimerSec = Math.max(0, ui.varTimerSec - 1);
          const curLbl = document.getElementById('var-timer-lbl');
          if (!curLbl) { stopVariantTimer(); return; }
          curLbl.textContent = `${String(Math.floor(ui.varTimerSec / 60)).padStart(2, '0')}:${String(ui.varTimerSec % 60).padStart(2, '0')}`;
          if (ui.varTimerSec === 0) {
            stopVariantTimer();
            AI.beep(620, 0.18);
            showToast('5 分钟到！若仍卡壳请看一级提示或请教老师，切忌死磕单题！', 4000);
          }
        }, 1000);
      };
    }

    const genVarBtn = document.getElementById('btn-gen-variant-now');
    if (genVarBtn) {
      genVarBtn.onclick = async () => {
        genVarBtn.disabled = true;
        genVarBtn.textContent = 'AI 正在推演验算变式题...';
        try {
          const res = await AI.diagnoseNewMistake(db.api, stu, m.subject, m.cleanStem || m.topic, m.photo || '');
          m.variantQuestion = res.variantQuestion || '';
          m.variantAnswer = res.variantAnswer || '';
          if (!m.prereqConcept && res.prereqConcept) m.prereqConcept = res.prereqConcept;
          persist();
          renderAll();
          showToast('已生成同类变式题');
        } catch (err) {
          showToast(err.message, 4000);
          genVarBtn.disabled = false;
          genVarBtn.textContent = '让 AI 根据原题生成 1 道同类变式题';
        }
      };
    }

    const varAnsInp = document.getElementById('inp-var-ans');
    if (varAnsInp) varAnsInp.oninput = () => { m.variantAttempt = varAnsInp.value; };
    const sumLiveInp = document.getElementById('inp-m-summary');
    if (sumLiveInp) sumLiveInp.oninput = () => { m.summaryNote = sumLiveInp.value; };

    const varPhotoInp = document.getElementById('inp-var-photo');
    if (varPhotoInp) {
      varPhotoInp.onchange = async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          ui.variantScratchPhoto = await AI.compressImage(f, 1000, 0.78);
          persist();
          renderAll();
          showToast('草稿纸照片已就绪，请点「AI 批改变式」');
        } catch (err) {
          showToast(err.message);
        }
      };
    }

    const aiCheckBtn = document.getElementById('btn-var-ai-check');
    if (aiCheckBtn) {
      aiCheckBtn.onclick = async () => {
        const ansText = (document.getElementById('inp-var-ans').value || '').trim();
        if (!ansText && !ui.variantScratchPhoto) {
          showToast('请先输入答案步骤或拍草稿纸');
          return;
        }
        m.variantAttempt = ansText;
        aiCheckBtn.disabled = true;
        aiCheckBtn.textContent = '批改中...';
        try {
          const checkRes = await AI.checkVariantWork(db.api, stu, m, ansText, ui.variantScratchPhoto);
          if (checkRes.suggestedSummary && !m.summaryNote) m.summaryNote = checkRes.suggestedSummary;
          DB.advanceMistakeAfterVariant(m, Boolean(checkRes.passed), m.summaryNote);
          syncMistakeToKG();
          persist();
          const fbBox = document.getElementById('var-ai-feedback-box');
          if (fbBox) {
            fbBox.innerHTML = `
              <div style="background:${checkRes.passed ? 'var(--ok-soft)' : 'var(--warn-soft)'};color:${checkRes.passed ? 'var(--ok)' : 'var(--warn)'};padding:10px 12px;border-radius:10px;font-size:13.5px;margin-top:8px;">
                <strong>${checkRes.passed ? '变式闯关通过！已排入间隔复查并更新图谱' : '还差一点，请看批改提示：'}</strong><br/>
                ${esc(checkRes.feedback || '')}
              </div>
            `;
          }
          const sumInp = document.getElementById('inp-m-summary');
          if (sumInp && m.summaryNote) sumInp.value = m.summaryNote;
          aiCheckBtn.disabled = false;
          aiCheckBtn.textContent = 'AI 批改变式';
        } catch (err) {
          showToast(err.message);
          aiCheckBtn.disabled = false;
          aiCheckBtn.textContent = 'AI 批改变式';
        }
      };
    }

    const toggleAnsBtn = document.getElementById('btn-var-toggle-ans');
    if (toggleAnsBtn) {
      toggleAnsBtn.onclick = () => {
        const ansEl = document.getElementById('inp-var-ans');
        if (ansEl) m.variantAttempt = ansEl.value;
        const sumEl = document.getElementById('inp-m-summary');
        if (sumEl && sumEl.value.trim()) m.summaryNote = sumEl.value.trim();
        ui.showVariantAns = !ui.showVariantAns;
        renderAll();
      };
    }

    const selfPassBtn = document.getElementById('btn-self-pass');
    if (selfPassBtn) {
      selfPassBtn.onclick = () => {
        const sumVal = (document.getElementById('inp-m-summary').value || '').trim();
        DB.advanceMistakeAfterVariant(m, true, sumVal);
        syncMistakeToKG();
        persist();
        showToast(m.status === 'mastered' ? '已完成全部复查，点亮图谱！' : `过关！已排入 ${m.nextReviewDate} 复查`);
        renderAll();
      };
    }

    const selfFailBtn = document.getElementById('btn-self-fail');
    if (selfFailBtn) {
      selfFailBtn.onclick = () => {
        DB.advanceMistakeAfterVariant(m, false);
        syncMistakeToKG();
        persist();
        showToast('已记复发，明天继续巩固');
        renderAll();
      };
    }

    document.getElementById('btn-save-summary').onclick = () => {
      m.summaryNote = (document.getElementById('inp-m-summary').value || '').trim();
      persist();
      showToast('已保存至考前总结本');
    };

    const masterBtn = document.getElementById('btn-mark-mastered');
    if (masterBtn) {
      masterBtn.onclick = () => {
        const sumVal = (document.getElementById('inp-m-summary').value || '').trim();
        if (sumVal) m.summaryNote = sumVal;
        m.status = 'mastered';
        m.nextReviewDate = '';
        syncMistakeToKG();
        persist();
        showToast('已真考销项并点亮课标知识图谱节点！');
        renderAll();
      };
    }

    const reopenBtn = document.getElementById('btn-reopen-mistake');
    if (reopenBtn) {
      reopenBtn.onclick = () => {
        m.status = 'pending';
        m.reviewStage = 0;
        m.nextReviewDate = DB.todayStr(0);
        syncMistakeToKG();
        persist();
        showToast('已移回待攻克');
        renderAll();
      };
    }
  }

  // 录错题弹窗（自动或手动挂接 2264 节点课标图谱）
  function openMistakeFormModal(stu, editM, defaultSub, presetTopicId) {
    let curSub = editM ? editM.subject : (defaultSub || stu.subjects[0] || '数学');
    let curPhoto = editM ? (editM.photo || '') : '';
    const causes = C.getCausesForSubject(curSub);
    const subNodes = K.getTopicsForSubject(stu, curSub, 'current');
    let curTopicId = editM ? (editM.topicId || '') : (presetTopicId || '');

    function buildTopicOptions(nodes, selectedId) {
      return `<option value="">自动匹配最贴切课标节点</option>` + nodes.map(n =>
        `<option value="${esc(n.id)}" ${n.id === selectedId ? 'selected' : ''}>${esc(n.chapter ? n.chapter + ' · ' : '')}${esc(n.name)}</option>`
      ).join('');
    }

    const presetNode = (K.getGraph() && curTopicId) ? K.getGraph().byId[curTopicId] : null;

    openModal(`
      <div class="modal-head">
        <h3 class="modal-title">${editM ? '编辑错题档案' : '拍照 / 手动录错题'}</h3>
        <button type="button" class="btn btn-sm" id="btn-mf-close">取消</button>
      </div>

      <div class="grid-2">
        <div class="form-group">
          <label class="form-label" for="mf-sub">所属科目 *</label>
          <select id="mf-sub" class="select">
            ${stu.subjects.map(s => `<option value="${esc(s)}" ${s === curSub ? 'selected' : ''}>${esc(s)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="mf-cause">错因归类</label>
          <select id="mf-cause" class="select">
            ${causes.map(c => `<option value="${esc(c)}" ${editM && editM.cause === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="mf-kgnode">挂载课标知识图谱节点（串联上下游先修）</label>
        <select id="mf-kgnode" class="select">
          ${buildTopicOptions(subNodes, curTopicId)}
        </select>
      </div>

      <div class="form-group">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
          <label class="form-label" style="margin:0;">原错题照片（保留手写错步更准）</label>
          <label class="btn btn-sm btn-outline-brand" style="cursor:pointer;">
            拍照 / 选图
            <input id="mf-photo-inp" type="file" accept="image/*" style="display:none;" />
          </label>
        </div>
        <div id="mf-photo-preview">
          ${curPhoto ? `<img src="${curPhoto}" class="mistake-photo" alt="错题预览" />` : ''}
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="mf-stem">原题干 / 补充说明（拍了照可不填，AI 自动提取干净题干）</label>
        <textarea id="mf-stem" class="textarea" placeholder="输入题目内容，或拍完照点下方「AI 一键识题诊断」...">${esc(editM ? editM.cleanStem : '')}</textarea>
      </div>

      <button type="button" id="btn-mf-ai-diag" class="btn btn-outline-brand btn-block" style="margin-bottom:6px;">
        ${CH.icon('spark')}<span>AI 识图找错步 + 挂接课标图谱 + 出同类变式</span>
      </button>
      <div id="mf-ai-status" style="font-size:12.5px;margin-bottom:10px;line-height:1.5;"></div>

      <div class="form-group">
        <label class="form-label" for="mf-topic">具体考点名称 *</label>
        <input id="mf-topic" class="input" type="text" maxlength="40" placeholder="如：二次函数含参区间最值" value="${esc(editM ? editM.topic : (presetNode ? presetNode.name : ''))}" />
      </div>

      <div class="form-group">
        <label class="form-label" for="mf-errstep">原解错步或失分陷阱剖析</label>
        <input id="mf-errstep" class="input" type="text" placeholder="当时具体哪一步想歪或漏了条件？" value="${esc(editM ? (editM.rawErrorStep || '') : '')}" />
      </div>

      <div class="form-group">
        <label class="form-label" for="mf-prereq">需补前置基础概念</label>
        <input id="mf-prereq" class="input" type="text" placeholder="如：配方法确定对称轴" value="${esc(editM ? (editM.prereqConcept || '') : '')}" />
      </div>

      <div class="form-group">
        <label class="form-label" for="mf-var-q">同类变式验证题（AI 诊断自动生成）</label>
        <textarea id="mf-var-q" class="textarea" style="min-height:60px;" placeholder="换数或换场景的同类题...">${esc(editM ? (editM.variantQuestion || '') : '')}</textarea>
      </div>

      <div class="form-group">
        <label class="form-label" for="mf-var-a">同类变式参考答案</label>
        <input id="mf-var-a" class="input" type="text" placeholder="变式题标准答案与关键步骤" value="${esc(editM ? (editM.variantAnswer || '') : '')}" />
      </div>

      <button type="button" id="btn-mf-save" class="btn btn-primary btn-block" style="height:42px;">
        ${editM ? '保存修改' : '存入错题库并标记图谱'}
      </button>
    `);

    document.getElementById('btn-mf-close').onclick = closeModal;
    const subSel = document.getElementById('mf-sub');
    const causeSel = document.getElementById('mf-cause');
    const nodeSel = document.getElementById('mf-kgnode');

    subSel.onchange = () => {
      curSub = subSel.value;
      causeSel.innerHTML = C.getCausesForSubject(curSub).map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
      nodeSel.innerHTML = buildTopicOptions(K.getTopicsForSubject(stu, curSub, 'current'), '');
    };

    let firstHintFromAI = '';
    let clozeFromAI = null;

    document.getElementById('mf-photo-inp').onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        curPhoto = await AI.compressImage(f, 1120, 0.8);
        document.getElementById('mf-photo-preview').innerHTML = `<img src="${curPhoto}" class="mistake-photo" alt="错题预览" />`;
        showToast('照片已压缩载入');
      } catch (err) {
        showToast(err.message);
      }
    };

    const aiBtn = document.getElementById('btn-mf-ai-diag');
    const aiStatus = document.getElementById('mf-ai-status');
    aiBtn.onclick = async () => {
      const stemNote = (document.getElementById('mf-stem').value || '').trim();
      if (!curPhoto && !stemNote) {
        if (aiStatus) aiStatus.innerHTML = `<div style="background:var(--warn-soft);color:var(--warn);padding:8px 10px;border-radius:8px;">请先拍一张错题照片，或在上方题干框输入题目文字。</div>`;
        showToast('请先拍一张错题照片或在题干栏输入题目');
        return;
      }
      aiBtn.disabled = true;
      aiBtn.textContent = 'AI 分析中（约 5～25 秒）...';
      if (aiStatus) aiStatus.innerHTML = `<div style="background:var(--brand-soft);color:var(--brand);padding:8px 10px;border-radius:8px;">正在调用 <strong>${esc(db.api && db.api.visionModel || '豆包')}</strong> ${curPhoto ? '识别手写照片并' : ''}分析错步与同类变式，请稍候不要关闭窗口...</div>`;
      try {
        const res = await AI.diagnoseNewMistake(db.api, stu, subSel.value, stemNote, curPhoto);
        if (res.topic) document.getElementById('mf-topic').value = res.topic;
        if (res.cleanStem) document.getElementById('mf-stem').value = res.cleanStem;
        if (res.rawErrorStep) document.getElementById('mf-errstep').value = res.rawErrorStep;
        if (res.prereqConcept) document.getElementById('mf-prereq').value = res.prereqConcept;
        if (res.variantQuestion) document.getElementById('mf-var-q').value = res.variantQuestion;
        if (res.variantAnswer) document.getElementById('mf-var-a').value = res.variantAnswer;
        if (res.cause && Array.from(causeSel.options).some(o => o.value === res.cause)) {
          causeSel.value = res.cause;
        }
        if (res.topicId && Array.from(nodeSel.options).some(o => o.value === res.topicId)) {
          nodeSel.value = res.topicId;
        }
        firstHintFromAI = res.firstHint || '';
        if (res.clozePrompt && res.clozeAnswer) {
          clozeFromAI = { prompt: res.clozePrompt, answer: res.clozeAnswer };
        }
        if (Array.isArray(res.vocabItems) && res.vocabItems.length) {
          if (!Array.isArray(stu.vocab)) stu.vocab = [];
          res.vocabItems.forEach(vi => {
            const term = (vi && vi.term || '').trim();
            if (term && !stu.vocab.some(x => x.term === term)) {
              stu.vocab.unshift({
                id: DB.uid('vc'),
                subject: subSel.value === '语文' ? '语文' : '英语',
                term,
                note: (vi.note || '').trim(),
                createdAt: DB.todayStr(0)
              });
            }
          });
        }
        if (aiStatus) aiStatus.innerHTML = `<div style="background:var(--ok-soft);color:var(--ok);padding:8px 10px;border-radius:8px;">✓ AI 诊断完成！已自动填入考点、错步剖析、先修基础与同类变式题，请核对后点底部「存入错题库」。</div>`;
        showToast('AI 诊断与图谱定位完成，请核对后保存');
      } catch (err) {
        const msg = (err && err.message) || 'AI 诊断失败，可直接手动保存';
        if (aiStatus) aiStatus.innerHTML = `<div style="background:var(--danger-soft);color:var(--danger);padding:8px 10px;border-radius:8px;word-break:break-word;">✗ ${esc(msg)}</div>`;
        showToast(msg, 4000);
      } finally {
        aiBtn.disabled = false;
        aiBtn.innerHTML = `${CH.icon('spark')}<span>AI 识图找错步 + 挂接课标图谱 + 出同类变式</span>`;
      }
    };

    document.getElementById('btn-mf-save').onclick = () => {
      const subject = subSel.value;
      const cause = causeSel.value;
      const cleanStem = (document.getElementById('mf-stem').value || '').trim();
      let topic = (document.getElementById('mf-topic').value || '').trim();
      if (!topic) topic = cleanStem ? cleanStem.slice(0, 14) : `${subject}错题 (${DB.todayStr(0)})`;
      if (!curPhoto && !cleanStem && !editM) {
        showToast('请至少上传错题照片或输入题干');
        return;
      }

      const chosenTopicId = nodeSel.value || K.matchBestTopicId(stu, subject, topic, cleanStem);

      if (editM) {
        editM.subject = subject;
        editM.cause = cause;
        editM.topicId = chosenTopicId;
        editM.photo = curPhoto;
        editM.cleanStem = cleanStem;
        editM.topic = topic;
        editM.rawErrorStep = (document.getElementById('mf-errstep').value || '').trim();
        editM.prereqConcept = (document.getElementById('mf-prereq').value || '').trim();
        editM.variantQuestion = (document.getElementById('mf-var-q').value || '').trim();
        editM.variantAnswer = (document.getElementById('mf-var-a').value || '').trim();
      } else {
        const newM = {
          id: DB.uid('m'),
          subject,
          topicId: chosenTopicId,
          topic,
          cause,
          cleanStem,
          rawErrorStep: (document.getElementById('mf-errstep').value || '').trim(),
          prereqConcept: (document.getElementById('mf-prereq').value || '').trim(),
          photo: curPhoto,
          chatHistory: firstHintFromAI ? [{ role: 'assistant', content: firstHintFromAI }] : [],
          variantQuestion: (document.getElementById('mf-var-q').value || '').trim(),
          variantAnswer: (document.getElementById('mf-var-a').value || '').trim(),
          variantAttempt: '',
          variantPassed: false,
          summaryNote: '',
          status: 'pending',
          reviewStage: 0,
          nextReviewDate: DB.todayStr(0),
          relapseCount: 0,
          createdAt: DB.todayStr(0)
        };
        if (!Array.isArray(stu.mistakes)) stu.mistakes = [];
        stu.mistakes.unshift(newM);

        if (clozeFromAI) {
          if (!Array.isArray(stu.clozeCards)) stu.clozeCards = [];
          stu.clozeCards.unshift({
            id: DB.uid('cl'),
            subject,
            title: topic,
            prompt: clozeFromAI.prompt,
            answer: clozeFromAI.answer
          });
        }

        if (db.role === 'student') {
          ui.studentTab = 's_mistakes';
          ui.openMistakeId = newM.id;
        }
      }

      if (chosenTopicId) {
        K.syncNodeStatusAndSnapshot(stu, subject, { [chosenTopicId]: { s: 'weak', src: 'mistake' } }, DB.todayStr(0));
      }
      persist();
      closeModal();
      renderAll();
      showToast('已存入错题库并同步更新课标知识图谱');
    };
  }

  // =========================================================================
  // 学生端 Tab 3：AI 导师（启发讲题 / 语英作文升格 / 新课预习破冰 / 政史四步踩分&费曼）
  // =========================================================================
  function ensureActiveCoachSession(stu) {
    if (!Array.isArray(stu.sessions)) stu.sessions = [];
    let sess = stu.sessions.find(s => s.id === ui.activeSessionId)
      || stu.sessions.find(s => s.mode === ui.coachMode)
      || stu.sessions[0];
    if (!sess) {
      const mCfg = AI.COACH_MODES[ui.coachMode] || AI.COACH_MODES.socratic;
      sess = { id: DB.uid('ss'), mode: ui.coachMode, title: `${mCfg.label} · ${DB.todayStr(0)}`, messages: [] };
      stu.sessions.unshift(sess);
      persist();
    }
    ui.activeSessionId = sess.id;
    ui.coachMode = sess.mode || 'socratic';
    return sess;
  }

  function renderStudentCoach(main, stu) {
    const sess = ensureActiveCoachSession(stu);
    const mCfg = AI.COACH_MODES[ui.coachMode] || AI.COACH_MODES.socratic;

    main.innerHTML = `
      <div class="card">
        <div class="sec-head" style="margin-bottom:8px;">
          <h3 class="sec-title">${CH.icon('coach')}<span>AI 专项导师工坊</span></h3>
          <div class="btn-row">
            <button type="button" id="btn-new-sess" class="btn btn-sm btn-outline-brand">+ 新对话</button>
            ${stu.sessions.length > 1 ? `<button type="button" id="btn-del-sess" class="btn btn-sm">删当前</button>` : ''}
          </div>
        </div>

        <div class="chip-scroll">
          ${Object.entries(AI.COACH_MODES).map(([k, cfg]) => `
            <button type="button" class="chip ${ui.coachMode === k ? 'active' : ''}" data-cmode="${k}">
              ${esc(cfg.label)}
            </button>
          `).join('')}
        </div>

        ${stu.sessions.length > 1 ? `
          <div class="form-group" style="margin-bottom:8px;">
            <select id="sel-coach-sess" class="select" style="padding:6px 10px;font-size:13px;">
              ${stu.sessions.map(s => `<option value="${esc(s.id)}" ${s.id === sess.id ? 'selected' : ''}>${esc(s.title)} (${(s.messages || []).length}条)</option>`).join('')}
            </select>
          </div>
        ` : ''}

        <div style="background:var(--brand-soft);color:var(--brand);padding:8px 10px;border-radius:9px;font-size:12px;margin-bottom:10px;">
          <strong>方法论护栏：</strong>${esc(mCfg.rule)}
        </div>

        <div id="coach-stream" class="chat-stream" style="min-height:190px;margin-bottom:10px;">
          ${(sess.messages && sess.messages.length) ? sess.messages.map(msg => {
            const pArr = Array.isArray(msg.photos) && msg.photos.length ? msg.photos : (msg.photo ? [msg.photo] : []);
            return `<div class="chat-msg ${msg.role === 'user' ? 'user' : 'assistant'}">${esc(msg.text || '')}${pArr.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">${pArr.map(u => `<img src="${u}" class="chat-photo" style="margin-top:0;max-height:140px;max-width:${pArr.length > 1 ? '47%' : '100%'};object-fit:cover;" alt="上传图片" />`).join('')}</div>` : ''}</div>`;
          }).join('') : `
            <div class="empty-box">
              当前模式：<strong>${esc(mCfg.label)}</strong><br/>${esc(mCfg.placeholder)}<br/><span style="font-size:11.5px;color:var(--text-3);">支持一次多选/连拍最多 6 张作文页或试卷照片</span>
            </div>
          `}
        </div>

        ${ui.coachSending ? `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--brand-soft);color:var(--brand);border-radius:9px;padding:8px 10px;margin-bottom:8px;font-size:12.5px;">
            <span>正在识别分析，已用时 <strong id="coach-elapsed-lbl">${ui.coachElapsedSec}</strong> 秒（已自动关闭长思考加速）...</span>
            <button type="button" id="btn-coach-abort" class="btn btn-sm btn-danger" style="height:26px;font-size:11.5px;">停止</button>
          </div>
        ` : ''}

        ${ui.coachError ? `
          <div style="background:var(--danger-soft);color:var(--danger);border-radius:9px;padding:8px 10px;margin-bottom:8px;font-size:12.5px;word-break:break-word;">
            ✗ ${esc(ui.coachError)}
          </div>
        ` : ''}

        ${ui.coachPendingPhotos.length ? `
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
            ${ui.coachPendingPhotos.map((u, i) => `
              <div style="position:relative;">
                <img src="${u}" alt="待发图片${i + 1}" style="height:56px;width:56px;object-fit:cover;border-radius:7px;border:1px solid var(--border);display:block;" />
                <button type="button" data-rm-cphoto="${i}" style="position:absolute;top:-5px;right:-5px;width:18px;height:18px;border-radius:50%;border:none;background:var(--danger);color:#fff;font-size:11px;line-height:1;padding:0;cursor:pointer;">×</button>
              </div>
            `).join('')}
            <span style="font-size:11.5px;color:var(--text-3);">已选 ${ui.coachPendingPhotos.length}/6 张</span>
          </div>
        ` : ''}

        <div class="form-group" style="margin-bottom:8px;">
          <textarea id="inp-coach-msg" class="textarea" style="min-height:64px;" placeholder="${esc(mCfg.placeholder)}"></textarea>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <label class="btn btn-sm" style="cursor:pointer;">
            拍题/作文(可多选)
            <input id="inp-coach-photo" type="file" accept="image/*" multiple style="display:none;" />
          </label>
          <button type="button" id="btn-coach-send" class="btn btn-primary" ${ui.coachSending ? 'disabled' : ''}>
            ${ui.coachSending ? '导师分析中...' : '发送给 AI 导师'}
          </button>
        </div>
      </div>
    `;

    const streamEl = document.getElementById('coach-stream');
    if (streamEl) streamEl.scrollTop = streamEl.scrollHeight;

    main.querySelectorAll('[data-cmode]').forEach(btn => {
      btn.onclick = () => {
        const nextMode = btn.getAttribute('data-cmode');
        ui.coachMode = nextMode;
        const existing = stu.sessions.find(s => s.mode === nextMode);
        if (existing) ui.activeSessionId = existing.id;
        else {
          const cfg = AI.COACH_MODES[nextMode];
          const created = { id: DB.uid('ss'), mode: nextMode, title: `${cfg.label} · ${DB.todayStr(0)}`, messages: [] };
          stu.sessions.unshift(created);
          ui.activeSessionId = created.id;
          persist();
        }
        renderAll();
      };
    });

    const sessSel = document.getElementById('sel-coach-sess');
    if (sessSel) {
      sessSel.onchange = () => {
        ui.activeSessionId = sessSel.value;
        const picked = stu.sessions.find(s => s.id === sessSel.value);
        if (picked) ui.coachMode = picked.mode || 'socratic';
        renderAll();
      };
    }

    document.getElementById('btn-new-sess').onclick = () => {
      const cfg = AI.COACH_MODES[ui.coachMode] || AI.COACH_MODES.socratic;
      const created = { id: DB.uid('ss'), mode: ui.coachMode, title: `${cfg.label} · 对话 ${stu.sessions.length + 1}`, messages: [] };
      stu.sessions.unshift(created);
      ui.activeSessionId = created.id;
      persist();
      renderAll();
    };

    const delSessBtn = document.getElementById('btn-del-sess');
    if (delSessBtn) {
      delSessBtn.onclick = () => {
        stu.sessions = stu.sessions.filter(s => s.id !== sess.id);
        ui.activeSessionId = '';
        persist();
        renderAll();
      };
    }

    document.getElementById('inp-coach-photo').onchange = async (e) => {
      const files = Array.from((e.target.files) || []);
      if (!files.length) return;
      const remain = Math.max(0, 6 - ui.coachPendingPhotos.length);
      if (remain <= 0) { showToast('单次最多添加 6 张图片'); return; }
      try {
        for (const f of files.slice(0, remain)) {
          const dataUrl = await AI.compressImage(f, 960, 0.72);
          ui.coachPendingPhotos.push(dataUrl);
        }
        renderAll();
      } catch (err) {
        showToast(err.message);
      }
    };

    main.querySelectorAll('[data-rm-cphoto]').forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.getAttribute('data-rm-cphoto'));
        ui.coachPendingPhotos.splice(idx, 1);
        renderAll();
      };
    });

      const abortBtn = document.getElementById('btn-coach-abort');
      if (abortBtn) {
        abortBtn.onclick = () => {
          AI.abortCurrentRequest();
          stopCoachTimer();
          ui.coachSending = false;
          ui.coachError = '已手动停止本次分析。可减少图片数量或点发送重试。';
          renderAll();
        };
      }

      document.getElementById('btn-coach-send').onclick = async () => {
      if (ui.coachSending) return;
      const text = (document.getElementById('inp-coach-msg').value || '').trim();
      if (!text && !ui.coachPendingPhotos.length) {
        showToast('请输入问题或拍 1～6 张题目/作文图片');
        return;
      }
      const photosToSend = [...ui.coachPendingPhotos];
      sess.messages.push({
        role: 'user',
        text: text || (photosToSend.length > 1 ? `请结合这 ${photosToSend.length} 张图片进行完整诊断指导。` : '请结合图片进行诊断指导。'),
        photos: photosToSend
      });
      if (sess.messages.length === 1 && text) sess.title = `${mCfg.label}：${text.slice(0, 12)}`;
      ui.coachPendingPhotos = [];
      ui.coachError = '';
      ui.coachSending = true;
      ui.coachElapsedSec = 0;
      if (coachElapsedInterval) clearInterval(coachElapsedInterval);
      coachElapsedInterval = setInterval(() => {
        ui.coachElapsedSec += 1;
        const lbl = document.getElementById('coach-elapsed-lbl');
        if (lbl) lbl.textContent = String(ui.coachElapsedSec);
      }, 1000);
      persist();
      renderAll();

      try {
        const reply = await AI.chatInStudio(db.api, stu, ui.coachMode, sess.messages);
        sess.messages.push({ role: 'assistant', text: reply });
        persist();
      } catch (err) {
        ui.coachError = (err && err.message) || 'AI 导师响应失败，请检查网络或 API 配置';
        showToast(ui.coachError, 4500);
      } finally {
        stopCoachTimer();
        ui.coachSending = false;
        renderAll();
      }
    };
  }

  // =========================================================================
  // 学生端 Tab 4：总结成长（避坑总结 | 声波听写 | 遮罩自测 | 阶段成长曲线与AI复盘）
  // =========================================================================
  function renderStudentNotebook(main, stu) {
    const mistakes = stu.mistakes || [];
    const vocabList = stu.vocab || [];
    const clozeList = stu.clozeCards || [];
    const diag = DB.diagnoseStudent(stu);

    let bodyHTML = '';
    if (ui.notebookSubTab === 'summary') {
      const withNotes = mistakes.filter(m => m.summaryNote || m.prereqConcept);
      const grouped = {};
      stu.subjects.forEach(s => { grouped[s] = []; });
      withNotes.forEach(m => {
        if (!grouped[m.subject]) grouped[m.subject] = [];
        grouped[m.subject].push(m);
      });
      const activeSubs = Object.keys(grouped).filter(s => grouped[s].length > 0);

      bodyHTML = activeSubs.length ? activeSubs.map(sub => `
        <div class="card">
          <h3 class="sec-title" style="margin-bottom:8px;"><span>${esc(sub)} · 考前避坑铁律 (${grouped[sub].length}条)</span></h3>
          ${grouped[sub].map(m => `
            <div class="list-item" style="cursor:pointer;" data-nb-open-m="${esc(m.id)}">
              <div style="font-weight:700;font-size:14px;">${esc(m.topic)}</div>
              ${m.summaryNote ? `<div style="color:var(--brand);font-size:13.5px;margin-top:3px;">铁律：${esc(m.summaryNote)}</div>` : ''}
              ${m.prereqConcept ? `<div style="color:var(--text-2);font-size:12px;margin-top:2px;">先修：${esc(m.prereqConcept)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      `).join('') : `
        <div class="card"><div class="empty-box">攻克错题并写下“一句话避坑铁律”后会自动按科归档至此，考前 15 分钟翻阅最定心。</div></div>
      `;
    } else if (ui.notebookSubTab === 'vocab') {
      bodyHTML = `
        <div class="card">
          <div class="sec-head">
            <div>
              <h3 class="sec-title"><span>语英错题生词 · 自动声波报听写</span></h3>
              <p class="sec-sub">每词标准朗读 2 遍停顿 5 秒落笔，报默期间自动模糊词表</p>
            </div>
            <button type="button" id="btn-dict-toggle" class="btn btn-sm ${ui.dictating ? 'btn-danger' : 'btn-primary'}">
              ${ui.dictating ? '停止报默' : '开始报默'}
            </button>
          </div>

          <div id="dict-live-status" style="background:var(--brand-soft);color:var(--brand);padding:9px 11px;border-radius:9px;font-size:13px;margin-bottom:10px;">
            当前盲区词池共 ${vocabList.length} 词 · 点右上角「开始报默」拿起纸笔听写
          </div>

          <div class="grid-2" style="margin-bottom:7px;">
            <select id="vc-sub" class="select">
              <option value="英语">英语生词/词块</option>
              <option value="语文">语文易错字/实词</option>
            </select>
            <input id="vc-term" class="input" type="text" maxlength="40" placeholder="输入生词或文言词 *" />
          </div>
          <div style="display:flex;gap:6px;margin-bottom:12px;">
            <input id="vc-note" class="input" type="text" maxlength="80" placeholder="释义或错题原句提示" />
            <button type="button" id="btn-vc-add" class="btn btn-outline-brand">+ 添词</button>
          </div>

          <div id="vc-list-box">
            ${vocabList.length ? vocabList.map(v => `
              <div class="list-item" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <div style="min-width:0;">
                  <div style="display:flex;align-items:center;gap:6px;">
                    <span class="badge badge-brand">${esc(v.subject || '英语')}</span>
                    <strong style="font-size:14.5px;">${esc(v.term)}</strong>
                  </div>
                  ${v.note ? `<div style="font-size:12px;color:var(--text-2);margin-top:3px;">${esc(v.note)}</div>` : ''}
                </div>
                <div class="btn-row">
                  <button type="button" class="btn btn-sm" data-speak-vc="${esc(v.term)}">发音</button>
                  <button type="button" class="btn btn-sm" data-del-vc="${esc(v.id)}">删</button>
                </div>
              </div>
            `).join('') : `<div class="empty-box">词池为空。拍语英错题时 AI 会自动剥离盲区词存入此处。</div>`}
          </div>
        </div>
      `;
    } else if (ui.notebookSubTab === 'cloze') {
      bodyHTML = `
        <div class="card">
          <div class="sec-head">
            <div>
              <h3 class="sec-title"><span>核心概念/政史地生 · 遮罩主动回忆卡</span></h3>
              <p class="sec-sub">先在脑中想出挖空答案再点击色块揭晓，记忆效率远超死读书</p>
            </div>
            <button type="button" id="btn-cloze-all" class="btn btn-sm">
              ${ui.clozeRevealAll ? '全部遮盖' : '全部揭晓'}
            </button>
          </div>

          <div class="grid-2" style="margin-bottom:7px;">
            <select id="cl-sub" class="select">
              ${stu.subjects.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}
            </select>
            <input id="cl-title" class="input" type="text" maxlength="30" placeholder="考点标题 *" />
          </div>
          <div class="form-group" style="margin-bottom:7px;">
            <input id="cl-prompt" class="input" type="text" placeholder="带 ____ 挖空的自测题干 *" />
          </div>
          <div style="display:flex;gap:6px;margin-bottom:12px;">
            <input id="cl-ans" class="input" type="text" placeholder="挖空处标准答案 *" />
            <button type="button" id="btn-cl-add" class="btn btn-outline-brand">+ 制卡</button>
          </div>

          ${clozeList.length ? clozeList.map(c => {
            const shown = ui.clozeRevealAll || Boolean(ui.clozeRevealed[c.id]);
            return `
              <div class="list-item">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <div>
                    <span class="badge badge-brand">${esc(c.subject)}</span>
                    <strong style="font-size:13.8px;margin-left:4px;">${esc(c.title)}</strong>
                  </div>
                  <button type="button" class="btn btn-sm" data-del-cl="${esc(c.id)}">删</button>
                </div>
                <div style="font-size:13.5px;color:var(--text);margin-top:6px;">${esc(c.prompt)}</div>
                ${shown
                  ? `<div class="cloze-revealed" data-toggle-cl="${esc(c.id)}">✓ 答案：${esc(c.answer)}（点击重新遮盖）</div>`
                  : `<div class="cloze-mask" data-toggle-cl="${esc(c.id)}">点击揭晓遮罩答案</div>`}
              </div>
            `;
          }).join('') : `<div class="empty-box">暂无遮罩自测卡。拍错题时 AI 会自动提炼遮罩卡，也可在错题详情点「转遮罩卡」。</div>`}
        </div>
      `;
    } else {
      const subForKgCurve = ui.kgSubject || stu.subjects[0] || '数学';
      const kgSummary = K.getChapterGroups(stu, subForKgCurve, 'current', '');
      const stuReports = (stu.stageReports || []).filter(r => r.role === 'student');

      bodyHTML = `
        <div class="card">
          <div class="sec-head">
            <div>
              <h3 class="sec-title"><span>我的阶段成长曲线与 AI 复盘</span></h3>
              <p class="sec-sub">不跟别人比排名，只看自己每个阶段的课标节点点亮与薄弱点清零</p>
            </div>
            <button type="button" id="btn-export-chronicle" class="btn btn-sm">导出纪要</button>
          </div>

          <div class="chip-scroll">
            ${stu.subjects.map(s => `<button type="button" class="chip ${s === subForKgCurve ? 'active' : ''}" data-grsub="${esc(s)}">${esc(s)}</button>`).join('')}
          </div>

          <div style="background:var(--surface-3);border:1px solid var(--border);border-radius:12px;padding:10px;margin-bottom:11px;">
            ${CH.renderKGMasteryGrowthSVG(stu, subForKgCurve, kgSummary)}
          </div>

          <div class="grid-3" style="margin-bottom:12px;">
            <div class="stat-box">
              <div class="stat-val" style="color:var(--danger);">${mistakes.filter(m => m.status === 'pending').length}</div>
              <div class="stat-lbl">待攻克错题</div>
            </div>
            <div class="stat-box">
              <div class="stat-val" style="color:var(--warn);">${mistakes.filter(m => m.status === 'reviewing').length}</div>
              <div class="stat-lbl">间隔复查中</div>
            </div>
            <div class="stat-box">
              <div class="stat-val" style="color:var(--ok);">${mistakes.filter(m => m.status === 'mastered').length}</div>
              <div class="stat-lbl">真考已销项</div>
            </div>
          </div>

          <button type="button" id="btn-stu-ai-review" class="btn btn-outline-brand btn-block" style="margin-bottom:10px;">
            ${CH.icon('spark')}<span>让 AI 结合我的成长曲线做阶段鼓励与小结</span>
          </button>

          ${stuReports.length ? `
            <div class="list-item" style="border-color:var(--brand);">
              <div style="font-size:12px;color:var(--brand);font-weight:700;margin-bottom:4px;">AI 阶段成长复盘（${esc(stuReports[0].date)}）：</div>
              <div style="font-size:13px;white-space:pre-wrap;line-height:1.55;">${esc(stuReports[0].content)}</div>
            </div>
          ` : ''}
        </div>
      `;
    }

    main.innerHTML = `
      <div class="seg-bar seg-bar-4">
        <button type="button" class="seg-btn ${ui.notebookSubTab === 'summary' ? 'active' : ''}" data-nbtab="summary">避坑本</button>
        <button type="button" class="seg-btn ${ui.notebookSubTab === 'vocab' ? 'active' : ''}" data-nbtab="vocab">听写(${vocabList.length})</button>
        <button type="button" class="seg-btn ${ui.notebookSubTab === 'cloze' ? 'active' : ''}" data-nbtab="cloze">遮罩卡</button>
        <button type="button" class="seg-btn ${ui.notebookSubTab === 'growth' ? 'active' : ''}" data-nbtab="growth">成长曲线</button>
      </div>
      ${bodyHTML}
    `;

    main.querySelectorAll('[data-nbtab]').forEach(btn => {
      btn.onclick = () => {
        AI.stopVoice();
        ui.dictating = false;
        ui.notebookSubTab = btn.getAttribute('data-nbtab');
        renderAll();
      };
    });

    main.querySelectorAll('[data-nb-open-m]').forEach(el => {
      el.onclick = () => {
        ui.openMistakeId = el.getAttribute('data-nb-open-m');
        ui.studentTab = 's_mistakes';
        renderAll();
      };
    });

    // 听写交互
    const addVcBtn = document.getElementById('btn-vc-add');
    if (addVcBtn) {
      addVcBtn.onclick = () => {
        const term = (document.getElementById('vc-term').value || '').trim();
        if (!term) { showToast('请输入生词或易错词'); return; }
        stu.vocab.unshift({
          id: DB.uid('vc'),
          subject: document.getElementById('vc-sub').value,
          term,
          note: (document.getElementById('vc-note').value || '').trim(),
          createdAt: DB.todayStr(0)
        });
        persist();
        renderAll();
      };
    }
    main.querySelectorAll('[data-speak-vc]').forEach(btn => {
      btn.onclick = () => AI.speakOnce(btn.getAttribute('data-speak-vc'));
    });
    main.querySelectorAll('[data-del-vc]').forEach(btn => {
      btn.onclick = () => {
        stu.vocab = (stu.vocab || []).filter(v => v.id !== btn.getAttribute('data-del-vc'));
        persist();
        renderAll();
      };
    });

    const dictBtn = document.getElementById('btn-dict-toggle');
    if (dictBtn) {
      dictBtn.onclick = () => {
        if (!vocabList.length) { showToast('请先添加至少 1 个听写词'); return; }
        const statusEl = document.getElementById('dict-live-status');
        const listBox = document.getElementById('vc-list-box');
        if (ui.dictating) {
          AI.stopVoice();
          ui.dictating = false;
          dictBtn.textContent = '开始报默';
          dictBtn.className = 'btn btn-sm btn-primary';
          if (listBox) listBox.style.filter = 'none';
          if (statusEl) statusEl.textContent = '已停止报默，请对照下方词表批改。';
          return;
        }
        ui.dictating = true;
        dictBtn.textContent = '停止报默';
        dictBtn.className = 'btn btn-sm btn-danger';
        if (listBox) listBox.style.filter = 'blur(7px)';

        AI.runDictationSequence(
          vocabList,
          (idx, total, item, phaseText) => {
            if (statusEl) statusEl.textContent = `正在报第 ${idx + 1}/${total} 词（${item.subject || '听写'}）· ${phaseText}`;
          },
          () => {
            ui.dictating = false;
            dictBtn.textContent = '重新报默';
            dictBtn.className = 'btn btn-sm btn-primary';
            if (listBox) listBox.style.filter = 'none';
            if (statusEl) statusEl.textContent = `全部 ${vocabList.length} 个词报默完毕！请对照红笔圈改。`;
          }
        );
      };
    }

    // 遮罩卡交互
    const clozeAllBtn = document.getElementById('btn-cloze-all');
    if (clozeAllBtn) {
      clozeAllBtn.onclick = () => {
        ui.clozeRevealAll = !ui.clozeRevealAll;
        if (!ui.clozeRevealAll) ui.clozeRevealed = {};
        renderAll();
      };
    }
    main.querySelectorAll('[data-toggle-cl]').forEach(el => {
      el.onclick = () => {
        const id = el.getAttribute('data-toggle-cl');
        if (ui.clozeRevealAll) {
          ui.clozeRevealAll = false;
          clozeList.forEach(c => { if (c.id !== id) ui.clozeRevealed[c.id] = true; });
        } else {
          ui.clozeRevealed[id] = !ui.clozeRevealed[id];
        }
        renderAll();
      };
    });
    main.querySelectorAll('[data-del-cl]').forEach(btn => {
      btn.onclick = () => {
        stu.clozeCards = (stu.clozeCards || []).filter(c => c.id !== btn.getAttribute('data-del-cl'));
        persist();
        renderAll();
      };
    });
    const addClBtn = document.getElementById('btn-cl-add');
    if (addClBtn) {
      addClBtn.onclick = () => {
        const title = (document.getElementById('cl-title').value || '').trim();
        const prompt = (document.getElementById('cl-prompt').value || '').trim();
        const answer = (document.getElementById('cl-ans').value || '').trim();
        if (!title || !prompt || !answer) { showToast('请填全标题、挖空题干与答案'); return; }
        stu.clozeCards.unshift({
          id: DB.uid('cl'),
          subject: document.getElementById('cl-sub').value,
          title,
          prompt,
          answer
        });
        persist();
        renderAll();
      };
    }

    // 成长曲线交互
    main.querySelectorAll('[data-grsub]').forEach(btn => {
      btn.onclick = () => { ui.kgSubject = btn.getAttribute('data-grsub'); renderAll(); };
    });

    const stuAiRevBtn = document.getElementById('btn-stu-ai-review');
    if (stuAiRevBtn) {
      stuAiRevBtn.onclick = async () => {
        stuAiRevBtn.disabled = true;
        stuAiRevBtn.textContent = 'AI 正在汇总你的成长轨迹...';
        try {
          const content = await AI.reviewStageGrowth(db.api, stu, diag, 'student');
          stu.stageReports.unshift({ id: DB.uid('sr'), date: DB.todayStr(0), role: 'student', content });
          persist();
          renderAll();
        } catch (err) {
          showToast(err.message);
          stuAiRevBtn.disabled = false;
          stuAiRevBtn.textContent = '让 AI 结合我的成长曲线做阶段鼓励与小结';
        }
      };
    }

    const expChronBtn = document.getElementById('btn-export-chronicle');
    if (expChronBtn) {
      expChronBtn.onclick = () => {
        const gInfo = C.getGradeInfo(stu.gradeId);
        const clearedList = mistakes.filter(m => m.status === 'mastered' || m.status === 'reviewing');
        const html = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"/><title>${esc(stu.name)}_知微阶段成长纪要</title>
        <style>body{font-family:"PingFang SC","Microsoft YaHei",sans-serif;max-width:740px;margin:24px auto;padding:0 16px;color:#16221E;line-height:1.6;}
        h1{font-size:20px;border-bottom:2px solid #136350;padding-bottom:8px;}h2{font-size:16px;color:#136350;margin-top:20px;}
        .item{padding:8px 10px;border:1px solid #ddd;border-radius:8px;margin-bottom:8px;}</style></head><body>
        <h1>《知微》阶段查漏补缺与课标图谱成长纪要 · ${esc(stu.name)}（${esc(gInfo.label)}）</h1>
        <p>导出日期：${esc(DB.todayStr(0))} ｜ 阶段目标：${esc(stu.targetGoal || '稳步升学')} ｜ 累计攻克/复查错题：<strong>${clearedList.length}</strong> 道</p>
        <h2>一、 各科本学年课标知识图谱点亮进度</h2>
        ${stu.subjects.map(s => { const g = K.getChapterGroups(stu, s, 'current', ''); return `<div class="item"><strong>${esc(s)}</strong>：已点亮 ${g.masteredCnt}/${g.totalNodes} 节点（薄弱待补 ${g.weakCnt}）</div>`; }).join('')}
        <h2>二、 已沉淀的考前避坑铁律</h2>
        ${mistakes.filter(m => m.summaryNote || m.prereqConcept).map(m => `<div class="item"><strong>【${esc(m.subject)} · ${esc(m.topic)}】</strong><br/>${esc(m.summaryNote || m.prereqConcept)}</div>`).join('') || '<p>暂无记录</p>'}
        <h2>三、 历次考试成绩记录</h2>
        ${(stu.exams || []).map(ex => `<div class="item"><strong>${esc(ex.title)} (${esc(ex.date)})</strong><br/>${Object.entries(ex.scores || {}).map(([k, v]) => `${esc(k)} ${esc(v.score)}/${esc(v.full)}`).join(' ｜ ')}</div>`).join('') || '<p>暂无记录</p>'}
        </body></html>`;
        exportOrShareFile(`知微成长纪要_${stu.name}_${DB.todayStr(0)}.html`, html, 'text/html;charset=utf-8');
      };
    }
  }

  // =========================================================================
  // 家长端 Tab 1：学情雷达（黛蓝战略看板 + 全科雷达多边形 + ROI 四象限 + 早期预警 + AI 阶段成长复盘）
  // =========================================================================
  function renderParentRadar(main, stu) {
    const diag = DB.diagnoseStudent(stu);
    const logs = (stu.wellnessLogs || []).slice(0, 7);
    const avgSleep = logs.length ? (logs.reduce((s, l) => s + Number(l.sleep || 0), 0) / logs.length).toFixed(1) : stu.sleepTarget;
    const avgSport = logs.length ? Math.round(logs.reduce((s, l) => s + Number(l.sport || 0), 0) / logs.length) : stu.sportTarget;
    const parentReports = (stu.stageReports || []).filter(r => r.role === 'parent');

    main.innerHTML = `
      <!-- 1. 黛蓝家长战略总览看板 -->
      <div class="hero-card hero-card-parent">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span class="hero-pill">家长统筹参谋 · ${esc(diag.gInfo.label)}</span>
          <button type="button" id="btn-pr-edit-stu" class="hero-pill" style="cursor:pointer;">改年级/选科</button>
        </div>
        <h2 class="hero-title">${esc(stu.name)} · ${esc(stu.targetGoal || diag.stageMeta.stageGoal)}</h2>
        <div class="hero-stat-grid">
          <div class="hero-stat">
            <div class="hero-stat-val">${diag.avgRate !== null ? `${diag.avgRate}%` : '--'}</div>
            <div class="hero-stat-lbl">全科均分率</div>
          </div>
          <div class="hero-stat">
            <div class="hero-stat-val">${diag.alerts.length}</div>
            <div class="hero-stat-lbl">早期预警苗头</div>
          </div>
          <div class="hero-stat">
            <div class="hero-stat-val">${avgSleep}h·${avgSport}分</div>
            <div class="hero-stat-lbl">均睡/运动</div>
          </div>
        </div>
      </div>

      <!-- 2. AI 贯穿全环节阶段成长总复盘 -->
      <div class="card card-parent">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">${CH.icon('spark')}<span>AI 跨阶段成长对比与两周战略处方</span></h3>
            <p class="sec-sub">串联历次成绩走势、2264点课标图谱点亮率、错题清零与睡眠体测曲线综合研判</p>
          </div>
        </div>
        <button type="button" id="btn-pr-ai-stage" class="btn btn-parent btn-block">
          生成最新 AI 阶段成长对比报告
        </button>
        ${parentReports.length ? `
          <div style="background:var(--surface-3);border:1px solid var(--border);border-radius:11px;padding:10px 12px;margin-top:10px;font-size:13px;line-height:1.58;white-space:pre-wrap;"><strong>【${esc(parentReports[0].date)} 阶段诊断结论】</strong>
${esc(parentReports[0].content)}</div>
        ` : ''}
      </div>

      <!-- 3. 早期偏科与重复病灶预警清单 -->
      <div class="card ${diag.alerts.length ? 'card-danger' : ''}">
        <div class="sec-head">
          <div>
            <h3 class="sec-title"><span>早期薄弱苗头与偏科预警 (${diag.alerts.length}项)</span></h3>
            <p class="sec-sub">差距在个位数萌芽期微调最轻松，拖久必伤信心</p>
          </div>
        </div>

        ${diag.alerts.length ? diag.alerts.map(al => `
          <div class="list-item" style="border-left:4px solid ${al.level === 'red' ? 'var(--danger)' : 'var(--warn)'};">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span class="badge ${al.level === 'red' ? 'badge-danger' : 'badge-warn'}">
                ${al.level === 'red' ? '重点干预' : '早期提醒'} · ${esc(al.subject)}
              </span>
              ${al.mistakeId ? `<button type="button" class="btn btn-sm" data-al-mistake="${esc(al.mistakeId)}">看该错题</button>` : ''}
            </div>
            <div style="font-weight:700;font-size:14px;margin-top:5px;">${esc(al.title)}</div>
            <div style="font-size:12.5px;color:var(--text-2);margin-top:4px;">建议：${esc(al.advice)}</div>
          </div>
        `).join('') : `
          <div class="empty-box">
            ${(stu.exams || []).length === 0 && (stu.mistakes || []).length === 0
              ? '尚未录入考试或错题。建议先点下方「+ 录成绩」建立全科均衡基线。'
              : '当前各科均衡稳定，睡眠达标，无偏科或反复复发病灶！'}
          </div>
        `}
      </div>

      <!-- 4. 全科木桶均衡多边形雷达 SVG 图 + ROI 象限 + 全科进度明细 -->
      <div class="card">
        <div class="sec-head">
          <div>
            <h3 class="sec-title"><span>全科均衡雷达 & 课标图谱覆盖（共 ${stu.subjects.length} 科）</span></h3>
            <p class="sec-sub">绿虚线圈为个人全科均线，凹陷红点即为急需补强的偏科短板</p>
          </div>
          <button type="button" id="btn-pr-add-exam" class="btn btn-sm btn-parent">+ 录成绩</button>
        </div>

        ${CH.renderSubjectRadarSVG(diag.subjectStats, diag.avgRate)}

        ${diag.subjectStats.map(st => {
          const barW = st.pct !== null ? Math.max(6, Math.min(100, st.pct)) : 0;
          const barColor = st.status === 'red' ? 'red' : (st.status === 'yellow' ? 'yellow' : 'green');
          const kgSub = K.getChapterGroups(stu, st.subject, 'current', '');
          return `
            <div class="sub-row">
              <div class="sub-row-top">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span class="sub-name">${esc(st.subject)}</span>
                  ${st.flagText ? `<span class="badge ${st.status === 'red' ? 'badge-danger' : (st.status === 'yellow' ? 'badge-warn' : 'badge-ok')}">${esc(st.flagText)}</span>` : ''}
                </div>
                <div class="sub-meta">
                  <strong>${st.pct !== null ? `${st.pct}%` : '未录分'}</strong>
                  <span>(${esc(st.rawText)})</span>
                  ${st.delta !== null ? `<span style="color:${st.delta >= 0 ? 'var(--ok)' : 'var(--danger)'};font-weight:700;">${st.delta >= 0 ? '+' : ''}${st.delta}%</span>` : ''}
                </div>
              </div>
              <div class="bar-track" style="margin-bottom:5px;">
                <div class="bar-fill ${barColor}" style="width:${barW}%;"></div>
              </div>
              <div style="font-size:11.5px;color:var(--text-3);display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;">
                <span>课标图谱已点亮：${kgSub.masteredCnt}/${kgSub.totalNodes}</span>
                <span>待攻克：${st.pendingCnt} · 复查：${st.reviewingCnt} · 已销项：${st.masteredCnt}</span>
              </div>
            </div>
          `;
        }).join('')}

        ${!diag.stageMeta.hideScorePressure ? CH.renderROIQuadrantSVG(diag.subjectStats) : ''}
      </div>

      <!-- 5. 近期睡眠与体育中考体测阶段曲线 -->
      <div class="card">
        <h3 class="sec-title" style="margin-bottom:8px;"><span>身心睡眠红线与体测阶段曲线</span></h3>
        ${CH.renderWellnessTrendSVG(stu)}
      </div>
    `;

    document.getElementById('btn-pr-edit-stu').onclick = () => openChildFormModal(stu);
    document.getElementById('btn-pr-add-exam').onclick = () => {
      ui.parentTab = 'p_exams';
      renderAll();
      openExamFormModal(stu, null);
    };

    const aiStageBtn = document.getElementById('btn-pr-ai-stage');
    aiStageBtn.onclick = async () => {
      aiStageBtn.disabled = true;
      aiStageBtn.textContent = 'AI 正在调取四条历史曲线综合分析...';
      try {
        const content = await AI.reviewStageGrowth(db.api, stu, diag, 'parent');
        stu.stageReports.unshift({ id: DB.uid('sr'), date: DB.todayStr(0), role: 'parent', content });
        persist();
        renderAll();
        showToast('阶段成长对比报告已生成');
      } catch (err) {
        showToast(err.message);
        aiStageBtn.disabled = false;
        aiStageBtn.textContent = '生成最新 AI 阶段成长对比报告';
      }
    };

    main.querySelectorAll('[data-al-mistake]').forEach(btn => {
      btn.onclick = () => {
        db.role = 'student';
        ui.studentTab = 's_mistakes';
        ui.openMistakeId = btn.getAttribute('data-al-mistake');
        persist();
        renderAll();
      };
    });
  }

  // =========================================================================
  // 家长端 Tab 2：成绩档案（历次成绩阶段走势折线图 + 失分三盘账环形图 + AI 考后处方 + 真考销项）
  // =========================================================================
  function renderParentExams(main, stu) {
    const exams = stu.exams || [];
    const diag = DB.diagnoseStudent(stu);
    const reviewingMistakes = (stu.mistakes || []).filter(m => m.status === 'reviewing');

    main.innerHTML = `
      <!-- 1. 历次考试阶段成长折线图（直观检验查漏补缺后到底有没有涨分） -->
      <div class="card card-parent">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">${CH.icon('trend')}<span>阶段成绩走势验证（共 ${exams.length} 次考试）</span></h3>
            <p class="sec-sub">点选科目查看单科成长斜率，验证错题清零是否兑现为真实提分</p>
          </div>
          <button type="button" id="btn-add-exam" class="btn btn-sm btn-parent">+ 录入考试</button>
        </div>

        <div class="chip-scroll">
          <button type="button" class="chip ${ui.examTrendSubject === 'ALL' ? 'active' : ''}" data-etsub="ALL">全科均线</button>
          ${stu.subjects.map(s => `<button type="button" class="chip ${ui.examTrendSubject === s ? 'active' : ''}" data-etsub="${esc(s)}">${esc(s)}</button>`).join('')}
        </div>

        <div style="background:var(--surface-3);border:1px solid var(--border);border-radius:12px;padding:10px;margin-bottom:12px;">
          ${CH.renderExamStageTrendSVG(exams, ui.examTrendSubject)}
        </div>

        ${exams.length ? exams.map(ex => {
          const pm = ex.postMortem || { conceptLoss: 0, skillLoss: 0, carelessTimeLoss: 0 };
          return `
            <div class="list-item">
              <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <div style="font-weight:700;font-size:15px;">${esc(ex.title)}</div>
                <div style="font-size:12px;color:var(--text-3);">${esc(ex.date)}</div>
              </div>
              <div class="btn-row" style="margin-top:6px;">
                <button type="button" class="btn btn-sm btn-outline-brand" data-ai-ex="${esc(ex.id)}">AI处方</button>
                <button type="button" class="btn btn-sm" data-edit-ex="${esc(ex.id)}">编辑</button>
                <button type="button" class="btn btn-sm btn-danger" data-del-ex="${esc(ex.id)}">删除</button>
              </div>

              <div class="chip-wrap" style="margin-top:8px;">
                ${Object.entries(ex.scores || {}).map(([sub, sc]) => {
                  const pct = Number(sc.full) > 0 ? Math.round((Number(sc.score) / Number(sc.full)) * 100) : 0;
                  const cls = pct < 76 ? 'badge-danger' : (pct >= 88 ? 'badge-ok' : 'badge-parent');
                  return `<span class="badge ${cls}">${esc(sub)} ${esc(sc.score)}/${esc(sc.full)} (${pct}%)</span>`;
                }).join('')}
              </div>

              ${CH.renderLossDonutSVG(pm)}

              ${ex.note ? `<div style="font-size:12.5px;color:var(--text-2);margin-top:6px;">试卷备注：${esc(ex.note)}</div>` : ''}

              ${ex.aiPrescription ? `
                <div style="background:var(--parent-soft);color:var(--parent);border-radius:9px;padding:9px 11px;margin-top:8px;font-size:12.5px;white-space:pre-wrap;"><strong>【AI 考后靶向处方】</strong>
${esc(ex.aiPrescription)}</div>
              ` : ''}
            </div>
          `;
        }).join('') : `<div class="empty-box">点击右上角「+ 录入考试」批量输入各科成绩，系统立即生成全科雷达、趋势折线与三盘账环形图。</div>`}
      </div>

      <!-- 2. 真考过关核销（同步点亮课标图谱节点） -->
      <div class="card">
        <div class="sec-head">
          <div>
            <h3 class="sec-title"><span>真考过关核销（待检验 ${reviewingMistakes.length} 题）</span></h3>
            <p class="sec-sub">正式考试遇到同类题拿满分后在此核销，同步点亮课标图谱节点</p>
          </div>
        </div>
        ${reviewingMistakes.length ? reviewingMistakes.map(m => `
          <div class="list-item" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="min-width:0;">
              <span class="badge badge-brand">${esc(m.subject)}</span>
              <strong style="font-size:14px;margin-left:4px;">${esc(m.topic)}</strong>
              <div style="font-size:12px;color:var(--text-2);margin-top:2px;">计划复查日：${esc(m.nextReviewDate || '随时')}</div>
            </div>
            <button type="button" class="btn btn-sm btn-ok" data-exam-verify-m="${esc(m.id)}">真考已拿分</button>
          </div>
        `).join('') : `<div class="empty-box">暂无处于「待复查」阶段的错题。</div>`}
      </div>
    `;

    main.querySelectorAll('[data-etsub]').forEach(btn => {
      btn.onclick = () => { ui.examTrendSubject = btn.getAttribute('data-etsub'); renderAll(); };
    });

    document.getElementById('btn-add-exam').onclick = () => openExamFormModal(stu, null);

    main.querySelectorAll('[data-ai-ex]').forEach(btn => {
      btn.onclick = async () => {
        const ex = (stu.exams || []).find(x => x.id === btn.getAttribute('data-ai-ex'));
        if (!ex) return;
        btn.disabled = true;
        btn.textContent = '分析中...';
        try {
          ex.aiPrescription = await AI.diagnoseExamStrategy(db.api, stu, ex, diag);
          persist();
          renderAll();
          showToast('AI 考后靶向处方已生成');
        } catch (err) {
          showToast(err.message);
          btn.disabled = false;
          btn.textContent = 'AI处方';
        }
      };
    });

    main.querySelectorAll('[data-edit-ex]').forEach(btn => {
      btn.onclick = () => {
        const ex = (stu.exams || []).find(x => x.id === btn.getAttribute('data-edit-ex'));
        if (ex) openExamFormModal(stu, ex);
      };
    });

    main.querySelectorAll('[data-del-ex]').forEach(btn => {
      btn.onclick = () => {
        const ex = (stu.exams || []).find(x => x.id === btn.getAttribute('data-del-ex'));
        if (!ex) return;
        confirmAction('删除考试记录', `确定删除「${ex.title}」吗？`, '确认删除', () => {
          stu.exams = (stu.exams || []).filter(x => x.id !== ex.id);
          persist();
          renderAll();
          showToast('已删除');
        });
      };
    });

    main.querySelectorAll('[data-exam-verify-m]').forEach(btn => {
      btn.onclick = () => {
        const m = (stu.mistakes || []).find(x => x.id === btn.getAttribute('data-exam-verify-m'));
        if (m) {
          m.status = 'mastered';
          m.nextReviewDate = '';
          if (m.topicId) {
            K.syncNodeStatusAndSnapshot(stu, m.subject, { [m.topicId]: { s: 'mastered', src: 'exam' } }, DB.todayStr(0));
          }
          persist();
          renderAll();
          showToast(`已将「${m.topic}」核销并点亮知识图谱！`);
        }
      };
    });
  }

  function openExamFormModal(stu, editEx) {
    const gInfo = C.getGradeInfo(stu.gradeId);
    const defaultMainFull = gInfo.stage === 'senior' ? 150 : (gInfo.stage === 'junior' ? 120 : 100);
    const lastEx = (stu.exams && stu.exams[0]) || null;

    openModal(`
      <div class="modal-head">
        <h3 class="modal-title">${editEx ? '编辑考试成绩' : '录入一次考试成绩'}</h3>
        <button type="button" class="btn btn-sm" id="btn-ex-close">取消</button>
      </div>

      <div class="grid-2">
        <div class="form-group">
          <label class="form-label" for="ex-title">考试名称 *</label>
          <input id="ex-title" class="input" type="text" maxlength="40" placeholder="如：12月月考 / 期末考" value="${esc(editEx ? editEx.title : '')}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="ex-date">考试日期</label>
          <input id="ex-date" class="input" type="date" value="${esc(editEx ? editEx.date : DB.todayStr(0))}" />
        </div>
      </div>

      <label class="form-label">各科得分 / 满分（没考的科目留空）</label>
      <div style="background:var(--surface-2);border-radius:10px;padding:10px;margin-bottom:11px;">
        ${stu.subjects.map(sub => {
          const oldSc = editEx && editEx.scores && editEx.scores[sub];
          const prevFull = (lastEx && lastEx.scores && lastEx.scores[sub] && lastEx.scores[sub].full)
            || (['语文', '数学', '英语'].includes(sub) ? defaultMainFull : 100);
          return `
            <div style="display:grid;grid-template-columns:64px minmax(0,1fr) minmax(0,1fr);gap:6px;align-items:center;margin-bottom:7px;">
              <strong style="font-size:13.5px;">${esc(sub)}</strong>
              <input class="input js-ex-score" data-sub="${esc(sub)}" type="number" step="0.5" min="0" max="300" placeholder="得分" value="${oldSc ? esc(oldSc.score) : ''}" style="padding:6px 8px;" />
              <input class="input js-ex-full" data-sub="${esc(sub)}" type="number" step="1" min="10" max="300" placeholder="满分" value="${oldSc ? esc(oldSc.full) : esc(prevFull)}" style="padding:6px 8px;" />
            </div>
          `;
        }).join('')}
      </div>

      <label class="form-label">考后失分三盘账估算（选填，驱动环形处方图）</label>
      <div class="grid-3" style="margin-bottom:10px;">
        <div>
          <span style="font-size:11.5px;color:var(--text-2);">真不会(分)</span>
          <input id="ex-pm-c" class="input" type="number" min="0" value="${editEx && editEx.postMortem ? esc(editEx.postMortem.conceptLoss) : '0'}" />
        </div>
        <div>
          <span style="font-size:11.5px;color:var(--text-2);">半会卡壳(分)</span>
          <input id="ex-pm-s" class="input" type="number" min="0" value="${editEx && editEx.postMortem ? esc(editEx.postMortem.skillLoss) : '0'}" />
        </div>
        <div>
          <span style="font-size:11.5px;color:var(--text-2);">审题/配速(分)</span>
          <input id="ex-pm-t" class="input" type="number" min="0" value="${editEx && editEx.postMortem ? esc(editEx.postMortem.carelessTimeLoss) : '0'}" />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="ex-note">核心问题与老师评语（选填）</label>
        <input id="ex-note" class="input" type="text" maxlength="100" placeholder="如：数学分类讨论漏解，历史材料大题未结合材料..." value="${esc(editEx ? (editEx.note || '') : '')}" />
      </div>

      <button type="button" id="btn-ex-save" class="btn btn-parent btn-block" style="height:42px;">保存成绩并更新阶段曲线</button>
    `);

    document.getElementById('btn-ex-close').onclick = closeModal;
    document.getElementById('btn-ex-save').onclick = () => {
      const title = (document.getElementById('ex-title').value || '').trim();
      if (!title) { showToast('请输入考试名称'); return; }
      const date = document.getElementById('ex-date').value || DB.todayStr(0);
      const scores = {};
      document.querySelectorAll('.js-ex-score').forEach(inp => {
        const raw = (inp.value || '').trim();
        if (raw === '') return;
        const sub = inp.getAttribute('data-sub');
        const fullInp = document.querySelector(`.js-ex-full[data-sub="${sub}"]`);
        const sc = Number(raw);
        const fl = Math.max(1, Number(fullInp && fullInp.value) || 100);
        if (!isNaN(sc)) scores[sub] = { score: sc, full: fl };
      });
      if (!Object.keys(scores).length) { showToast('请至少填写 1 门科目得分'); return; }

      const postMortem = {
        conceptLoss: Math.max(0, Number(document.getElementById('ex-pm-c').value) || 0),
        skillLoss: Math.max(0, Number(document.getElementById('ex-pm-s').value) || 0),
        carelessTimeLoss: Math.max(0, Number(document.getElementById('ex-pm-t').value) || 0)
      };
      const note = (document.getElementById('ex-note').value || '').trim();

      if (editEx) {
        editEx.title = title;
        editEx.date = date;
        editEx.scores = scores;
        editEx.postMortem = postMortem;
        editEx.note = note;
      } else {
        if (!Array.isArray(stu.exams)) stu.exams = [];
        stu.exams.unshift({ id: DB.uid('ex'), title, date, scores, postMortem, note, aiPrescription: '' });
        stu.exams.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      }
      persist();
      closeModal();
      renderAll();
      showToast('已记入阶段成绩曲线与全科雷达');
    };
  }

  // =========================================================================
  // 家长端 Tab 3：代拍与 A4 靶向组卷打印
  // =========================================================================
  function renderParentPrint(main, stu) {
    const mistakes = stu.mistakes || [];
    if (Object.keys(ui.printSelectedIds).length === 0 && mistakes.length > 0) {
      mistakes.filter(m => m.status !== 'mastered').slice(0, 5).forEach(m => { ui.printSelectedIds[m.id] = true; });
    }
    const filtered = ui.printSubFilter === 'ALL' ? mistakes : mistakes.filter(m => m.subject === ui.printSubFilter);
    const chosenList = mistakes.filter(m => ui.printSelectedIds[m.id]);

    main.innerHTML = `
      <div class="card card-parent no-print">
        <div class="sec-head">
          <div>
            <h3 class="sec-title"><span>家长白天代拍录错题（孩子周内免碰手机）</span></h3>
            <p class="sec-sub">白天代拍入库自动挂载课标图谱，周末打印空白 A4 重练卷给孩子纸笔限时练</p>
          </div>
          <button type="button" id="btn-parent-capture" class="btn btn-sm btn-parent">+ 代拍录题</button>
        </div>
      </div>

      <div class="card no-print">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">${CH.icon('print')}<span>A4 无手写字迹靶向组卷（已选 ${chosenList.length} 题）</span></h3>
          </div>
          <div class="btn-row">
            <button type="button" id="btn-print-sel-pending" class="btn btn-sm">全选未掌握</button>
            <button type="button" id="btn-print-clear" class="btn btn-sm">清空</button>
          </div>
        </div>

        <div class="chip-scroll">
          <button type="button" class="chip ${ui.printSubFilter === 'ALL' ? 'active' : ''}" data-psub="ALL">全部 (${mistakes.length})</button>
          ${stu.subjects.map(s => `<button type="button" class="chip ${ui.printSubFilter === s ? 'active' : ''}" data-psub="${esc(s)}">${esc(s)}</button>`).join('')}
        </div>

        <div style="max-height:210px;overflow-y:auto;margin-bottom:10px;">
          ${filtered.length ? filtered.map(m => `
            <label class="task-row" style="cursor:pointer;">
              <input type="checkbox" class="task-check" data-pchk="${esc(m.id)}" ${ui.printSelectedIds[m.id] ? 'checked' : ''} />
              <div style="min-width:0;flex:1;">
                <span class="badge badge-brand">${esc(m.subject)}</span>
                <strong style="font-size:13.5px;margin-left:4px;">${esc(m.topic)}</strong>
                <div style="font-size:12px;color:var(--text-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                  ${esc(m.cleanStem || '含原题图片')}
                </div>
              </div>
            </label>
          `).join('') : `<div class="empty-box">暂无可选错题，请先代拍录入。</div>`}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:12px;margin-bottom:12px;font-size:13px;">
          <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
            <input type="checkbox" id="chk-inc-var" ${ui.printIncludeVariant ? 'checked' : ''} />
            附带同类变式题
          </label>
          <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
            <input type="checkbox" id="chk-inc-ans" ${ui.printIncludeAnswer ? 'checked' : ''} />
            卷末附答案与先修提示
          </label>
        </div>

        <div class="grid-2">
          <button type="button" id="btn-do-print" class="btn btn-parent">打印 / 存 A4 PDF</button>
          <button type="button" id="btn-export-a4-html" class="btn">发微信/电脑打印</button>
        </div>
      </div>

      <div id="a4-sheet-preview" class="a4-preview">
        ${buildA4SheetInnerHTML(stu, chosenList)}
      </div>
    `;

    document.getElementById('btn-parent-capture').onclick = () => openMistakeFormModal(stu, null);
    main.querySelectorAll('[data-psub]').forEach(btn => {
      btn.onclick = () => { ui.printSubFilter = btn.getAttribute('data-psub'); renderAll(); };
    });
    main.querySelectorAll('[data-pchk]').forEach(chk => {
      chk.onchange = () => {
        const id = chk.getAttribute('data-pchk');
        if (chk.checked) ui.printSelectedIds[id] = true;
        else delete ui.printSelectedIds[id];
        renderAll();
      };
    });
    document.getElementById('btn-print-sel-pending').onclick = () => {
      ui.printSelectedIds = {};
      mistakes.filter(m => m.status !== 'mastered').forEach(m => { ui.printSelectedIds[m.id] = true; });
      renderAll();
    };
    document.getElementById('btn-print-clear').onclick = () => { ui.printSelectedIds = {}; renderAll(); };
    document.getElementById('chk-inc-var').onchange = (e) => { ui.printIncludeVariant = e.target.checked; renderAll(); };
    document.getElementById('chk-inc-ans').onchange = (e) => { ui.printIncludeAnswer = e.target.checked; renderAll(); };

    document.getElementById('btn-do-print').onclick = () => {
      if (!chosenList.length) { showToast('请至少勾选 1 道错题'); return; }
      const jobName = `知微重练卷_${stu.name}_${DB.todayStr(0)}`;
      if (window.ZhiWeiNativeTTS && typeof window.ZhiWeiNativeTTS.printPage === 'function') {
        window.ZhiWeiNativeTTS.printPage(jobName);
      } else {
        window.print();
      }
    };

    document.getElementById('btn-export-a4-html').onclick = () => {
      if (!chosenList.length) { showToast('请至少勾选 1 道错题'); return; }
      const standalone = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"/><title>${esc(stu.name)}_靶向错题重练卷</title>
      <style>body{font-family:"PingFang SC","Microsoft YaHei",sans-serif;max-width:760px;margin:20px auto;padding:0 16px;color:#111;line-height:1.6;}
      .a4-head{border-bottom:2px solid #111;padding-bottom:8px;margin-bottom:16px;}.a4-title{margin:0;font-size:20px;}
      .a4-meta{font-size:13px;color:#444;margin-top:4px;}.a4-q-block{margin-bottom:18px;padding-bottom:14px;border-bottom:1px dashed #ccc;page-break-inside:avoid;}
      .a4-q-stem{font-size:14.5px;white-space:pre-wrap;}.a4-work-space{height:110px;border:1px dashed #bbb;border-radius:6px;margin-top:8px;padding:6px 10px;font-size:12px;color:#888;}
      .no-print-btn{padding:8px 16px;background:#214578;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:14px;margin-bottom:14px;}
      @media print{.no-print-btn{display:none;}}</style></head><body>
      <button class="no-print-btn" onclick="window.print()">点击打印此 A4 练习卷</button>
      ${buildA4SheetInnerHTML(stu, chosenList)}</body></html>`;
      exportOrShareFile(`知微重练卷_${stu.name}_${DB.todayStr(0)}.html`, standalone, 'text/html;charset=utf-8');
    };
  }

  function buildA4SheetInnerHTML(stu, chosenList) {
    const gInfo = C.getGradeInfo(stu.gradeId);
    const graph = K.getGraph();
    if (!chosenList.length) {
      return `<div style="text-align:center;color:#666;padding:18px 0;font-size:13.5px;">勾选上方错题后，此处实时生成无手写痕迹的 A4 靶向重练卷预览</div>`;
    }
    return `
      <div class="a4-head">
        <h2 class="a4-title">《知微》靶向查漏补缺重练卷 · ${esc(stu.name)}（${esc(gInfo.label)}）</h2>
        <div class="a4-meta">日期：${esc(DB.todayStr(0))} &nbsp;|&nbsp; 题量：共 ${chosenList.length} 组薄弱点（建议单题限时 5 分钟） &nbsp;|&nbsp; 复测评分：________</div>
      </div>
      ${chosenList.map((m, idx) => {
        const kn = (graph && m.topicId && graph.byId[m.topicId]) ? graph.byId[m.topicId] : null;
        return `
          <div class="a4-q-block">
            <div class="a4-q-stem"><strong>${idx + 1}. 【${esc(m.subject)} · ${esc(m.topic)}】</strong>${kn ? ` <span style="font-size:12px;color:#555;">(${esc(kn.chapter)})</span>` : ''}\n${esc(m.cleanStem || '（请对照原题图作答）')}</div>
            ${(!m.cleanStem && m.photo) ? `<img src="${m.photo}" style="max-width:100%;max-height:180px;margin-top:6px;" alt="原题图" />` : ''}
            <div class="a4-work-space">原题重做演算区（读题先圈限制词，草稿分步写清）：</div>
            ${(ui.printIncludeVariant && m.variantQuestion) ? `
              <div class="a4-q-stem" style="margin-top:10px;"><strong>【${idx + 1}-同类变式】</strong>${esc(m.variantQuestion)}</div>
              <div class="a4-work-space">同类变式独立演算区：</div>
            ` : ''}
          </div>
        `;
      }).join('')}
      ${ui.printIncludeAnswer ? `
        <div style="margin-top:20px;padding-top:12px;border-top:2px solid #222;break-inside:avoid;">
          <strong style="font-size:14.5px;">附：错因提醒、先修基石与变式参考答案</strong>
          ${chosenList.map((m, idx) => `
            <div style="font-size:12.5px;color:#333;margin-top:6px;">
              <strong>${idx + 1}. [${esc(m.subject)}·${esc(m.topic)}]</strong> 曾错因：${esc(m.cause || '')}（${esc(m.rawErrorStep || '')}）
              ${m.prereqConcept ? `<br/>需固先修：${esc(m.prereqConcept)}` : ''}
              ${m.variantAnswer ? `<br/>变式答案：${esc(m.variantAnswer)}` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
    `;
  }

  // =========================================================================
  // 家长端 Tab 4：档案设置（多孩档案 + 国内三大直连 AI + 备份同步 + 开源图谱署名）
  // =========================================================================
  function renderParentSettings(main, stu) {
    const api = db.api || {};
    const hasDemo = db.students.some(s => s.isDemo);
    const kgMeta = K.getAttributionMeta();

    main.innerHTML = `
      <div class="card card-parent">
        <div class="sec-head">
          <div>
            <h3 class="sec-title"><span>孩子成长档案管理 (${db.students.length}人)</span></h3>
            <p class="sec-sub">支持小学一年级至高中三年级多孩独立建档与跨级选科</p>
          </div>
          <button type="button" id="btn-set-add-stu" class="btn btn-sm btn-parent">+ 新增孩子</button>
        </div>

        ${db.students.map(s => {
          const g = C.getGradeInfo(s.gradeId);
          const isCur = s.id === stu.id;
          return `
            <div class="list-item" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <div style="min-width:0;">
                <div style="font-weight:700;font-size:14.5px;">
                  ${esc(s.name)}
                  <span class="badge badge-parent">${esc(g.label)}</span>
                  ${isCur ? '<span class="badge badge-ok">当前</span>' : ''}
                  ${s.isDemo ? '<span class="badge badge-warn">示例</span>' : ''}
                </div>
                <div style="font-size:12px;color:var(--text-2);margin-top:3px;">科目：${esc(s.subjects.join('、'))}</div>
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn-sm" data-edit-stu="${esc(s.id)}">编辑</button>
                <button type="button" class="btn btn-sm btn-danger" data-del-stu="${esc(s.id)}">删除</button>
              </div>
            </div>
          `;
        }).join('')}

        <div style="margin-top:10px;">
          ${hasDemo
            ? `<button type="button" id="btn-clean-demos" class="btn btn-sm btn-warn">一键清除示例体验档案</button>`
            : `<button type="button" id="btn-add-demo" class="btn btn-sm">载入初一示例体验档案</button>`}
        </div>
      </div>

      <!-- 国内三大直连 AI 引擎（严格仅保留豆包、百炼、硅基流动） -->
      <div class="card">
        <div class="sec-head">
          <div>
            <h3 class="sec-title"><span>国内直连 AI 导师配置</span></h3>
            <p class="sec-sub">密钥仅保存在您手机本机，贯穿识题、启发、变式与阶段曲线复盘</p>
          </div>
          <span class="badge ${api.apiKey ? 'badge-ok' : 'badge-warn'}">${api.apiKey ? '已填密钥' : '未配置'}</span>
        </div>

        <div class="form-group">
          <label class="form-label" for="cfg-preset">选择国内直连平台</label>
          <select id="cfg-preset" class="select">
            ${Object.entries(AI.PRESETS).map(([k, p]) => `<option value="${k}" ${api.preset === k ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="cfg-url">接口地址 (Base URL)</label>
          <input id="cfg-url" class="input" type="text" value="${esc(api.baseUrl || AI.PRESETS.ark.baseUrl)}" />
        </div>

        <div class="form-group">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <label class="form-label" for="cfg-key" style="margin:0;">API Key 密钥</label>
            <button type="button" id="btn-toggle-key-vis" class="btn btn-sm" style="height:24px;font-size:11.5px;">显示/隐藏</button>
          </div>
          <input id="cfg-key" class="input" type="password" placeholder="粘贴 ark-... 或 sk-..." value="${esc(api.apiKey || '')}" />
        </div>

        <div class="grid-2">
          <div class="form-group">
            <label class="form-label" for="cfg-tmodel">文本教学模型</label>
            <input id="cfg-tmodel" class="input" type="text" value="${esc(api.textModel || AI.PRESETS.ark.textModel)}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="cfg-vmodel">拍照识图视觉模型</label>
            <input id="cfg-vmodel" class="input" type="text" value="${esc(api.visionModel || AI.PRESETS.ark.visionModel)}" />
          </div>
        </div>

        <div class="grid-2">
          <button type="button" id="btn-save-api" class="btn btn-parent">保存配置</button>
          <button type="button" id="btn-test-api" class="btn btn-outline-brand">测试连通性</button>
        </div>
        <div id="api-test-result" style="margin-top:8px;font-size:12.5px;"></div>
      </div>

      <!-- 密码锁、完整备份与双机同步 -->
      <div class="card">
        <h3 class="sec-title" style="margin-bottom:10px;"><span>家长密码锁 & 数据容灾备份同步</span></h3>

        <div class="form-group">
          <label class="form-label" for="cfg-pin">修改家长端 4 位密码（当前：${esc(db.parentPin || '0000')}）</label>
          <div style="display:flex;gap:6px;">
            <input id="cfg-pin" class="input" type="tel" maxlength="4" placeholder="输入新 4 位数字密码" />
            <button type="button" id="btn-save-pin" class="btn">改密码</button>
          </div>
        </div>

        <div style="border-top:1px dashed var(--border);padding-top:10px;margin-top:10px;">
          <label class="form-label">整机含图完整备份（换手机或定期微信存档）</label>
          <div class="grid-2" style="margin-bottom:11px;">
            <button type="button" id="btn-export-json" class="btn">导出 .json 备份</button>
            <label class="btn" style="cursor:pointer;">
              导入 .json 恢复
              <input id="inp-import-json" type="file" accept=".json,application/json" style="display:none;" />
            </label>
          </div>

          <label class="form-label">家长与孩子双机微信同步（ZW4 同步码）</label>
          <button type="button" id="btn-gen-zw4" class="btn btn-sm btn-outline-brand" style="margin-bottom:8px;">
            生成并复制「${esc(stu.name)}」ZW4 同步码
          </button>
          <div style="display:flex;gap:6px;">
            <input id="inp-zw4-code" class="input" type="text" placeholder="粘贴对方发来的 ZW4:... 同步码" />
            <button type="button" id="btn-merge-zw4" class="btn btn-parent">合并</button>
          </div>
        </div>
      </div>

      <!-- 开源知识图谱数据底座署名 -->
      <div class="card" style="font-size:12px;color:var(--text-3);line-height:1.55;">
        <strong>内置知识图谱底座说明（共 ${kgMeta.topicCount} 节点 / ${kgMeta.edgeCount} 条先修边 / ${kgMeta.questionCount} 道离线题）：</strong><br/>
        数学、英语、物理、小学语文课标知识图谱、先修边与离线回溯诊断引擎改编整合自开源项目 <code>CPdotgithub/cn-math-taxonomy</code>（遵循 CC BY-NC 4.0 署名-非商业性使用国际许可协议，仅供家庭个人学习与非商业教学研究）；其余学科按统编/人教教材章节主干构建。
      </div>
    `;

    document.getElementById('btn-set-add-stu').onclick = () => openChildFormModal(null);
    main.querySelectorAll('[data-edit-stu]').forEach(btn => {
      btn.onclick = () => {
        const s = db.students.find(x => x.id === btn.getAttribute('data-edit-stu'));
        if (s) openChildFormModal(s);
      };
    });
    main.querySelectorAll('[data-del-stu]').forEach(btn => {
      btn.onclick = () => {
        const s = db.students.find(x => x.id === btn.getAttribute('data-del-stu'));
        if (!s) return;
        confirmAction('删除孩子档案', `确定删除「${s.name}」的全部档案吗？建议删除前先导出备份。`, '确认删除', () => {
          db.students = db.students.filter(x => x.id !== s.id);
          if (db.activeStudentId === s.id) db.activeStudentId = db.students[0] ? db.students[0].id : '';
          if (!db.students.length) db.role = 'student';
          persist();
          renderAll();
          showToast(`已删除「${s.name}」档案`);
        });
      };
    });

    const cleanDemosBtn = document.getElementById('btn-clean-demos');
    if (cleanDemosBtn) {
      cleanDemosBtn.onclick = () => {
        db.students = db.students.filter(s => !s.isDemo);
        db.activeStudentId = db.students[0] ? db.students[0].id : '';
        if (!db.students.length) db.role = 'student';
        persist();
        renderAll();
        showToast('已清除示例档案');
      };
    }

    const addDemoBtn = document.getElementById('btn-add-demo');
    if (addDemoBtn) {
      addDemoBtn.onclick = () => {
        const sample = DB.buildSampleStudent();
        db.students.push(sample);
        db.activeStudentId = sample.id;
        persist();
        renderAll();
        showToast('已载入初一示例档案');
      };
    }

    const presetSel = document.getElementById('cfg-preset');
    presetSel.onchange = () => {
      const p = AI.PRESETS[presetSel.value];
      if (!p) return;
      document.getElementById('cfg-url').value = p.baseUrl;
      document.getElementById('cfg-tmodel').value = p.textModel;
      document.getElementById('cfg-vmodel').value = p.visionModel;
    };

    document.getElementById('btn-toggle-key-vis').onclick = () => {
      const kInp = document.getElementById('cfg-key');
      kInp.type = kInp.type === 'password' ? 'text' : 'password';
    };

    function readApiForm() {
      return {
        preset: presetSel.value,
        baseUrl: (document.getElementById('cfg-url').value || '').trim(),
        apiKey: (document.getElementById('cfg-key').value || '').trim(),
        textModel: (document.getElementById('cfg-tmodel').value || '').trim(),
        visionModel: (document.getElementById('cfg-vmodel').value || '').trim()
      };
    }

    document.getElementById('btn-save-api').onclick = () => {
      db.api = readApiForm();
      persist();
      renderAll();
      showToast('AI 配置已保存');
    };

    document.getElementById('btn-test-api').onclick = async () => {
      const cfg = readApiForm();
      db.api = cfg;
      persist();
      const resBox = document.getElementById('api-test-result');
      const testBtn = document.getElementById('btn-test-api');
      testBtn.disabled = true;
      testBtn.textContent = '连接测试中...';
      resBox.innerHTML = `<span style="color:var(--text-2);">正在请求 ${esc(cfg.baseUrl)} ...</span>`;
      try {
        const reply = await AI.testConnectivity(cfg);
        resBox.innerHTML = `<div style="background:var(--ok-soft);color:var(--ok);padding:8px 10px;border-radius:8px;">连通成功！模型返回：${esc(reply)}</div>`;
      } catch (err) {
        resBox.innerHTML = `<div style="background:var(--danger-soft);color:var(--danger);padding:8px 10px;border-radius:8px;">${esc(err.message)}</div>`;
      } finally {
        testBtn.disabled = false;
        testBtn.textContent = '测试连通性';
      }
    };

    document.getElementById('btn-save-pin').onclick = () => {
      const pin = (document.getElementById('cfg-pin').value || '').trim();
      if (!/^\d{4}$/.test(pin)) { showToast('请输入 4 位纯数字密码'); return; }
      db.parentPin = pin;
      persist();
      renderAll();
      showToast(`家长端密码已更新为 ${pin}`);
    };

    document.getElementById('btn-export-json').onclick = () => {
      const safeClone = JSON.parse(JSON.stringify(db));
      exportOrShareFile(`zhiwei_v5_backup_${DB.todayStr(0)}.json`, JSON.stringify(safeClone, null, 2), 'application/json;charset=utf-8');
    };

    document.getElementById('inp-import-json').onchange = (e) => handleBackupFileImport(e.target.files && e.target.files[0]);

    document.getElementById('btn-gen-zw4').onclick = () => {
      const code = DB.exportSyncCode(stu);
      const inp = document.getElementById('inp-zw4-code');
      if (inp) inp.value = code;
      copyTextSafe(code);
    };

    document.getElementById('btn-merge-zw4').onclick = () => {
      const code = (document.getElementById('inp-zw4-code').value || '').trim();
      if (!code) { showToast('请先粘贴 ZW4: 同步码'); return; }
      try {
        const incoming = DB.importSyncCode(code);
        const idx = db.students.findIndex(s => s.id === incoming.id || s.name === incoming.name);
        if (idx >= 0) {
          db.students[idx] = DB.mergeStudent(db.students[idx], incoming);
          db.activeStudentId = db.students[idx].id;
        } else {
          db.students.push(incoming);
          db.activeStudentId = incoming.id;
        }
        persist();
        renderAll();
        showToast(`已成功合并「${incoming.name}」记录`);
      } catch (err) {
        showToast(err.message);
      }
    };
  }

  function handleBackupFileImport(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!parsed || !Array.isArray(parsed.students)) throw new Error('不是有效的知微备份文件');
        db = { ...db, ...parsed, version: 50, api: (parsed.api && parsed.api.apiKey) ? parsed.api : db.api };
        persist();
        renderAll();
        showToast(`已恢复 ${db.students.length} 份孩子档案`);
      } catch (err) {
        showToast(err.message || '导入失败');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // =========================================================================
  // 启动挂载
  // =========================================================================
  function initApp() {
    const mask = document.getElementById('modal-mask');
    if (mask) {
      mask.addEventListener('click', (e) => { if (e.target === mask) closeModal(); });
    }

    document.getElementById('btn-child-switcher').onclick = () => {
      if (!db.students.length) return;
      openChildSwitcherModal();
    };

    document.getElementById('btn-role-toggle').onclick = () => {
      AI.stopVoice();
      stopVariantTimer();
      ui.dictating = false;
      if (db.role === 'parent') {
        db.role = 'student';
        persist();
        renderAll();
        window.scrollTo(0, 0);
        showToast('已返回学生端');
      } else {
        openParentPinModal();
      }
    };

    document.getElementById('btn-theme-toggle').onclick = () => {
      db.theme = db.theme === 'dark' ? 'light' : 'dark';
      persist();
      applyThemeAndModeClasses();
    };

    renderAll();

    DB.tryRecoverFromIDB().then(recovered => {
      if (recovered && Array.isArray(recovered.students) && recovered.students.length && !db.students.length) {
        db = recovered;
        renderAll();
        showToast('已从本地容灾库自动恢复档案');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();
