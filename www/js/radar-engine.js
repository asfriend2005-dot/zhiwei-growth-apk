/* ==========================================================================
   知微 V2.0 · 早期苗头红黄灯预警雷达 & 身心负荷熔断调度器 (radar-engine.js)
   核心职责：从平时细微信号里及早抓出“断链苗头、偏科苗头、假粗心苗头”，
             并与睡眠/运动/情绪联动，防止积重难返导致孩子放弃自己。
   ========================================================================== */
window.ZW_RADAR = (function () {
  'use strict';

  function daysBetween(d1Str, d2Str) {
    const t1 = new Date(d1Str).getTime();
    const t2 = new Date(d2Str).getTime();
    if (isNaN(t1) || isNaN(t2)) return 999;
    return Math.round(Math.abs(t2 - t1) / 86400000);
  }

  function analyzeStudent(stu, today) {
    const C = window.ZW_CURRICULUM;
    const stageCfg = C.getStageConfig(stu.stage);
    const mistakes = stu.mistakes || [];
    const exams = stu.exams || [];
    const w = stu.wellness || { sport: stageCfg.sportTarget, sleep: stageCfg.sleepTarget, mood: 'good' };

    // --- 1. 身心负荷熔断评估 (Wellness Circuit Breaker) ---
    const sleepVal = Number(w.sleep || 0);
    const sportVal = Number(w.sport || 0);
    const sleepDeficit = sleepVal > 0 && sleepVal < stageCfg.sleepTarget - 0.5;
    const sportLow = sportVal < stageCfg.sportTarget * 0.5;
    const isTired = w.mood === 'tired';

    let quota = stageCfg.dailyMistakeQuota;
    let circuitBroken = false;
    let wellnessMsg = `睡眠 ${sleepVal || '--'}h（基准 ${stageCfg.sleepTarget}h）· 运动 ${sportVal}min · 节律健康，今日可稳步推进 ${quota} 道靶向修补。`;

    if (sleepDeficit || isTired) {
      circuitBroken = true;
      quota = 1; // 熔断减量至最多 1 题！
      wellnessMsg = `🛡️ 负荷熔断保护已触发：${sleepDeficit ? `昨晚睡眠 ${sleepVal}h 低于本学段红线（${stageCfg.sleepTarget}h）` : '孩子自评今日偏累/作业多'}。今日错题推送已自动限流至 1 题，禁加拓展题，请优先保睡眠与户外活动！`;
    } else if (sportLow) {
      wellnessMsg = `🌿 运动微提醒：今日运动 ${sportVal} 分钟偏少，做完手头 1–2 道题建议下楼跑跳出汗 20 分钟，大脑记忆巩固效率更高。`;
    }

    // --- 2. 红 / 橙 / 黄 三色早期苗头预警雷达 ---
    const alerts = [];

    // 2A. 偏科苗头扫描（基于成绩档案：单科得分率低于个人全科均值 >= 9%）
    if (!stageCfg.hideRanking && exams.length >= 2) {
      const ratesBySub = {};
      exams.forEach((e) => {
        const r = (Number(e.score) / Math.max(1, Number(e.full))) * 100;
        if (!ratesBySub[e.subject]) ratesBySub[e.subject] = [];
        ratesBySub[e.subject].push(r);
      });
      const allRates = exams.map((e) => (Number(e.score) / Math.max(1, Number(e.full))) * 100);
      const overallAvg = allRates.reduce((a, b) => a + b, 0) / allRates.length;

      Object.entries(ratesBySub).forEach(([sub, arr]) => {
        const subAvg = arr.reduce((a, b) => a + b, 0) / arr.length;
        if (overallAvg - subAvg >= 8.5) {
          alerts.push({
            level: 'red',
            badge: '🔴 偏科早期苗头',
            subject: sub,
            title: `【${sub}】平均得分率（${Math.round(subAvg)}%）低于个人全科基线（${Math.round(overallAvg)}%）`,
            action: `切勿等大考拉胯才救！建议本周暂停优势科超前刷题，每周切出 2 次 × 20 分钟专攻【${sub}】失分切片，先把短板拉回均值线。`
          });
        }
      });
    }

    // 2B. 知识节点断链红灯 & 高频黄灯扫描（顺着 DAG 找前置根基！）
    const activeMistakes = mistakes.filter((m) => m.status !== 'IMMUNIZED');
    const byNode = {};
    activeMistakes.forEach((m) => {
      const k = m.nodeId || `${m.subject}:${m.topic}`;
      if (!byNode[k]) byNode[k] = [];
      byNode[k].push(m);
    });

    Object.entries(byNode).forEach(([k, arr]) => {
      const sample = arr[0];
      const totalRelapse = arr.reduce((s, x) => s + (x.relapseCount || 0), 0);
      const recent14 = arr.filter((x) => daysBetween(x.createdAt || today, today) <= 14).length;
      const chain = sample.nodeId ? C.tracePrerequisiteChain(sample.nodeId) : [];
      const prereqNode = chain.length >= 2 ? chain[1] : null;

      if (totalRelapse >= 2 || arr.length >= 3) {
        alerts.push({
          level: 'red',
          badge: '🔴 知识断链警报（降维溯源）',
          subject: sample.subject,
          nodeId: sample.nodeId,
          prereqNode,
          title: `【${sample.subject} · ${sample.topic}】累计卡壳 ${arr.length} 题 / 复发 ${totalRelapse} 次`,
          action: prereqNode
            ? `禁止继续硬刷同难度题挫伤信心！图谱溯源发现其前置根基是【${prereqNode.name}】——请点「一键降维测前置」，用 15 分钟把前置地基焊牢！`
            : `同一考点反复复发，说明底层理解存在暗伤，建议开启 AI 教练「费曼小学弟模式」让孩子口述推导排雷。`
        });
      } else if (recent14 >= 2 || totalRelapse === 1) {
        alerts.push({
          level: 'yellow',
          badge: '🟡 早期漏洞黄灯',
          subject: sample.subject,
          nodeId: sample.nodeId,
          title: `【${sample.subject} · ${sample.topic}】近两周出现 ${recent14} 次波动苗头`,
          action: `漏洞尚在萌芽期！已自动排入周末「5题 A4 靶向小卷」，花 15 分钟做通 1 道变式即可彻底掐灭苗头。`
        });
      }
    });

    // 2C. “假粗心”习惯橙灯扫描（近 5 道错题 >= 3 道归因为计算/审题失误）
    const recent5 = mistakes.slice(0, 5);
    const carelessCnt = recent5.filter((m) =>
      /计算|运算|符号|审题|漏/.test(m.cause || '')
    ).length;
    if (recent5.length >= 3 && carelessCnt >= 3) {
      alerts.push({
        level: 'orange',
        badge: '🟠 习惯橙灯（识破“假粗心”）',
        subject: '跨科习惯',
        title: `最近 ${recent5.length} 道错题中有 ${carelessCnt} 道归因为“审题/运算失误”`,
        action: `心理学上没有纯“粗心”，高频低级失误 = 审题不圈限制词 + 草稿纸无序跳步。本周微习惯处方：① 读题强制圈出定义域/设问词；② 草稿纸对折分区标题号。`
      });
    }

    // Sort alerts: red -> orange -> yellow
    const order = { red: 0, orange: 1, yellow: 2 };
    alerts.sort((a, b) => order[a.level] - order[b.level]);

    // --- 3. 每日限流智能挑题（按优先级挑出 <= quota 道今日最该处理的题） ---
    const dueCandidates = mistakes
      .filter((m) => m.status !== 'IMMUNIZED' && (!m.nextReview || m.nextReview <= today))
      .sort((a, b) => (b.relapseCount || 0) - (a.relapseCount || 0) || (b.examWeight || 1) - (a.examWeight || 1));

    const todayPicks = dueCandidates.slice(0, quota);
    const deferredCount = Math.max(0, dueCandidates.length - todayPicks.length);

    return {
      stageCfg,
      circuitBroken,
      quota,
      wellnessMsg,
      alerts,
      todayPicks,
      deferredCount
    };
  }

  return { analyzeStudent };
})();
