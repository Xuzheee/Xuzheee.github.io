export const writingTitle = '思考与随笔';
export const writingDescription = '关于 AI 协作开发、研究工具、复杂系统与造物过程的随笔记录。';

export function formatPostDate(date: Date) {
  return date.toISOString().slice(0, 10).replaceAll('-', '.');
}
