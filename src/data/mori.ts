export const albums = [
  { id:'asen', title:'在雨后醒来', artist:'Asen', image:'/mori/asen.webp', url:'https://music.apple.com/us/album/在雨后醒来/1845141403' },
  { id:'bully', title:'BULLY', artist:'Kanye West', image:'/mori/bully.webp', url:'https://music.apple.com/us/album/bully/1888707282' },
  { id:'lsc', title:'LSC', artist:'ラブリーサマーちゃん', image:'/mori/lsc.jpg', url:'https://www.jvcmusic.co.jp/-/Discography/A024903/VICL-64617.html' },
];

export const recordTracks = [
  { id:'blue', title:'Blue', artist:'MILLENNIUM PARADE, Saya Gray, Daniel Caesar & Daiki Tsuneta', image:'/mori/music/blue.jpg', url:'https://music.apple.com/us/album/blue/6787976235?i=6787976426', previewUrl:'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/57/d1/f8/57d1f8eb-0a97-9587-762a-136e8cdd59d9/mzaf_14408455350709799458.plus.aac.p.m4a' },
  { id:'heibai', title:'黑白', artist:'方大同', image:'/mori/music/heibai.jpg', url:'https://music.apple.com/us/album/黑白/313404785?i=313404810', previewUrl:'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/24/9d/de/249ddeee-a1e4-f0d4-a296-ea4d14dd35e5/mzaf_13272640186377743085.plus.aac.p.m4a' },
  { id:'closed-on-sunday', title:'Closed on Sunday', artist:'Kanye West', image:'/mori/music/ok.jpg', url:'https://music.apple.com/us/album/closed-on-sunday/1484936940?i=1484937109', previewUrl:'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/34/70/f9/3470f9a1-1809-7393-2459-3c4b88acf6eb/mzaf_16064827410620762108.plus.aac.p.m4a' },
];

export const games = [
  { id:'cs2', title:'Counter-Strike 2', genre:'第一人称射击', image:'/mori/cs2.jpg', url:'https://store.steampowered.com/app/730/' },
  { id:'persona5', title:'Persona 5 Royal', genre:'角色扮演', image:'/mori/persona5.jpg', url:'https://store.steampowered.com/app/1687950/' },
  { id:'cyberpunk', title:'Cyberpunk 2077', genre:'开放世界角色扮演', image:'/mori/cyberpunk.jpg', url:'https://store.steampowered.com/app/1091500/' },
];

export interface FavoriteFilm {
  id: 'reze' | 'yiyi' | 'godfather' | 'laconfidential';
  reel: string;
  year: string;
  title: string;
  subtitle: string;
  meta: string;
  motifs: string[];
  note: string;
  beamHex: string;
}

export const favoriteFilms: FavoriteFilm[] = [
  {
    id: 'reze',
    reel: 'REEL 01 // 35MM',
    year: '2025',
    title: '电锯人：蕾洁篇',
    subtitle: 'Chainsaw Man – The Movie: Reze Arc',
    meta: '2025 · 吉原达矢 / 藤本树 · 动画电影',
    motifs: ['暴雨电话亭', '夏夜泳池', '夜空花火'],
    note: '大雨里的电话亭偶遇、夜色泳池与骤然炸开的绚烂烟花——温柔日常与残酷命运在同一卷胶片里正面相撞。',
    beamHex: '#ee523d',
  },
  {
    id: 'yiyi',
    reel: 'REEL 02 // 35MM',
    year: '2000',
    title: '一一',
    subtitle: 'Yi Yi: A One and a Two',
    meta: '2000 · 杨德昌 · 剧情',
    motifs: ['台北玻璃幕墙', '洋洋的取景框', '生活的背面'],
    note: '城市落地窗上流动的夜色倒影，与小男孩举起相机拍下的“后脑勺”——电影替我们看见自己看不到的那一半生活。',
    beamHex: '#e3a24a',
  },
  {
    id: 'godfather',
    reel: 'REEL 03 // 35MM',
    year: '1972',
    title: '教父',
    subtitle: 'The Godfather',
    meta: '1972 · Francis Ford Coppola · 犯罪 / 剧情',
    motifs: ['百叶窗明暗', '书房低语', '红玫瑰与提线'],
    note: '百叶窗切开的琥珀色暗影、古典克制的镜头调度与家族权力的沉默交接——每一帧光比都像油画般精准。',
    beamHex: '#d88c3a',
  },
  {
    id: 'laconfidential',
    reel: 'REEL 04 // 35MM',
    year: '1997',
    title: '洛城机密',
    subtitle: 'L.A. Confidential',
    meta: '1997 · Curtis Hanson · 悬疑 / 新黑色电影',
    motifs: ['棕榈夜影', '洛城探照灯', '机密卷宗'],
    note: '五十年代阳光洛城背后的霓虹与暗巷，三名行事迥异的警探在探照灯与机密档案的交错中逼近真相。',
    beamHex: '#ebb34b',
  },
];

export const photos = [
  { src:'/hobbies/sport1.jpg', title:'夜场篮球', alt:'夜晚球场上，篮球队员们站在一起' },
  { src:'/hobbies/hike4.jpg', title:'云雾山林', alt:'云雾笼罩着山林，树木映在湖水中' },
  { src:'/hobbies/hike3.jpg', title:'金色海岸', alt:'金色海岸岩壁与蓝色大海' },
  { src:'/hobbies/hike1.jpg', title:'山脊远眺', alt:'背着双肩包站在山间枝桠旁举起相机远眺山峰' },
  { src:'/hobbies/hike2.jpg', title:'攀岩途中', alt:'晴空下与同伴攀行在暖黄色巨石山脊上' },
  { src:'/hobbies/sport3.jpg', title:'球场捧杯', alt:'中国农业大学夜晚灯光球场手捧奖杯与队友合影' },
];
