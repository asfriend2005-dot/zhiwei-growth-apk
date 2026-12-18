/* ==========================================================================
   知微 V3.0 · 国内直连双引擎 AI 客户端 + 家长 PIN 锁 + ZW1: 微信双机离线同步
   (www/js/ai-sync-engine.js)
   - 单 Key 双引擎：阿里云百炼 / 硅基流动 / 火山方舟豆包 / DeepSeek / Gemini
   - 严守知微 V2.2 教学铁律：
     1) X光识题：只圈出孩子手写第几行想歪 + 提取纯净无痕题干 + 生成逆向验算变式题
     2) 苏格拉底三级提示阶梯 (L1指路 / L2搭桥 / L3留白) + 3轮受挫自动降维守卫
     3) 语英错题自动切取 1~2 张原句语境声波微闪卡
   - 零服务器家庭协作：4 位家长 PIN 码锁 + ZW1: 压缩口令码 & .zwpack.json 增量合并
   ========================================================================== */
window.ZW_AISYNC = (function () {
  'use strict';

  const API_PRESETS = {
    bailian: {
      name: '阿里云百炼（推荐：千问视觉 + DeepSeek-V3）',
      baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      textModel: 'deepseek-v3',
      visionModel: 'qwen-vl-max'
    },
    siliconflow: {
      name: '硅基流动 SiliconFlow（国内直连）',
      baseUrl: 'https://api.siliconflow.cn/v1',
      textModel: 'deepseek-ai/DeepSeek-V3',
      visionModel: 'Qwen/Qwen2.5-VL-72B-Instruct'
    },
    ark: {
      name: '火山方舟 · 豆包（Seed 2.1 多模态直连）',
      baseUrl: 'https://ark.cn-beijing.volces.com/api/v3/responses',
      textModel: 'doubao-seed-2-1-lite-260915',
      visionModel: 'doubao-seed-2-1-lite-260915'
    }
  };

  // --- 1. 图片离线压缩 (保护手机存储与上传速度) ---
  function compressImageFile(file, maxWidth = 1080, quality = 0.78) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('读取图片失败'));
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = () => reject(new Error('解析图片格式失败'));
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }
          const cv = document.createElement('canvas');
          cv.width = w;
          cv.height = h;
          const ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(cv.toDataURL('image/jpeg', quality));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // --- 2. 通用双协议接口调用（自动兼容 OpenAI /chat/completions 与 火山方舟 /responses） ---
  function extractResponsesText(data) {
    if (data && typeof data.output_text === 'string' && data.output_text) return data.output_text;
    if (data && Array.isArray(data.output)) {
      const chunks = [];
      data.output.forEach(item => {
        if (item && item.type === 'message' && Array.isArray(item.content)) {
          item.content.forEach(c => {
            if (c && (c.type === 'output_text' || c.type === 'text') && c.text) {
              chunks.push(c.text);
            }
          });
        }
      });
      if (chunks.length) return chunks.join('\n');
    }
    return '';
  }

  function convertToResponsesInput(messages) {
    return messages.map(m => {
      const role = m.role === 'system' ? 'system' : (m.role === 'assistant' ? 'assistant' : 'user');
      if (typeof m.content === 'string') {
        return { role, content: [{ type: 'input_text', text: m.content }] };
      }
      if (Array.isArray(m.content)) {
        const parts = m.content.map(p => {
          if (p.type === 'image_url' && p.image_url && p.image_url.url) {
            return { type: 'input_image', image_url: p.image_url.url };
          }
          return { type: 'input_text', text: p.text || '' };
        });
        return { role, content: parts };
      }
      return { role, content: [{ type: 'input_text', text: String(m.content || '') }] };
    });
  }

  async function callLLM(apiConfig, messages, useVision = false) {
    const key = (apiConfig.apiKey || '').trim();
    if (!key) {
      throw new Error('尚未填入 AI API Key（可在「家长参谋 → 国内直连 AI 配置」中填入）');
    }
    const base = (apiConfig.baseUrl || API_PRESETS.bailian.baseUrl).replace(/\/+$/, '');
    const model = useVision ? (apiConfig.visionModel || apiConfig.textModel) : apiConfig.textModel;
    const isResponsesApi = base.endsWith('/responses') || (apiConfig.preset === 'ark' && base.includes('volces.com'));
    const endpoint = isResponsesApi
      ? (base.endsWith('/responses') ? base : `${base}/responses`)
      : (base.endsWith('/chat/completions') ? base : `${base}/chat/completions`);

    const payload = isResponsesApi
      ? {
          model,
          stream: false,
          input: convertToResponsesInput(messages)
        }
      : {
          model,
          messages,
          temperature: 0.35,
          max_tokens: 1400
        };

    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`
      },
      body: JSON.stringify(payload)
    });

    if (!resp.ok) {
      const errTxt = await resp.text().catch(() => '');
      throw new Error(`接口响应异常 (${resp.status})：${errTxt.slice(0, 140) || '请检查 API Key 与模型名是否正确'}`);
    }
    const data = await resp.json();
    const content = isResponsesApi
      ? extractResponsesText(data)
      : (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content);
    if (!content) throw new Error('模型未返回有效文本');
    return content;
  }

  async function testConnection(apiConfig) {
    const reply = await callLLM(
      apiConfig,
      [{ role: 'user', content: '请只回复“知微星擎连通正常”八个字。' }],
      false
    );
    return reply.trim();
  }

  // --- 3. X 光错题双轨识题 (只圈错行不漏答案 + 纯净无痕题干 + 逆向验算变式 + 语英微闪卡) ---
  async function analyzeMistakeXRay(apiConfig, stageCfg, subject, rawText, imageDataUrl) {
    const sys = `你是《知微》K-12 X光病理识题引擎。${stageCfg.promptTone}
严禁超当前学段课标！请分析学生错题（含手写错步），严格只输出一个合法 JSON 对象（不要用 markdown 代码块包裹多余解释），字段如下：
{
  "topic": "核心考点短名称(如:二次函数动轴区间最值)",
  "cleanStem": "去除学生手写痕迹后的纯净原题干文本(用于A4无痕重做卷)",
  "rawWorkLine1": "学生已做对的前置步骤肯定(一句话)",
  "wrongLineDiagnosis": "精准圈出学生从第几步开始想歪及原因(只圈错因，严禁直接把最终标准答案数字剧透出来！)",
  "cause": "概念/定理本质偏差 | 审题漏隐含条件/定义域 | 运算/符号/移项失误 | 模型/辅助线/分类讨论缺口",
  "hints": [
    "L1 指路提示(仅圈出漏看的隐含条件)",
    "L2 搭桥提示(点明对应课标定理或分哪几种情况)",
    "L3 留白半成品(搭好前80%骨架留最后一步给孩子自己算)"
  ],
  "variantQuestion": "1道经你内部正向求解+逆向代入验算确认唯一解的同源变式闯关题(不附答案)",
  "variantAnswerCheck": "该变式题的隐藏标准答案与关键步骤要点(供孩子拍草稿后核验)",
  "flashcard": { "term": "若为语文/英语题提取1个核心盲区词或实词，否则留空字符串", "context": "带原题语境的短句与释义" }
}`;

    const userContent = [];
    userContent.push({
      type: 'text',
      text: `学科：${subject}。${rawText ? '补充题干或手写说明：' + rawText : '请识别照片中的题目与学生手写错步。'}`
    });
    if (imageDataUrl) {
      userContent.push({ type: 'image_url', image_url: { url: imageDataUrl } });
    }

    const raw = await callLLM(
      apiConfig,
      [
        { role: 'system', content: sys },
        { role: 'user', content: imageDataUrl ? userContent : userContent[0].text }
      ],
      Boolean(imageDataUrl)
    );

    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('AI 返回格式未能解析为结构化病历：' + raw.slice(0, 100));
    return JSON.parse(match[0]);
  }

  // --- 4. 纸笔草稿验步 / 语音费曼反例刺破批改 ---
  async function verifyVariantAttempt(apiConfig, stageCfg, mistake, studentWorkText, scratchImageDataUrl, roundCount) {
    // 3轮受挫降维守卫
    if (roundCount >= 3) {
      return {
        passed: false,
        frustrationGuardTriggered: true,
        feedback: `【护心降维守卫已触发】连续卡壳说明这道题跨越了当前台阶，别责怪自己！我们先暂停硬啃，退回它的前置基石概念「${mistake.prereqName || '基础定义'}」，我给你完整拆解一遍再做一道轻松的热身小步题。`
      };
    }

    const sys = `你是《知微》防眼高手低变式门禁考官。${stageCfg.promptTone}
请核验学生在草稿纸上写的变式题步骤（或口述的费曼解题铁律）。
原变式题：${mistake.variantQuestion}
参考核验标准：${mistake.variantAnswerCheck || '请自行严谨验算'}
请严格输出 JSON：
{
  "passed": true或false,
  "feedback": "若通过：肯定具体哪一步写得规范，并抛出1个简短反例确认真懂；若未通过：只指出草稿第几步有疏漏，鼓励再试一次，不直接喂答案",
  "ironRuleSuggestion": "帮孩子润色成一句20字以内朗朗上口的避坑铁律"
}`;

    const content = [];
    content.push({ type: 'text', text: `学生提交的演算/口述内容：${studentWorkText || '（见草稿照片）'}` });
    if (scratchImageDataUrl) {
      content.push({ type: 'image_url', image_url: { url: scratchImageDataUrl } });
    }

    const raw = await callLLM(
      apiConfig,
      [
        { role: 'system', content: sys },
        { role: 'user', content: scratchImageDataUrl ? content : content[0].text }
      ],
      Boolean(scratchImageDataUrl)
    );
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return { passed: true, feedback: raw.slice(0, 220), ironRuleSuggestion: mistake.ironRule || '' };
    return JSON.parse(match[0]);
  }

  // --- 5. 家长端「沟通避雷翻译官」生成器 (纯离线即时生成，零延迟零焦虑) ---
  function buildParentCommunicationGuide(stu, radarReport) {
    const topAlert = radarReport.alerts[0];
    if (!topAlert) {
      return {
        headline: '全科星链平稳运行 · 本周无早期断链红黄灯',
        doAction: '周末保持 60 分钟户外球类或跑步，按计划完成 1 张常规巩固笺即可，无需额外加卷。',
        avoidSay: '切忌在孩子顺畅完成任务后顺手“再加两套拓展题”，守住“搞定即自由”的信用契约。'
      };
    }

    if (topAlert.subject === '历史' || topAlert.subject === '道法' || topAlert.subject === '政治') {
      return {
        headline: `${topAlert.subject}主观材料题连续失血（属答题踩分结构问题，非偷懒不背书）`,
        doAction: `周六打印 1 张「${topAlert.subject}四步踩分清障笺」（仅 2 道材料题，约 20 分钟），系统已附好材料关键词→教材术语对照。`,
        avoidSay: `切忌开口指责“你${topAlert.subject}是不是又没背书”，先肯定他客观题基础稳，再说“咱们只练一下大题怎么踩采分词”。`
      };
    }

    if (topAlert.prereqNode) {
      return {
        headline: `${topAlert.subject}「${topAlert.prereqNode.name}」前置微瑕阻断了当前新课`,
        doAction: `今晚允许孩子少做学校之外的拓展题，用 18 分钟顺着星图退回补齐「${topAlert.prereqNode.name}」，早睡半小时。`,
        avoidSay: '切忌说“这道题讲过三遍怎么还不会”，前置地基差半块砖时硬刷同难度题只会摧毁自信。'
      };
    }

    return {
      headline: topAlert.title,
      doAction: '打 1 张带点阵分区草稿格的「一日一页靶向笺」放书桌，引导孩子左边画图、右边分步列式。',
      avoidSay: '切忌贴“你就是粗心马虎”的固定标签，把“粗心”拆成“读题圈限制词 + 草稿分区”两个可落地微动作。'
    };
  }

  // --- 6. ZW1: 微信双机离线同步口令码 (UTF-8 Base64 轻量快照，不含大图，秒粘微信) ---
  function encodeZW1SyncCode(student) {
    const slim = {
      v: 3,
      ts: Date.now(),
      stu: {
        id: student.id,
        name: student.name,
        stage: student.stage,
        targetExamDate: student.targetExamDate,
        freezeDays: student.freezeDays || 0,
        wellness: student.wellness,
        verifiedGainScore: student.verifiedGainScore || 0,
        exams: (student.exams || []).slice(0, 12),
        mistakes: (student.mistakes || []).slice(0, 25).map(m => ({
          id: m.id,
          subject: m.subject,
          nodeId: m.nodeId,
          topic: m.topic,
          cause: m.cause,
          cleanStem: m.cleanStem,
          wrongLineDiagnosis: m.wrongLineDiagnosis,
          ironRule: m.ironRule,
          status: m.status,
          stability: m.stability,
          difficulty: m.difficulty,
          lastReviewedAt: m.lastReviewedAt,
          nextReview: m.nextReview,
          relapseCount: m.relapseCount || 0,
          examVerifiedScore: m.examVerifiedScore || 0,
          createdAt: m.createdAt
        }))
      }
    };
    const json = JSON.stringify(slim);
    const b64 = btoa(unescape(encodeURIComponent(json)));
    return 'ZW1:' + b64;
  }

  function decodeZW1SyncCode(codeStr) {
    const clean = (codeStr || '').trim();
    if (!clean.startsWith('ZW1:')) {
      throw new Error('口令格式不正确（需以 ZW1: 开头）');
    }
    const json = decodeURIComponent(escape(atob(clean.slice(4))));
    const parsed = JSON.parse(json);
    if (!parsed || !parsed.stu || !parsed.stu.id) {
      throw new Error('同步包内容损坏');
    }
    return parsed.stu;
  }

  function mergeStudentSnapshot(existingStu, incomingStu) {
    if (!existingStu) return incomingStu;
    const merged = { ...existingStu, ...incomingStu };
    // Preserve local photos if incoming slim sync stripped photos
    const oldPhotos = new Map((existingStu.mistakes || []).map(m => [m.id, { photo: m.photo, scratchPhoto: m.scratchPhoto }]));
    const byId = new Map();
    (existingStu.mistakes || []).forEach(m => byId.set(m.id, m));
    (incomingStu.mistakes || []).forEach(m => {
      const prev = byId.get(m.id) || {};
      const pics = oldPhotos.get(m.id) || {};
      byId.set(m.id, { ...prev, ...m, photo: m.photo || pics.photo || '', scratchPhoto: m.scratchPhoto || pics.scratchPhoto || '' });
    });
    merged.mistakes = Array.from(byId.values());
    return merged;
  }

  return {
    API_PRESETS,
    compressImageFile,
    callLLM,
    testConnection,
    analyzeMistakeXRay,
    verifyVariantAttempt,
    buildParentCommunicationGuide,
    encodeZW1SyncCode,
    decodeZW1SyncCode,
    mergeStudentSnapshot
  };
})();
