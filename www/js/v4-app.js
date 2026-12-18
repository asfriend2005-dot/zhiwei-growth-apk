/* ==========================================================================
   知微 V4.0 · 核心应用控制器 (www/js/v4-app.js)
   架构铁律：
   1. 首次打开零强制假人，直接引导「登记孩子真实档案」（支持小一至高三 12 年级与自由选科）
   2. 【学生端 4 栏】与【家长端 4 栏（4位密码保护）】物理隔离，界面清爽零干扰
   3. 100% 真实增删改查 + 离线全可用 + 国内三大 AI 直连 + 原生安卓语音听写与 A4 打印分享
   ========================================================================== */
(function () {
  'use strict';

  const C = window.ZW4_CURRICULUM;
  const DB = window.ZW4_DB;
  const AI = window.ZW4_AI;

  let db = DB.loadDB();

  const ui = {
    studentTab: 's_today',      // s_today | s_mistakes | s_coach | s_notebook
    parentTab: 'p_radar',       // p_radar | p_exams | p_print | p_settings
    mistakeSubFilter: 'ALL',
    mistakeStatusFilter: 'pending', // pending | reviewing | mastered
    openMistakeId: '',
    showVariantAns: false,
    variantScratchPhoto: '',
    coachMode: 'socratic',
    activeSessionId: '',
    coachPendingPhoto: '',
    coachSending: false,
    notebookSubTab: 'summary',  // summary | vocab | progress
    dictating: false,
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
    return stu;
  }

  function persist() {
    DB.saveDB(db);
  }

  let toastTimer = null;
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
      navigator.clipboard.writeText(text).then(() => {
        showToast('已复制到剪贴板');
      }).catch(() => fallbackCopy(text));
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
  // 顶栏、主题、角色物理切换与底部导航渲染
  // =========================================================================
  function applyThemeAndModeClasses() {
    document.body.classList.toggle('theme-dark', db.theme === 'dark');
    document.body.classList.toggle('mode-parent', db.role === 'parent' && db.students.length > 0);
    const themeBtn = document.getElementById('btn-theme-toggle');
    if (themeBtn) themeBtn.textContent = db.theme === 'dark' ? '纸底' : '夜间';

    try {
      const Cap = window.Capacitor;
      if (Cap && Cap.Plugins && Cap.Plugins.StatusBar) {
        const isDark = db.theme === 'dark';
        Cap.Plugins.StatusBar.setBackgroundColor({ color: isDark ? '#161F1D' : '#FFFFFF' }).catch(() => {});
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
      roleBtn.textContent = '回学生端';
      const tabs = [
        { id: 'p_radar',    icon: '📊', label: '学情雷达' },
        { id: 'p_exams',    icon: '📈', label: '成绩档案' },
        { id: 'p_print',    icon: '🖨️', label: '代拍打印' },
        { id: 'p_settings', icon: '⚙️', label: '档案设置' }
      ];
      bottomNav.innerHTML = `<div class="bottom-nav-inner">${tabs.map(t => `
        <button type="button" class="nav-item ${ui.parentTab === t.id ? 'active' : ''}" data-ptab="${t.id}">
          <span class="nav-icon">${t.icon}</span>
          <span class="nav-lbl">${t.label}</span>
        </button>
      `).join('')}</div>`;
      bottomNav.querySelectorAll('[data-ptab]').forEach(btn => {
        btn.onclick = () => {
          AI.stopVoice();
          ui.parentTab = btn.getAttribute('data-ptab');
          renderAll();
          window.scrollTo(0, 0);
        };
      });
    } else {
      roleBtn.textContent = '家长端 🔒';
      const tabs = [
        { id: 's_today',    icon: '🌱', label: '今日' },
        { id: 's_mistakes', icon: '🎯', label: '错题本' },
        { id: 's_coach',    icon: '💡', label: 'AI辅导' },
        { id: 's_notebook', icon: '📖', label: '总结本' }
      ];
      bottomNav.innerHTML = `<div class="bottom-nav-inner">${tabs.map(t => `
        <button type="button" class="nav-item ${ui.studentTab === t.id ? 'active' : ''}" data-stab="${t.id}">
          <span class="nav-icon">${t.icon}</span>
          <span class="nav-lbl">${t.label}</span>
        </button>
      `).join('')}</div>`;
      bottomNav.querySelectorAll('[data-stab]').forEach(btn => {
        btn.onclick = () => {
          AI.stopVoice();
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
    if (db.role === 'parent') {
      if (ui.parentTab === 'p_radar') renderParentRadar(main, stu);
      else if (ui.parentTab === 'p_exams') renderParentExams(main, stu);
      else if (ui.parentTab === 'p_print') renderParentPrint(main, stu);
      else renderParentSettings(main, stu);
    } else {
      if (ui.studentTab === 's_today') renderStudentToday(main, stu);
      else if (ui.studentTab === 's_mistakes') renderStudentMistakes(main, stu);
      else if (ui.studentTab === 's_coach') renderStudentCoach(main, stu);
      else renderStudentNotebook(main, stu);
    }
  }

  // =========================================================================
  // 0. 首次打开孩子真实建档向导 & 新增/编辑孩子通用表单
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
        <label class="form-label">本学期在学科目（点击可自由增减）*</label>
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
          <label class="form-label" for="cf-sleep">每日睡眠底线 (小时)</label>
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
    main.innerHTML = `
      <div class="card card-brand">
        <div class="sec-head">
          <div>
            <h2 class="sec-title">欢迎使用《知微》· 登记孩子档案</h2>
            <p class="sec-sub">护航身心健康 · 及早发现薄弱点查漏补缺 · 稳步升入理想学校</p>
          </div>
        </div>
        <div style="background:var(--surface-2);border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:12.5px;color:var(--text-2);">
          <div>• <strong>学生端</strong>：每日睡眠运动打卡、错题拍照诊断与同类变式通关、AI 启发辅导、避坑总结与生词报听写。</div>
          <div style="margin-top:4px;">• <strong>家长端（密码锁隔离）</strong>：全科偏科预警雷达、历次成绩档案、代拍错题与打印空白 A4 重练卷、多孩档案管理。</div>
        </div>
        <div id="first-onboard-form">
          ${buildChildFormHTML(null, true)}
        </div>
        <button type="button" id="btn-create-first-stu" class="btn btn-primary btn-block" style="height:42px;font-size:15px;margin-top:4px;">
          建立孩子档案 · 进入知微
        </button>
        <div style="margin-top:12px;padding-top:12px;border-top:1px dashed var(--border);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="font-size:12px;color:var(--text-3);">想先看看效果或恢复备份？</span>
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

    const restoreInp = document.getElementById('inp-first-restore');
    restoreInp.onchange = (e) => handleBackupFileImport(e.target.files && e.target.files[0]);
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
        家长端包含全科偏科预警雷达、成绩录入、A4 重练卷打印与档案 API 设置（初始默认密码 <strong>0000</strong>）。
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
  // 学生端 Tab 1：今日（身心健康守护 + 到期薄弱题靶向推送 + 今日任务清单）
  // =========================================================================
  function renderStudentToday(main, stu) {
    const diag = DB.diagnoseStudent(stu);
    const today = diag.today;
    const examDaysLeft = stu.nextExamDate ? DB.daysBetween(today, stu.nextExamDate) : null;
    const todayTasks = (stu.tasks || []).filter(t => !t.date || t.date === today);

    main.innerHTML = `
      <!-- 阶段升学锚点横幅 -->
      <div class="card card-brand">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span class="badge badge-brand">${esc(diag.gInfo.label)} · 学生端</span>
          ${examDaysLeft !== null && examDaysLeft >= 0 ? `<span class="badge badge-warn">距下次大考 ${examDaysLeft} 天</span>` : ''}
        </div>
        <div style="font-weight:700;font-size:15px;margin-top:7px;">
          🎯 ${esc(stu.targetGoal || diag.stageMeta.stageGoal)}
        </div>
        <div style="font-size:12.5px;color:var(--text-2);margin-top:3px;">
          ${esc(diag.stageMeta.focusTip)}
        </div>
      </div>

      <!-- 1. 身心健康底盘打卡（睡眠/运动/校内负荷 -> 动态熔断限流） -->
      <div class="card ${diag.overloadProtected ? 'card-warn' : ''}">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">💚 今日身心状态（先护睡眠运动，再谈刷题）</h3>
          </div>
          <span class="badge ${diag.overloadProtected ? 'badge-warn' : 'badge-ok'}">
            ${diag.overloadProtected ? '护心减量中' : '精力达标'}
          </span>
        </div>

        <div class="grid-2" style="margin-bottom:9px;">
          <div>
            <label class="form-label" for="td-sleep">昨晚睡眠 (目标 ${stu.sleepTarget}h)</label>
            <input id="td-sleep" class="input" type="number" step="0.5" min="3" max="14" value="${esc(diag.todayLog.sleep)}" />
          </div>
          <div>
            <label class="form-label" for="td-sport">今日运动 (目标 ${stu.sportTarget}分)</label>
            <input id="td-sport" class="input" type="number" step="5" min="0" max="240" value="${esc(diag.todayLog.sport)}" />
          </div>
        </div>

        <label class="form-label">今天学校作业负担</label>
        <div class="seg-bar" id="td-hw-bar">
          <button type="button" class="seg-btn ${diag.todayLog.hwLoad === 'light' ? 'active' : ''}" data-hw="light">轻松</button>
          <button type="button" class="seg-btn ${diag.todayLog.hwLoad !== 'light' && diag.todayLog.hwLoad !== 'heavy' ? 'active' : ''}" data-hw="normal">正常</button>
          <button type="button" class="seg-btn ${diag.todayLog.hwLoad === 'heavy' ? 'active' : ''}" data-hw="heavy">作业很重</button>
        </div>

        <div style="background:${diag.overloadProtected ? 'var(--warn-soft)' : 'var(--brand-soft)'};color:${diag.overloadProtected ? 'var(--warn)' : 'var(--brand)'};padding:9px 11px;border-radius:9px;font-size:12.5px;margin-bottom:9px;">
          ${esc(diag.healthAdvice)}
        </div>

        <button type="button" id="btn-save-wellness" class="btn btn-sm btn-outline-brand">更新今日身心记录</button>
      </div>

      <!-- 2. 今日最优先查漏补缺（受身心负荷自动限流） -->
      <div class="card">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">🎯 今日靶向补漏（推 ${diag.todayRecommended.length} 题 / 待办共 ${diag.dueTotalCount} 题）</h3>
            <p class="sec-sub">小漏洞当天补只需 5 分钟，拖一个月就变成大窟窿</p>
          </div>
          <button type="button" id="btn-today-add-mistake" class="btn btn-sm btn-primary">+ 录错题</button>
        </div>

        ${diag.todayRecommended.length ? diag.todayRecommended.map(m => `
          <div class="list-item" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                <span class="badge badge-brand">${esc(m.subject)}</span>
                <span class="badge ${m.status === 'reviewing' ? 'badge-warn' : 'badge-danger'}">
                  ${m.status === 'reviewing' ? '到期复查' : '待攻克'}
                </span>
                ${m.relapseCount > 0 ? `<span class="badge badge-danger">复发${m.relapseCount}次</span>` : ''}
              </div>
              <div style="font-weight:700;font-size:14px;margin-top:4px;">${esc(m.topic || '未命名错题')}</div>
              <div style="font-size:12px;color:var(--text-2);margin-top:2px;">错因：${esc(m.cause || '待分析')}</div>
            </div>
            <button type="button" class="btn btn-sm btn-primary" data-jump-mistake="${esc(m.id)}">去攻克</button>
          </div>
        `).join('') : `
          <div class="empty-box">
            🎉 太棒了！今天没有急需攻克或到期复查的错题。<br/>日常作业或测验一旦发现卡壳错题，点右上角「+ 录错题」及时揪出病灶。
          </div>
        `}
      </div>

      <!-- 3. 今日学习与习惯任务清单 -->
      <div class="card">
        <div class="sec-head">
          <h3 class="sec-title">✅ 今日学习与运动打卡清单</h3>
          <span class="badge">${todayTasks.filter(t => t.done).length}/${todayTasks.length} 已完成</span>
        </div>

        <div style="display:flex;gap:6px;margin-bottom:10px;">
          <input id="inp-new-task" class="input" type="text" maxlength="50" placeholder="添加任务（如：完成数学作业 / 跳绳35分钟）" />
          <button type="button" id="btn-add-task" class="btn btn-primary">添加</button>
        </div>

        ${todayTasks.length ? `
          <div>
            ${todayTasks.map(tk => `
              <div class="task-row">
                <input type="checkbox" class="task-check" data-toggle-task="${esc(tk.id)}" ${tk.done ? 'checked' : ''} />
                <span class="task-title ${tk.done ? 'done' : ''}">${esc(tk.title)}</span>
                <button type="button" class="btn btn-sm" data-del-task="${esc(tk.id)}">删除</button>
              </div>
            `).join('')}
          </div>
        ` : `<div class="empty-box">暂无今日自定义任务，可在上方输入框随手添加。</div>`}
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
      if (!Array.isArray(stu.wellnessLogs)) stu.wellnessLogs = [];
      const existing = stu.wellnessLogs.find(l => l.date === today);
      if (existing) {
        existing.sleep = sleep;
        existing.sport = sport;
        existing.hwLoad = pickedHw;
      } else {
        stu.wellnessLogs.unshift({ date: today, sleep, sport, hwLoad: pickedHw });
      }
      persist();
      renderAll();
      showToast('今日睡眠、运动与作业负荷已保存');
    };

    document.getElementById('btn-today-add-mistake').onclick = () => openMistakeFormModal(stu, null);

    main.querySelectorAll('[data-jump-mistake]').forEach(btn => {
      btn.onclick = () => {
        ui.openMistakeId = btn.getAttribute('data-jump-mistake');
        ui.showVariantAns = false;
        ui.variantScratchPhoto = '';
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
        if (t) {
          t.done = chk.checked;
          persist();
          renderAll();
        }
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
  // 学生端 Tab 2：错题本（列表筛选 + 拍照AI结构化录题 + 四步彻底销项详情）
  // =========================================================================
  function renderStudentMistakes(main, stu) {
    if (ui.openMistakeId) {
      const target = (stu.mistakes || []).find(m => m.id === ui.openMistakeId);
      if (target) {
        renderMistakeDetail(main, stu, target);
        return;
      }
      ui.openMistakeId = '';
    }

    const mistakes = stu.mistakes || [];
    const subFiltered = ui.mistakeSubFilter === 'ALL'
      ? mistakes
      : mistakes.filter(m => m.subject === ui.mistakeSubFilter);

    const cntPending = subFiltered.filter(m => m.status === 'pending').length;
    const cntReviewing = subFiltered.filter(m => m.status === 'reviewing').length;
    const cntMastered = subFiltered.filter(m => m.status === 'mastered').length;
    const list = subFiltered.filter(m => m.status === ui.mistakeStatusFilter);

    main.innerHTML = `
      <div class="card">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">🎯 错题查漏库（共 ${mistakes.length} 题）</h3>
            <p class="sec-sub">每道错题必须过「同类变式 + 间隔复查」才算真消灭</p>
          </div>
          <button type="button" id="btn-add-mistake" class="btn btn-sm btn-primary">+ 录错题</button>
        </div>

        <!-- 科目横向无折行滑动栏（完整展示孩子全部在学科目） -->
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

        <!-- 三态生命周期分段 -->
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

        ${list.length ? list.map(m => `
          <div class="list-item" style="cursor:pointer;" data-open-m="${esc(m.id)}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                <span class="badge badge-brand">${esc(m.subject)}</span>
                <span class="badge">${esc(m.cause || '待归因')}</span>
                ${m.relapseCount > 0 ? `<span class="badge badge-danger">复发${m.relapseCount}次</span>` : ''}
              </div>
              <span style="font-size:12px;color:var(--brand);font-weight:600;white-space:nowrap;">详情 →</span>
            </div>
            <div style="font-weight:700;font-size:14.5px;margin-top:5px;">${esc(m.topic || '未命名考点')}</div>
            <div style="font-size:13px;color:var(--text-2);margin-top:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
              ${esc(m.cleanStem || m.rawErrorStep || '点击查看原题图片与变式训练')}
            </div>
            ${m.status === 'reviewing' && m.nextReviewDate ? `
              <div style="font-size:11.5px;color:var(--warn);margin-top:5px;">
                ⏰ 第 ${(m.reviewStage || 0) + 1}/4 轮间隔复查日期：${esc(m.nextReviewDate)}
              </div>
            ` : ''}
            ${m.summaryNote ? `
              <div style="font-size:12px;color:var(--ok);margin-top:4px;">📌 总结：${esc(m.summaryNote)}</div>
            ` : ''}
          </div>
        `).join('') : `
          <div class="empty-box">
            当前分类下暂无错题。<br/>点击右上角「+ 录错题」可拍照让 AI 自动识题找病灶并生成同类变式，也可纯离线手动录入。
          </div>
        `}
      </div>
    `;

    document.getElementById('btn-add-mistake').onclick = () => {
      const defSub = ui.mistakeSubFilter !== 'ALL' ? ui.mistakeSubFilter : stu.subjects[0];
      openMistakeFormModal(stu, null, defSub);
    };

    main.querySelectorAll('[data-msub]').forEach(btn => {
      btn.onclick = () => {
        ui.mistakeSubFilter = btn.getAttribute('data-msub');
        renderAll();
      };
    });

    main.querySelectorAll('[data-mstat]').forEach(btn => {
      btn.onclick = () => {
        ui.mistakeStatusFilter = btn.getAttribute('data-mstat');
        renderAll();
      };
    });

    main.querySelectorAll('[data-open-m]').forEach(card => {
      card.onclick = () => {
        ui.openMistakeId = card.getAttribute('data-open-m');
        ui.showVariantAns = false;
        ui.variantScratchPhoto = '';
        renderAll();
        window.scrollTo(0, 0);
      };
    });
  }

  // 四步错题彻底销项详情页
  function renderMistakeDetail(main, stu, m) {
    const statusLabel = m.status === 'mastered'
      ? '已彻底掌握'
      : (m.status === 'reviewing' ? `待复查（下次 ${m.nextReviewDate || '随时'}）` : '待攻克');
    const statusCls = m.status === 'mastered' ? 'badge-ok' : (m.status === 'reviewing' ? 'badge-warn' : 'badge-danger');

    main.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
        <button type="button" id="btn-m-back" class="btn btn-sm">← 返回错题本</button>
        <div class="btn-row">
          <button type="button" id="btn-m-edit" class="btn btn-sm">编辑</button>
          <button type="button" id="btn-m-del" class="btn btn-sm btn-danger">删除</button>
        </div>
      </div>

      <!-- 第一步：原题、错步病灶与前置概念溯源 -->
      <div class="card card-brand">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
          <span class="badge badge-brand">${esc(m.subject)}</span>
          <span class="badge ${statusCls}">${esc(statusLabel)}</span>
          <span class="badge">${esc(m.cause || '待归因')}</span>
          ${m.relapseCount > 0 ? `<span class="badge badge-danger">复发 ${m.relapseCount} 次</span>` : ''}
        </div>
        <h3 class="sec-title" style="font-size:16px;">① 考点：${esc(m.topic || '未命名错题')}</h3>

        ${m.photo ? `<img src="${m.photo}" alt="原错题照片" class="mistake-photo" />` : ''}

        <div style="background:var(--surface-2);border-radius:10px;padding:10px 12px;margin-top:8px;font-size:14px;white-space:pre-wrap;"><strong>【原题干】</strong>${esc(m.cleanStem || '（未填文字题干，请看上方照片或点编辑补充）')}</div>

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

      <!-- 第二步：单题内嵌多轮启发追问 -->
      <div class="card">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">② 还没彻底想通？追问 AI 教练</h3>
            <p class="sec-sub">先启发你自己想通；若连续卡壳会自动退回前置概念完整讲透</p>
          </div>
        </div>

        <div id="m-chat-box" class="chat-stream" style="margin-bottom:8px;">
          ${(m.chatHistory && m.chatHistory.length) ? m.chatHistory.map(ch => `
            <div class="chat-msg ${ch.role === 'user' ? 'user' : 'assistant'}">${esc(ch.content)}</div>
          `).join('') : `
            <div style="font-size:12.5px;color:var(--text-3);padding:6px 2px;">
              可输入“第一步为什么这么想？”或“把前置概念给我讲讲”，AI 会针对这道题一步步带你理顺。
            </div>
          `}
        </div>

        <div style="display:flex;gap:6px;">
          <input id="inp-m-ask" class="input" type="text" placeholder="输入你卡住的地方..." />
          <button type="button" id="btn-m-ask" class="btn btn-primary">追问</button>
        </div>
      </div>

      <!-- 第三步：同类变式纸笔验真（防看懂答案假掌握） -->
      <div class="card">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">③ 同类变式纸笔重练（过关才进入复查）</h3>
            <p class="sec-sub">光看懂原题答案不算会，独立在草稿纸做对同类变式才算补上漏洞</p>
          </div>
        </div>

        ${m.variantQuestion ? `
          <div style="background:var(--brand-soft);border-radius:10px;padding:11px 12px;font-size:14px;white-space:pre-wrap;margin-bottom:10px;">${esc(m.variantQuestion)}</div>

          <div class="form-group">
            <label class="form-label" for="inp-var-ans">在草稿纸算完后，输入你的答案或关键步骤（也可拍草稿纸）：</label>
            <textarea id="inp-var-ans" class="textarea" placeholder="写下你的最终结果与关键步骤...">${esc(m.variantAttempt || '')}</textarea>
          </div>

          ${ui.variantScratchPhoto ? `
            <div style="margin-bottom:8px;">
              <img src="${ui.variantScratchPhoto}" alt="草稿纸照片" class="chat-photo" />
            </div>
          ` : ''}

          <div class="btn-row" style="margin-bottom:10px;">
            <label class="btn btn-sm" style="cursor:pointer;">
              📷 拍草稿纸
              <input id="inp-var-photo" type="file" accept="image/*" style="display:none;" />
            </label>
            <button type="button" id="btn-var-ai-check" class="btn btn-sm btn-primary">🤖 AI 批改变式</button>
            <button type="button" id="btn-var-toggle-ans" class="btn btn-sm">
              ${ui.showVariantAns ? '隐藏参考答案' : '离线对答案自评'}
            </button>
          </div>

          <div id="var-ai-feedback-box"></div>

          ${ui.showVariantAns ? `
            <div style="background:var(--surface-2);border-radius:10px;padding:10px 12px;margin-top:8px;font-size:13.5px;white-space:pre-wrap;"><strong>【变式参考答案与解析】</strong>
${esc(m.variantAnswer || '（暂无预设答案，可使用 AI 批改或点右上角编辑补充）')}
              <div class="grid-2" style="margin-top:10px;white-space:normal;">
                <button type="button" id="btn-self-fail" class="btn btn-sm btn-danger">✗ 做错了·明天重练</button>
                <button type="button" id="btn-self-pass" class="btn btn-sm btn-ok">✓ 独立做对·过关</button>
              </div>
            </div>
          ` : ''}
        ` : `
          <div class="empty-box" style="margin-bottom:8px;">
            本题尚未配置同类变式题。可点击下方按钮让 AI 自动出一道同类题，或点右上角「编辑」手动添加。
          </div>
          <button type="button" id="btn-gen-variant-now" class="btn btn-outline-brand btn-block">✨ 让 AI 根据原题生成 1 道同类变式题</button>
        `}
      </div>

      <!-- 第四步：一句话避坑总结与真考彻底销项 -->
      <div class="card">
        <h3 class="sec-title" style="margin-bottom:6px;">④ 一句话避坑总结（自动汇入考前总结本）</h3>
        <div style="display:flex;gap:6px;margin-bottom:10px;">
          <input id="inp-m-summary" class="input" type="text" maxlength="80" placeholder="用自己的话写一句避坑要点..." value="${esc(m.summaryNote || '')}" />
          <button type="button" id="btn-save-summary" class="btn btn-primary">保存</button>
        </div>
        ${m.status !== 'mastered' ? `
          <button type="button" id="btn-mark-mastered" class="btn btn-ok btn-block">
            🏅 学校考试已遇同类题拿满分 · 彻底销项
          </button>
        ` : `
          <button type="button" id="btn-reopen-mistake" class="btn btn-block">
            重新退回「待攻克」再练一遍
          </button>
        `}
      </div>
    `;

    document.getElementById('btn-m-back').onclick = () => {
      ui.openMistakeId = '';
      renderAll();
    };

    document.getElementById('btn-m-edit').onclick = () => openMistakeFormModal(stu, m);

    document.getElementById('btn-m-del').onclick = () => {
      confirmAction('删除这道错题', `确定要删除「${m.topic || m.subject}」这道错题记录吗？`, '确认删除', () => {
        stu.mistakes = (stu.mistakes || []).filter(x => x.id !== m.id);
        ui.openMistakeId = '';
        persist();
        renderAll();
        showToast('错题已删除');
      });
    };

    // 内嵌 AI 追问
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
        showToast(err.message || 'AI 请求失败');
        askBtn.disabled = false;
        askBtn.textContent = '追问';
      }
    };
    askBtn.onclick = sendAsk;
    askInp.onkeydown = (e) => { if (e.key === 'Enter') sendAsk(); };

    // 变式题交互
    const genVarBtn = document.getElementById('btn-gen-variant-now');
    if (genVarBtn) {
      genVarBtn.onclick = async () => {
        genVarBtn.disabled = true;
        genVarBtn.textContent = 'AI 正在推演并验算同类变式题...';
        try {
          const res = await AI.diagnoseNewMistake(db.api, stu, m.subject, m.cleanStem || m.topic, m.photo || '');
          m.variantQuestion = res.variantQuestion || '';
          m.variantAnswer = res.variantAnswer || '';
          if (!m.prereqConcept && res.prereqConcept) m.prereqConcept = res.prereqConcept;
          persist();
          renderAll();
          showToast('已生成同类变式题');
        } catch (err) {
          showToast(err.message || '生成失败');
          genVarBtn.disabled = false;
          genVarBtn.textContent = '✨ 让 AI 根据原题生成 1 道同类变式题';
        }
      };
    }

    const varAnsInp = document.getElementById('inp-var-ans');
    if (varAnsInp) {
      varAnsInp.oninput = () => { m.variantAttempt = varAnsInp.value; };
    }
    const sumLiveInp = document.getElementById('inp-m-summary');
    if (sumLiveInp) {
      sumLiveInp.oninput = () => { m.summaryNote = sumLiveInp.value; };
    }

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
          showToast('请先输入你的答案步骤，或拍下草稿纸');
          return;
        }
        m.variantAttempt = ansText;
        aiCheckBtn.disabled = true;
        aiCheckBtn.textContent = '批改中...';
        try {
          const checkRes = await AI.checkVariantWork(db.api, stu, m, ansText, ui.variantScratchPhoto);
          if (checkRes.suggestedSummary && !m.summaryNote) {
            m.summaryNote = checkRes.suggestedSummary;
          }
          DB.advanceMistakeAfterVariant(m, Boolean(checkRes.passed), m.summaryNote);
          persist();
          const fbBox = document.getElementById('var-ai-feedback-box');
          if (fbBox) {
            fbBox.innerHTML = `
              <div style="background:${checkRes.passed ? 'var(--ok-soft)' : 'var(--warn-soft)'};color:${checkRes.passed ? 'var(--ok)' : 'var(--warn)'};padding:10px 12px;border-radius:10px;font-size:13.5px;margin-top:8px;">
                <strong>${checkRes.passed ? '🎉 变式闯关通过！已排入间隔复查计划' : '💡 还差一点点，请看批改提示：'}</strong><br/>
                ${esc(checkRes.feedback || '')}
              </div>
            `;
          }
          const sumInp = document.getElementById('inp-m-summary');
          if (sumInp && m.summaryNote) sumInp.value = m.summaryNote;
          aiCheckBtn.disabled = false;
          aiCheckBtn.textContent = '🤖 AI 批改变式';
        } catch (err) {
          showToast(err.message || '批改失败');
          aiCheckBtn.disabled = false;
          aiCheckBtn.textContent = '🤖 AI 批改变式';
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
        persist();
        showToast(m.status === 'mastered' ? '已完成全部复查，彻底掌握！' : `过关！已安排 ${m.nextReviewDate} 复查`);
        renderAll();
      };
    }

    const selfFailBtn = document.getElementById('btn-self-fail');
    if (selfFailBtn) {
      selfFailBtn.onclick = () => {
        DB.advanceMistakeAfterVariant(m, false);
        persist();
        showToast('已记录复发，明天继续巩固');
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
        persist();
        showToast('已彻底销项归入「已掌握」');
        renderAll();
      };
    }

    const reopenBtn = document.getElementById('btn-reopen-mistake');
    if (reopenBtn) {
      reopenBtn.onclick = () => {
        m.status = 'pending';
        m.reviewStage = 0;
        m.nextReviewDate = DB.todayStr(0);
        persist();
        showToast('已移回「待攻克」');
        renderAll();
      };
    }
  }

  // 拍照 / 手动录入或编辑错题弹窗
  function openMistakeFormModal(stu, editM, defaultSub) {
    let curSub = editM ? editM.subject : (defaultSub || stu.subjects[0] || '数学');
    let curPhoto = editM ? (editM.photo || '') : '';
    const causes = C.getCausesForSubject(curSub);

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
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
          <label class="form-label" style="margin:0;">原错题照片（保留孩子手写错步更准）</label>
          <label class="btn btn-sm btn-outline-brand" style="cursor:pointer;">
            📷 拍照 / 选图
            <input id="mf-photo-inp" type="file" accept="image/*" style="display:none;" />
          </label>
        </div>
        <div id="mf-photo-preview">
          ${curPhoto ? `<img src="${curPhoto}" class="mistake-photo" alt="错题预览" />` : ''}
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="mf-stem">原题干 / 补充说明（拍了照可不填，由 AI 自动提取干净题干）</label>
        <textarea id="mf-stem" class="textarea" placeholder="输入题目内容，或拍完照点下方「AI 一键识题诊断」...">${esc(editM ? editM.cleanStem : '')}</textarea>
      </div>

      <button type="button" id="btn-mf-ai-diag" class="btn btn-outline-brand btn-block" style="margin-bottom:12px;">
        ✨ AI 一键识题找错步 + 溯源前置 + 出同类变式
      </button>

      <div class="form-group">
        <label class="form-label" for="mf-topic">具体考点名称 *</label>
        <input id="mf-topic" class="input" type="text" maxlength="40" placeholder="如：二次函数含参区间最值 / 完形上下文辨析" value="${esc(editM ? editM.topic : '')}" />
      </div>

      <div class="form-group">
        <label class="form-label" for="mf-errstep">原解错步或失分陷阱剖析</label>
        <input id="mf-errstep" class="input" type="text" placeholder="当时具体哪一步想歪或漏了条件？" value="${esc(editM ? (editM.rawErrorStep || '') : '')}" />
      </div>

      <div class="form-group">
        <label class="form-label" for="mf-prereq">需补前置基础概念</label>
        <input id="mf-prereq" class="input" type="text" placeholder="如：配方法确定对称轴 / 材料关键词映射术语" value="${esc(editM ? (editM.prereqConcept || '') : '')}" />
      </div>

      <div class="form-group">
        <label class="form-label" for="mf-var-q">同类变式验证题（选填，AI 诊断会自动生成）</label>
        <textarea id="mf-var-q" class="textarea" style="min-height:60px;" placeholder="换数或换场景的同类题...">${esc(editM ? (editM.variantQuestion || '') : '')}</textarea>
      </div>

      <div class="form-group">
        <label class="form-label" for="mf-var-a">同类变式参考答案</label>
        <input id="mf-var-a" class="input" type="text" placeholder="变式题标准答案与关键步骤" value="${esc(editM ? (editM.variantAnswer || '') : '')}" />
      </div>

      <button type="button" id="btn-mf-save" class="btn btn-primary btn-block" style="height:42px;">
        ${editM ? '保存修改' : '存入错题库'}
      </button>
    `);

    document.getElementById('btn-mf-close').onclick = closeModal;

    const subSel = document.getElementById('mf-sub');
    const causeSel = document.getElementById('mf-cause');
    subSel.onchange = () => {
      curSub = subSel.value;
      const newCauses = C.getCausesForSubject(curSub);
      causeSel.innerHTML = newCauses.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
    };

    let firstHintFromAI = '';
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
    aiBtn.onclick = async () => {
      const stemNote = (document.getElementById('mf-stem').value || '').trim();
      if (!curPhoto && !stemNote) {
        showToast('请先拍一张错题照片，或在题干栏输入题目');
        return;
      }
      aiBtn.disabled = true;
      aiBtn.textContent = 'AI 正在识图找病灶并验算变式题...';
      try {
        const res = await AI.diagnoseNewMistake(db.api, stu, subSel.value, stemNote, curPhoto);
        if (res.topic) document.getElementById('mf-topic').value = res.topic;
        if (res.cleanStem) document.getElementById('mf-stem').value = res.cleanStem;
        if (res.rawErrorStep) document.getElementById('mf-errstep').value = res.rawErrorStep;
        if (res.prereqConcept) document.getElementById('mf-prereq').value = res.prereqConcept;
        if (res.variantQuestion) document.getElementById('mf-var-q').value = res.variantQuestion;
        if (res.variantAnswer) document.getElementById('mf-var-a').value = res.variantAnswer;
        if (res.cause) {
          const opts = Array.from(causeSel.options).map(o => o.value);
          if (opts.includes(res.cause)) causeSel.value = res.cause;
        }
        firstHintFromAI = res.firstHint || '';

        // 若提取到语英盲区生词/文言实词，自动沉淀进听写本
        if (Array.isArray(res.vocabItems) && res.vocabItems.length) {
          if (!Array.isArray(stu.vocab)) stu.vocab = [];
          let addedCnt = 0;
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
              addedCnt++;
            }
          });
          if (addedCnt > 0) persist();
        }
        showToast('AI 诊断完成，请核对后保存');
      } catch (err) {
        showToast(err.message || 'AI 诊断失败，您也可直接手动填写保存');
      } finally {
        aiBtn.disabled = false;
        aiBtn.textContent = '✨ AI 一键识题找错步 + 溯源前置 + 出同类变式';
      }
    };

    document.getElementById('btn-mf-save').onclick = () => {
      const subject = subSel.value;
      const cause = causeSel.value;
      const cleanStem = (document.getElementById('mf-stem').value || '').trim();
      let topic = (document.getElementById('mf-topic').value || '').trim();
      if (!topic) {
        topic = cleanStem ? cleanStem.slice(0, 14) : `${subject}错题 (${DB.todayStr(0)})`;
      }
      if (!curPhoto && !cleanStem && !editM) {
        showToast('请至少上传错题照片或输入题干内容');
        return;
      }

      if (editM) {
        editM.subject = subject;
        editM.cause = cause;
        editM.photo = curPhoto;
        editM.cleanStem = cleanStem;
        editM.topic = topic;
        editM.rawErrorStep = (document.getElementById('mf-errstep').value || '').trim();
        editM.prereqConcept = (document.getElementById('mf-prereq').value || '').trim();
        editM.variantQuestion = (document.getElementById('mf-var-q').value || '').trim();
        editM.variantAnswer = (document.getElementById('mf-var-a').value || '').trim();
        persist();
        closeModal();
        renderAll();
        showToast('错题已更新');
      } else {
        const newM = {
          id: DB.uid('m'),
          subject,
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
        persist();
        closeModal();
        if (db.role === 'student') {
          ui.studentTab = 's_mistakes';
          ui.openMistakeId = newM.id;
        }
        renderAll();
        showToast('已存入错题库');
      }
    };
  }

  // =========================================================================
  // 学生端 Tab 3：AI 专项辅导室（启发讲题 / 作文升格 / 新课自学 / 材料踩分&费曼）
  // =========================================================================
  function ensureActiveCoachSession(stu) {
    if (!Array.isArray(stu.sessions)) stu.sessions = [];
    let sess = stu.sessions.find(s => s.id === ui.activeSessionId);
    if (!sess) {
      sess = stu.sessions.find(s => s.mode === ui.coachMode) || stu.sessions[0];
    }
    if (!sess) {
      const mCfg = AI.COACH_MODES[ui.coachMode] || AI.COACH_MODES.socratic;
      sess = {
        id: DB.uid('ss'),
        mode: ui.coachMode,
        title: `${mCfg.label} · ${DB.todayStr(0)}`,
        messages: []
      };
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
          <h3 class="sec-title">💡 AI 私人辅导室（防抄答案 · 真启发）</h3>
          <div class="btn-row">
            <button type="button" id="btn-new-sess" class="btn btn-sm btn-outline-brand">+ 新对话</button>
            ${stu.sessions.length > 1 ? `<button type="button" id="btn-del-sess" class="btn btn-sm">删当前</button>` : ''}
          </div>
        </div>

        <!-- 四大专项教学模式 -->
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
          <strong>本模式教学准则：</strong>${esc(mCfg.rule)}
        </div>

        <div id="coach-stream" class="chat-stream" style="min-height:190px;margin-bottom:10px;">
          ${(sess.messages && sess.messages.length) ? sess.messages.map(msg => `
            <div class="chat-msg ${msg.role === 'user' ? 'user' : 'assistant'}">${esc(msg.text || '')}${msg.photo ? `<img src="${msg.photo}" class="chat-photo" alt="上传图片" />` : ''}</div>
          `).join('') : `
            <div class="empty-box">
              当前模式：<strong>${esc(mCfg.label)}</strong><br/>
              ${esc(mCfg.placeholder)}
            </div>
          `}
        </div>

        ${ui.coachPendingPhoto ? `
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
            <img src="${ui.coachPendingPhoto}" alt="待发送图片" style="height:54px;border-radius:6px;border:1px solid var(--border);" />
            <button type="button" id="btn-clear-cphoto" class="btn btn-sm">移除图片</button>
          </div>
        ` : ''}

        <div class="form-group" style="margin-bottom:8px;">
          <textarea id="inp-coach-msg" class="textarea" style="min-height:64px;" placeholder="${esc(mCfg.placeholder)}"></textarea>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <label class="btn btn-sm" style="cursor:pointer;">
            📷 拍题目/作文
            <input id="inp-coach-photo" type="file" accept="image/*" style="display:none;" />
          </label>
          <button type="button" id="btn-coach-send" class="btn btn-primary" ${ui.coachSending ? 'disabled' : ''}>
            ${ui.coachSending ? '导师思考中...' : '发送给 AI 导师'}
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
        if (existing) {
          ui.activeSessionId = existing.id;
        } else {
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
      const created = { id: DB.uid('ss'), mode: ui.coachMode, title: `${cfg.label} · 新对话 ${stu.sessions.length + 1}`, messages: [] };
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
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        ui.coachPendingPhoto = await AI.compressImage(f, 1120, 0.8);
        renderAll();
      } catch (err) {
        showToast(err.message);
      }
    };

    const clearPhotoBtn = document.getElementById('btn-clear-cphoto');
    if (clearPhotoBtn) {
      clearPhotoBtn.onclick = () => {
        ui.coachPendingPhoto = '';
        renderAll();
      };
    }

    document.getElementById('btn-coach-send').onclick = async () => {
      if (ui.coachSending) return;
      const text = (document.getElementById('inp-coach-msg').value || '').trim();
      if (!text && !ui.coachPendingPhoto) {
        showToast('请输入问题或拍一张题目/作文照片');
        return;
      }
      const userMsg = { role: 'user', text: text || '请结合图片进行诊断辅导。', photo: ui.coachPendingPhoto || '' };
      sess.messages.push(userMsg);
      if (sess.messages.length === 1 && text) {
        sess.title = `${mCfg.label}：${text.slice(0, 12)}`;
      }
      ui.coachPendingPhoto = '';
      ui.coachSending = true;
      persist();
      renderAll();

      try {
        const reply = await AI.chatInStudio(db.api, stu, ui.coachMode, sess.messages);
        sess.messages.push({ role: 'assistant', text: reply });
        persist();
      } catch (err) {
        showToast(err.message || '发送失败');
      } finally {
        ui.coachSending = false;
        renderAll();
      }
    };
  }

  // =========================================================================
  // 学生端 Tab 4：总结本（各科避坑总结汇总 + 原生语音生词报听写 + 各科清零统计）
  // =========================================================================
  function renderStudentNotebook(main, stu) {
    const mistakes = stu.mistakes || [];
    const vocabList = stu.vocab || [];

    let bodyHTML = '';
    if (ui.notebookSubTab === 'summary') {
      const withNotes = mistakes.filter(m => m.summaryNote || m.prereqConcept || m.rawErrorStep);
      const grouped = {};
      stu.subjects.forEach(s => { grouped[s] = []; });
      withNotes.forEach(m => {
        if (!grouped[m.subject]) grouped[m.subject] = [];
        grouped[m.subject].push(m);
      });
      const activeSubs = Object.keys(grouped).filter(s => grouped[s].length > 0);

      bodyHTML = activeSubs.length ? activeSubs.map(sub => `
        <div class="card">
          <div class="sec-head">
            <h3 class="sec-title">📘 ${esc(sub)} · 考前避坑要点 (${grouped[sub].length}条)</h3>
          </div>
          ${grouped[sub].map(m => `
            <div class="list-item" style="cursor:pointer;" data-nb-open-m="${esc(m.id)}">
              <div style="font-weight:700;font-size:14px;">${esc(m.topic)}</div>
              ${m.summaryNote ? `<div style="color:var(--brand);font-size:13.5px;margin-top:3px;">📌 铁律：${esc(m.summaryNote)}</div>` : ''}
              ${m.prereqConcept ? `<div style="color:var(--text-2);font-size:12.5px;margin-top:2px;">🔗 前置：${esc(m.prereqConcept)}</div>` : ''}
            </div>
          `).join('')}
        </div>
      `).join('') : `
        <div class="card">
          <div class="empty-box">
            暂无避坑总结记录。<br/>在「错题本」攻克错题并写下“一句话避坑总结”后，会自动按学科归档到这里，考前 15 分钟翻一遍最高效！
          </div>
        </div>
      `;
    } else if (ui.notebookSubTab === 'vocab') {
      bodyHTML = `
        <div class="card">
          <div class="sec-head">
            <div>
              <h3 class="sec-title">🔊 错题生词 & 古诗文易错字自动报听写</h3>
              <p class="sec-sub">每词朗读 2 遍停顿 5 秒默写，报默期间自动隐藏词表</p>
            </div>
            <button type="button" id="btn-dict-toggle" class="btn btn-sm ${ui.dictating ? 'btn-danger' : 'btn-primary'}">
              ${ui.dictating ? '■ 停止报默' : '▶ 开始报默'}
            </button>
          </div>

          <div id="dict-live-status" style="background:var(--brand-soft);color:var(--brand);padding:9px 11px;border-radius:9px;font-size:13px;margin-bottom:10px;">
            当前盲区词库共 ${vocabList.length} 词 · 点右上角「开始报默」即可拿起纸笔听写
          </div>

          <!-- 快速添词 -->
          <div class="grid-2" style="margin-bottom:7px;">
            <select id="vc-sub" class="select">
              <option value="英语">英语生词/短语</option>
              <option value="语文">语文字词/古诗文</option>
            </select>
            <input id="vc-term" class="input" type="text" maxlength="40" placeholder="输入生词或易错词 *" />
          </div>
          <div style="display:flex;gap:6px;margin-bottom:12px;">
            <input id="vc-note" class="input" type="text" maxlength="80" placeholder="释义或错题原句提示（选填）" />
            <button type="button" id="btn-vc-add" class="btn btn-outline-brand">+ 添词</button>
          </div>

          <!-- 词表容器（报默时仅遮盖拼写，零全屏重绘零频闪） -->
          <div id="vc-list-box">
            ${vocabList.length ? vocabList.map(v => `
              <div class="list-item" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <div style="min-width:0;">
                  <div style="display:flex;align-items:center;gap:6px;">
                    <span class="badge badge-brand">${esc(v.subject || '英语')}</span>
                    <strong class="js-vc-term" style="font-size:15px;">${esc(v.term)}</strong>
                  </div>
                  ${v.note ? `<div style="font-size:12.5px;color:var(--text-2);margin-top:3px;">${esc(v.note)}</div>` : ''}
                </div>
                <div class="btn-row">
                  <button type="button" class="btn btn-sm" data-speak-vc="${esc(v.term)}">🔊</button>
                  <button type="button" class="btn btn-sm" data-del-vc="${esc(v.id)}">删</button>
                </div>
              </div>
            `).join('') : `<div class="empty-box">词库为空。可在上方添加课内易错词，或拍语文/英语错题时由 AI 自动提取盲区词。</div>`}
          </div>
        </div>
      `;
    } else {
      const logs = (stu.wellnessLogs || []).slice(0, 7);
      const sleepOkDays = logs.filter(l => Number(l.sleep) >= stu.sleepTarget - 0.3).length;
      bodyHTML = `
        <div class="card">
          <h3 class="sec-title" style="margin-bottom:10px;">📊 各科薄弱点清零与身心健康统计</h3>
          <div class="grid-3" style="margin-bottom:12px;">
            <div class="stat-box">
              <div class="stat-val" style="color:var(--danger);">${mistakes.filter(m => m.status === 'pending').length}</div>
              <div class="stat-lbl">待攻克错题</div>
            </div>
            <div class="stat-box">
              <div class="stat-val" style="color:var(--warn);">${mistakes.filter(m => m.status === 'reviewing').length}</div>
              <div class="stat-lbl">复查巩固中</div>
            </div>
            <div class="stat-box">
              <div class="stat-val" style="color:var(--ok);">${mistakes.filter(m => m.status === 'mastered').length}</div>
              <div class="stat-lbl">已彻底销项</div>
            </div>
          </div>

          <div style="font-size:12.5px;color:var(--text-2);margin-bottom:10px;">
            近 ${logs.length} 次打卡中，睡眠达标 <strong>${sleepOkDays}</strong> 天（目标 ${stu.sleepTarget}h）。
          </div>

          ${stu.subjects.map(sub => {
            const subMs = mistakes.filter(m => m.subject === sub);
            const cleared = subMs.filter(m => m.status !== 'mastered').length === 0 && subMs.length > 0;
            const doneCnt = subMs.filter(m => m.status === 'reviewing' || m.status === 'mastered').length;
            const pct = subMs.length ? Math.round((doneCnt / subMs.length) * 100) : 100;
            return `
              <div class="sub-row">
                <div class="sub-row-top">
                  <span class="sub-name">${esc(sub)}</span>
                  <span class="sub-meta">
                    ${subMs.length ? `已过变式/销项 ${doneCnt}/${subMs.length} 题` : '暂无错题积压'}
                    ${cleared ? '<span class="badge badge-ok">全清零</span>' : ''}
                  </span>
                </div>
                <div class="bar-track"><div class="bar-fill green" style="width:${pct}%;"></div></div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    main.innerHTML = `
      <div class="seg-bar">
        <button type="button" class="seg-btn ${ui.notebookSubTab === 'summary' ? 'active' : ''}" data-nbtab="summary">避坑总结</button>
        <button type="button" class="seg-btn ${ui.notebookSubTab === 'vocab' ? 'active' : ''}" data-nbtab="vocab">听写生词 (${vocabList.length})</button>
        <button type="button" class="seg-btn ${ui.notebookSubTab === 'progress' ? 'active' : ''}" data-nbtab="progress">清零统计</button>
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

    const addVcBtn = document.getElementById('btn-vc-add');
    if (addVcBtn) {
      addVcBtn.onclick = () => {
        const term = (document.getElementById('vc-term').value || '').trim();
        if (!term) { showToast('请输入生词或古诗文易错词'); return; }
        const subject = document.getElementById('vc-sub').value;
        const note = (document.getElementById('vc-note').value || '').trim();
        if (!Array.isArray(stu.vocab)) stu.vocab = [];
        stu.vocab.unshift({ id: DB.uid('vc'), subject, term, note, createdAt: DB.todayStr(0) });
        persist();
        renderAll();
        showToast(`已添加「${term}」`);
      };
    }

    main.querySelectorAll('[data-speak-vc]').forEach(btn => {
      btn.onclick = () => {
        const word = btn.getAttribute('data-speak-vc');
        AI.speakOnce(word);
      };
    });

    main.querySelectorAll('[data-del-vc]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-del-vc');
        stu.vocab = (stu.vocab || []).filter(v => v.id !== id);
        persist();
        renderAll();
      };
    });

    // 自动语音报听写（局部更新 DOM，彻底零闪屏！）
    const dictBtn = document.getElementById('btn-dict-toggle');
    if (dictBtn) {
      dictBtn.onclick = () => {
        if (!vocabList.length) {
          showToast('请先添加至少 1 个需要听写的词');
          return;
        }
        const statusEl = document.getElementById('dict-live-status');
        const listBox = document.getElementById('vc-list-box');
        if (ui.dictating) {
          AI.stopVoice();
          ui.dictating = false;
          dictBtn.textContent = '▶ 开始报默';
          dictBtn.className = 'btn btn-sm btn-primary';
          if (listBox) listBox.style.filter = 'none';
          if (statusEl) statusEl.textContent = '已停止报默，请对照下方词表批改圈出写错的词。';
          return;
        }
        ui.dictating = true;
        dictBtn.textContent = '■ 停止报默';
        dictBtn.className = 'btn btn-sm btn-danger';
        if (listBox) listBox.style.filter = 'blur(7px)';

        AI.runDictationSequence(
          vocabList,
          (idx, total, item, phaseText) => {
            if (statusEl) {
              statusEl.textContent = `正在报第 ${idx + 1}/${total} 词（${item.subject || '听写'}）· ${phaseText}`;
            }
          },
          () => {
            ui.dictating = false;
            dictBtn.textContent = '▶ 重新报默';
            dictBtn.className = 'btn btn-sm btn-primary';
            if (listBox) listBox.style.filter = 'none';
            if (statusEl) statusEl.textContent = `✓ 全部 ${vocabList.length} 个词报默完毕！词表已恢复显示，请对照红笔批改。`;
          }
        );
      };
    }
  }

  // =========================================================================
  // 家长端 Tab 1：学情雷达（阶段升学锚点 + 早期偏科/高频错点预警 + 全科均衡木桶表 + 7日睡眠运动）
  // =========================================================================
  function renderParentRadar(main, stu) {
    const diag = DB.diagnoseStudent(stu);
    const logs = (stu.wellnessLogs || []).slice(0, 7);
    const avgSleep = logs.length ? (logs.reduce((s, l) => s + Number(l.sleep || 0), 0) / logs.length).toFixed(1) : stu.sleepTarget;
    const avgSport = logs.length ? Math.round(logs.reduce((s, l) => s + Number(l.sport || 0), 0) / logs.length) : stu.sportTarget;

    main.innerHTML = `
      <!-- 1. 阶段升学战略总览 -->
      <div class="card card-parent">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span class="badge badge-parent">家长管理端 · ${esc(diag.gInfo.label)}</span>
          <button type="button" id="btn-pr-edit-stu" class="btn btn-sm">改年级/科目</button>
        </div>
        <div style="font-weight:700;font-size:15.5px;margin-top:6px;">
          ${esc(stu.name)} · ${esc(stu.targetGoal || diag.stageMeta.stageGoal)}
        </div>
        <div class="grid-3" style="margin-top:10px;">
          <div class="stat-box">
            <div class="stat-val">${diag.avgRate !== null ? `${diag.avgRate}%` : '--'}</div>
            <div class="stat-lbl">全科均分率</div>
          </div>
          <div class="stat-box">
            <div class="stat-val" style="color:${diag.alerts.length ? 'var(--danger)' : 'var(--ok)'};">${diag.alerts.length}</div>
            <div class="stat-lbl">薄弱预警</div>
          </div>
          <div class="stat-box">
            <div class="stat-val" style="font-size:15.5px;white-space:nowrap;">${avgSleep}h·${avgSport}分</div>
            <div class="stat-lbl">均睡/运动</div>
          </div>
        </div>
      </div>

      <!-- 2. 及早发现问题预警清单（防拖延导致掉队放弃） -->
      <div class="card ${diag.alerts.length ? 'card-danger' : ''}">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">🚨 早期薄弱苗头与偏科预警 (${diag.alerts.length}项)</h3>
            <p class="sec-sub">差距在萌芽期只需微调，拖大就会让孩子产生无力感</p>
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
            <div style="font-size:12.5px;color:var(--text-2);margin-top:4px;">💡 行动建议：${esc(al.advice)}</div>
          </div>
        `).join('') : `
          <div class="empty-box">
            ${(stu.exams || []).length === 0 && (stu.mistakes || []).length === 0
              ? '尚未录入考试成绩或错题。建议先点下方「+ 录入一次考试」建立全科均衡基线。'
              : '✅ 当前各科均衡稳定，睡眠达标，未发现明显偏科或重复复发病灶！'}
          </div>
        `}
      </div>

      <!-- 3. 全科木桶均衡扫描表（100%完整展示孩子所有在学科目，绝不折叠隐藏！） -->
      <div class="card">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">📏 全科均衡木桶扫描（共 ${stu.subjects.length} 门在学科目）</h3>
            <p class="sec-sub">${(stu.exams && stu.exams[0]) ? `依据：${stu.exams[0].title} (${stu.exams[0].date})` : '录入考试成绩后自动对比个人全科均线'}</p>
          </div>
          <button type="button" id="btn-pr-add-exam" class="btn btn-sm btn-parent">+ 录成绩</button>
        </div>

        ${diag.subjectStats.map(st => {
          const barW = st.pct !== null ? Math.max(6, Math.min(100, st.pct)) : 0;
          const barColor = st.status === 'red' ? 'red' : (st.status === 'yellow' ? 'yellow' : 'green');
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
                  ${st.delta !== null ? `<span style="color:${st.delta >= 0 ? 'var(--ok)' : 'var(--danger)'};">${st.delta >= 0 ? '+' : ''}${st.delta}%</span>` : ''}
                </div>
              </div>
              <div class="bar-track" style="margin-bottom:5px;">
                <div class="bar-fill ${barColor}" style="width:${barW}%;"></div>
              </div>
              <div style="font-size:11.5px;color:var(--text-3);display:flex;justify-content:space-between;">
                <span>待攻克错题：${st.pendingCnt} · 待复查：${st.reviewingCnt}</span>
                <span>已彻底掌握：${st.masteredCnt}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <!-- 4. 近 7 日身心睡眠与负荷记录 -->
      <div class="card">
        <h3 class="sec-title" style="margin-bottom:8px;">🛌 近期睡眠、运动与校内作业负荷记录</h3>
        ${logs.map(l => {
          const low = Number(l.sleep) < stu.sleepTarget - 0.5;
          const hwMap = { light: '作业轻松', normal: '作业正常', heavy: '作业很重' };
          return `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px dashed var(--border);font-size:13px;">
              <span>${esc(l.date)}</span>
              <span style="color:${low ? 'var(--danger)' : 'var(--ok)'};font-weight:600;">睡眠 ${esc(l.sleep)}h</span>
              <span>运动 ${esc(l.sport)}分</span>
              <span class="badge">${esc(hwMap[l.hwLoad] || '正常')}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;

    document.getElementById('btn-pr-edit-stu').onclick = () => openChildFormModal(stu);
    document.getElementById('btn-pr-add-exam').onclick = () => {
      ui.parentTab = 'p_exams';
      renderAll();
      openExamFormModal(stu, null);
    };

    main.querySelectorAll('[data-al-mistake]').forEach(btn => {
      btn.onclick = () => {
        db.role = 'student';
        ui.studentTab = 's_mistakes';
        ui.openMistakeId = btn.getAttribute('data-al-mistake');
        persist();
        renderAll();
        showToast('已切到学生端该错题详情');
      };
    });
  }

  // =========================================================================
  // 家长端 Tab 2：成绩档案（整次考试全科批量录分 + 三盘账失分复盘 + 真考错题销项）
  // =========================================================================
  function renderParentExams(main, stu) {
    const exams = stu.exams || [];
    const reviewingMistakes = (stu.mistakes || []).filter(m => m.status === 'reviewing');

    main.innerHTML = `
      <div class="card card-parent">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">📈 历次考试档案与失分结构复盘 (${exams.length}次)</h3>
            <p class="sec-sub">每次考完不仅记分数，更要记清“分丢在哪类原因”以及旧错题真考过关没</p>
          </div>
          <button type="button" id="btn-add-exam" class="btn btn-sm btn-parent">+ 录入考试</button>
        </div>

        ${exams.length ? exams.map(ex => {
          const pm = ex.postMortem || { conceptLoss: 0, skillLoss: 0, carelessTimeLoss: 0 };
          const totalLoss = Number(pm.conceptLoss || 0) + Number(pm.skillLoss || 0) + Number(pm.carelessTimeLoss || 0);
          const unforcedRatio = totalLoss > 0 ? Math.round(((Number(pm.skillLoss || 0) + Number(pm.carelessTimeLoss || 0)) / totalLoss) * 100) : 0;

          return `
            <div class="list-item">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <div>
                  <div style="font-weight:700;font-size:15px;">${esc(ex.title)}</div>
                  <div style="font-size:12px;color:var(--text-3);">${esc(ex.date)}</div>
                </div>
                <div class="btn-row">
                  <button type="button" class="btn btn-sm" data-edit-ex="${esc(ex.id)}">编辑</button>
                  <button type="button" class="btn btn-sm btn-danger" data-del-ex="${esc(ex.id)}">删除</button>
                </div>
              </div>

              <div class="chip-wrap" style="margin-top:8px;">
                ${Object.entries(ex.scores || {}).map(([sub, sc]) => {
                  const pct = Number(sc.full) > 0 ? Math.round((Number(sc.score) / Number(sc.full)) * 100) : 0;
                  const cls = pct < 75 ? 'badge-danger' : (pct >= 88 ? 'badge-ok' : 'badge-parent');
                  return `<span class="badge ${cls}">${esc(sub)} ${esc(sc.score)}/${esc(sc.full)} (${pct}%)</span>`;
                }).join('')}
              </div>

              ${totalLoss > 0 ? `
                <div style="background:var(--surface-2);border-radius:9px;padding:8px 10px;margin-top:8px;font-size:12.5px;">
                  <div>失分三盘账：真不会 <strong>${esc(pm.conceptLoss)}</strong>分 · 半会卡壳 <strong>${esc(pm.skillLoss)}</strong>分 · 审题/时间失误 <strong>${esc(pm.carelessTimeLoss)}</strong>分</div>
                  <div style="color:var(--parent);margin-top:3px;">
                    ${unforcedRatio >= 50
                      ? `💡 策略：“会但丢分”占 ${unforcedRatio}%！切忌盲目加刷压轴难题，重点抓读题圈限制词、草稿纸分区与中档题限时准确率。`
                      : `💡 策略：知识盲区占比较高，请把本次错题录入错题本，退回前置概念逐题清零。`}
                  </div>
                </div>
              ` : ''}

              ${ex.note ? `<div style="font-size:12.5px;color:var(--text-2);margin-top:6px;">📝 复盘备注：${esc(ex.note)}</div>` : ''}
            </div>
          `;
        }).join('') : `
          <div class="empty-box">
            还没有考试记录。点右上角「+ 录入考试」，一次即可批量填入各科成绩，系统会自动扫描偏科苗头。
          </div>
        `}
      </div>

      <!-- 考后旧错题真考核销 -->
      <div class="card">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">🏅 真考过关核销（待检验 ${reviewingMistakes.length} 题）</h3>
            <p class="sec-sub">平时做对过变式题的错题，在学校正式考试遇到同类题拿满分后在此彻底销项</p>
          </div>
        </div>
        ${reviewingMistakes.length ? reviewingMistakes.map(m => `
          <div class="list-item" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="min-width:0;">
              <span class="badge badge-brand">${esc(m.subject)}</span>
              <strong style="font-size:14px;margin-left:4px;">${esc(m.topic)}</strong>
              <div style="font-size:12px;color:var(--text-2);margin-top:2px;">下次复查：${esc(m.nextReviewDate || '随时')}</div>
            </div>
            <button type="button" class="btn btn-sm btn-ok" data-exam-verify-m="${esc(m.id)}">✓ 真考已拿分</button>
          </div>
        `).join('') : `<div class="empty-box">暂无处于「待复查」阶段的错题。</div>`}
      </div>
    `;

    document.getElementById('btn-add-exam').onclick = () => openExamFormModal(stu, null);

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
        confirmAction('删除考试记录', `确定删除「${ex.title}」的成绩记录吗？`, '确认删除', () => {
          stu.exams = (stu.exams || []).filter(x => x.id !== ex.id);
          persist();
          renderAll();
          showToast('考试记录已删除');
        });
      };
    });

    main.querySelectorAll('[data-exam-verify-m]').forEach(btn => {
      btn.onclick = () => {
        const m = (stu.mistakes || []).find(x => x.id === btn.getAttribute('data-exam-verify-m'));
        if (m) {
          m.status = 'mastered';
          m.nextReviewDate = '';
          persist();
          renderAll();
          showToast(`已将「${m.topic}」核销为彻底掌握！`);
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
        <h3 class="modal-title">${editEx ? '编辑考试成绩' : '录入一次考试 / 测验成绩'}</h3>
        <button type="button" class="btn btn-sm" id="btn-ex-close">取消</button>
      </div>

      <div class="grid-2">
        <div class="form-group">
          <label class="form-label" for="ex-title">考试名称 *</label>
          <input id="ex-title" class="input" type="text" maxlength="40" placeholder="如：10月月考 / 期中测试" value="${esc(editEx ? editEx.title : '')}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="ex-date">考试日期</label>
          <input id="ex-date" class="input" type="date" value="${esc(editEx ? editEx.date : DB.todayStr(0))}" />
        </div>
      </div>

      <label class="form-label">各科得分 / 满分（没考的科目留空即可）</label>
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

      <label class="form-label">考后失分三盘账估算（选填，填重点失分科或总失分构成）</label>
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
          <span style="font-size:11.5px;color:var(--text-2);">审题/时间(分)</span>
          <input id="ex-pm-t" class="input" type="number" min="0" value="${editEx && editEx.postMortem ? esc(editEx.postMortem.carelessTimeLoss) : '0'}" />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label" for="ex-note">试卷反映出的核心问题与老师评语（选填）</label>
        <input id="ex-note" class="input" type="text" maxlength="100" placeholder="如：数学后面分类讨论漏解，历史材料大题没结合材料..." value="${esc(editEx ? (editEx.note || '') : '')}" />
      </div>

      <button type="button" id="btn-ex-save" class="btn btn-parent btn-block" style="height:42px;">保存考试档案并更新学情雷达</button>
    `);

    document.getElementById('btn-ex-close').onclick = closeModal;

    document.getElementById('btn-ex-save').onclick = () => {
      const title = (document.getElementById('ex-title').value || '').trim();
      if (!title) {
        showToast('请输入考试名称（如：10月月考）');
        return;
      }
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

      if (!Object.keys(scores).length) {
        showToast('请至少填写 1 门科目的得分');
        return;
      }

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
        stu.exams.unshift({ id: DB.uid('ex'), title, date, scores, postMortem, note });
        stu.exams.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      }
      persist();
      closeModal();
      renderAll();
      showToast('成绩档案已保存，学情雷达已实时更新');
    };
  }

  // =========================================================================
  // 家长端 Tab 3：代拍与打印（家长白天代拍录错题 + 勾选生成无手写字迹 A4 靶向重练卷）
  // =========================================================================
  function renderParentPrint(main, stu) {
    const mistakes = stu.mistakes || [];
    // 默认自动勾选前 5 道待攻克错题
    if (Object.keys(ui.printSelectedIds).length === 0 && mistakes.length > 0) {
      mistakes.filter(m => m.status !== 'mastered').slice(0, 5).forEach(m => {
        ui.printSelectedIds[m.id] = true;
      });
    }

    const filtered = ui.printSubFilter === 'ALL'
      ? mistakes
      : mistakes.filter(m => m.subject === ui.printSubFilter);

    const chosenList = mistakes.filter(m => ui.printSelectedIds[m.id]);

    main.innerHTML = `
      <!-- 1. 家长白天免打扰代拍入口 -->
      <div class="card card-parent no-print">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">📷 家长代拍录错题（孩子平日免碰手机）</h3>
            <p class="sec-sub">白天帮孩子把作业/试卷红叉题拍入库，周末勾选打印成干净纸质卷给孩子重做</p>
          </div>
          <button type="button" id="btn-parent-capture" class="btn btn-sm btn-parent">+ 代拍录题</button>
        </div>
      </div>

      <!-- 2. A4 靶向重练卷组卷器 -->
      <div class="card no-print">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">🖨️ 勾选生成 A4 空白重练卷（已选 ${chosenList.length} 题）</h3>
            <p class="sec-sub">自动使用去除手写字迹的干净题干并留足答题演算空白</p>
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
            同题附带同类变式题
          </label>
          <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
            <input type="checkbox" id="chk-inc-ans" ${ui.printIncludeAnswer ? 'checked' : ''} />
            卷末附答案与错因提示
          </label>
        </div>

        <div class="grid-2">
          <button type="button" id="btn-do-print" class="btn btn-parent">🖨️ 打印 / 存 PDF</button>
          <button type="button" id="btn-export-a4-html" class="btn">📄 发微信/电脑打印</button>
        </div>
      </div>

      <!-- 3. 实时 A4 纸张打印区（打印时仅输出此区域） -->
      <div id="a4-sheet-preview" class="a4-preview">
        ${buildA4SheetInnerHTML(stu, chosenList)}
      </div>
    `;

    document.getElementById('btn-parent-capture').onclick = () => openMistakeFormModal(stu, null);

    main.querySelectorAll('[data-psub]').forEach(btn => {
      btn.onclick = () => {
        ui.printSubFilter = btn.getAttribute('data-psub');
        renderAll();
      };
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

    document.getElementById('btn-print-clear').onclick = () => {
      ui.printSelectedIds = {};
      renderAll();
    };

    document.getElementById('chk-inc-var').onchange = (e) => {
      ui.printIncludeVariant = e.target.checked;
      renderAll();
    };

    document.getElementById('chk-inc-ans').onchange = (e) => {
      ui.printIncludeAnswer = e.target.checked;
      renderAll();
    };

    document.getElementById('btn-do-print').onclick = () => {
      if (!chosenList.length) {
        showToast('请至少勾选 1 道错题再打印');
        return;
      }
      const jobName = `知微重练卷_${stu.name}_${DB.todayStr(0)}`;
      if (window.ZhiWeiNativeTTS && typeof window.ZhiWeiNativeTTS.printPage === 'function') {
        window.ZhiWeiNativeTTS.printPage(jobName);
      } else {
        window.print();
      }
    };

    document.getElementById('btn-export-a4-html').onclick = () => {
      if (!chosenList.length) {
        showToast('请至少勾选 1 道错题');
        return;
      }
      const standalone = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"/><title>${esc(stu.name)}_靶向错题重练卷</title>
      <style>body{font-family:"PingFang SC","Microsoft YaHei",sans-serif;max-width:760px;margin:20px auto;padding:0 16px;color:#111;line-height:1.6;}
      .a4-head{border-bottom:2px solid #111;padding-bottom:8px;margin-bottom:16px;}.a4-title{margin:0;font-size:20px;}
      .a4-meta{font-size:13px;color:#444;margin-top:4px;}.a4-q-block{margin-bottom:18px;padding-bottom:14px;border-bottom:1px dashed #ccc;page-break-inside:avoid;}
      .a4-q-stem{font-size:14.5px;white-space:pre-wrap;}.a4-work-space{height:110px;border:1px dashed #bbb;border-radius:6px;margin-top:8px;padding:6px 10px;font-size:12px;color:#888;}
      .no-print-btn{padding:8px 16px;background:#264B7D;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:14px;margin-bottom:14px;}
      @media print{.no-print-btn{display:none;}}</style></head><body>
      <button class="no-print-btn" onclick="window.print()">🖨️ 点击打印此 A4 练习卷</button>
      ${buildA4SheetInnerHTML(stu, chosenList)}</body></html>`;
      exportOrShareFile(`知微重练卷_${stu.name}_${DB.todayStr(0)}.html`, standalone, 'text/html;charset=utf-8');
    };
  }

  function buildA4SheetInnerHTML(stu, chosenList) {
    const gInfo = C.getGradeInfo(stu.gradeId);
    if (!chosenList.length) {
      return `<div style="text-align:center;color:#666;padding:18px 0;font-size:13.5px;">勾选上方错题后，此处实时生成无手写痕迹的 A4 靶向重练卷预览</div>`;
    }
    return `
      <div class="a4-head">
        <h2 class="a4-title">《知微》靶向查漏补缺重练卷 · ${esc(stu.name)}（${esc(gInfo.label)}）</h2>
        <div class="a4-meta">生成日期：${esc(DB.todayStr(0))} &nbsp;|&nbsp; 题量：共 ${chosenList.length} 组薄弱点 &nbsp;|&nbsp; 自检评分：________</div>
      </div>
      ${chosenList.map((m, idx) => `
        <div class="a4-q-block">
          <div class="a4-q-stem"><strong>${idx + 1}. 【${esc(m.subject)} · ${esc(m.topic)}】</strong>\n${esc(m.cleanStem || '（请对照原题图作答）')}</div>
          ${(!m.cleanStem && m.photo) ? `<img src="${m.photo}" style="max-width:100%;max-height:180px;margin-top:6px;" alt="原题图" />` : ''}
          <div class="a4-work-space">原题重做演算区（注意圈出限制条件、规范书写步骤）：</div>
          ${(ui.printIncludeVariant && m.variantQuestion) ? `
            <div class="a4-q-stem" style="margin-top:10px;"><strong>【${idx + 1}-变式巩固】</strong>${esc(m.variantQuestion)}</div>
            <div class="a4-work-space">同类变式独立演算区：</div>
          ` : ''}
        </div>
      `).join('')}
      ${ui.printIncludeAnswer ? `
        <div style="margin-top:20px;padding-top:12px;border-top:2px solid #222;break-inside:avoid;">
          <strong style="font-size:14.5px;">附：错因提醒与变式参考答案（做完后再核对）</strong>
          ${chosenList.map((m, idx) => `
            <div style="font-size:12.5px;color:#333;margin-top:6px;">
              <strong>${idx + 1}. [${esc(m.subject)}·${esc(m.topic)}]</strong> 曾错因：${esc(m.cause || '')}（${esc(m.rawErrorStep || '')}）
              ${m.variantAnswer ? `<br/>变式答案：${esc(m.variantAnswer)}` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
    `;
  }

  // =========================================================================
  // 家长端 Tab 4：档案与设置（多孩档案增删改 + 国内三大直连 AI 配置 + 密码与备份同步）
  // =========================================================================
  function renderParentSettings(main, stu) {
    const api = db.api || {};
    const hasDemo = db.students.some(s => s.isDemo);

    main.innerHTML = `
      <!-- 1. 多孩子独立档案管理 -->
      <div class="card card-parent">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">👨‍👩‍👧‍👦 孩子成长档案管理 (${db.students.length}人)</h3>
            <p class="sec-sub">支持小学一年级至高中三年级多孩同装、数据完全独立</p>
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
                <div style="font-size:12px;color:var(--text-2);margin-top:3px;">
                  科目：${esc(s.subjects.join('、'))}
                </div>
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

      <!-- 2. 国内三大直连 AI 引擎配置（严格仅保留豆包、百炼、硅基流动） -->
      <div class="card">
        <div class="sec-head">
          <div>
            <h3 class="sec-title">🤖 国内直连 AI 导师配置</h3>
            <p class="sec-sub">密钥仅加密保存在您本机，直连官方接口免翻墙</p>
          </div>
          <span class="badge ${api.apiKey ? 'badge-ok' : 'badge-warn'}">${api.apiKey ? '已填密钥' : '未配置'}</span>
        </div>

        <div class="form-group">
          <label class="form-label" for="cfg-preset">选择国内直连平台（仅精选最稳三家）</label>
          <select id="cfg-preset" class="select">
            ${Object.entries(AI.PRESETS).map(([k, p]) => `
              <option value="${k}" ${api.preset === k ? 'selected' : ''}>${esc(p.name)}</option>
            `).join('')}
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
          <button type="button" id="btn-test-api" class="btn btn-outline-brand">⚡ 测试连通性</button>
        </div>
        <div id="api-test-result" style="margin-top:8px;font-size:12.5px;"></div>
      </div>

      <!-- 3. 家长端密码锁、备份与微信双机同步 -->
      <div class="card">
        <h3 class="sec-title" style="margin-bottom:10px;">🔐 家长端密码锁 & 数据备份同步</h3>

        <div class="form-group">
          <label class="form-label" for="cfg-pin">修改家长端 4 位解锁密码（当前：${esc(db.parentPin || '0000')}）</label>
          <div style="display:flex;gap:6px;">
            <input id="cfg-pin" class="input" type="tel" maxlength="4" placeholder="输入新 4 位数字密码" />
            <button type="button" id="btn-save-pin" class="btn">改密码</button>
          </div>
        </div>

        <div style="border-top:1px dashed var(--border);padding-top:10px;margin-top:10px;">
          <label class="form-label">整机含图完整备份（换手机或定期存档）</label>
          <div class="grid-2" style="margin-bottom:11px;">
            <button type="button" id="btn-export-json" class="btn">导出 .json 备份</button>
            <label class="btn" style="cursor:pointer;">
              导入 .json 恢复
              <input id="inp-import-json" type="file" accept=".json,application/json" style="display:none;" />
            </label>
          </div>

          <label class="form-label">家长与孩子两部手机微信轻量同步（ZW4 同步码）</label>
          <button type="button" id="btn-gen-zw4" class="btn btn-sm btn-outline-brand" style="margin-bottom:8px;">
            生成并复制「${esc(stu.name)}」ZW4 同步码
          </button>
          <div style="display:flex;gap:6px;">
            <input id="inp-zw4-code" class="input" type="text" placeholder="粘贴对方发来的 ZW4:... 同步码" />
            <button type="button" id="btn-merge-zw4" class="btn btn-parent">合并</button>
          </div>
        </div>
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
        confirmAction('删除孩子档案', `确定要删除「${s.name}」的全部错题与成绩档案吗？建议删除前先导出备份。`, '确认删除', () => {
          db.students = db.students.filter(x => x.id !== s.id);
          if (db.activeStudentId === s.id) {
            db.activeStudentId = db.students[0] ? db.students[0].id : '';
          }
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

    // AI 配置交互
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
      showToast('AI 接口配置已保存');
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
        resBox.innerHTML = `<div style="background:var(--ok-soft);color:var(--ok);padding:8px 10px;border-radius:8px;">✅ 连通成功！模型返回：${esc(reply)}</div>`;
      } catch (err) {
        resBox.innerHTML = `<div style="background:var(--danger-soft);color:var(--danger);padding:8px 10px;border-radius:8px;">❌ ${esc(err.message)}</div>`;
      } finally {
        testBtn.disabled = false;
        testBtn.textContent = '⚡ 测试连通性';
      }
    };

    // 密码与备份同步
    document.getElementById('btn-save-pin').onclick = () => {
      const pin = (document.getElementById('cfg-pin').value || '').trim();
      if (!/^\d{4}$/.test(pin)) {
        showToast('请输入 4 位纯数字密码');
        return;
      }
      db.parentPin = pin;
      persist();
      renderAll();
      showToast(`家长端密码已更新为 ${pin}`);
    };

    document.getElementById('btn-export-json').onclick = () => {
      const safeClone = JSON.parse(JSON.stringify(db));
      exportOrShareFile(`zhiwei_backup_${DB.todayStr(0)}.json`, JSON.stringify(safeClone, null, 2), 'application/json;charset=utf-8');
    };

    document.getElementById('inp-import-json').onchange = (e) => {
      handleBackupFileImport(e.target.files && e.target.files[0]);
    };

    document.getElementById('btn-gen-zw4').onclick = () => {
      const code = DB.exportSyncCode(stu);
      const inp = document.getElementById('inp-zw4-code');
      if (inp) inp.value = code;
      copyTextSafe(code);
    };

    document.getElementById('btn-merge-zw4').onclick = () => {
      const code = (document.getElementById('inp-zw4-code').value || '').trim();
      if (!code) { showToast('请先粘贴 ZW4: 开头的同步码'); return; }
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
        showToast(`已成功合并「${incoming.name}」的学习记录！`);
      } catch (err) {
        showToast(err.message || '同步码解析失败');
      }
    };
  }

  function handleBackupFileImport(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!parsed || !Array.isArray(parsed.students)) {
          throw new Error('不是有效的知微备份文件');
        }
        db = {
          ...db,
          ...parsed,
          version: 40,
          api: (parsed.api && parsed.api.apiKey) ? parsed.api : db.api
        };
        persist();
        renderAll();
        showToast(`已成功恢复 ${db.students.length} 份孩子档案！`);
      } catch (err) {
        showToast(err.message || '导入备份失败');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // =========================================================================
  // 启动挂载与全局顶栏事件绑定
  // =========================================================================
  function initApp() {
    const mask = document.getElementById('modal-mask');
    if (mask) {
      mask.addEventListener('click', (e) => {
        if (e.target === mask) closeModal();
      });
    }

    document.getElementById('btn-child-switcher').onclick = () => {
      if (!db.students.length) return;
      openChildSwitcherModal();
    };

    document.getElementById('btn-role-toggle').onclick = () => {
      AI.stopVoice();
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

    // 若 localStorage 意外被清，自动尝试从 IndexedDB 容灾恢复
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
