/* ==========================================================
   河北中考物理 · 考点表（全站地基）
   ----------------------------------------------------------
   依据：
     · 《义务教育物理课程标准（2022 年版）》三级条目
     · 河北省教育考试院《初中学业水平考试试卷结构》
     · 2025 卷实证（研究代理已核实到逐题级）
   说明：
     河北省自 2022 年起取消考试说明，以课标为唯一命题依据。
     本表未用真题逐题校准，粒度与权重为课标+试卷结构推定。
   ----------------------------------------------------------
   字段：
     id      考点标识（稳定，页面与题目引用）
     name    考点名
     theme   一级主题：物质 / 运动与相互作用 / 能量 / 综合
     sub     二级主题
     book    教材册次：8a 八上 / 8b 八下 / 9  九全
     caps    涉及能力点，可多选：
               k=识记辨析 e=理解应用 x=实验探究 c=计算 d=作图
     forms   卷面出现形式：sel 选择 / fill 填空 / exp 实验 / calc 计算
     exps    挂靠的必做实验编号（见 EXPERIMENTS）
     note    一句话要点（页面摘要用）
   ========================================================== */

/* 21 个必做实验（2022 课标 4.1 测量类 9 + 4.2 探究类 12） */
export const EXPERIMENTS = [
  // 测量类 9
  { id: 'E01', name: '用托盘天平测量物体的质量', kind: 'measure', topic: 'mass', book: '8a' },
  { id: 'E02', name: '测量固体和液体的密度', kind: 'measure', topic: 'density', book: '8a' },
  { id: 'E03', name: '用常见温度计测量温度', kind: 'measure', topic: 'states', book: '8a' },
  { id: 'E04', name: '用刻度尺测量长度，用表测量时间', kind: 'measure', topic: 'motion-basic', book: '8a' },
  { id: 'E05', name: '测量物体运动的速度', kind: 'measure', topic: 'speed', book: '8a' },
  { id: 'E06', name: '用弹簧测力计测量力', kind: 'measure', topic: 'force-basic', book: '8b' },
  { id: 'E07', name: '用电流表测量电流', kind: 'measure', topic: 'circuit-basic', book: '9' },
  { id: 'E08', name: '用电压表测量电压', kind: 'measure', topic: 'circuit-basic', book: '9' },
  { id: 'E09', name: '用电流表和电压表测量电阻', kind: 'measure', topic: 'ohm-law', book: '9' },
  // 探究类 12
  { id: 'E10', name: '探究水在沸腾前后温度变化的特点', kind: 'inquiry', topic: 'states-vapor', book: '8a' },
  { id: 'E11', name: '探究滑动摩擦力大小与哪些因素有关', kind: 'inquiry', topic: 'friction', book: '8b' },
  { id: 'E12', name: '探究液体压强与哪些因素有关', kind: 'inquiry', topic: 'pressure-liquid', book: '8b' },
  { id: 'E13', name: '探究浮力大小与哪些因素有关', kind: 'inquiry', topic: 'buoyancy', book: '8b' },
  { id: 'E14', name: '探究杠杆的平衡条件', kind: 'inquiry', topic: 'lever', book: '8b' },
  { id: 'E15', name: '探究光的反射定律', kind: 'inquiry', topic: 'light-reflect', book: '8a' },
  { id: 'E16', name: '探究平面镜成像的特点', kind: 'inquiry', topic: 'mirror-image', book: '8a' },
  { id: 'E17', name: '探究凸透镜成像的规律', kind: 'inquiry', topic: 'lens', book: '8a' },
  { id: 'E18', name: '探究通电螺线管外部磁场的方向', kind: 'inquiry', topic: 'magnetism', book: '9' },
  { id: 'E19', name: '探究导体在磁场中运动时产生感应电流的条件', kind: 'inquiry', topic: 'induction', book: '9' },
  { id: 'E20', name: '探究串联电路和并联电路中电流、电压的特点', kind: 'inquiry', topic: 'circuit-series', book: '9' },
  { id: 'E21', name: '探究电流与电压、电阻的关系', kind: 'inquiry', topic: 'ohm-law', book: '9' },
];
