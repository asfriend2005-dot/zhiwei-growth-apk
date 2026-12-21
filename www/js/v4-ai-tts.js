/* ==========================================================================
   知微 V4.0 · 国内三大直连 AI 引擎客户端 & 原生安卓语音听写引擎 (www/js/v4-ai-tts.js)
   1) 仅保留国内免翻墙直连三平台：
      - 火山方舟 · 豆包 (原生兼容 /api/v3/responses 与 /api/v3/chat/completions)
      - 阿里云百炼 (DashScope OpenAI 兼容)
      - 硅基流动 SiliconFlow (OpenAI 兼容)
   2) 四大扎实教学能力：
      - 拍错题结构化诊断（提取无手写痕迹干净题干 + 揪出原解错步 + 溯源前置概念 + 出1道验算过的同类变式题）
      - 单题内嵌多轮启发追问（苏格拉底引导，连续卡壳自动降维讲透前置概念）
      - 同类变式题批改验收（支持拍草稿纸或输入答案步骤，严防眼高手低假掌握）
      - AI 专项辅导室多轮对话（难题启发讲题 / 语英作文评分对照升格 / 新课预习超前自学导学 / 文科材料踩分与费曼抽查）
   3) 三通道语音报听写（Android 原生 TextToSpeech + 国内词典真人发音保底 + 桌面 Web Speech）
   ========================================================================== */
window.ZW4_AI = (function () {
  'use strict';

  const PRESETS = {
    ark: {
      name: '火山方舟 · 豆包（多模态直连）',
      baseUrl: 'https://ark.cn-beijing.volces.com/api/v3/responses',
      textModel: 'doubao-seed-2-1-lite-260915',
      visionModel: 'doubao-seed-2-1-lite-260915'
    },
    bailian: {
      name: '阿里云百炼（千问VL + DeepSeek）',
      baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      textModel: 'deepseek-v3',
      visionModel: 'qwen-vl-max'
    },
    siliconflow: {
      name: '硅基流动 SiliconFlow（国内直连）',
      baseUrl: 'https://api.siliconflow.cn/v1',
      textModel: 'deepseek-ai/DeepSeek-V3',
      visionModel: 'Qwen/Qwen2.5-VL-72B-Instruct'
    }
  };

  // --- 1. 离线图片压缩（省空间、大幅提速手机端豆包多图上传） ---
  function compressImage(file, maxW = 960, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('读取照片失败'));
      reader.onload = (ev) => {
        const img = new Image();
        img.onerror = () => reject(new Error('图片格式不支持'));
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxW) {
            h = Math.round((h * maxW) / w);
            w = maxW;
          }
          if (h > 1400) {
            w = Math.round((w * 1400) / h);
            h = 1400;
          }
          const cv = document.createElement('canvas');
          cv.width = w;
          cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(cv.toDataURL('image/jpeg', quality));
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // --- 2. 兼容 /responses (豆包新版) 与 /chat/completions (百炼/硅基) 的统一请求器 ---
  function toResponsesInput(messages) {
    // 火山方舟 /api/v3/responses 兼容写法：提取 system 为顶层 instructions，input 仅放 user / assistant
    const sysParts = [];
    const inputItems = [];
    messages.forEach(m => {
      if (m.role === 'system') {
        sysParts.push(typeof m.content === 'string' ? m.content : '');
        return;
      }
      const role = m.role === 'assistant' ? 'assistant' : 'user';
      if (typeof m.content === 'string') {
        inputItems.push({ role, content: [{ type: 'input_text', text: m.content }] });
      } else if (Array.isArray(m.content)) {
        inputItems.push({
          role,
          content: m.content.map(part => {
            if (part.type === 'image_url' && part.image_url && part.image_url.url) {
              return { type: 'input_image', image_url: part.image_url.url };
            }
            return { type: 'input_text', text: part.text || '' };
          })
        });
      } else {
        inputItems.push({ role, content: [{ type: 'input_text', text: String(m.content || '') }] });
      }
    });
    return {
      instructions: sysParts.filter(Boolean).join('\n\n'),
      input: inputItems
    };
  }

  function parseResponsesOutput(data) {
    if (data && typeof data.output_text === 'string' && data.output_text.trim()) {
      return data.output_text.trim();
    }
    if (data && Array.isArray(data.output)) {
      const parts = [];
      data.output.forEach(item => {
        if (item && item.type === 'message' && Array.isArray(item.content)) {
          item.content.forEach(c => {
            if (c && (c.type === 'output_text' || c.type === 'text') && c.text) {
              parts.push(c.text);
            }
          });
        }
      });
      if (parts.length) return parts.join('\n').trim();
    }
    return '';
  }

  let _activeController = null;

  function abortCurrentRequest() {
    if (_activeController) {
      try { _activeController.abort(); } catch (_) {}
      _activeController = null;
    }
  }

  async function requestAI(apiCfg, messages, useVision = false) {
    const key = (apiCfg && apiCfg.apiKey || '').trim();
    if (!key) {
      throw new Error('请先切到「家长端 → 档案设置」填入 AI API Key（支持豆包 / 阿里云百炼 / 硅基流动）');
    }
    const base = (apiCfg.baseUrl || PRESETS.ark.baseUrl).trim().replace(/\/+$/, '');
    const model = (useVision ? (apiCfg.visionModel || apiCfg.textModel) : apiCfg.textModel).trim();
    const useResponses = base.endsWith('/responses') || (apiCfg.preset === 'ark' && base.includes('volces.com') && !base.endsWith('/chat/completions'));

    const url = useResponses
      ? (base.endsWith('/responses') ? base : `${base}/responses`)
      : (base.endsWith('/chat/completions') ? base : `${base}/chat/completions`);

    let bodyObj;
    if (useResponses) {
      const rPack = toResponsesInput(messages);
      bodyObj = { model, stream: false, input: rPack.input };
      if (rPack.instructions) bodyObj.instructions = rPack.instructions;
      // 火山方舟 doubao-seed 系列关闭长思考，可将多图识别响应从 60s+ 降到 3~10 秒！
      if (model.includes('doubao-seed')) {
        bodyObj.thinking = { type: 'disabled' };
      }
    } else {
      bodyObj = { model, messages, temperature: 0.35, max_tokens: 1800 };
    }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    _activeController = controller;
    let timedOut = false;
    const timeoutSec = useVision ? 75 : 40;
    const timeoutId = controller ? setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutSec * 1000) : null;

    async function doFetch(payload) {
      return await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`
        },
        body: JSON.stringify(payload),
        signal: controller ? controller.signal : undefined
      });
    }

    let resp;
    try {
      resp = await doFetch(bodyObj);
      // 若服务端不接受 thinking 字段 (400)，自动去掉重试一次
      if (!resp.ok && useResponses && bodyObj.thinking && resp.status === 400) {
        delete bodyObj.thinking;
        resp = await doFetch(bodyObj);
      }
    } catch (netErr) {
      if (netErr && netErr.name === 'AbortError') {
        if (timedOut) {
          throw new Error(`AI 响应超时（超过 ${timeoutSec} 秒），建议先发 1～2 张清晰图片或稍后重试`);
        }
        throw new Error('已取消本次分析');
      }
      throw new Error(`网络请求失败：${(netErr && netErr.message) || '请检查手机网络连接'}`);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      if (_activeController === controller) _activeController = null;
    }

    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      throw new Error(`AI 请求失败 (${resp.status})：${errText.slice(0, 220) || '请核对 API Key、接口地址和模型名称'}`);
    }

    const data = await resp.json();
    const text = useResponses
      ? parseResponsesOutput(data)
      : (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content || '').trim();

    if (!text) {
      const hint = data && data.error && data.error.message ? data.error.message : JSON.stringify(data).slice(0, 120);
      throw new Error(`AI 未返回正文内容（${hint}）`);
    }
    return text;
  }

  function extractJSON(rawText) {
    const cleaned = String(rawText || '').replace(/```json/gi, '').replace(/```/g, '').trim();
    const first = cleaned.indexOf('{');
    const last = cleaned.lastIndexOf('}');
    if (first < 0 || last <= first) {
      throw new Error('模型未按 JSON 格式返回：' + cleaned.slice(0, 100));
    }
    const candidate = cleaned.slice(first, last + 1);
    // 1) 直接解析
    try {
      return JSON.parse(candidate);
    } catch (_) {}

    // 2) 自动修复数学公式常见的非法转义与裸换行（兼容 \frac / \sqrt / \cdot 等）
    const sanitized = candidate
      .replace(/\\frac/g, '\\\\frac')
      .replace(/\\(?!(["\\/bfnrt]|u[0-9a-fA-F]{4}))/g, '\\\\')
      .replace(/,\s*([}\]])/g, '$1');
    try {
      return JSON.parse(sanitized);
    } catch (e2) {
      // 3) 字段级容错提取，确保绝不白费一次 AI 识别
      const pick = (k) => {
        const m = candidate.match(new RegExp(`"${k}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`));
        return m ? m[1].replace(/\\n/g, '\n').replace(/\\"/g, '"') : '';
      };
      const topic = pick('topic');
      const cleanStem = pick('cleanStem');
      const rawErrorStep = pick('rawErrorStep');
      if (topic || cleanStem || rawErrorStep) {
        return {
          topicId: pick('topicId'),
          topic,
          cleanStem,
          rawErrorStep,
          prereqConcept: pick('prereqConcept'),
          cause: pick('cause'),
          firstHint: pick('firstHint'),
          variantQuestion: pick('variantQuestion'),
          variantAnswer: pick('variantAnswer'),
          clozePrompt: pick('clozePrompt'),
          clozeAnswer: pick('clozeAnswer'),
          vocabItems: []
        };
      }
      throw new Error('解析 AI 结果失败：' + (e2 && e2.message || '') + ' | 片段：' + candidate.slice(0, 80));
    }
  }

  async function testConnectivity(apiCfg) {
    return await requestAI(
      apiCfg,
      [{ role: 'user', content: '请只回复“知微连接成功”六个字。' }],
      false
    );
  }

  // --- 3. 错题拍照/文本结构化诊断（自动挂载知识脉络节点 + 提取遮罩自测卡/盲区词） ---
  async function diagnoseNewMistake(apiCfg, stu, subject, noteText, photoDataUrl) {
    const C = window.ZW4_CURRICULUM;
    const K = window.ZW4_KMAP;
    const gInfo = C.getGradeInfo(stu.gradeId);
    const sMeta = C.getStageMeta(stu.gradeId);
    const causes = C.getCausesForSubject(subject);
    const realNodes = K ? K.getTopicsForSubject(stu, subject, 'current').slice(0, 35) : [];
    const nodeChoices = realNodes.map(n => `${n.id}:${n.name}`).join(' | ');

    const sys = `你是《知微》K-12 精准查漏补缺导师。学生当前年级：${gInfo.label}。${sMeta.promptGuide}
请仔细分析这道【${subject}】错题（如果有照片，请同时识别印刷原题与学生的手写错误步骤）。
严格只输出一个 JSON 对象（不要有任何多余前后缀），字段要求如下：
{
  "topicId": "从该学年真实课标图谱节点中选择最匹配的一项ID（只填冒号前的ID，若都不贴切则留空字符串）：${nodeChoices || ''}",
  "topic": "具体考点名称（12字以内，如：二次函数含参区间最值 / 完形上下文转折辨析 / 历史改革影响材料提取）",
  "cleanStem": "去除学生手写字迹与红笔批改后的完整干净原题干（方便后续打印空白重做卷）",
  "rawErrorStep": "一针见血指出学生原解具体从哪一步想歪或漏了什么（若无手写步骤则指出本题最典型的失分陷阱）",
  "prereqConcept": "这道题背后依赖的前置基础概念是什么（方便溯源补洞）",
  "cause": "必须从以下列表中选最贴切的一项：${causes.join(' | ')}",
  "firstHint": "给学生的第一句启发式引导提问（不要直接说出原题最终答案，引导他自己想通卡点！）",
  "variantQuestion": "针对同一薄弱点生成的 1 道同难度换数/换景同类变式题（你必须在内部先完整算一遍确保条件自洽有唯一解，题末不要附答案）",
  "variantAnswer": "上述同类变式题的标准答案与关键步骤解析（先隐藏，供学生做完后核验）",
  "clozePrompt": "从本题提炼1句适合遮罩背诵的核心规律/公式/术语填空题（用____挖空关键易错处，供学生主动回忆自测）",
  "clozeAnswer": "上述遮罩填空____处的标准答案",
  "vocabItems": [
    { "term": "仅当学科为语文或英语时，从本题提取1-2个盲区生词/固定搭配/文言实词，其他学科返回空数组[]", "note": "简明释义与原句搭配" }
  ]
}`;

    const userParts = [];
    userParts.push({
      type: 'text',
      text: `科目：${subject}。${noteText ? '学生补充说明或题干：' + noteText : '请识别图片中的错题及手写步骤。'}`
    });
    if (photoDataUrl) {
      userParts.push({ type: 'image_url', image_url: { url: photoDataUrl } });
    }

    const raw = await requestAI(
      apiCfg,
      [
        { role: 'system', content: sys },
        { role: 'user', content: photoDataUrl ? userParts : userParts[0].text }
      ],
      Boolean(photoDataUrl)
    );

    return extractJSON(raw);
  }

  // --- 4. 单道错题内嵌启发式多轮追问 ---
  async function chatOnMistake(apiCfg, stu, mistake, userQuestion) {
    const C = window.ZW4_CURRICULUM;
    const gInfo = C.getGradeInfo(stu.gradeId);
    const sMeta = C.getStageMeta(stu.gradeId);
    const history = mistake.chatHistory || [];
    const userTurnCount = history.filter(h => h.role === 'user').length;

    const sys = `你是《知微》私人学习教练，正在辅导一名【${gInfo.label}】学生彻底搞懂一道【${mistake.subject}】错题。
${sMeta.promptGuide}
【原题】：${mistake.cleanStem}
【诊断错因】：${mistake.cause}（${mistake.rawErrorStep}）
【前置基础】：${mistake.prereqConcept || '课内基础定义'}
教学规则：
1. 若学生提问次数较少（当前第 ${userTurnCount + 1} 轮），请采用苏格拉底渐进启发：肯定合理部分，每次只点拨关键一步，引导他自己算出结果。
2. 若学生已经连续追问 ≥ 3 轮仍表示不懂，说明卡在了前置基础，请立刻停止反问，温和清晰地把前置概念「${mistake.prereqConcept || ''}」和本题完整步骤一步步拆解讲透，保护孩子信心！
3. 回复保持清晰精炼，分段易读。`;

    const msgs = [{ role: 'system', content: sys }];
    history.slice(-8).forEach(h => msgs.push({ role: h.role, content: h.content }));
    msgs.push({ role: 'user', content: userQuestion });

    return await requestAI(apiCfg, msgs, false);
  }

  // --- 5. 同类变式题批改验收（防假掌握核心关） ---
  async function checkVariantWork(apiCfg, stu, mistake, studentAnswerText, scratchPhotoDataUrl) {
    const C = window.ZW4_CURRICULUM;
    const gInfo = C.getGradeInfo(stu.gradeId);
    const sMeta = C.getStageMeta(stu.gradeId);

    const sys = `你是《知微》变式闯关批改老师（学生年级：${gInfo.label}）。${sMeta.promptGuide}
请核验学生独立完成的同类变式题作答（文字或草稿纸照片）。
【变式题目】：${mistake.variantQuestion}
【参考标准答案】：${mistake.variantAnswer || '请严谨推导核验'}
请严格只输出一个 JSON 对象：
{
  "passed": true或false,
  "feedback": "若做对：具体表扬哪一步做得好并确认薄弱点已过关；若做错：温和指出草稿或答案具体哪一步出了偏差（不直接甩完整答案，鼓励改完再交，若全错则给一步关键提示）",
  "suggestedSummary": "帮学生提炼一句22字以内的避坑要点（供学生参考填入总结栏）"
}`;

    const parts = [{ type: 'text', text: `学生提交的答案/步骤：${studentAnswerText || '（请批改所附草稿纸手写步骤照片）'}` }];
    if (scratchPhotoDataUrl) {
      parts.push({ type: 'image_url', image_url: { url: scratchPhotoDataUrl } });
    }

    const raw = await requestAI(
      apiCfg,
      [
        { role: 'system', content: sys },
        { role: 'user', content: scratchPhotoDataUrl ? parts : parts[0].text }
      ],
      Boolean(scratchPhotoDataUrl)
    );
    return extractJSON(raw);
  }

  // --- 6. AI 专项辅导室多轮对话（难题启发 / 作文升格 / 新课自学 / 文科踩分&费曼） ---
  const COACH_MODES = {
    socratic: {
      label: '难题启发讲题',
      placeholder: '输入不会做的题目，或拍题目照片发上来，AI 一步步引导你想通...',
      rule: '严禁第一轮直接给最终答案！先定位考察什么知识点，给最小提示引导孩子思考；连续3轮卡住再完整讲透并退回补前置概念。'
    },
    essay: {
      label: '语英作文升格',
      placeholder: '贴入或拍下语文/英语作文原稿（可注明满分几分、得了多少分）...',
      rule: '严禁替学生代写整篇新作文！请按该学段真实中高考作文评分细则：①指出当前得分档差距具体在哪2-3点；②挑出原文2-3句干瘪句做「原句 vs 升格示范 + 修改理由」对照；③布置1个重点段落让学生自己动手重写二稿发你复批。'
    },
    selfstudy: {
      label: '新课预习自学',
      placeholder: '输入准备预习或自学的章节（如：初二物理·凸透镜成像 / 初三数学·圆周角定理）...',
      rule: '按无培训班三步防夹生导学：①先出1-2道简短前置知识小问题确认地基；②用直观易懂的原理推导新概念（拒绝死背定义）；③最后出1道常见反例辨析题和1道基础应用题检验是否真学会（防止进度不等于掌握度的假超前）。'
    },
    feynman: {
      label: '材料踩分 / 费曼抽查',
      placeholder: '发历史/道法主观大题练踩分点，或把今天刚学的定理讲给“糊涂小学弟”听...',
      rule: '若学生发来历史/道法/地理/生物主观题：严格按「①审设问词→②圈材料证据→③映射教材术语→④分点规范」标出已得分点与漏得分点；若学生讲概念定理：扮演爱问为什么的小学弟，专门针对他跳步或模糊边界抛1个反例追问。'
    }
  };

  async function chatInStudio(apiCfg, stu, modeKey, messagesList) {
    const C = window.ZW4_CURRICULUM;
    const gInfo = C.getGradeInfo(stu.gradeId);
    const sMeta = C.getStageMeta(stu.gradeId);
    const mCfg = COACH_MODES[modeKey] || COACH_MODES.socratic;

    const sys = `你是《知微》K-12 私人专项导师。当前学生：${stu.name}（${gInfo.label}，阶段目标：${stu.targetGoal || sMeta.stageGoal}）。
${sMeta.promptGuide}
当前辅导模式：【${mCfg.label}】
执行铁律：${mCfg.rule}`;

    // 关键优化：多轮追问时仅附带「最后一条含图用户消息」的图片，绝不重复上传历史所有 Base64 大图导致卡死超时！
    const recent = messagesList.slice(-8);
    let lastPhotoMsgIdx = -1;
    for (let i = recent.length - 1; i >= 0; i--) {
      const m = recent[i];
      if ((Array.isArray(m.photos) && m.photos.length) || m.photo) {
        lastPhotoMsgIdx = i;
        break;
      }
    }

    const apiMsgs = [{ role: 'system', content: sys }];
    let hasImage = false;
    recent.forEach((msg, idx) => {
      const photos = (idx === lastPhotoMsgIdx)
        ? (Array.isArray(msg.photos) && msg.photos.length ? msg.photos : (msg.photo ? [msg.photo] : []))
        : [];
      if (photos.length) {
        hasImage = true;
        const contentParts = [
          { type: 'text', text: msg.text || `请结合这 ${photos.length} 张图片进行完整分析指导。` }
        ];
        photos.forEach(pUrl => {
          contentParts.push({ type: 'image_url', image_url: { url: pUrl } });
        });
        apiMsgs.push({ role: msg.role, content: contentParts });
      } else {
        apiMsgs.push({ role: msg.role, content: msg.text || '（此前已发图片）' });
      }
    });

    return await requestAI(apiCfg, apiMsgs, hasImage);
  }

  // --- 6b. 考后全科成绩 × 错题库 × 睡眠负荷 AI 综合战略处方（贯穿考后闭环） ---
  async function diagnoseExamStrategy(apiCfg, stu, exam, diag) {
    const C = window.ZW4_CURRICULUM;
    const gInfo = C.getGradeInfo(stu.gradeId);
    const sMeta = C.getStageMeta(stu.gradeId);
    const scoreSummary = Object.entries(exam.scores || {}).map(([sub, sc]) => {
      const pct = Number(sc.full) > 0 ? Math.round((Number(sc.score) / Number(sc.full)) * 100) : 0;
      return `${sub}:${sc.score}/${sc.full}(${pct}%)`;
    }).join('，');
    const pm = exam.postMortem || {};
    const activeTopics = (stu.mistakes || [])
      .filter(m => m.status !== 'mastered')
      .slice(0, 12)
      .map(m => `[${m.subject}]${m.topic}(${m.cause})`)
      .join('；');

    const sys = `你是《知微》K-12 家庭学业与身心统筹参谋。学生：${stu.name}（${gInfo.label}，目标：${stu.targetGoal || sMeta.stageGoal}）。
请结合本次考试真实全科成绩、失分三盘账、当前错题库积压考点与睡眠状态，为家长和孩子开出一份具体可执行、不焦虑不空泛的【未来两周靶向改进处方】（220字以内，分3条清晰列出：①优先抓哪门偏科/哪个具体章节；②针对失分结构的考场/作业习惯动作；③作息与亲子沟通建议）。`;

    const userMsg = `考试：${exam.title} (${exam.date})
各科得分：${scoreSummary}（个人全科均分率：${diag.avgRate || '--'}%）
失分三盘账：知识盲区 ${pm.conceptLoss || 0} 分，半会卡壳 ${pm.skillLoss || 0} 分，审题与时间分配 ${pm.carelessTimeLoss || 0} 分。
当前待攻克错题病灶：${activeTopics || '暂无积压'}
近期每日睡眠：约 ${diag.todayLog ? diag.todayLog.sleep : stu.sleepTarget} 小时（目标 ${stu.sleepTarget} 小时）。`;

    return await requestAI(apiCfg, [
      { role: 'system', content: sys },
      { role: 'user', content: userMsg }
    ], false);
  }

  // --- 6c. 全维度阶段成长曲线 AI 综合复盘总结（串联图谱点亮曲线 + 成绩走势 + 错题清零 + 睡眠体测曲线） ---
  async function reviewStageGrowth(apiCfg, stu, diag, forRole = 'parent') {
    const C = window.ZW4_CURRICULUM;
    const K = window.ZW4_KMAP;
    const gInfo = C.getGradeInfo(stu.gradeId);
    const sMeta = C.getStageMeta(stu.gradeId);

    const examTrail = [...(stu.exams || [])]
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
      .slice(-4)
      .map(ex => {
        const rates = Object.entries(ex.scores || {}).map(([k, v]) => `${k}${Math.round((v.score / (v.full || 100)) * 100)}%`).join('/');
        return `${ex.date}(${ex.title}): ${rates}`;
      }).join(' → ');

    const kgTrail = (stu.subjects || []).map(sub => {
      const grp = K ? K.getChapterGroups(stu, sub, 'current', '') : { masteredCnt: 0, totalNodes: 0, weakCnt: 0 };
      return `${sub}:已点亮${grp.masteredCnt}/${grp.totalNodes}(薄弱${grp.weakCnt})`;
    }).join('，');

    const logs = (stu.wellnessLogs || []).slice(0, 10);
    const avgSleep = logs.length ? (logs.reduce((s, l) => s + Number(l.sleep || 0), 0) / logs.length).toFixed(1) : stu.sleepTarget;
    const peRecords = logs.filter(l => Number(l.peCount) > 0).map(l => `${l.date}:${l.peCount}个`).join(' → ');

    const clearedCnt = (stu.mistakes || []).filter(m => m.status === 'mastered').length;
    const pendingList = (stu.mistakes || []).filter(m => m.status === 'pending').slice(0, 8).map(m => `[${m.subject}]${m.topic}`).join('、');

    const audienceTone = forRole === 'student'
      ? '请直接对学生本人说话（温和有力、具体肯定他的点滴进步，绝不横向攀比制造焦虑，最后给2条本周每天15分钟就能做到的清晰微行动）。'
      : '请对家长说话（客观对比前后阶段数据看是否有真实成长，直指核心短板与前置根因，给出未来两周精力分配与不唠叨的家庭支持建议）。';

    const sys = `你是《知微》K-12 阶段成长首席诊断导师。学生：${stu.name}（${gInfo.label}，目标：${stu.targetGoal || sMeta.stageGoal}）。
${audienceTone}
请严格基于下方 4 条真实历史轨迹（不捏造未发生的数据），输出 240 字以内的【阶段成长复盘结论】：
1. 【真实成长实证】：成绩曲线、课标图谱点亮率或体测睡眠上有哪些可见进步？
2. 【当前最大掣肘】：哪门学科或哪个前置知识点仍在拖后腿？
3. 【下阶段最小闭环动作】：具体到用图谱筛查哪一章、攻克哪几道变式或调整哪项作息。`;

    const userMsg = `1) 历次考试走势：${examTrail || '尚无多场考试对比'}
2) 本学年课标知识图谱点亮现状：${kgTrail}
3) 错题清零进度：已彻底真考销项 ${clearedCnt} 道；当前待攻克：${pendingList || '无积压'}
4) 近期身心与体测曲线：日均睡眠 ${avgSleep}h（目标 ${stu.sleepTarget}h）；体测跳绳轨迹：${peRecords || '暂未录跳绳次数'}`;

    return await requestAI(apiCfg, [
      { role: 'system', content: sys },
      { role: 'user', content: userMsg }
    ], false);
  }

  // --- 7. 三通道保底语音引擎（供生词/古诗文易错字听写与单读） ---
  let dictTimer = null;
  let audioEl = null;
  let audioCtx = null;

  function beep(freq = 680, sec = 0.09) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      g.gain.setValueAtTime(0.11, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + sec);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + sec);
    } catch (_) {}
  }

  function stopVoice() {
    if (dictTimer) { clearTimeout(dictTimer); dictTimer = null; }
    if (audioEl) { try { audioEl.pause(); audioEl = null; } catch (_) {} }
    if (window.ZhiWeiNativeTTS && window.ZhiWeiNativeTTS.stop) {
      try { window.ZhiWeiNativeTTS.stop(); } catch (_) {}
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
  }

  function speakOnce(text, onDone) {
    const clean = (text || '').trim();
    if (!clean) { if (onDone) onDone(); return; }
    const isEng = /^[a-zA-Z0-9\s\-',.?!]+$/.test(clean);
    const lang = isEng ? 'en-US' : 'zh-CN';
    const estMs = isEng ? Math.max(1500, clean.length * 115) : Math.max(1700, clean.length * 360);

    // 1) Android 原生离线 TextToSpeech
    if (window.ZhiWeiNativeTTS && typeof window.ZhiWeiNativeTTS.speak === 'function') {
      try {
        if (window.ZhiWeiNativeTTS.speak(clean, lang, 0.88)) {
          dictTimer = setTimeout(() => { if (onDone) onDone(); }, estMs);
          return;
        }
      } catch (_) {}
    }

    // 2) 桌面浏览器有效语音合成
    const hasVoices = window.speechSynthesis && window.speechSynthesis.getVoices && window.speechSynthesis.getVoices().length > 0;
    if (hasVoices) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = lang;
        u.rate = 0.88;
        let called = false;
        const finish = () => { if (!called) { called = true; if (onDone) onDone(); } };
        u.onend = () => { dictTimer = setTimeout(finish, 300); };
        u.onerror = () => playOnlineDict(clean, isEng, estMs, finish);
        window.speechSynthesis.speak(u);
        dictTimer = setTimeout(finish, estMs + 1500);
        return;
      } catch (_) {}
    }

    // 3) 国内直连词典发音流保底
    playOnlineDict(clean, isEng, estMs, onDone);
  }

  function playOnlineDict(clean, isEng, estMs, onDone) {
    try {
      const url = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&le=${isEng ? 'eng' : 'zh'}&type=2`;
      const aud = new Audio(url);
      audioEl = aud;
      let done = false;
      const finish = () => { if (!done) { done = true; if (onDone) onDone(); } };
      aud.onended = () => { dictTimer = setTimeout(finish, 300); };
      aud.onerror = () => { beep(520, 0.14); dictTimer = setTimeout(finish, estMs); };
      const pr = aud.play();
      if (pr && pr.catch) pr.catch(() => { beep(520, 0.14); dictTimer = setTimeout(finish, estMs); });
      dictTimer = setTimeout(finish, estMs + 2200);
    } catch (_) {
      beep(520, 0.14);
      dictTimer = setTimeout(() => { if (onDone) onDone(); }, estMs);
    }
  }

  function runDictationSequence(items, onStep, onComplete) {
    stopVoice();
    if (!items || !items.length) { if (onComplete) onComplete(); return; }
    beep(740, 0.1);
    let i = 0;

    function nextWord() {
      if (i >= items.length) {
        beep(880, 0.16);
        if (onComplete) onComplete();
        return;
      }
      const w = items[i];
      if (onStep) onStep(i, items.length, w, '第一遍朗读');
      speakOnce(w.term, () => {
        dictTimer = setTimeout(() => {
          if (onStep) onStep(i, items.length, w, '第二遍朗读');
          speakOnce(w.term, () => {
            beep(580, 0.08);
            if (onStep) onStep(i, items.length, w, '停顿 5 秒请纸上默写...');
            dictTimer = setTimeout(() => {
              i++;
              nextWord();
            }, 4600);
          });
        }, 850);
      });
    }
    nextWord();
  }

  return {
    PRESETS,
    COACH_MODES,
    compressImage,
    abortCurrentRequest,
    testConnectivity,
    diagnoseNewMistake,
    chatOnMistake,
    checkVariantWork,
    chatInStudio,
    diagnoseExamStrategy,
    reviewStageGrowth,
    beep,
    speakOnce,
    stopVoice,
    runDictationSequence
  };
})();
