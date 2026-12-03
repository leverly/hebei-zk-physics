/* ==========================================================
   河北中考物理 · 考点表（约 68 个考点）
   ----------------------------------------------------------
   组织轴：课标三级条目（一级主题 → 二级主题 → 考点）
   第二轴：能力点（k 识记 / e 理解 / x 实验 / c 计算 / d 作图）
   排序依据（2025 卷实证）：
     填空 20 分 > 实验 12 分 > 计算 8 分 > 选择 20 分
     → 权重按「这个考点在 20 分填空 + 12 分实验里出现的概率」排，
       不按「是不是大题」排。
   ========================================================== */

export const TOPICS = [
  /* ============ 物质 ============ */
  {
    id: 'mass', name: '质量', theme: '物质', sub: '物质的属性', book: '8a',
    caps: ['k', 'e'], forms: ['sel', 'fill', 'exp'], exps: ['E01'],
    note: '质量的单位与换算（1 kg=1000 g）、天平的使用规则（放平、归零、左物右码、砝码由大到小）。',
  },
  {
    id: 'density', name: '密度', theme: '物质', sub: '物质的属性', book: '8a',
    caps: ['k', 'e', 'x', 'c'], forms: ['sel', 'fill', 'exp', 'calc'], exps: ['E02'],
    note: 'ρ=m/V 及变形；单位 g/cm³ 与 kg/m³ 换算（1 g/cm³=10³ kg/m³）；测密度两种路径（先测质量后测体积 / 先测体积后测质量会导致什么偏差）。',
  },
  {
    id: 'density-app', name: '密度的应用', theme: '物质', sub: '物质的属性', book: '8a',
    caps: ['e', 'c'], forms: ['sel', 'fill'], exps: [],
    note: '鉴别物质、判断空心实心、合金密度、样品含沙量。核心是「用 ρ=m/V 反推未知量」。',
  },
  {
    id: 'states', name: '温度与温度计', theme: '物质', sub: '物质的形态与变化', book: '8a',
    caps: ['k', 'x'], forms: ['sel', 'fill', 'exp'], exps: ['E03'],
    note: '温度计原理（液体热胀冷缩）、读数（视线与液柱上表面相平）、体温计的特殊构造（缩口、可离体读数）。',
  },
  {
    id: 'states-melt', name: '熔化与凝固', theme: '物质', sub: '物质的形态与变化', book: '8a',
    caps: ['k', 'e', 'x'], forms: ['sel', 'fill', 'exp'], exps: [],
    note: '晶体有熔点、非晶体没有；熔化吸热温度不变（晶体）；图像识别（平台段是熔化过程）。',
  },
  {
    id: 'states-vapor', name: '汽化与液化', theme: '物质', sub: '物质的形态与变化', book: '8a',
    caps: ['k', 'e', 'x'], forms: ['sel', 'fill', 'exp'], exps: ['E10'],
    note: '蒸发与沸腾的区别；沸点与气压的关系；液化两种方式（降温、压缩体积）；「白气」是小液滴不是水蒸气。',
  },
  {
    id: 'states-sublime', name: '升华与凝华', theme: '物质', sub: '物质的形态与变化', book: '8a',
    caps: ['k'], forms: ['sel', 'fill'], exps: [],
    note: '升华吸热（干冰、樟脑丸变小）、凝华放热（霜、雾凇）。判断口诀：看「由什么变什么」。',
  },
  {
    id: 'molecule', name: '分子热运动与内能', theme: '物质', sub: '物质的结构与尺度', book: '9',
    caps: ['k', 'e'], forms: ['sel', 'fill'], exps: [],
    note: '扩散现象说明分子在不停做无规则运动；温度越高越剧烈；分子间同时存在引力和斥力。',
  },
  {
    id: 'micro-world', name: '微观世界与尺度', theme: '物质', sub: '物质的结构与尺度', book: '9',
    caps: ['k'], forms: ['sel', 'fill'], exps: [],
    note: '物质由分子、原子组成，原子由原子核和电子组成；尺度数量级（分子 10⁻¹⁰ m、原子核 10⁻¹⁵ m）；纳米材料。',
  },
  {
    id: 'new-material', name: '新材料及其应用', theme: '物质', sub: '物质的结构与尺度', book: '9',
    caps: ['k'], forms: ['sel', 'fill'], exps: [],
    note: '半导体（二极管单向导电）、超导体（零电阻，用于输电和磁悬浮）、纳米材料。考法多为「下列材料适合做什么」。',
  },
  {
    id: 'heat-capacity', name: '比热容', theme: '物质', sub: '物质的属性', book: '9',
    caps: ['k', 'e', 'x', 'c'], forms: ['sel', 'fill', 'exp', 'calc'], exps: [],
    note: 'c=Q/(mΔt)；水的比热容大（4.2×10³ J/(kg·℃)）的两种应用——调温、作冷却剂。实验要控制「质量相同、加热相同」。',
  },
  {
    id: 'heat-calc', name: '热量计算与热平衡', theme: '物质', sub: '物质的属性', book: '9',
    caps: ['e', 'c'], forms: ['fill', 'calc'], exps: [],
    note: 'Q吸=cmΔt、Q放=cmΔt；不计热损失时 Q吸=Q放（热平衡方程）；Δt 是「温度变化量」不是末温。',
  },

  /* ============ 运动和相互作用 · 机械运动 ============ */
  {
    id: 'motion-basic', name: '机械运动与参照物', theme: '运动与相互作用', sub: '多种多样的运动形式', book: '8a',
    caps: ['k', 'e'], forms: ['sel', 'fill'], exps: ['E04'],
    note: '运动和静止的相对性；参照物选择决定运动描述；不能选研究对象自身作参照物。',
  },
  {
    id: 'speed', name: '速度', theme: '运动与相互作用', sub: '多种多样的运动形式', book: '8a',
    caps: ['k', 'e', 'x', 'c'], forms: ['sel', 'fill', 'exp', 'calc'], exps: ['E05'],
    note: 'v=s/t 及变形；单位 m/s 与 km/h 换算（1 m/s=3.6 km/h）；平均速度不是速度的平均值。',
  },

  /* ============ 运动和相互作用 · 力 ============ */
  {
    id: 'force-basic', name: '力的概念与三要素', theme: '运动与相互作用', sub: '机械运动和力', book: '8b',
    caps: ['k', 'e', 'd'], forms: ['sel', 'fill'], exps: ['E06'],
    note: '力是物体对物体的作用（施力物体同时是受力物体）；三要素（大小、方向、作用点）影响效果；力的示意图画法。',
  },
  {
    id: 'gravity', name: '重力', theme: '运动与相互作用', sub: '机械运动和力', book: '8b',
    caps: ['k', 'e', 'c'], forms: ['sel', 'fill'], exps: [],
    note: 'G=mg，g=9.8 N/kg（粗算取 10）；方向竖直向下（不是垂直向下）；重心不一定在物体上。',
  },
  {
    id: 'elasticity', name: '弹力与弹簧测力计', theme: '运动与相互作用', sub: '机械运动和力', book: '8b',
    caps: ['k', 'x'], forms: ['sel', 'fill', 'exp'], exps: ['E06'],
    note: '弹簧测力计原理（弹性限度内伸长与拉力成正比）；使用前调零、测力方向与轴线一致。',
  },
  {
    id: 'friction', name: '摩擦力', theme: '运动与相互作用', sub: '机械运动和力', book: '8b',
    caps: ['k', 'e', 'x'], forms: ['sel', 'fill', 'exp'], exps: ['E11'],
    note: '滑动摩擦力与压力和接触面粗糙度有关，与接触面积、速度无关；实验必须「匀速直线拉动」（二力平衡）。',
  },
  {
    id: 'force-balance', name: '二力平衡与牛顿第一定律', theme: '运动与相互作用', sub: '机械运动和力', book: '8b',
    caps: ['k', 'e'], forms: ['sel', 'fill'], exps: [],
    note: '二力平衡四条件（同体、等大、反向、共线）；惯性是属性不是力（不能说「受惯性作用」）。',
  },
  {
    id: 'pressure-solid', name: '固体压强', theme: '运动与相互作用', sub: '机械运动和力', book: '8b',
    caps: ['k', 'e', 'c'], forms: ['sel', 'fill', 'calc'], exps: [],
    note: 'p=F/S；增大减小压强的方法；**只有柱状物体才能用 p=ρgh**（这是最常被误用的公式）。',
  },
  {
    id: 'pressure-liquid', name: '液体压强', theme: '运动与相互作用', sub: '机械运动和力', book: '8b',
    caps: ['k', 'e', 'x', 'c'], forms: ['sel', 'fill', 'exp', 'calc'], exps: ['E12'],
    note: 'p=ρ液gh，只与液体密度和深度有关，与容器形状、液体总量无关；深度是「从自由液面往下量」。',
  },
  {
    id: 'pressure-gas', name: '大气压强与流体压强', theme: '运动与相互作用', sub: '机械运动和力', book: '8b',
    caps: ['k', 'e'], forms: ['sel', 'fill'], exps: [],
    note: '1 标准大气压≈1.0×10⁵ Pa（支持 76 cm 水银柱）；流速越大压强越小（飞机升力、火车站黄线）。',
  },
  {
    id: 'buoyancy', name: '浮力', theme: '运动与相互作用', sub: '机械运动和力', book: '8b',
    caps: ['k', 'e', 'x', 'c'], forms: ['sel', 'fill', 'exp', 'calc'], exps: ['E13'],
    note: 'F浮=ρ液gV排——V 是**排开液体体积**不是物体体积；漂浮时 V排<V物，浸没时相等；称重法 F浮=G−F拉。',
  },
  {
    id: 'buoyancy-float', name: '物体的浮沉条件', theme: '运动与相互作用', sub: '机械运动和力', book: '8b',
    caps: ['k', 'e', 'c'], forms: ['sel', 'fill', 'calc'], exps: [],
    note: '比较 F浮 与 G：上浮/下沉/悬浮/漂浮；密度比较法 ρ物 与 ρ液；轮船（空心）、潜水艇（改自重）、气球（改体积）。',
  },
  {
    id: 'lever', name: '杠杆', theme: '运动与相互作用', sub: '机械运动和力', book: '8b',
    caps: ['k', 'e', 'x', 'c', 'd'], forms: ['sel', 'fill', 'exp', 'calc'], exps: ['E14'],
    note: 'F1L1=F2L2；力臂是**支点到力的作用线的距离**（不是支点到作用点的距离）；省力杠杆费距离。',
  },
  {
    id: 'pulley', name: '滑轮与滑轮组', theme: '运动与相互作用', sub: '机械运动和力', book: '8b',
    caps: ['k', 'e', 'c', 'd'], forms: ['sel', 'fill', 'calc'], exps: [],
    note: '定滑轮改方向不省力、动滑轮省一半力但费一倍距离；n 段绳承担物重时 F=G/n（不计摩擦和动滑轮重）。',
  },
  {
    id: 'work-power', name: '功和功率', theme: '能量', sub: '机械能', book: '8b',
    caps: ['k', 'e', 'c'], forms: ['sel', 'fill', 'calc'], exps: [],
    note: 'W=Fs（s 是沿力方向的距离，垂直无功）；P=W/t=Fv（机车启动常用）。',
  },
  {
    id: 'mech-efficiency', name: '机械效率', theme: '能量', sub: '机械能', book: '8b',
    caps: ['k', 'e', 'c'], forms: ['sel', 'fill', 'calc'], exps: [],
    note: 'η=W有/W总；滑轮组 η=G/(nF)=G/(G+G动)；**机械效率永远小于 1**，与省力与否无关。',
  },
  {
    id: 'mech-energy', name: '动能、势能与机械能转化', theme: '能量', sub: '机械能', book: '8b',
    caps: ['k', 'e'], forms: ['sel', 'fill'], exps: [],
    note: '动能看质量和速度、重力势能看质量和高度；滚摆/单摆的能量转化；机械能守恒的条件（只有重力做功）。',
  },

  /* ============ 运动和相互作用 · 声 ============ */
  {
    id: 'sound', name: '声现象', theme: '运动与相互作用', sub: '声和光', book: '8a',
    caps: ['k', 'e'], forms: ['sel', 'fill'], exps: [],
    note: '声由振动产生、靠介质传播（真空不能传声）；音调看频率、响度看振幅、音色看材料结构（**三者的区分是高频考点**）。',
  },
  {
    id: 'sound-use', name: '噪声控制与声的利用', theme: '运动与相互作用', sub: '声和光', book: '8a',
    caps: ['k', 'e'], forms: ['sel', 'fill'], exps: [],
    note: '控制噪声三条途径（声源处、传播中、人耳处）；超声波（B 超、声呐、清洗）与次声波（地震、海啸）；分贝是响度等级单位。',
  },
  {
    id: 'em-wave', name: '电磁波与现代通信', theme: '运动与相互作用', sub: '电和磁', book: '9',
    caps: ['k'], forms: ['sel', 'fill'], exps: [],
    note: '电磁波在真空中传播速度 3×10⁸ m/s；波速=波长×频率；手机、WiFi、北斗都用电磁波。',
  },

  /* ============ 运动和相互作用 · 光 ============ */
  {
    id: 'light-straight', name: '光的直线传播', theme: '运动与相互作用', sub: '声和光', book: '8a',
    caps: ['k', 'e'], forms: ['sel', 'fill'], exps: [],
    note: '同种均匀介质中沿直线传播；影子、小孔成像、日食月食；光速 3×10⁸ m/s。',
  },
  {
    id: 'light-reflect', name: '光的反射', theme: '运动与相互作用', sub: '声和光', book: '8a',
    caps: ['k', 'e', 'x', 'd'], forms: ['sel', 'fill', 'exp'], exps: ['E15'],
    note: '反射定律三句话（共面、分居、等角）；镜面反射与漫反射都遵守定律；作图必须画法线（虚线）和角度。',
  },
  {
    id: 'mirror-image', name: '平面镜成像', theme: '运动与相互作用', sub: '声和光', book: '8a',
    caps: ['k', 'e', 'x', 'd'], forms: ['sel', 'fill', 'exp'], exps: ['E16'],
    note: '像与物等大、到镜面距离相等、连线垂直镜面、**虚像**；实验用玻璃板（便于确定像的位置）、用两支相同蜡烛。',
  },
  {
    id: 'light-refract', name: '光的折射', theme: '运动与相互作用', sub: '声和光', book: '8a',
    caps: ['k', 'e', 'd'], forms: ['sel', 'fill'], exps: [],
    note: '从空气斜射入水/玻璃：折射角小于入射角；反之大于；垂直入射时不改变方向。看水里的鱼比实际位置浅。',
  },
  {
    id: 'lens', name: '透镜及其应用', theme: '运动与相互作用', sub: '声和光', book: '8a',
    caps: ['k', 'e', 'x', 'd'], forms: ['sel', 'fill', 'exp'], exps: ['E17'],
    note: '凸透镜会聚、凹透镜发散；成像规律（u>2f 倒立缩小实像…）；**「物近像远像变大」**；照相机/投影仪/放大镜对应哪个区间。',
  },

  /* ============ 运动和相互作用 · 电和磁 ============ */
  {
    id: 'circuit-basic', name: '电路基础与电流电压', theme: '运动与相互作用', sub: '电和磁', book: '9',
    caps: ['k', 'e', 'x', 'd'], forms: ['sel', 'fill', 'exp'], exps: ['E07', 'E08'],
    note: '串并联识别；电流表串联、电压表并联；量程与分度值；电路图规范画法（元件符号、导线横平竖直）。',
  },
  {
    id: 'circuit-series', name: '串并联电路的规律', theme: '运动与相互作用', sub: '电和磁', book: '9',
    caps: ['k', 'e', 'x', 'c'], forms: ['sel', 'fill', 'exp', 'calc'], exps: ['E20'],
    note: '串联 I 相等、U 相加、R 相加；并联 U 相等、I 相加、1/R=1/R1+1/R2；实验结论句式要写「在串联电路中」。',
  },
  {
    id: 'resistance', name: '电阻与变阻器', theme: '运动与相互作用', sub: '电和磁', book: '9',
    caps: ['k', 'e', 'x'], forms: ['sel', 'fill', 'exp'], exps: [],
    note: '电阻是导体本身的性质（与材料、长度、横截面积、温度有关，**与电压电流无关**）；滑动变阻器「一上一下」接法。',
  },
  {
    id: 'ohm-law', name: '欧姆定律', theme: '运动与相互作用', sub: '电和磁', book: '9',
    caps: ['k', 'e', 'x', 'c'], forms: ['sel', 'fill', 'exp', 'calc'], exps: ['E09', 'E21'],
    note: 'I=U/R；**同一段导体、同一时刻**才成立；伏安法测电阻（R=U/I）与「探究 I 与 U 关系」的区别（前者要多次测量求平均，后者要控制 R 不变）。',
  },
  {
    id: 'ohm-safety', name: '家庭电路与安全用电', theme: '运动与相互作用', sub: '电和磁', book: '9',
    caps: ['k', 'e'], forms: ['sel', 'fill'], exps: [],
    note: '火线零线判别（试电笔）、三孔插座与接地、开关接火线、总功率过大或短路导致跳闸。',
  },
  {
    id: 'power', name: '电功率', theme: '能量', sub: '电磁能', book: '9',
    caps: ['k', 'e', 'x', 'c'], forms: ['sel', 'fill', 'exp', 'calc'], exps: [],
    note: 'P=UI=I²R=U²/R；额定功率与实际功率的区别；**纯电阻电路才能用 I²R 和 U²/R**（含电动机时不成立）。',
  },
  {
    id: 'electric-heat', name: '电热与焦耳定律', theme: '能量', sub: '电磁能', book: '9',
    caps: ['k', 'e', 'c'], forms: ['sel', 'fill', 'calc'], exps: [],
    note: 'Q=I²Rt；纯电阻时 Q=W，非纯电阻时 Q<W；电热器与电动机的能量分配。',
  },
  {
    id: 'power-measure', name: '测量小灯泡的电功率', theme: '能量', sub: '电磁能', book: '9',
    caps: ['x', 'e'], forms: ['fill', 'exp'], exps: [],
    note: '与伏安法测电阻的区别：要调滑变使电压等于额定电压；**不能求平均功率**（额定只有一个值）。',
  },
  {
    id: 'magnetism', name: '磁现象与电流的磁效应', theme: '运动与相互作用', sub: '电和磁', book: '9',
    caps: ['k', 'e', 'x', 'd'], forms: ['sel', 'fill', 'exp'], exps: ['E18'],
    note: '磁极间作用、磁感线（磁体外部 N→S）；奥斯特实验；安培定则（右手螺旋）判断通电螺线管极性。',
  },
  {
    id: 'induction', name: '电磁感应', theme: '运动与相互作用', sub: '电和磁', book: '9',
    caps: ['k', 'e', 'x'], forms: ['sel', 'fill', 'exp'], exps: ['E19'],
    note: '闭合电路的一部分导体做**切割磁感线**运动才产生感应电流；发电机原理；与电动机原理（通电导体在磁场中受力）要分清。',
  },

  /* ============ 能量 · 内能与热机 ============ */
  {
    id: 'internal-energy', name: '内能与热传递', theme: '能量', sub: '内能', book: '9',
    caps: ['k', 'e'], forms: ['sel', 'fill'], exps: [],
    note: '改变内能两种方式（做功、热传递）；热传递方向（高温→低温）、传递的是热量不是温度。',
  },
  {
    id: 'heat-engine', name: '热机与热值', theme: '能量', sub: '内能', book: '9',
    caps: ['k', 'e', 'c'], forms: ['sel', 'fill', 'calc'], exps: [],
    note: '四冲程（吸气、压缩、做功、排气），做功冲程内能→机械能；Q放=mq；热机效率 η=W有/Q放。',
  },
  {
    id: 'energy-conservation', name: '能量守恒与能源', theme: '能量', sub: '能量守恒', book: '9',
    caps: ['k'], forms: ['sel', 'fill'], exps: [],
    note: '能量守恒定律（转化/转移中总量不变）；可再生能源与不可再生能源；核能（裂变/聚变）。',
  },

  /* ============ 综合应用 ============ */
  {
    id: 'syn-pressure-buoyancy', name: '压强与浮力综合', theme: '综合', sub: '力学综合', book: '8b',
    caps: ['e', 'c'], forms: ['calc'], exps: [],
    note: '2025 卷计算第 19 题的实际形态：同一容器里先求固体压强、再求液体压强、再求浮力。核心是分清「哪个面积、哪个深度」。',
  },
  {
    id: 'syn-electric', name: '电学综合', theme: '综合', sub: '电学综合', book: '9',
    caps: ['e', 'c'], forms: ['calc'], exps: [],
    note: '2025 卷计算第 20 题的实际形态：滑动变阻器 + 小灯泡 I-U 图像 + 电源电压范围。核心是「图像上找点、串联分压」。',
  },
  {
    id: 'syn-cross', name: '跨学科实践', theme: '综合', sub: '跨学科实践', book: '9',
    caps: ['e', 'x'], forms: ['fill', 'exp'], exps: [],
    note: '2025 卷实验第 17 题已出现（自制杠杆测密度）。特征是「给定生活器材，自己设计步骤」，不按课本实验套路。',
  },
  {
    id: 'syn-heat-electric', name: '电热综合', theme: '综合', sub: '能量综合', book: '9',
    caps: ['e', 'c'], forms: ['fill', 'calc'], exps: [],
    note: '电热器把电能转为内能：W=Q，结合 cmΔt 求效率或时间。多档位电路（高温档/低温档按功率高低判）。',
  },
  {
    id: 'syn-force-work', name: '力与功的综合', theme: '综合', sub: '力学综合', book: '8b',
    caps: ['e', 'c'], forms: ['fill', 'calc'], exps: [],
    note: '「斜面 + 拉力」「滑轮组 + 浮力」这类跨知识点题：先受力分析，再算功，最后算效率。',
  },
  {
    id: 'unit-estimate', name: '物理量与估测', theme: '物质', sub: '物质的属性', book: '8a',
    caps: ['k'], forms: ['sel', 'fill'], exps: [],
    note: '常考估测：中学生质量约 50 kg、身高 1.6 m、体温 37 ℃、脉搏 70 次/分、步行速度约 1.1 m/s、教室高约 3 m、电功率（灯泡 40 W、空调 1000 W）。**每年选择第 1 题几乎必考。**',
  },
  {
    id: 'unit-convert', name: '单位与换算', theme: '物质', sub: '物质的属性', book: '8a',
    caps: ['k', 'e'], forms: ['sel', 'fill'], exps: [],
    note: '长度（1 m=100 cm=10³ mm）、面积（1 m²=10⁴ cm²）、体积（1 L=1 dm³=10⁻³ m³=10³ cm³）、质量（1 t=10³ kg）、速度（1 m/s=3.6 km/h）、密度（1 g/cm³=10³ kg/m³）。**换算是填空第一大失分点。**',
  },
];

/* ---------------- 派生：能力点与题型的计数 ---------------- */
export const CAP_NAME = {
  k: '识记辨析',
  e: '理解应用',
  x: '实验探究',
  c: '计算',
  d: '作图',
};

export const FORM_NAME = {
  sel: '选择',
  fill: '填空',
  exp: '实验探究',
  calc: '计算',
};

/* 卷面分值：用于给考点排权重（2025/2026 已核实） */
export const FORM_SCORE = {
  sel: 20,    // 10 题 × 2 分
  fill: 20,   // 5 题 × 4 分
  exp: 12,    // 3 题 × 4 分
  calc: 8,    // 2 题 × 4 分
};

export const TOPIC_STATS = (() => {
  const byTheme = {};
  const byCap = {};
  const byForm = {};
  const byBook = {};
  for (const t of TOPICS) {
    byTheme[t.theme] = (byTheme[t.theme] || 0) + 1;
    byBook[t.book] = (byBook[t.book] || 0) + 1;
    for (const c of t.caps) byCap[c] = (byCap[c] || 0) + 1;
    for (const f of t.forms) byForm[f] = (byForm[f] || 0) + 1;
  }
  return {
    total: TOPICS.length,
    withExp: TOPICS.filter((t) => t.exps.length).length,
    byTheme, byCap, byForm, byBook,
  };
})();
