// Existing portfolio tools, plus Codex and Blender explicitly requested by Mori.
// Leave an open centre for the orbital sculpture and space for each silhouette.
export interface HomeSkill {
  id: string;
  name: string;
  category: string;
  proof: string;
  href: string;
  cta: string;
  x: number;
  y: number;
  z: number;
  size: number;
  rx: number;
  ry: number;
  turn: number;
}

export const homeSkills: HomeSkill[] = [
  { id:'python', name:'Python', category:'数据分析 · 建模与评测', proof:'用于 90,189 条游戏行为流失建模、30万+ 多模态数据处理与 12345 政务文本挖掘。', href:'/projects/urai-lab/', cta:'看 URAI 评测案例', x:2.05, y:3.1, z:.55, size:1.5, rx:-.18, ry:-.35, turn:.12 },
  { id:'pandas', name:'Pandas', category:'特征工程 · 指标清洗', proof:'用于核对模型评测结果，抽取错误样本并逐条复盘。', href:'/projects/#research', cta:'看数据分析项目', x:-1.75, y:3.1, z:-.3, size:1.05, rx:.12, ry:.25, turn:-.18 },
  { id:'sql', name:'SQL', category:'业务口径 · 共同状态', proof:'用于 Inky Paper 本地任务与执行记录的持久化。', href:'/projects/inky-paper/', cta:'看 Inky Paper', x:-3.3, y:1.85, z:.15, size:1.25, rx:.35, ry:-.2, turn:-.15 },
  { id:'scikitlearn', name:'Scikit-learn', category:'机器学习 · 聚类与分类', proof:'构建流失风险分层（测试集 AUC 0.894）、TF-IDF + K-means 诉求聚类与回归验证。', href:'/projects/#research', cta:'看分析与建模', x:3.55, y:.05, z:-.25, size:1.3, rx:.12, ry:-.18, turn:.16 },
  { id:'react', name:'React', category:'交互界面 · 桌面与 Web', proof:'独立构建 Inky Paper 纸面清单与独立工作台双视图界面，承接低负担计划与复盘。', href:'/projects/inky-paper/', cta:'看 Inky Paper 案例', x:3.2, y:-1.65, z:.4, size:1.35, rx:.2, ry:.35, turn:-.2 },
  { id:'typescript', name:'TypeScript', category:'类型契约 · 状态同步', proof:'串联前后端结构化 Schema、桌面端状态流转与个人网站交互模块开发。', href:'/projects/inky-paper/', cta:'看桌面应用实践', x:.05, y:3.6, z:.15, size:1.15, rx:.12, ry:-.2, turn:.18 },
  { id:'streamlit', name:'Streamlit', category:'快速原型 · 社会模拟', proof:'搭建「多智能体陪审团」交互实验原型，可视化观察群体讨论中的立场演化。', href:'/projects/#seven-angry-man', cta:'看多智能体原型', x:-1.85, y:-3.05, z:.5, size:1.25, rx:-.15, ry:.2, turn:-.18 },
  { id:'github', name:'GitHub', category:'版本检查点 · 交付验证', proof:'管理开源代码、桌面应用版本发布（v0.6.4）与可复现交付验证记录。', href:'https://github.com/Xuzheee', cta:'访问 GitHub 主页', x:-3.65, y:-.15, z:.3, size:1.25, rx:.12, ry:.3, turn:.18 },
  { id:'nextjs', name:'Next.js', category:'研究工作台 · 前端工程', proof:'用于构建结构化产品研究工作台界面，承接并行证据卡片展示与报告导出。', href:'/projects/#tools', cta:'看工具与实验', x:-3.1, y:-1.85, z:0, size:1.15, rx:-.1, ry:-.22, turn:-.15 },
  { id:'fastapi', name:'FastAPI', category:'异步接口 · Agent 编排', proof:'连接多源检索、LangGraph 工作流编排与结构化质量检查后端服务。', href:'/projects/#tools', cta:'看研究工具实践', x:1.95, y:-3.2, z:.25, size:1.2, rx:.15, ry:.25, turn:-.18 },
  { id:'codex', name:'Codex', category:'AI 结对编程 · 快速造物', proof:'结合明确的需求约束、上下文管理与自动化验证脚本，把产品构想高效落地为可用工具。', href:'/blog/vibe-coding/', cta:'读氛围编程随笔', x:.1, y:-3.6, z:.1, size:1.2, rx:-.15, ry:-.25, turn:.12 },
  { id:'blender', name:'Blender', category:'三维造型 · 视觉实验', proof:'探索低多边形空间、材质光影与三维交互物件，为网页与个人作品注入立体质感。', href:'/interests/', cta:'逛逛兴趣空间', x:3.2, y:1.85, z:-.3, size:1.25, rx:.12, ry:.2, turn:.15 },
];
