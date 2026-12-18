/* ==========================================================================
   知微 V4.0 · 十二年精确年级（小一至高三）与分学科教学规则引擎 (www/js/v4-curriculum.js)
   ========================================================================== */
window.ZW4_CURRICULUM = (function () {
  'use strict';

  const GRADES = [
    { id: 'g1',  label: '小学一年级', stage: 'elem_low',  sleep: 10.0, sport: 60, subjects: ['语文', '数学', '英语', '科学'] },
    { id: 'g2',  label: '小学二年级', stage: 'elem_low',  sleep: 10.0, sport: 60, subjects: ['语文', '数学', '英语', '科学'] },
    { id: 'g3',  label: '小学三年级', stage: 'elem_low',  sleep: 10.0, sport: 60, subjects: ['语文', '数学', '英语', '科学'] },
    { id: 'g4',  label: '小学四年级', stage: 'elem_high', sleep: 9.5,  sport: 60, subjects: ['语文', '数学', '英语', '科学'] },
    { id: 'g5',  label: '小学五年级', stage: 'elem_high', sleep: 9.5,  sport: 60, subjects: ['语文', '数学', '英语', '科学'] },
    { id: 'g6',  label: '小学六年级', stage: 'elem_high', sleep: 9.5,  sport: 60, subjects: ['语文', '数学', '英语', '科学'] },
    { id: 'g7',  label: '初中一年级', stage: 'junior',    sleep: 9.0,  sport: 60, subjects: ['语文', '数学', '英语', '历史', '道法', '生物', '地理'] },
    { id: 'g8',  label: '初中二年级', stage: 'junior',    sleep: 9.0,  sport: 60, subjects: ['语文', '数学', '英语', '物理', '历史', '道法', '生物', '地理'] },
    { id: 'g9',  label: '初中三年级', stage: 'junior',    sleep: 8.5,  sport: 50, subjects: ['语文', '数学', '英语', '物理', '化学', '历史', '道法'] },
    { id: 'g10', label: '高中一年级', stage: 'senior',    sleep: 8.0,  sport: 45, subjects: ['语文', '数学', '英语', '物理', '化学', '生物', '政治', '历史', '地理'] },
    { id: 'g11', label: '高中二年级', stage: 'senior',    sleep: 8.0,  sport: 45, subjects: ['语文', '数学', '英语', '物理', '化学', '生物'] },
    { id: 'g12', label: '高中三年级', stage: 'senior',    sleep: 7.5,  sport: 40, subjects: ['语文', '数学', '英语', '物理', '化学', '生物'] }
  ];

  const ALL_POSSIBLE_SUBJECTS = {
    elem_low:  ['语文', '数学', '英语', '科学'],
    elem_high: ['语文', '数学', '英语', '科学'],
    junior:    ['语文', '数学', '英语', '物理', '化学', '历史', '道法', '生物', '地理'],
    senior:    ['语文', '数学', '英语', '物理', '化学', '生物', '政治', '历史', '地理']
  };

  const STAGE_META = {
    elem_low: {
      name: '小学低段（1-3年级 · 养习惯打地基，锚定优质初中）',
      stageGoal: '升学锚点：养好专注阅读习惯与数感算理，每天睡足10小时，零厌学情绪打好小学底座',
      focusTip: '重点防“死记口诀不懂算理”与“识字朗读慢”，保护好奇心，不搞排名焦虑',
      hideScorePressure: true,
      dailyQuotaNormal: 2,
      promptGuide: '学生处于小学1-3年级（长远目标：打牢习惯与算理底座升入好初中）。请用温暖亲切的大白话、生活实物比喻，重在讲清计算算理和识字表达兴趣，每次只问1个简单引导问题，绝不提排名焦虑，严禁用方程等超纲方法。'
    },
    elem_high: {
      name: '小学高段（4-6年级 · 破假高分暗伤，冲刺优质初中）',
      stageGoal: '升学锚点：彻底消灭算理与阅读暗伤，稳扎稳打升入理想初中，无缝衔接初一',
      focusTip: '重点抓分数比例应用题建模、长文深度阅读概括与英语基础词句，严防四五年级成绩断崖',
      hideScorePressure: false,
      dailyQuotaNormal: 3,
      promptGuide: '学生处于小学4-6年级（目标：零知识暗伤升入优质初中并做好小初衔接）。重点抓分数比例数量关系建模、长文阅读信息提取与英语基础句法，帮孩子把每一步为什么这么算讲透，防死记套路。'
    },
    junior: {
      name: '初中阶段（7-9年级 · 全科零偏科，冲刺重点高中）',
      stageGoal: '升学锚点：全科木桶均衡无短板，理科通透、文科踩准得分点、体育满分，考入理想重点高中',
      focusTip: '重高选拔最怕单科拉胯！单科低于个人均值必须及早干预；数理化抓前置链与变式，语英抓作文与积累，政史抓材料踩分',
      hideScorePressure: false,
      dailyQuotaNormal: 3,
      promptGuide: '学生处于初中阶段（核心目标：全科均衡无短板考入重点高中，并为高中打牢思维底子）。严守初中课标（严禁超纲动用高中导数等方法敷衍）！数理化重前置概念溯源与分类讨论完整性；语英重原句升格与盲区词提取；历史道法重“审设问→圈材料→对教材术语→分点作答”。'
    },
    senior: {
      name: '高中阶段（10-12年级 · 深度迁移与选科优势，冲刺理想大学）',
      stageGoal: '升学锚点：跨越初高数理断崖，发挥 3+1+2 选科投入产出优势，考入理想大学',
      focusTip: '高考考陌生情境下的概念本质与严密推导，杜绝盲目刷题熬夜，严抓定义域/分类讨论/规范步骤分与限时策略',
      hideScorePressure: false,
      dailyQuotaNormal: 3,
      promptGuide: '学生处于高中阶段（核心目标：高考考入理想大学）。重点抓概念定理本质推导、多步逻辑严密性、含参分类讨论、规范步骤得分点与考场限时取舍策略，切忌只给结论不讲推理链条。'
    }
  };

  const SUBJECT_CATEGORY = {
    '数学': 'stem',
    '物理': 'stem',
    '化学': 'stem',
    '语文': 'lang',
    '英语': 'lang',
    '历史': 'hum',
    '道法': 'hum',
    '政治': 'hum',
    '地理': 'hum',
    '生物': 'hum',
    '科学': 'hum'
  };

  const ERROR_CAUSES = {
    stem: ['概念/公式理解偏差', '前置基础知识点断层', '审题漏看隐含条件', '计算/符号/草稿失误', '辅助线/分类讨论没想到'],
    lang: ['高频词汇/文言实词盲区', '长难句语法/时态卡壳', '阅读审题偏离文本证据', '作文立意干瘪/缺细节衔接'],
    hum:  ['审错设问词（原因/意义混淆）', '脱离材料原话只死背书', '教材标准术语表述不准', '角度单一/未分点规范作答']
  };

  function getGradeInfo(gradeId) {
    return GRADES.find(g => g.id === gradeId) || GRADES[6]; // default g7
  }

  function getStageMeta(gradeId) {
    const g = getGradeInfo(gradeId);
    return STAGE_META[g.stage] || STAGE_META.junior;
  }

  function getAllCandidateSubjects(gradeId) {
    const g = getGradeInfo(gradeId);
    return ALL_POSSIBLE_SUBJECTS[g.stage] || ALL_POSSIBLE_SUBJECTS.junior;
  }

  function getCausesForSubject(subject) {
    const cat = SUBJECT_CATEGORY[subject] || 'stem';
    return ERROR_CAUSES[cat];
  }

  function getSubjectCategory(subject) {
    return SUBJECT_CATEGORY[subject] || 'stem';
  }

  return {
    GRADES,
    STAGE_META,
    getGradeInfo,
    getStageMeta,
    getAllCandidateSubjects,
    getCausesForSubject,
    getSubjectCategory
  };
})();
