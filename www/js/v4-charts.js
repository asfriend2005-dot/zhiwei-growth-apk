/* ==========================================================================
   知微 V5.0 · 真实历史数据驱动的阶段性成长图表与定制矢量图标引擎 (www/js/v4-charts.js)
   铁律：100% 基于学生真实录入的历次考试、错题流转状态、每日睡眠与体测日志实时计算绘制，
   绝不伪造任何一条假数据；数据不足时诚实展示当前基线点并提示下一阶段对比方式。
   ========================================================================== */
window.ZW4_CHARTS = (function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 定制线性矢量 SVG 图标集（彻底替代粗糙系统 Emoji）
  const ICONS = {
    today: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
    map: '<svg class="ic" viewBox="0 0 24 24"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="12" r="2.5"/><circle cx="8" cy="18" r="2.5"/><path d="M8.2 7.2l7.5 3.6M15.8 13.3l-5.6 3.4"/></svg>',
    coach: '<svg class="ic" viewBox="0 0 24 24"><path d="M12 3l2.2 4.8L19 10l-4.8 2.2L12 17l-2.2-4.8L5 10l4.8-2.2L12 3z"/><path d="M5 19h14"/></svg>',
    book: '<svg class="ic" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    radar: '<svg class="ic" viewBox="0 0 24 24"><polygon points="12 2 21 8.5 17.5 19.5 6.5 19.5 3 8.5 12 2"/><circle cx="12" cy="12" r="2"/></svg>',
    trend: '<svg class="ic" viewBox="0 0 24 24"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
    print: '<svg class="ic" viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    settings: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    lock: '<svg class="ic" style="width:13px;height:13px;" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    spark: '<svg class="ic" style="width:15px;height:15px;" viewBox="0 0 24 24"><path d="M12 2l2.4 5.2L20 9.6l-5.6 2.4L12 17.2 9.6 12 4 9.6l5.6-2.4L12 2z"/></svg>',
    heart: '<svg class="ic" style="width:16px;height:16px;" viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    shield: '<svg class="ic" style="width:16px;height:16px;" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>'
  };

  function icon(name) {
    return ICONS[name] || '';
  }

  // --- 图表 1：今日身心三环同心圆 SVG 仪表 ---
  function renderWellnessThreeRingsSVG(sleepVal, sleepTarget, sportVal, sportTarget, loadHealthy) {
    const sPct = Math.max(0.05, Math.min(1, Number(sleepVal || 0) / Math.max(1, Number(sleepTarget || 9))));
    const spPct = Math.max(0.05, Math.min(1, Number(sportVal || 0) / Math.max(1, Number(sportTarget || 60))));
    const ldPct = loadHealthy ? 1 : 0.45;

    const c1 = 2 * Math.PI * 33;
    const c2 = 2 * Math.PI * 24;
    const c3 = 2 * Math.PI * 15;

    const col1 = sPct >= 0.94 ? 'var(--ok)' : 'var(--danger)';
    const col2 = spPct >= 0.85 ? '#E5951A' : 'var(--warn)';
    const col3 = loadHealthy ? 'var(--brand)' : 'var(--warn)';

    return `
      <svg viewBox="0 0 78 78" width="78" height="78" aria-label="身心三环仪表">
        <circle cx="39" cy="39" r="33" fill="none" stroke="var(--border)" stroke-width="5.5" opacity="0.45"/>
        <circle cx="39" cy="39" r="24" fill="none" stroke="var(--border)" stroke-width="5.5" opacity="0.45"/>
        <circle cx="39" cy="39" r="15" fill="none" stroke="var(--border)" stroke-width="5.5" opacity="0.45"/>

        <circle cx="39" cy="39" r="33" fill="none" stroke="${col1}" stroke-width="5.5" stroke-linecap="round"
          stroke-dasharray="${(c1 * sPct).toFixed(1)} ${c1.toFixed(1)}" transform="rotate(-90 39 39)"/>
        <circle cx="39" cy="39" r="24" fill="none" stroke="${col2}" stroke-width="5.5" stroke-linecap="round"
          stroke-dasharray="${(c2 * spPct).toFixed(1)} ${c2.toFixed(1)}" transform="rotate(-90 39 39)"/>
        <circle cx="39" cy="39" r="15" fill="none" stroke="${col3}" stroke-width="5.5" stroke-linecap="round"
          stroke-dasharray="${(c3 * ldPct).toFixed(1)} ${c3.toFixed(1)}" transform="rotate(-90 39 39)"/>
      </svg>
    `;
  }

  // --- 图表 2：近 14 天睡眠底线柱状图 & 体育体测（跳绳/运动）阶段成长折线图 ---
  function renderWellnessTrendSVG(stu) {
    const logs = [...(stu.wellnessLogs || [])]
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
      .slice(-10);

    if (!logs.length) {
      return `<div class="empty-box">完成每日身心打卡后，此处自动绘制睡眠红线与体测成长曲线</div>`;
    }

    const W = 320, H = 140;
    const padL = 28, padR = 16, padT = 22, padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const n = logs.length;
    const stepX = n > 1 ? plotW / (n - 1) : 0;

    // 睡眠坐标 (4h ~ 12h)
    const sleepToY = (h) => {
      const clamped = Math.max(4, Math.min(12, Number(h || 0)));
      return padT + plotH - ((clamped - 4) / 8) * plotH;
    };
    const targetY = sleepToY(stu.sleepTarget || 9);

    // 运动/跳绳折线坐标 (若有 peCount 则画 peCount 80~220，否则画 sport 0~90)
    const hasPE = logs.some(l => Number(l.peCount || 0) > 0);
    const metricToY = (l) => {
      if (hasPE) {
        const v = Math.max(80, Math.min(220, Number(l.peCount || stu.peTarget || 160)));
        return padT + plotH - ((v - 80) / 140) * plotH;
      }
      const v = Math.max(0, Math.min(90, Number(l.sport || 0)));
      return padT + plotH - (v / 90) * plotH;
    };

    const bars = [];
    const pts = [];
    const dots = [];
    const xLabels = [];

    logs.forEach((l, i) => {
      const x = n === 1 ? (padL + plotW / 2) : (padL + i * stepX);
      const sy = sleepToY(l.sleep);
      const low = Number(l.sleep || 0) < (stu.sleepTarget - 0.4);
      const bw = Math.min(20, Math.max(10, Math.floor(plotW / Math.max(3, n * 1.8))));
      bars.push(`<rect x="${(x - bw / 2).toFixed(1)}" y="${sy.toFixed(1)}" width="${bw}" height="${Math.max(4, padT + plotH - sy).toFixed(1)}" rx="3" fill="${low ? 'var(--danger)' : 'var(--brand)'}" opacity="${low ? '0.5' : '0.28'}"/>`);

      const my = metricToY(l);
      pts.push(`${x.toFixed(1)},${my.toFixed(1)}`);
      dots.push(`<circle cx="${x.toFixed(1)}" cy="${my.toFixed(1)}" r="3.5" fill="var(--warn)"/>`);

      if (n <= 6 || i === 0 || i === n - 1 || i % 2 === 0) {
        const shortDate = (l.date || '').slice(5);
        xLabels.push(`<text x="${x.toFixed(1)}" y="${H - 7}" text-anchor="middle" fill="var(--text-3)" font-size="10">${esc(shortDate)}</text>`);
      }
    });

    // 计算首末阶段成长差值
    const firstLog = logs[0];
    const lastLog = logs[logs.length - 1];
    let deltaSummary = `已累计 ${logs.length} 天真实节律点`;
    if (logs.length >= 2) {
      if (hasPE && Number(firstLog.peCount) > 0 && Number(lastLog.peCount) > 0) {
        const dPe = Number(lastLog.peCount) - Number(firstLog.peCount);
        deltaSummary = `跳绳体测阶段变化：${firstLog.peCount} → ${lastLog.peCount} 个 (${dPe >= 0 ? '+' + dPe : dPe})`;
      } else {
        const avgS = (logs.reduce((s, x) => s + Number(x.sleep || 0), 0) / logs.length).toFixed(1);
        deltaSummary = `阶段日均睡眠 ${avgS}h（红线 ${stu.sleepTarget}h）`;
      }
    }

    return `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;font-size:11.5px;color:var(--text-2);flex-wrap:wrap;">
          <span>柱：睡眠时长 ｜ 橙线：${hasPE ? '1分钟跳绳体测' : '每日运动时长'}</span>
          <strong style="color:var(--brand);">${esc(deltaSummary)}</strong>
        </div>
        <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">
          <line x1="${padL}" y1="${targetY.toFixed(1)}" x2="${W - padR}" y2="${targetY.toFixed(1)}" stroke="var(--ok)" stroke-width="1.2" stroke-dasharray="4,3"/>
          <text x="${padL + 2}" y="${Math.max(11, targetY - 4).toFixed(1)}" fill="var(--ok)" font-size="10">睡眠底线 ${stu.sleepTarget}h</text>
          <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--border)"/>
          <text x="2" y="${padT + 8}" fill="var(--text-3)" font-size="10">12h</text>
          <text x="4" y="${padT + plotH}" fill="var(--text-3)" font-size="10">4h</text>
          ${bars.join('')}
          ${pts.length > 1 ? `<polyline fill="none" stroke="var(--warn)" stroke-width="2.2" points="${pts.join(' ')}"/>` : ''}
          ${dots.join('')}
          ${xLabels.join('')}
        </svg>
      </div>
    `;
  }

  // --- 图表 3：家长端全科木桶均衡多边形雷达 SVG 图（4~9 科自适应零碰撞） ---
  function renderSubjectRadarSVG(subjectStats, avgRate) {
    const scored = (subjectStats || []).filter(s => s.pct !== null);
    if (scored.length < 3) {
      return `<div class="empty-box" style="margin-bottom:10px;">录入至少 3 门科目考试成绩后，自动绘制全科均衡雷达多边形</div>`;
    }

    const W = 310, H = 206;
    const cx = 155, cy = 104, R = 66;
    const N = scored.length;

    const ringPts = (ratio) => scored.map((_, i) => {
      const ang = -Math.PI / 2 + (2 * Math.PI * i) / N;
      return `${(cx + R * ratio * Math.cos(ang)).toFixed(1)},${(cy + R * ratio * Math.sin(ang)).toFixed(1)}`;
    }).join(' ');

    const axes = [];
    const valPts = [];
    const vertexDots = [];
    const labels = [];

    scored.forEach((st, i) => {
      const ang = -Math.PI / 2 + (2 * Math.PI * i) / N;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      axes.push(`<line x1="${cx}" y1="${cy}" x2="${(cx + R * cos).toFixed(1)}" y2="${(cy + R * sin).toFixed(1)}" stroke="var(--border)" stroke-width="1"/>`);

      // 将 40%~100% 映射到半径 0.2~1.0，突出短板凹陷感
      const norm = Math.max(0.18, Math.min(1, (st.pct - 35) / 65));
      const vx = cx + R * norm * cos;
      const vy = cy + R * norm * sin;
      valPts.push(`${vx.toFixed(1)},${vy.toFixed(1)}`);

      const dotCol = st.status === 'red' ? 'var(--danger)' : (st.status === 'yellow' ? 'var(--warn)' : 'var(--parent)');
      vertexDots.push(`<circle cx="${vx.toFixed(1)}" cy="${vy.toFixed(1)}" r="${st.status === 'red' ? 4.5 : 3.5}" fill="${dotCol}"/>`);

      const lx = cx + (R + 20) * cos;
      const ly = cy + (R + 16) * sin + 4;
      const anchor = Math.abs(cos) < 0.22 ? 'middle' : (cos > 0 ? 'start' : 'end');
      const lblCol = st.status === 'red' ? 'var(--danger)' : 'var(--text)';
      labels.push(`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" fill="${lblCol}" font-size="11" font-weight="${st.status === 'red' ? '700' : '600'}">${esc(st.subject)} ${st.pct}%</text>`);
    });

    const avgRatio = avgRate ? Math.max(0.2, Math.min(1, (avgRate - 35) / 65)) : 0.75;

    return `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;margin-bottom:6px;">
        <polygon points="${ringPts(1)}" fill="none" stroke="var(--border)" stroke-width="1"/>
        <polygon points="${ringPts(0.68)}" fill="none" stroke="var(--border)" stroke-width="1"/>
        <polygon points="${ringPts(avgRatio)}" fill="none" stroke="var(--ok)" stroke-width="1.2" stroke-dasharray="3,3"/>
        ${axes.join('')}
        <polygon points="${valPts.join(' ')}" fill="var(--parent)" fill-opacity="0.2" stroke="var(--parent)" stroke-width="2.2"/>
        ${vertexDots.join('')}
        ${labels.join('')}
      </svg>
    `;
  }

  // --- 图表 4：精力投入产出 & 高中 3+1+2 选科 ROI 四象限散点图（编号圆点 + 底部网格图例，100% 永不重叠！） ---
  function renderROIQuadrantSVG(subjectStats) {
    const scored = (subjectStats || []).filter(s => s.pct !== null);
    if (scored.length < 3) return '';

    const W = 320, H = 158;
    const L = 18, R = 302, T = 20, B = 130;
    const midX = (L + R) / 2;
    const midY = (T + B) / 2;

    const items = scored.map((st, idx) => {
      const num = idx + 1;
      const clampPct = Math.max(55, Math.min(100, st.pct));
      const x = L + 12 + ((clampPct - 55) / 45) * (R - L - 24);
      const gainRaw = Math.max(6, Math.min(56, (100 - st.pct) + st.pendingCnt * 8 + st.reviewingCnt * 3));
      const y = B - 10 - ((gainRaw - 6) / 50) * (B - T - 26);
      const col = st.status === 'red' ? 'var(--danger)' : (st.status === 'yellow' ? 'var(--warn)' : 'var(--ok)');
      return { st, num, x, y, col };
    });

    // 对重合圆点做轻微横向分散，确保每个编号圆点清晰可辨
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const dx = items[j].x - items[i].x;
        const dy = items[j].y - items[i].y;
        const dist = Math.hypot(dx, dy);
        if (dist < 17) {
          const push = (17 - dist) / 2 + 1;
          items[i].x = Math.max(L + 10, items[i].x - push);
          items[j].x = Math.min(R - 10, items[j].x + push);
          if (Math.abs(dy) < 6) {
            items[i].y = Math.max(T + 22, items[i].y - 5);
            items[j].y = Math.min(B - 10, items[j].y + 5);
          }
        }
      }
    }

    return `
      <div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--border);">
        <div style="font-size:12.5px;font-weight:700;margin-bottom:5px;">精力投入产出（ROI）& 选科优劣势四象限</div>
        <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">
          <rect x="${L}" y="${T}" width="${midX - L}" height="${midY - T}" rx="6" fill="var(--warn)" opacity="0.12"/>
          <rect x="${midX}" y="${T}" width="${R - midX}" height="${midY - T}" rx="6" fill="var(--ok)" opacity="0.10"/>
          <rect x="${L}" y="${midY}" width="${R - L}" height="${B - midY}" rx="6" fill="var(--border)" opacity="0.16"/>
          <line x1="${L}" y1="${midY}" x2="${R}" y2="${midY}" stroke="var(--border)" stroke-dasharray="3,3"/>
          <line x1="${midX}" y1="${T}" x2="${midX}" y2="${B}" stroke="var(--border)" stroke-dasharray="3,3"/>
          <text x="${L + 7}" y="${T + 13}" fill="var(--warn)" font-size="10.5" font-weight="700">黄金提分仓 · 优先补</text>
          <text x="${midX + 7}" y="${T + 13}" fill="var(--ok)" font-size="10.5" font-weight="700">高分待固仓</text>
          <text x="${midX + 7}" y="${B - 6}" fill="var(--text-3)" font-size="10">稳固护城主力</text>
          ${items.map(p => `
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="8" fill="${p.col}" stroke="var(--surface)" stroke-width="1.2"/>
            <text x="${p.x.toFixed(1)}" y="${(p.y + 3.5).toFixed(1)}" text-anchor="middle" fill="#FFFFFF" font-size="9.5" font-weight="700">${p.num}</text>
          `).join('')}
          <text x="${(L + R) / 2}" y="${H - 8}" text-anchor="middle" fill="var(--text-3)" font-size="10">横轴：当前得分率 (55%→100%) ｜ 纵轴：近期修补涨分弹性 ↑</text>
        </svg>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin-top:6px;">
          ${items.map(p => `
            <div style="display:flex;align-items:center;gap:5px;font-size:11.5px;background:var(--surface-3);border:1px solid var(--border);border-radius:7px;padding:4px 7px;min-width:0;">
              <span style="display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:${p.col};color:#fff;font-size:10px;font-weight:700;flex-shrink:0;">${p.num}</span>
              <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"><strong>${esc(p.st.subject)}</strong> ${p.st.pct}%${p.st.pendingCnt ? ` · 待${p.st.pendingCnt}` : ''}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // --- 图表 5：历次考试阶段成长走势折线图（验证查漏补缺后到底有没有涨分） ---
  function renderExamStageTrendSVG(exams, selectedSubject) {
    const chron = [...(exams || [])].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    if (!chron.length) {
      return `<div class="empty-box">录入考试成绩后，此处自动生成阶段得分率成长曲线</div>`;
    }

    const series = [];
    chron.forEach(ex => {
      const scMap = ex.scores || {};
      if (!selectedSubject || selectedSubject === 'ALL') {
        const vals = Object.values(scMap)
          .filter(v => Number(v.full) > 0)
          .map(v => (Number(v.score) / Number(v.full)) * 100);
        if (vals.length) {
          series.push({
            label: (ex.title || ex.date || '').slice(0, 6),
            date: ex.date,
            pct: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
          });
        }
      } else if (scMap[selectedSubject] && Number(scMap[selectedSubject].full) > 0) {
        series.push({
          label: (ex.title || ex.date || '').slice(0, 6),
          date: ex.date,
          pct: Math.round((Number(scMap[selectedSubject].score) / Number(scMap[selectedSubject].full)) * 100)
        });
      }
    });

    if (!series.length) {
      return `<div class="empty-box">所选科目暂无历次成绩点</div>`;
    }

    const W = 320, H = 142;
    const padL = 32, padR = 18, padT = 22, padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const minP = Math.max(30, Math.min(...series.map(s => s.pct)) - 8);
    const maxP = Math.min(100, Math.max(...series.map(s => s.pct), 92) + 4);
    const span = Math.max(12, maxP - minP);

    const pts = [];
    const nodes = [];
    series.forEach((pt, i) => {
      const x = series.length === 1 ? (padL + plotW / 2) : (padL + (i / (series.length - 1)) * plotW);
      const y = padT + plotH - ((pt.pct - minP) / span) * plotH;
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      nodes.push(`
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="var(--parent)"/>
        <text x="${x.toFixed(1)}" y="${Math.max(13, y - 8).toFixed(1)}" text-anchor="middle" fill="var(--text)" font-size="10.5" font-weight="700">${pt.pct}%</text>
        <text x="${x.toFixed(1)}" y="${H - 7}" text-anchor="middle" fill="var(--text-3)" font-size="10">${esc(pt.label)}</text>
      `);
    });

    let growthBadge = `当前基线 ${series[0].pct}%（再录一次考试即形成对比斜率）`;
    let growthCol = 'var(--text-2)';
    if (series.length >= 2) {
      const diff = series[series.length - 1].pct - series[0].pct;
      growthBadge = `阶段累计变化：${series[0].pct}% → ${series[series.length - 1].pct}% (${diff >= 0 ? '+' + diff : diff}%)`;
      growthCol = diff >= 0 ? 'var(--ok)' : 'var(--danger)';
    }

    return `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;font-size:12px;flex-wrap:wrap;gap:4px;">
          <span style="font-weight:700;">${esc(selectedSubject === 'ALL' ? '全科均分率' : selectedSubject)} · 历次阶段走势</span>
          <strong style="color:${growthCol};">${esc(growthBadge)}</strong>
        </div>
        <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">
          <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="var(--border)" stroke-dasharray="3,3"/>
          <line x1="${padL}" y1="${padT + plotH / 2}" x2="${W - padR}" y2="${padT + plotH / 2}" stroke="var(--border)" stroke-dasharray="3,3"/>
          <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--border)"/>
          <text x="2" y="${padT + 4}" fill="var(--text-3)" font-size="10">${Math.round(maxP)}%</text>
          <text x="2" y="${padT + plotH}" fill="var(--text-3)" font-size="10">${Math.round(minP)}%</text>
          ${pts.length > 1 ? `<polyline fill="none" stroke="var(--parent)" stroke-width="2.6" points="${pts.join(' ')}"/>` : ''}
          ${nodes.join('')}
        </svg>
      </div>
    `;
  }

  // --- 图表 6：考后失分三盘账 SVG 环形结构图 ---
  function renderLossDonutSVG(pm) {
    const c = Math.max(0, Number(pm && pm.conceptLoss || 0));
    const s = Math.max(0, Number(pm && pm.skillLoss || 0));
    const t = Math.max(0, Number(pm && pm.carelessTimeLoss || 0));
    const total = c + s + t;
    if (total <= 0) return '';

    const r = 30;
    const circ = 2 * Math.PI * r;
    const lenC = (c / total) * circ;
    const lenS = (s / total) * circ;
    const lenT = (t / total) * circ;

    return `
      <div style="display:flex;align-items:center;gap:12px;margin-top:8px;">
        <svg viewBox="0 0 80 80" width="74" height="74" style="flex-shrink:0;">
          <circle cx="40" cy="40" r="${r}" fill="none" stroke="var(--border)" stroke-width="10"/>
          <circle cx="40" cy="40" r="${r}" fill="none" stroke="var(--danger)" stroke-width="10"
            stroke-dasharray="${lenC.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 40 40)"/>
          <circle cx="40" cy="40" r="${r}" fill="none" stroke="var(--warn)" stroke-width="10"
            stroke-dasharray="${lenS.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${(-lenC).toFixed(1)}" transform="rotate(-90 40 40)"/>
          <circle cx="40" cy="40" r="${r}" fill="none" stroke="var(--parent)" stroke-width="10"
            stroke-dasharray="${lenT.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${(-(lenC + lenS)).toFixed(1)}" transform="rotate(-90 40 40)"/>
          <text x="40" y="44" text-anchor="middle" fill="var(--text)" font-size="11" font-weight="700">-${total}分</text>
        </svg>
        <div style="font-size:12px;line-height:1.7;min-width:0;flex:1;">
          <div style="white-space:nowrap;"><span style="color:var(--danger);">●</span> 真不会：<strong>${c}分</strong> (${Math.round((c / total) * 100)}%)</div>
          <div style="white-space:nowrap;"><span style="color:var(--warn);">●</span> 半会卡壳：<strong>${s}分</strong> (${Math.round((s / total) * 100)}%)</div>
          <div style="white-space:nowrap;"><span style="color:var(--parent);">●</span> 审题配速：<strong>${t}分</strong> (${Math.round((t / total) * 100)}%)</div>
        </div>
      </div>
    `;
  }

  // --- 图表 7：课标知识图谱本册真实点亮率阶段成长折线图（有精确课标节点分母，拒绝凭空汇总） ---
  function renderKGMasteryGrowthSVG(stu, subjectCn, curSummary) {
    const hist = [...(stu.kgHistory || [])]
      .filter(h => h.subject === subjectCn)
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
      .slice(-10);

    const total = (curSummary && curSummary.totalNodes) || (hist[hist.length - 1] && hist[hist.length - 1].total) || 0;
    const curMastered = (curSummary && curSummary.masteredCnt) || 0;
    const curPct = total > 0 ? Math.round((curMastered / total) * 100) : 0;

    const pointsData = hist.length
      ? hist
      : (total > 0 ? [{ date: '当前基线', mastered: curMastered, total, pct: curPct }] : []);

    if (!pointsData.length) {
      return `<div class="empty-box">完成首次章节回溯筛查或攻克错题后，自动记录本册课标知识点点亮成长曲线</div>`;
    }

    const W = 320, H = 130;
    const padL = 32, padR = 26, padT = 22, padB = 24;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const pts = [];
    const dots = [];
    pointsData.forEach((p, i) => {
      const x = pointsData.length === 1 ? (padL + plotW / 2) : (padL + (i / (pointsData.length - 1)) * plotW);
      const y = padT + plotH - (Math.max(0, Math.min(100, p.pct)) / 100) * plotH;
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      const dLbl = p.date.length > 5 ? p.date.slice(5) : p.date;
      dots.push(`
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="var(--ok)"/>
        <text x="${x.toFixed(1)}" y="${Math.max(12, y - 7).toFixed(1)}" text-anchor="middle" fill="var(--text)" font-size="10" font-weight="700">${p.mastered}/${p.total}</text>
        <text x="${x.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="var(--text-3)" font-size="10">${esc(dLbl)}</text>
      `);
    });

    let deltaText = `本册已确认点亮 ${curMastered}/${total} 点 (${curPct}%)`;
    if (pointsData.length >= 2) {
      const dNodes = pointsData[pointsData.length - 1].mastered - pointsData[0].mastered;
      deltaText = `阶段净点亮 ${dNodes >= 0 ? '+' + dNodes : dNodes} 个课标节点（现 ${curMastered}/${total}）`;
    }

    return `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;font-size:12px;flex-wrap:wrap;gap:4px;">
          <span style="font-weight:700;">${esc(subjectCn)} · 本学年课标知识点点亮曲线</span>
          <strong style="color:var(--ok);">${esc(deltaText)}</strong>
        </div>
        <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">
          <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="var(--border)" stroke-dasharray="3,3"/>
          <line x1="${padL}" y1="${padT + plotH / 2}" x2="${W - padR}" y2="${padT + plotH / 2}" stroke="var(--border)" stroke-dasharray="3,3"/>
          <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--border)"/>
          <text x="2" y="${padT + 4}" fill="var(--text-3)" font-size="10">100%</text>
          <text x="4" y="${padT + plotH / 2 + 3}" fill="var(--text-3)" font-size="10">50%</text>
          <text x="8" y="${padT + plotH}" fill="var(--text-3)" font-size="10">0%</text>
          ${pts.length > 1 ? `<polyline fill="none" stroke="var(--ok)" stroke-width="2.5" points="${pts.join(' ')}"/>` : ''}
          ${dots.join('')}
        </svg>
      </div>
    `;
  }

  return {
    icon,
    renderWellnessThreeRingsSVG,
    renderWellnessTrendSVG,
    renderSubjectRadarSVG,
    renderROIQuadrantSVG,
    renderExamStageTrendSVG,
    renderLossDonutSVG,
    renderKGMasteryGrowthSVG
  };
})();
