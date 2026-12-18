/* ==========================================================================
   知微 V3.0 · 纯离线 FSRS 记忆调度 + 考期倒推锁 + 5题二分摸底 + 典藏印章引擎
   (www/js/fsrs-mistake-engine.js)
   融合开源精华：
   1) open-spaced-repetition/ts-fsrs 核心 DSR (Difficulty / Stability / Retrievability)
   2) Students-of-Local/myelinate 考期倒推抗债锁 (Exam-Clamped Interval)
   3) 多邻国休整护心盾 (Freeze Shield - 冻结记忆衰减时钟，生病/大考零惩罚)
   4) 科大讯飞精准学式「先修 DAG 二分脉冲 5 题摸底」
   5) 语英原句声波闪卡 + 政史地生/理化实验「毛玻璃图像遮罩卡」
   ========================================================================== */
window.ZW_ENGINE = (function () {
  'use strict';

  const DAY_MS = 86400000;

  function todayStr(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function diffDays(fromDateStr, toDateStr) {
    if (!fromDateStr || !toDateStr) return 0;
    const t1 = new Date(fromDateStr + 'T00:00:00').getTime();
    const t2 = new Date(toDateStr + 'T00:00:00').getTime();
    if (isNaN(t1) || isNaN(t2)) return 0;
    return Math.max(0, Math.round((t2 - t1) / DAY_MS));
  }

  // --- 1. FSRS-Lite 离线记忆核心公式 (DSR Model) ---
  // R(t, S) = (1 + t / (9 * S))^(-1)  => 当 t = S 时 R = 90%
  function computeRetrievability(card, today, freezeDays = 0) {
    const S = Math.max(0.5, Number(card.stability || 1.8));
    const last = card.lastReviewedAt || card.createdAt || today;
    const elapsed = Math.max(0, diffDays(last, today) - Number(freezeDays || 0));
    const r = Math.pow(1 + elapsed / (9 * S), -1);
    return Math.max(0.1, Math.min(1, r));
  }

  // grade: 1=Again(重忘), 2=Hard(吃力), 3=Good(稳妥), 4=Easy(秒答)
  function scheduleNextFSRS(card, grade, today, targetExamDate) {
    let D = Number(card.difficulty || 5.2);
    let S = Number(card.stability || 1.8);
    const R = computeRetrievability(card, today, 0);

    // Update Difficulty [1..10]
    D = Math.min(10, Math.max(1, D - 0.75 * (grade - 3)));

    if (grade === 1) {
      // Relapse: shrink stability, review tomorrow
      S = Math.max(0.8, S * 0.42);
    } else {
      const hardFactor = grade === 2 ? 0.78 : (grade === 4 ? 1.35 : 1.0);
      const gain = 1 + Math.exp(1.05) * (11 - D) * Math.pow(S, -0.18) * (Math.exp((1 - R) * 0.85) - 0.12) * hardFactor;
      S = Math.min(180, Math.max(1.2, S * Math.max(1.25, gain)));
    }

    // Desired retention = 0.86 => interval ~ S * (1/0.86 - 1) * 9 = S * 1.465
    let interval = grade === 1 ? 1 : Math.max(1, Math.round(S * 1.45));

    // myelinate Exam-Clamped Lock: 若距目标大考 <= 14 天且当前题尚未真考免疫，收敛复习点至考前 2 天内
    if (targetExamDate && card.status !== 'IMMUNIZED') {
      const daysToExam = diffDays(today, targetExamDate);
      if (daysToExam >= 2 && daysToExam <= 16 && interval > daysToExam - 1) {
        interval = Math.max(1, daysToExam - 2);
      }
    }

    return {
      difficulty: Number(D.toFixed(2)),
      stability: Number(S.toFixed(2)),
      intervalDays: interval,
      lastReviewedAt: today,
      nextReview: todayStr(interval)
    };
  }

  // --- 2. 蝴蝶效应 30 天连锁推演计算 (供星图时间滑块实时驱动) ---
  function simulateButterfly(stu, mode, dayOffset) {
    const C = window.ZW_CURRICULUM;
    const stageCfg = C.getStageConfig(stu.stage);
    const mistakes = stu.mistakes || [];
    const activeNodes = new Set(mistakes.filter(m => m.status !== 'IMMUNIZED').map(m => m.nodeId).filter(Boolean));
    const immunizedNodes = new Set(mistakes.filter(m => m.status === 'IMMUNIZED' || m.status === 'FSRS_ACTIVE').map(m => m.nodeId).filter(Boolean));

    // Build reverse adjacency (who depends on whom)
    const downstream = {};
    C.KNOWLEDGE_DAG.forEach(n => {
      if (n.prereq) {
        if (!downstream[n.prereq]) downstream[n.prereq] = [];
        downstream[n.prereq].push(n.id);
      }
    });

    const p = Math.max(0, Math.min(1, dayOffset / 30));
    const infected = new Set(activeNodes);

    if (mode === 'drift') {
      // Propagate red infection downstream every ~9 days
      const hops = Math.floor(p * 3.2);
      let frontier = Array.from(activeNodes);
      for (let h = 0; h < hops; h++) {
        const nextF = [];
        frontier.forEach(nid => {
          (downstream[nid] || []).forEach(childId => {
            infected.add(childId);
            nextF.push(childId);
          });
        });
        frontier = nextF;
      }
    }

    const baseSleep = Number((stu.wellness && stu.wellness.sleep) || stageCfg.sleepTarget);
    const projectedSleep = mode === 'heal'
      ? Math.max(baseSleep, stageCfg.sleepTarget)
      : Math.max(6.2, Number((stageCfg.sleepTarget - p * 2.2).toFixed(1)));

    const projectedMinutes = mode === 'heal'
      ? (stageCfg.id === 'elem_low' ? 18 : 30)
      : Math.round(32 + p * 78);

    return {
      infectedNodes: infected,
      immunizedNodes,
      projectedSleep,
      projectedMinutes,
      collapsedCount: Math.max(0, infected.size - activeNodes.size)
    };
  }

  // --- 3. 讯飞式「5题顺藤摸瓜二分脉冲摸底」生成器 ---
  const PROBE_BANK = {
    jm_alg: {
      q: '化简并求值：当 a = -2 时，代数式 -(a² - 3a) + 2a² 的值是？',
      opts: ['-2', '-10', '10', '2'],
      ans: 0,
      why: '考察负号括号展开与 (-2)² 符号优先级'
    },
    jm_eq2: {
      q: '将二次三项式 x² - 6x + 5 配方成顶点式 (x - h)² + k，结果正确的是？',
      opts: ['(x - 3)² - 4', '(x - 3)² + 5', '(x - 6)² - 4', '(x + 3)² - 4'],
      ans: 0,
      why: '考察一次项系数一半的平方补偿（+9 再 -9）'
    },
    jm_fn2: {
      q: '已知 y = (x - 2)² - 1，当 x ∈ [3, 5] 时，函数 y 的最小值为？',
      opts: ['0（在 x=3 处取得）', '-1（在顶点 x=2 处取得）', '8（在 x=5 处取得）', '3'],
      ans: 0,
      why: '核心陷阱：对称轴 x=2 不在区间 [3,5] 内，不能直接取顶点值 -1！'
    },
    jm_tri: {
      q: '在 △ABC 中，D 为 BC 中点，遇到“中点+线段倍长”证明全等，首选辅助线模型是？',
      opts: ['倍长中线法构造 SAS 全等', '直接作高线用勾股定理', '旋转 90°', '随便连对角线'],
      ans: 0,
      why: '考察初中平面几何核心中点辅助线直觉'
    },
    jh_mat: {
      q: '历史主观题设问“根据材料并结合所学，简析商鞅变法的影响”，最易丢分的写法是？',
      opts: ['脱离材料原话只死背课本套话，且不分政治/经济/军事角度', '先圈材料关键词再映射课本术语分点作答', '标清 ①②③ 序号', '兼顾积极作用与历史局限'],
      ans: 0,
      why: '考察政史主观题「材料证据 → 教材术语」四步踩分意识'
    },
    em_num20: {
      q: '【算理小探测】算 13 - 5 时，用“破十法”第一步先拿 10 减 5 得 5，第二步要做什么？',
      opts: ['把剩下的 5 和个位原有的 3 加起来得 8', '把 5 再减去 3 得 2', '不用管个位的 3 了', '随便猜一个数'],
      ans: 0,
      why: '检验低年级孩子是真懂十进制拆分，还是死背减法表'
    },
    sm_fn_prop: {
      q: '【高中衔接探测】若函数 f(x) = x² - 2ax + 3 在区间 [1, 3] 上单调递增，实数 a 的取值范围是？',
      opts: ['a ≤ 1', 'a ≥ 1', '1 ≤ a ≤ 3', 'a ≤ 3'],
      ans: 0,
      why: '开口向上抛物线在 [1,3] 单调递增 ⇔ 对称轴 x=a 必须在区间左端点 1 的左侧（含重合）'
    }
  };

  function getProbeQuestionsForStage(stageId) {
    const orderByStage = {
      elem_low: ['em_num20'],
      elem_high: ['em_num20', 'jm_alg', 'jh_mat'],
      junior: ['jm_eq2', 'jm_fn2', 'jm_alg', 'jm_tri', 'jh_mat'],
      senior: ['sm_fn_prop', 'jm_fn2', 'jm_eq2', 'jh_mat']
    };
    const ids = orderByStage[stageId] || orderByStage.junior;
    const C = window.ZW_CURRICULUM;
    return ids.map(nid => {
      const node = C.NODE_MAP.get(nid) || { id: nid, subject: '数学', name: nid };
      const item = PROBE_BANK[nid];
      return { nodeId: nid, subject: node.subject, nodeName: node.name, prereq: node.prereq, ...item };
    });
  }

  // --- 4. 三通道保底语音发声引擎 (Android 原生 TTS + 国内直连真人词典流 + Web Speech + 离线清脆提示音) ---
  let dictationTimer = null;
  let activeAudioEl = null;
  let audioCtx = null;

  function playCueBell(freq = 660, durationSec = 0.11) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + durationSec);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + durationSec);
    } catch (_) {}
  }

  function stopDictation() {
    if (dictationTimer) {
      clearTimeout(dictationTimer);
      dictationTimer = null;
    }
    if (activeAudioEl) {
      try { activeAudioEl.pause(); activeAudioEl = null; } catch (_) {}
    }
    if (window.ZhiWeiNativeTTS && typeof window.ZhiWeiNativeTTS.stop === 'function') {
      try { window.ZhiWeiNativeTTS.stop(); } catch (_) {}
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
  }

  function speakTextOnce(text, cb) {
    const clean = (text || '').trim();
    if (!clean) {
      if (cb) cb();
      return;
    }
    const isEng = /^[a-zA-Z0-9\s\-',.?!]+$/.test(clean);
    const lang = isEng ? 'en-US' : 'zh-CN';
    const estMs = isEng ? Math.max(1500, clean.length * 115) : Math.max(1700, clean.length * 360);

    // 通道 1：安卓 APK 原生系统 TTS (100% 离线发声)
    if (window.ZhiWeiNativeTTS && typeof window.ZhiWeiNativeTTS.speak === 'function') {
      try {
        const ok = window.ZhiWeiNativeTTS.speak(clean, lang, 0.88);
        if (ok) {
          dictationTimer = setTimeout(() => { if (cb) cb(); }, estMs);
          return;
        }
      } catch (_) {}
    }

    // 通道 2：桌面端浏览器自带有效语音库 (过滤安卓 WebView 空壳 speechSynthesis)
    const hasWebVoices = window.speechSynthesis && typeof window.speechSynthesis.getVoices === 'function' && window.speechSynthesis.getVoices().length > 0;
    if (hasWebVoices) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = lang;
        u.rate = 0.88;
        let finished = false;
        const doneOnce = () => {
          if (finished) return;
          finished = true;
          if (cb) cb();
        };
        u.onend = () => { dictationTimer = setTimeout(doneOnce, 350); };
        u.onerror = () => tryOnlineDictAudio(clean, isEng, estMs, doneOnce);
        window.speechSynthesis.speak(u);
        // Watchdog in case WebView stalls onend
        dictationTimer = setTimeout(doneOnce, estMs + 1600);
        return;
      } catch (_) {}
    }

    // 通道 3：国内直连有道词典发音流保底（免 Key，中英双语高清人声）
    tryOnlineDictAudio(clean, isEng, estMs, cb);
  }

  function tryOnlineDictAudio(clean, isEng, estMs, cb) {
    try {
      const url = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&le=${isEng ? 'eng' : 'zh'}&type=2`;
      const aud = new Audio(url);
      activeAudioEl = aud;
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (cb) cb();
      };
      aud.onended = () => { dictationTimer = setTimeout(finish, 350); };
      aud.onerror = () => {
        playCueBell(520, 0.16);
        dictationTimer = setTimeout(finish, estMs);
      };
      const p = aud.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          playCueBell(520, 0.16);
          dictationTimer = setTimeout(finish, estMs);
        });
      }
      dictationTimer = setTimeout(finish, estMs + 2200);
    } catch (_) {
      playCueBell(520, 0.16);
      dictationTimer = setTimeout(() => { if (cb) cb(); }, estMs);
    }
  }

  function startAutoDictation(words, onProgress, onDone) {
    stopDictation();
    if (!words || !words.length) {
      if (onDone) onDone();
      return;
    }
    playCueBell(740, 0.12);
    let idx = 0;

    function step() {
      if (idx >= words.length) {
        playCueBell(880, 0.18);
        if (onDone) onDone();
        return;
      }
      const item = words[idx];
      if (onProgress) onProgress(idx, words.length, item, 'reading_1');

      speakTextOnce(item.term, () => {
        dictationTimer = setTimeout(() => {
          if (onProgress) onProgress(idx, words.length, item, 'reading_2');
          speakTextOnce(item.term, () => {
            playCueBell(587, 0.09);
            if (onProgress) onProgress(idx, words.length, item, 'writing_pause');
            dictationTimer = setTimeout(() => {
              idx += 1;
              step();
            }, 4600);
          });
        }, 900);
      });
    }

    step();
  }

  return {
    todayStr,
    diffDays,
    computeRetrievability,
    scheduleNextFSRS,
    simulateButterfly,
    getProbeQuestionsForStage,
    speakTextOnce,
    playCueBell,
    startAutoDictation,
    stopDictation
  };
})();
