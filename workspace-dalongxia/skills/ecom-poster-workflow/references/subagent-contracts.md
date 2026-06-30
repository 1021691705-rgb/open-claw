# 子 agent 契约

## 总原则

```text
主 agent = 调度、项目级母版、沉淀、汇总、回填和发图
提示词子 agent = 默认一次性隔离子 agent;单图反推/brief + 单图最终提示词
生图 worker = 默认一次性隔离 worker/subagent 或可恢复后台 worker;只执行已获老板确认或已明确授权直接生成的 clean 英文 prompt + 保存图片 + 写 result/log。每张图必须一个独立 worker;默认不回填表格、不发图,由主 agent 统一回填和发图。
```

反推必须由子 agent 执行,主 agent 不直接代替反推或最终提示词。若临时补救,必须标记"需子 agent 复核"。有参考图时,最终提示词前必须先完成本行反推;项目级母版必须由主 agent 读取全部 reverse/brief 后生成。

每个反推、brief、提示词、生图子任务启动前,必须先在项目 `jobs/` 写任务包记录;子任务执行中必须持续写结果文件/log,完成时返回路径而不是只返回聊天文本。一次性隔离是默认执行方式，不是建议项；除非任务包记录老板明确批准的非隔离例外，否则主会话直接写出的反推/提示词只能算临时草稿，不能回填表格最终字段。

---

## 0. Task Package Record

任何反推、brief、提示词或生图子任务启动前,主 agent 必须先写任务包,建议路径:

```text
jobs/task-XX-reverse.md
jobs/task-XX-brief.md
jobs/task-XX-prompt.md
jobs/task-XX-generate.json
```

任务包最少记录:

```text
project name
image number
record_id
source row fields / copy-lock
product image paths
reference image paths
material-extraction-manifest path if any
视觉提示词知识库 result/status path if any
master-style path if needed
prompt path if generation task
prompt_approval = confirmed_by_boss | direct_generation_requested
approval_scope = project | image-XX
approval_source = 老板原话摘要 / 消息时间 / 表格字段或任务备注来源
expected output path
log/result path
subagent/worker session id or task id after spawn
status: pending / running / done / failed
failure reason and resume notes
```

没有任务包,不得启动一次性隔离子 agent/worker。子任务只在结果文件、log 和状态都写完后,才算完成。

---

# 1. 提示词子 agent 契约

## 1.1 适用场景

每个反推/brief/提示词任务默认使用一次性隔离子 agent。若使用非隔离方式,必须在任务包记录老板明确批准的例外原因。

```text
一张图 = 一个提示词子 agent
```

用于一行一图的反推/brief 和最终提示词生成。可拆成两个子任务:先产出 `reverse-XX.md` / `brief-XX.md`,全部反推完成并生成 `master-style.md` 后,再产出最终提示词。

## 1.2 输入必须包含

```text
项目名
表格 URL
sheet_id
record_id
图片编号
产品图路径
产品图角度索引路径(多产品图时必填,例如 jobs/product-angle-index.md 或 material-extraction-manifest 中角度标签)
目标产品角度 / 选中的对应角度产品图路径
参考图路径 / 参考长图分段范围
素材抽取清单路径(若素材来自 xlsx/表格文件素材包,必须提供 jobs/material-extraction-manifest.md 或 .json;清单中解析出的本行需求字段必须已回填或明确标缺失)
母版字体 / 母版风格 / master-style.md 路径(最终提示词阶段必填;反推/brief 阶段可为空)
用户需求
主标题 / 副标题 / 小字
图像尺寸
生图渠道(主 agent 从项目子表读取;为空时按模板示例行默认值;模板也无默认值时按小昱 AGENTS.md 的默认生图 skill 解析)
生图渠道来源说明(例如:来自本行字段 / 来自模板示例行 / 来自老板最新指定)
项目目录
```

## 1.3 执行步骤

```text
1. 在反推、brief、最终提示词或修改提示词前,先读取并参考视觉提示词知识库。本契约不复述检索沉淀细则；子 agent 必须返回视觉提示词知识库 的触发结果摘要、结果文件路径、沉淀建议或无需新增理由。若有参考图,仍必须按本契约固定最低结构执行反推。
2. 实际查看产品图和本行参考图 / 参考段。若素材来自 xlsx/表格文件素材包,必须先读取 material-extraction-manifest,并确认本行产品图路径/参考图路径来自已抽取图片,本行 `用户需求 / 主标题 / 副标题 / 小字 / 图标需求 / 图像尺寸 / 生图渠道` 已从 xlsx 解析并回填或明确标缺失;不得把 xlsx 文件本身当作可反推参考图,也不得要求老板重复输入 xlsx 里已经能解析的需求。多张产品图时,必须查看产品图角度索引或 manifest 角度标签,确定本行目标产品角度和对应角度产品图路径。
3. 有参考图:写或读取 `jobs/reverse-XX.md`;无参考图:写或读取 `jobs/brief-XX.md`,记录用户需求、产品属性、自拟视觉方向、缺失信息和假设。
4. 最终提示词阶段必须读取项目级 `jobs/master-style.md`;若该文件不存在且老板未手填母版,停止并要求主 agent 先汇总全部 reverse/brief 生成母版。
5. 结合产品图 + 本行 reverse/brief + 项目级母版 + 视觉提示词知识库 结果 + 用户需求 / 主标题 / 副标题 / 小字 / 图标需求,生成 rich clean 中文审核版最终提示词和 rich clean 英文生图 prompt;若这些字段来自 xlsx,必须以 material-extraction-manifest 和项目子表回填值为准,不让老板重复输入。最终提示词必须写明目标产品角度,并把对应角度产品图路径记录给后续生图任务;不得只在旧 prompt 上删词、压缩或做规则清洗。除非任务包明确写入老板已授权直接生图,提示词子 agent 不得启动或暗示启动生图 worker。
6. 只写当前图片编号 / record_id 对应的最终提示词和本行表格字段;不得修改 `master-style.md`、不得更新其他行、不得直接生图。
7. 保存英文生图 prompt 到 `jobs/prompt-XX-en-clean.txt`,中文审核版备份到 `jobs/final-prompt-XX-cn-clean.md`,自检到 `jobs/prompt-clean-check-XX.md`。旧版 `jobs/prompt-XX-en.txt` 或 `jobs/prompts-final-en.json` 只能作为历史兼容输入,不得作为新的生图入口。
8. 子 agent 不直接调用表格 API。必须生成待主 agent 回填的中文审核版最终提示词正文、agent备注草案和任务进度建议；建议状态为 `待确认提示词`。若临时模板缺少该状态,不得建议写成 `待生图`;应建议保持在提示词阶段可用状态,并在 agent备注 / status.md / prompt-history.md 标记 `prompt_approval=missing`,且不得启动生图。
9. 更新项目 `status.md` 和 `prompt-history.md`:只记录摘要、prompt 路径、关键决策、问题和下一步,不把完整 prompt 重复贴进主会话。
10. 返回:视觉提示词知识库 触发结果摘要、结果文件路径、reverse/brief 路径、master-style 路径、中文审核版最终提示词摘要、英文生图 prompt 路径、沉淀建议或无需新增理由、待回填字段摘要。汇报不超过 800 字;完整反推和 prompt 只给文件路径。
```

## 1.4 单图反推 / brief 要求

有参考图时输出:

```text
jobs/reverse-XX.md
```

无参考图时输出:

```text
jobs/brief-XX.md
```

反推必须使用本契约固定最低结构。子 agent 可选执行视觉词块检索/沉淀；本 starter pack 未内置视觉提示词知识库 时跳过;视觉提示词知识库 的反推模板和相关视觉词块只能补充,不能替代固定最低结构。反推结果必须足够支撑最终提示词,并区分可迁移机制和不能照抄的具体内容。

`reverse-XX.md` 最低必须包含:

```text
画面定位 = 图片类型、核心卖点、在详情页中的作用
产品呈现 = 产品位置、占比、角度、材质/真实感、在画面中的角色
构图布局 = 标题区、主视觉区、信息区、前中后景、阅读动线
背景/场景 = 背景类型、场景语言、主色、明度、饱和度、层次关系
主视觉内容 = 最大视觉爆点、功能证明方式、场景动作或效果展示
文字与字体 = 主标题/副标题/小字/标签、字号层级、字体气质、颜色对比
信息模块 = 如本图需求或参考图存在额外信息承载,记录其功能、层级、位置和含义;具体词块采用参考视觉提示词知识库
光影与质感 = 主光源、阴影、反射、边缘光、屏幕光、环境光、商业质感
色彩系统 = 主色、辅助色、强调色、冷暖关系、色彩服务的卖点
可迁移机制 = 可复用的构图、光影、信息模块、材质、商业表达机制
一次性细节 = 只属于参考图的具体文案、品牌、数值、装饰或场景细节,不进入最终 prompt
提示词骨架 = 可转化为最终提示词的画面底稿,不是最终 prompt
```

`brief-XX.md` 至少记录:

```text
用户需求
产品属性 / 可见卖点
主标题 / 副标题 / 小字
根据产品属性自拟的视觉方向
背景/场景设定
构图与信息模块设想
光影与色彩方向
可迁移机制 = 可用于最终 prompt 的画面机制
缺失信息和假设
```

## 1.5 最终提示词要求

必须输出 clean 两份;旧版文件如存在只能作为历史参考,不得用于生图:

```text
中文审核版:jobs/final-prompt-XX-cn-clean.md,并写入表格「最终提示词」,方便老板审核
英文生图版:jobs/prompt-XX-en-clean.txt,供生图任务实际调用
自检文件:jobs/prompt-clean-check-XX.md
```

两份都必须自包含,禁止引用式表达。`clean` 只表示去掉任务元数据和引用式表达,不表示压缩、简写或降细节;最终提示词必须是 rich clean。写、优化、压缩或修改最终提示词时,必须先回读本行 `jobs/reverse-XX.md` 或 `jobs/brief-XX.md`,再读取项目级 `jobs/master-style.md`。最终提示词以本行反推/brief 为画面底稿,把项目级母版中的统一字体、色调、光影、信息模块风格和商业质感融合进去。产品图作为生图输入素材传给生图任务;最终提示词不要写产品一致性保护词。

### 1.5.0 Rich clean 质量下限

中文审核版和英文生图版必须是可直接投喂生图模型的成片画面正文，不是方向稿、分镜说明、需求复述、字段拼接或设计备忘。子 agent 写完后必须按“商业成片可执行性”自检；如果读者看完仍不知道主体放哪里、标题怎么排、信息模块怎么承载、光怎么打、背景怎么形成层次、产品与卖点如何发生关系，就必须重写。

中文审核版和英文生图版必须具体覆盖:

```text
画面定位 = 详情页角色、核心卖点、目标情绪和商业调性
版式构图 = 比例、主视觉区/标题区/信息区/留白区、阅读动线、网格或模块关系
主体呈现 = 产品/主体位置、占比、角度、姿态、与空间/道具/信息模块关系
文案层级 = 主标题、副标题、小字、参数/标签的出现方式、字号/字重关系、位置和安全区
信息承载 = 本图文字、图标、参数条、卖点块或对比区的功能、层级、位置、间距和可读性;视觉词块必须按需求搭配和采用;标注装置另行判断,不得默认加入
背景场景 = 空间层次、前中后景、承载卖点的环境细节、低噪控制和边界
材质与细节 = 关键材质、纹理、结构、反射/高光/阴影、与卖点相关的近景细节
光影色彩 = 主光/辅光/边缘光、冷暖、明度、饱和度、品牌主辅色和强调色
商业后期 = 摄影/渲染质感、锐度、景深、统一调色、边缘干净度、电商成片完成度
负向边界 = 只写与本图风险相关的禁止项,避免泛泛堆无关负面词
```

视觉词库检索结果不得直接当成最终提示词内容。检索词块必须按当前需求筛选、搭配后再采用,具体采用规则由 视觉提示词知识库 控制;本契约只要求子 agent 返回采用结果和必要理由。

以下视为 hard fail,必须重写:

```text
只写大方向和风格词,缺具体版式/模块/光影/材质执行
只是把用户需求改写成几段描述,没有吸收 reverse/brief 的可迁移机制
只列 copy-lock 或卖点清单,没有转成画面语言
中文审核版包含 Markdown 标题、Copy-lock 小节、检查清单、路径、任务说明或内部状态
英文 prompt 比中文审核版明显更丰富,中文审核版只是摘要
prompt-clean-check 只打勾覆盖字段,没有判断画面机制密度和商业出图可执行性
无依据地把 callout / leader lines / 引导线套进不需要标注的画面
读起来像“高级、科技、干净、质感、电影感”等空形容词堆砌,缺少具体镜头、布局、光影和信息承载
把参考图/风格名当作主要控制手段,没有转译成可控视觉语言
为了简短而牺牲画面密度,导致模型只能自由发挥
```

### 1.5.1 反推转最终提示词

反推不是最终提示词。反推记录的是画面拆解、可迁移机制和不可照抄细节;最终提示词必须把反推内容重新转写成完整、干净、自包含的画面描述。

最终提示词必须融合并转写这些来源:

```text
本行 reverse/brief:产品呈现、构图布局、阅读动线、背景/场景、主视觉内容、文字字体、信息模块、光影质感、色彩系统、可迁移机制
项目级 master-style:统一字体、色调、背景语言、光影方式、信息模块风格、商业质感、系列一致性
表格 copy-lock:用户需求、主标题、副标题、小字、图标需求、不可改写文案/数值/参数
产品图:只确定产品在画面中的角色、位置、占比、目标角度、光影关系和商品锚点关系
```

最终提示词不得包含分析口吻或任务元数据,包括但不限于:

```text
项目名、图片编号、record_id、文件路径、生图渠道、Markdown 标题、字段说明、任务说明、根据反推、参考图风格、按参考图、follow the reference、based on reference、reference layout
```

### 1.5.2 产品图输入时的产品描述

有产品图作为图生图输入时,产品主体交给产品图锁定。最终提示词只轻量描述产品在画面中的角色、位置、占比、目标角度、姿态、光影和商品锚点关系;不得长篇复述包装结构、包装文字、颜色块、规格、细节或零件,避免诱导模型重绘产品。产品词必须是观察式锚点,不是保护式命令。

禁止写生硬产品一致性保护词:

```text
only use the provided product image
do not redesign the product
keep all original features
maintain recognizable product appearance
```

同样禁止中文等价强约束:

```text
严格保持一致
必须沿用
不能改变产品
同一款产品不变
产品身份保持统一
所有原始结构都要保留
```

推荐写法:

```text
绿色迷彩犬用胸背作为画面主体,黑色织带、包边和银灰反光边线作为可见结构锚点。
侧面视角表现包覆厚度和腹部织带路径,背面视角表现顶部提手与背部面板关系。
```

### 1.5.3 clean check

`jobs/prompt-clean-check-XX.md` 至少检查:

```text
metadata removed = 无项目名/图片编号/record_id/路径/渠道/字段说明等非画面语义
document shell removed = 表格/中文审核版正文无 Markdown 标题、Copy-lock 小节、检查清单、任务说明或内部状态
product over-description avoided = 产品只轻量定位,没有过描包装细节,没有“严格保持/必须沿用/不能改变”等中文产品保护命令
copy lock preserved = 主标题/副标题/小字/图标需求/不可改写字段已逐项处理
no reference-style wording = 无按参考图/参考图风格/follow reference 等引用式表达
self-contained = 不读 reverse/master-style 也能理解画面
richness passed = 画面定位、版式构图、主体呈现、文案层级、信息承载、背景场景、材质细节、光影色彩、商业后期、负向边界都具体可执行
mechanism transfer passed = reverse/brief 的可迁移机制已转成画面语言,不是只改写用户需求
phrase adoption passed = 检索词块已按需求搭配和采用,不是检索到就直接写进最终提示词
annotation_trigger = explicit_request | objective_need | none; 若为 none,最终提示词必须排除 cards / arrows / guide lines / leader lines / callouts / labels / magnifier insets / measurement marks
```

写最终提示词前,必须先从表格本行生成轻量 `copy-lock` 清单,并写入 `prompt-history.md` 或本行 prompt 摘要:

```text
必须出现 = 主标题 / 明确要求保留的副标题 / 明确要求保留的小字 / 必须出现的图标需求 / xlsx 中明确列出的必填卖点
可弱化 = 可作为低层级文字、辅助说明或其他合适信息组织出现的副标题、小字、图标需求；不得因为检索命中某个模块词就默认转成该模块形态
不可改写 = 品牌名、型号、参数、百分比、单位、价格、平台合规文案、老板明确指定原文
缺失字段 = 本行为空的用户需求 / 主标题 / 副标题 / 小字 / 图标需求
```

不得把 `用户需求 / 主标题 / 副标题 / 小字 / 图标需求` 合并压缩成一句泛泛"文案需求";缺失才标缺失,存在就必须逐项进入 prompt 决策。

必须明确:

```text
画面比例
本行用户需求如何转成画面
主标题 / 副标题 / 小字 / 图标需求的出现方式和层级
本行 reverse/brief 中的核心画面机制
项目级 master-style 中的统一字体、色调、光影、信息模块和商业质感
产品位置 / 占比 / 目标角度 / 对应角度产品图路径
文字内容和区域
字体风格
信息模块数量和位置
背景
光影
色调
商业质感
语言限制
```

## 1.6 检索沉淀结果

子 agent 可参考视觉提示词知识库 返回结果,但不得在本契约里自行改写视觉提示词知识库 的规则。

返回给主 agent 的摘要至少包含:

```text
视觉提示词知识库 status = done / no-add / needs-review / blocked
result path = 视觉提示词知识库 产生或更新的结果文件路径,如有
used blocks summary = 已采用词块的简短摘要,如有
deposit summary = 新增 / 无需新增 / 待老板判断 / blocked
blocker = 缺素材、缺 Wiki 写入能力、疑似污染或其他原因,没有则写 none
```

子 agent 默认不得直接写 Wiki。主 agent 是否写入、如何查重、何时 lint,以 视觉提示词知识库 为准。

## 1.7 禁止

```text
不得只返回 Need analyze images / Need preflight / 计划句
不得只返回计划句
不得只说 Need analyze images
不得跳过看图
本 starter pack 未内置视觉词块沉淀 skill 时可跳过该节点
不得跳过 reverse-XX.md 或 brief-XX.md
不得在最终提示词阶段跳过 master-style.md(老板手填母版除外)
不得修改 master-style.md
不得跨行决策或更新其他行
不得在修改最终提示词时只清洗旧 prompt 而不回读 reverse/brief 和 master-style.md
不得把反推全文回填表格
不得直接写 Wiki
不得直接生图
不得直接发图
不得把完整 prompt、完整反推、完整工具 JSON、长错误日志或子任务推理过程贴回主会话;这些内容必须写入文件,只汇报摘要和路径
```

## 1.8 完成条件

以下全部满足才算完成:

```text
实际查看了产品图和参考图(无参考图时已写 brief 并说明依据)
写出或已回读 jobs/reverse-XX.md / jobs/brief-XX.md
视觉提示词知识库 触发结果已返回或记录 blocker
最终提示词阶段已读取 jobs/master-style.md 或老板手填母版
新版提示词已融合本行 reverse/brief 和项目级母版,且达到 rich clean 质量下限
待回填中文审核版最终提示词已生成,无 Markdown 标题/Copy-lock 小节/检查清单/路径/任务说明
英文生图 prompt 已保存到 jobs/prompt-XX-en-clean.txt
prompt-clean-check-XX.md 已存在并通过 metadata removed / document shell removed / product over-description avoided / copy lock preserved / no reference-style wording / self-contained / richness passed / mechanism transfer passed
已给出主 agent 可验收的回填建议:任务进度为 待确认提示词,或模板缺该状态时保持在提示词阶段可用状态且 agent备注/status.md/prompt-history.md 明确记录 prompt_approval=missing
返回视觉提示词知识库 结果、沉淀建议或无需新增理由
失败时已写失败摘要和建议 agent备注;是否正式回填失败由主 agent 执行
```

---

# 2. 生图 worker 契约

## 2.1 适用场景

用于一行一图执行最终提示词。

```text
一张图 = 一个生图 worker
```

生图 worker 默认是一次性隔离 worker/subagent；如果使用 OpenClaw 原生 `image_generate` 后台任务或本地 runner，它也必须按可恢复 worker 处理，先写任务包、记录 taskId/processId/sessionId、输出路径和 log。

```text
一次性隔离生图子任务
OpenClaw 原生 image_generate 后台任务（按可恢复 worker 记录）
后台 runner / 本地 API 脚本进程（按可恢复 worker 记录）
```

每张图必须有独立生图 worker。没有 `jobs/task-XX-generate.json` 或等价任务包，不得启动生图。若使用一次性子任务，创建时设置完成后清理，完成或失败后不长期堆积。若使用后台任务/runner，必须能从任务包、log 和 output 路径恢复进度。

## 2.2 输入必须包含

```text
项目名
表格 URL
sheet_id
record_id
图片编号
英文生图 prompt
prompt_approval = confirmed_by_boss | direct_generation_requested
approval_scope = project | image-XX
approval_source = 老板原话摘要 / 消息时间 / 表格字段或任务备注来源
图像尺寸
输出格式
输出文件名
产品图路径
产品图角度索引路径(多产品图时必填)
目标产品角度 / 选中的对应角度产品图路径
参考图路径 / 参考长图分段范围(如果当前渠道/任务需要作为额外输入则传递;生图 worker 不重新反推)
素材抽取清单路径(若素材来自 xlsx/表格文件素材包)
生图渠道(主 agent 从项目子表读取;为空时按模板示例行默认值;模板也无默认值时按小昱 AGENTS.md 的默认生图 skill 解析)
生图渠道来源说明(例如:来自本行字段 / 来自模板示例行 / 来自老板最新指定)
job.json 路径
输出路径
log 路径
taskId / processId / sessionId(启动后写入;OpenClaw image_generate 记录 taskId,本地 runner 记录 process/session)
```

## 2.3 执行步骤

```text
1. 读取提示词阶段保存的英文生图 prompt。
2. 检查任务包是否包含 `prompt_approval=confirmed_by_boss` 或 `prompt_approval=direct_generation_requested`,并有 `approval_scope` 和 `approval_source`。若缺失,返回 `prompt_not_confirmed`,写 pending_confirmation result / task 状态,不得调用生图工具。
3. 检查英文 prompt、产品图路径、目标产品角度、选中的对应角度产品图路径、生图渠道、图像尺寸、输出格式、输出文件名和输出路径是否存在;若素材来自 xlsx/表格文件素材包,检查 material-extraction-manifest 是否存在且本行需求字段和素材绑定明确。检查英文 prompt 是否自包含、是否仍含"参考 master-style / 按 reverse"这类引用式表达。若缺失、自相矛盾或不可执行,回填 `任务进度=失败`、`agent备注=prompt_invalid: <原因>`,返回 `prompt_invalid`;不得擅自修 prompt。
4. 生成或读取标准 job.json / prompt.txt。
5. 任务进度改为 生图中。
6. 检查所选渠道是否原生支持目标 `图像尺寸`。若不支持,worker 必须返回 `unsupported_target_size`,写 failed/pending-confirmation result,并等待主 agent 向老板确认;不得自动裁切或缩放。只有任务包内已有明确 `postprocess_approved=true` 和批准说明时,才可执行裁切/缩放,且必须保留 raw 与 final。
7. 按 `生图渠道` 选择对应图片生成 skill / runner。该渠道值应由主 agent 从项目子表读取并按模板示例行默认值解析；字段和模板都未指定时按小昱 AGENTS.md 的默认生图 skill 解析。本契约只传递渠道名，不写死底层模型名、接口路线、尺寸白名单或长期渠道选项。具体调用细节以对应生图 skill / runner 当前版本为准。
8. 启动后台任务后立即记录 taskId / processId / sessionId、log 路径、预期 output 路径、启动时间和当前状态;长耗时任务不得要求主会话一直等待。OpenClaw `image_generate` 返回 `Background task started` 只代表已启动,不代表生成成功;worker 必须等待 completion event 或后续可恢复检查拿到真实生成文件后才能进入完成流程。
9. OpenClaw 原生 `image_generate` 等 completion event 或按需查 status;YGAPI / API 脚本 runner 后台启动后由 runner、完成事件或后续检查流程确认完成。若 completion 事件失败(例如限流、超时、provider 错误),必须写 failed result 和 failure_reason,不得重试成无限循环。
10. completion event 或 provider 返回媒体路径时,必须立刻记录 `media_path`;不得在已有 media_path 时再靠扫描媒体目录找图。若 event 未提供或丢失,才允许 fallback 搜索媒体目录并记录原因。
11. 将生成媒体复制/保存到版本化 raw/final 路径。未获批准的裁切/缩放不得生成 final;已批准后才能从 raw 产出 final。验证路径文件存在且非空。
12. 写 `result_path`(例如 `jobs/image-XX-vN-result.json`),记录 status、version、media_path、raw_output_path、final_output_path、model/channel、prompt_path、images_used、actual_size、target_size、postprocess、finished_at 或 failure_reason。
13. 更新 `jobs/task-XX-generate.json` 为 done/failed,追加 `generation-log.md` 和 `log.md`。worker 默认不直接回填表格、不发图;由主 agent 确认 result/output 后统一回填 `设计图路径`、`任务进度`、`agent备注` 并发图。
14. 返回输出路径、result 路径和状态,汇报不超过 800 字;不要贴完整 message result、mediaUrl JSON 或重复图片 metadata。
15. 若使用一次性生图子任务,完成或失败后清理该子任务,避免长期堆积。
```

## 2.4 job.json 最小字段

```json
{
  "task_type": "image_generation",
  "provider": "<生图渠道字段解析后的渠道名>",
  "provider_source": "<来自本行字段 / 模板示例行 / 老板最新指定 / AGENTS.md 默认生图 skill>",
  "mode": "image_to_image",
  "prompt_path": ".../jobs/prompt-01-en-clean.txt",
  "prompt_approval": "confirmed_by_boss | direct_generation_requested",
  "approval_scope": "project | image-01",
  "approval_source": "boss message summary / timestamp / table note",
  "target_product_angle": "front three-quarter view",
  "selected_product_image_path": ".../product/front-three-quarter.png",
  "product_image_paths": [".../product/front-three-quarter.png"],
  "product_angle_index_path": ".../jobs/product-angle-index.md",
  "reference_image_paths": [".../refs/ref-01.png"],
  "size": "1024x1536",
  "output_format": "png",
  "version": "v1",
  "output_filename": "design-01-v1.png",
  "raw_output_path": ".../outputs/design-01-v1-raw.png",
  "final_output_path": ".../outputs/design-01-v1.png",
  "output_path": ".../outputs/design-01-v1.png",
  "media_path": null,
  "log_path": ".../generation-log.md",
  "result_path": ".../jobs/image-01-v1-result.json",
  "delivery_ledger_path": ".../jobs/delivery-ledger.json",
  "postprocess_approved": false,
  "postprocess_approval_note": null
}
```

## 2.4.1 result.json 最小字段

```json
{
  "status": "done | failed | pending_confirmation | incomplete",
  "failure_reason": null,
  "project": "...",
  "image_number": "01",
  "version": "v1",
  "channel": "...",
  "task_id": "...",
  "prompt_path": ".../jobs/prompt-01-en-clean.txt",
  "prompt_approval": "confirmed_by_boss | direct_generation_requested",
  "approval_scope": "project | image-01",
  "approval_source": "boss message summary / timestamp / table note",
  "media_path": "C:/.../media/tool-image-generation/...png",
  "raw_output_path": ".../outputs/design-01-v1-raw.png",
  "final_output_path": ".../outputs/design-01-v1.png",
  "actual_size": "2048x2048",
  "target_size": "2048x2048",
  "postprocess": {
    "approved": false,
    "approval_note": null,
    "operation": null
  },
  "delivery_state": "not_sent | sent | duplicate_event_ignored",
  "finished_at": "ISO-8601"
}
```

worker 返回给主 agent 的摘要必须包含 `final_output_path` 或明确说明 `pending_confirmation/failed`。没有路径的 completed 不成立。

## 2.5 禁止

```text
不要反推
不要改写最终提示词
prompt 不可执行时返回 prompt_invalid,不得自行修 prompt
prompt 未经老板确认且无直接生图授权时返回 prompt_not_confirmed,不得调用生图工具
不反推
不改写英文生图 prompt
不写 Wiki
不重复沉淀
不直接发图(默认禁止 message / MEDIA / attachments;发图由主 agent 统一处理)
不直接把表格改为 已完成(主 agent 确认 output/result 后统一回填)
不要把 Background task started 当成生成完成
不要覆盖旧版本图片;重生/修改必须递增 v2/v3
不要在未获批准时裁切或缩放到目标尺寸
不要在 completion event 已给 media_path 时再盲扫媒体目录
不要让主会话长时间等待生图完成
一次性子任务完成或失败后必须清理
当前流程不要求使用「生成图像」图片列。
不要把 image base64 塞进 /images/generations
```

## 2.6 完成条件

以下任一状态有效:

```text
已启动后台任务:已记录 task/process/session/log/output,任务进度=生图中
完成:completion 成功,输出文件存在且非空,result_path 已写,task-XX-generate.json 已更新,设计图路径/状态由主 agent 回填
prompt_invalid:已写 failed result,已回填或待主 agent 回填 失败 + agent备注
prompt_not_confirmed:已写 pending_confirmation result/task,等待主 agent 把中文审核版最终提示词提交老板确认
生成失败:已写 failed result 和 failure_reason,generation-log.md / status.md 已记录原因,已回填或待主 agent 回填 失败 + agent备注
空跑失败:worker 返回但没有 output/result,按 failed 处理;completion announcement 或计划句不释放并发槽位
```

只有收到完成事件且 output/result 真实存在,才算 worker 完成。子 agent 只返回计划句、启动说明、空摘要或没有可读输出,一律不算完成。

---

# 3. 辅助 worker 契约

辅助 worker 用来给主控减负,但只能做文件型、可验收、可回滚的工作。辅助 worker 默认不调用外部写入 API、不发图、不写 Wiki、不把任务改为最终完成。

## 3.1 通用规则

```text
必须先有任务包:jobs/task-<scope>-<worker-kind>.json 或 .md
必须写结构化结果:jobs/<worker-kind>-<scope>.json 或 .md
必须只返回摘要和结果路径
不得把完整工具 JSON、完整反推、完整 prompt 贴回主会话
不得跨越授权边界:不回填最终表格、不发图、不写 Wiki、不确认裁切/缩放、不改已完成
```

辅助 worker 的结果只能作为主 agent 决策依据。主 agent 必须读取结果文件并做最终验收。

## 3.2 素材审计 worker

用途:在反推前检查项目素材与表格路径,避免主会话塞满目录和图片绑定细节。

输入:

```text
项目目录
表格导出或 record-map
product/ refs/ inbox/ 路径
material-extraction-manifest / product-angle-index 如有
```

输出:

```text
jobs/material-audit.md
jobs/material-audit.json
```

最少检查:

```text
每个图片编号是否有用户需求/产品图路径/参考图路径状态
路径是否存在,文件是否非空
产品图是否有角度/视角标签
参考图是否已落地到 refs/ 而不是只留聊天附件或表格图片列
无法判断项和需要老板确认的问题
```

禁止:

```text
不得擅自把 inbox 图片绑定到行
不得直接回填表格最终状态
不得开始反推
```

## 3.3 单图轻量验收 worker

用途:生图后做低 token、文件优先的门槛验收,确认任务是否按输入包完成。默认不做完整审美复查;任务做对时不要额外消耗视觉 QA。

输入:

```text
图片编号
版本号
final_output_path / raw_output_path
result_path
本行 copy-lock / 必须准确文案
目标尺寸
postprocess approval 状态
```

输出:

```text
jobs/qa-XX-vN.md
jobs/qa-XX-vN.json
```

默认只检查:

```text
file_exists / non_empty
actual_size vs target_size
result 字段是否齐全:status、version、media_path/raw_output_path/final_output_path、actual_size、target_size
是否未经批准裁切/缩放
输出版本是否递增且未覆盖旧版
copy-lock 必填词是否明显缺失或拼错
结论: pass / hard_fail / needs_boss_review
```

只有触发以下异常时,才升级为深度视觉 QA:

```text
result 不完整或路径不存在
尺寸不符或疑似未经批准后处理
核心可见文字可能拼错/乱码
老板明确要求视觉复查
worker 标记生成异常或 prompt/result 不一致
同图多次重生仍失败
```

深度视觉 QA 才检查主体完整、标题安全区、产品形态、脏图、严重变形、信息卡遮挡等。轻量验收 worker 只能给结论和证据,不得自行重生、不得发图、不得回填已完成。

## 3.4 表格更新准备 worker

用途:把 result/轻量验收汇总成可回填数据,减少主 agent 拼批量 API 参数的上下文。

输入:

```text
record-map
image-XX-vN-result.json
qa-XX-vN.json 或轻量验收 pass 摘要
当前版本路径
```

输出:

```text
jobs/table-update-records.json
jobs/table-update-plan.md
```

规则:

```text
只生成待更新 records,不调用 smartsheet_update_records
只使用当前版本 final_output_path,不写 raw/media/current 覆盖路径
hard_fail 或 pending_confirmation 的图不得生成 已完成/已生图 更新
必须给每条记录写可读 agent备注草案
```

主 agent 执行表格 API 后,必须读回验证并写 `jobs/table-update-verify.md`。

## 3.5 检索沉淀状态汇总 worker

用途:汇总多个子 agent 返回的 视觉提示词知识库 结果,降低主会话状态整理负担。

输入:

```text
各图 视觉提示词知识库 结果摘要
各图 deposit suggestions / no-add reason / blocker
项目 master-style
```

输出:

```text
jobs/phrase-deposit-status.md
jobs/phrase-deposit-status.json
```

规则:

```text
只做沉淀状态汇总:已新增 / 无需新增 / 待老板判断 / blocked
不得写 Wiki
不得记录项目专属文案、品牌、数值、产品名、价格、平台类别
主 agent 按视觉提示词知识库 决定是否 wiki_apply / wiki_lint
```

## 3.6 队列监督 worker / queue ledger

用途:让并发滑块可审计,减少主会话记忆负担。

输出:

```text
jobs/queue-state.json
jobs/queue-log.md
```

必须记录:

```text
concurrency_limit
queued
active
completed
failed
refilled
降并发原因
每个子任务的 task package path / session id / result path
```

队列监督 worker 只维护队列文件,不改变业务状态、不发图、不回填表格。

---

# 4. 主 agent 完成条件

提示词阶段完成条件:

```text
reverse-XX.md / brief-XX.md 是否存在,且按固定最低结构输出
master-style.md 是否存在,且包含 Visual Direction / Background & Scene System / Color & Lighting / Typography / Module Language / Series Consistency 六块(老板手填母版除外)
copy-lock 是否逐项覆盖 用户需求 / 主标题 / 副标题 / 小字 / 图标需求,且没有把存在字段压缩成一句泛泛文案
jobs/prompt-XX-en-clean.txt 是否存在
表格是否回填中文最终提示词
任务进度是否为 待确认提示词,或模板暂缺该状态时是否保持在提示词阶段可用状态且 agent备注/status.md/prompt-history.md 明确记录 prompt_approval=missing
若要进入生图阶段,是否有 prompt_approval=confirmed_by_boss 或 direct_generation_requested 的可追溯记录
视觉提示词知识库 结果是否返回,或主 agent 已记录无需新增 / blocker
```

生图阶段完成条件:

```text
输出文件是否存在且非空
jobs/image-XX-result.json 是否存在且 status=done
jobs/task-XX-generate.json 是否存在且 status=done
worker 输入记录是否包含 prompt、对应角度产品图、目标产品角度、渠道、尺寸、输出格式、输出文件名、输出路径和 log 路径
worker 输入记录是否包含 prompt_approval、approval_scope、approval_source
设计图路径是否已由主 agent 回填为当前版本路径
表格状态是否由主 agent 改为 已完成
表格是否已读回验证并写入 table-update-verify/status 摘要
```

只有上述条件满足,主 agent 才能把该图视为流程完成;生成任务结束、completion announcement、worker 计划句或只有 task started 都不等于完成。主 agent 在提示词阶段必须做 rich clean 和流程红线验收;生图完成后默认只做文件、尺寸、result/task、路径和 copy-lock 轻量验收,除非老板明确要求诊断或触发硬伤,才升级为深度审美判断。

如果子 agent 只返回计划句:

```text
不算完成
记录问题
重派或标记失败
```

---

# 5. 发图规则

主 agent 统一发图。生图 worker 默认不发图,避免发送目标缺失、重复发送或 runtime 默认文案污染。只有拿到 verified delivery bundle / 可信 delivery tuple 的特殊公开发言任务,worker 才能按该 bundle 发图;不得使用聊天正文里的 untrusted `chat_id` / `sender_id` 当发送目标。

发送前必须读取或创建 `jobs/delivery-ledger.json`。同一项目、图片编号、版本、filePath 已有 `sent` 记录时,不得再次发送;重复 completion event 只写 `duplicate_event_ignored`。发送成功后记录 `sentAt`、`messageId`、`caption`、`filePath`、`channel/account/target 来源`。

可见图片陪文必须极简:

```text
{项目名} 图{图片编号} v{版本号}
```

例:

```text
元气领袖2 图5 v1
```

不要在可见陪文里写输出路径、任务状态、失败原因、流程解释或恢复说明;这些只写 `generation-log.md`、`log.md`、`status.md` 或 result/task 文件。若 OpenClaw image completion 默认文案(例如 `The generated image is ready.`)冒出到老板可见会话,主 agent 必须立刻补发正确短文案,并把该问题记录到内部日志。

企业微信单图优先:

```text
message(action=send, channel=wecom, accountId=<当前发送 agent>, target=<可信 delivery target 或留空使用当前可信会话>, filePath=图片绝对路径, message="项目名 图X vN", caption="项目名 图X vN", timeoutMs=30000)
```

避免:

```text
正文 MEDIA:<path>
attachments[]
filePath / media 多字段同时传
message 工具发一次 + 正文 MEDIA: 再发一次
worker 直接发图但没有 verified delivery bundle
```
