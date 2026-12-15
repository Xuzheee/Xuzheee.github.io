export const chapters = [
  '问题与背景', '用户和约束', '我的职责', '方案与关键取舍', '实施与验证', '结果及局限', '下一步',
].map((label, index) => ({
  id: `sec-${index + 1}`,
  num: String(index + 1).padStart(2, '0'),
  label,
}));
