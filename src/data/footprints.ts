export interface FootprintStop {
  id: 'xiamen' | 'beijing' | 'shenzhen' | 'guangzhou';
  tag: string;
  city: string;
  coords: string;
  period: string;
  distanceNote: string;
  title: string;
  summary: string;
  photo: string;
  photoAlt: string;
  /** 3D position [x, y, z] on the isometric relief table (North = -X/-Y, East = +X/-Y, South = +X/+Y, West = -X/+Y) */
  pos: [number, number, number];
  href?: string;
  linkLabel?: string;
}

export const footprintStops: FootprintStop[] = [
  {
    id: 'xiamen',
    tag: 'ORIGIN',
    city: '厦门',
    coords: '24.48°N · 118.08°E',
    period: '海岛故乡 · 2024 夏返乡实践',
    distanceNote: '起点 · 东海之滨',
    title: '海风、环岛海岸与成长起点',
    summary: '从小在厦门看海长大。2024 年夏天回到熟悉的城市，在厦门市信息中心梳理 10,000+ 条 12345 市民诉求文本，第一次用数据尺度重新认识养育自己的海岛。',
    photo: '/mori/xiamen-coast.webp',
    photoAlt: '黄昏暖光下的厦门海岸、红顶建筑与海峡灯塔',
    pos: [64, -10, 24.5],
    href: '/projects/#xiamen-12345',
    linkLabel: '查看厦门 12345 研究',
  },
  {
    id: 'beijing',
    tag: '2021',
    city: '北京',
    coords: '39.90°N · 116.40°E',
    period: '2021.09 – 2025.07',
    distanceNote: '北上 · 1,720 km',
    title: '中国农业大学 · 社会学与乡野调研',
    summary: '18 岁离岛北上求学。课堂之外走进北方村庄完成 800+ 份治理问卷、50+ 户农家访谈与节水灌溉调研；夜晚最常待在亮灯的球场，与队友一起捧起过联赛奖杯。',
    photo: '/hobbies/sport3.jpg',
    photoAlt: '中国农业大学夜晚灯光球场手捧奖杯与队友合影',
    pos: [-46, -48, 26.5],
  },
  {
    id: 'shenzhen',
    tag: '2025',
    city: '深圳',
    coords: '22.69°N · 114.21°E',
    period: '2025.09 – 2027.07',
    distanceNote: '南归山海 · 1,950 km',
    title: '香港中文大学（深圳） · URAI Lab',
    summary: '重新回到南方的海风里攻读计算社会科学（统计学）硕士。平日处理 30 万+ 多模态灾害样本与空间采集工具「集钉」，周末沿着山海海岸岩壁攀爬徒步。',
    photo: '/hobbies/hike3.jpg',
    photoAlt: '金色海岸岩壁与蓝色大海',
    pos: [22, 38, 33.5],
    href: '/projects/urai-lab/',
    linkLabel: '查看 URAI 案例',
  },
  {
    id: 'guangzhou',
    tag: '2026',
    city: '广州',
    coords: '23.13°N · 113.26°E',
    period: '2026.06 – 2026.08',
    distanceNote: '珠江实践 · 110 km',
    title: '网易互娱 · AI 策略运营',
    summary: '在广州的网易互娱实习，下班后依旧少不了一场夜球。',
    photo: '/hobbies/sport1.jpg',
    photoAlt: '夜晚球场上篮球队员合影',
    pos: [-36, 34, 23.5],
    href: '/projects/netease-ai-workflow/',
    linkLabel: '凭密码查看网易案例',
  },
];
