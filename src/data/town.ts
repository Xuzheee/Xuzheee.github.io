export type BuildingKey = 'home' | 'about' | 'works' | 'interests' | 'blog';

export const LINKS = {
  home: { label: 'HOME', cn: '主页', seal: '听枫院', note: '回到开场', url: '/' },
  about: { label: 'ABOUT', cn: '关于我', seal: '观星阁', note: '教育与经历', url: '/about/' },
  works: { label: 'WORKS', cn: '作品', seal: '天工坊', note: '项目与实践', url: '/projects/' },
  interests: { label: 'INTERESTS', cn: '兴趣', seal: '音像馆', note: '游戏 · 电影 · 音乐', url: '/interests/' },
  blog: { label: 'BLOG', cn: '博客', seal: '藏经阁', note: '文章与记录', url: '/blog/' },
} satisfies Record<BuildingKey, { label: string; cn: string; seal: string; note: string; url: string }>;

export const ORDER: BuildingKey[] = ['home', 'about', 'works', 'interests', 'blog'];
