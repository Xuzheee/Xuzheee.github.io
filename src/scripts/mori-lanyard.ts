// Editable badge text and official icons; harmonized with Anton, Switzer, and Mori Sans.
const host = document.querySelector<HTMLElement>('[data-lanyard]');
if (host) {
  const stage = host.querySelector<HTMLElement>('[data-lanyard-stage]')!;
  const status = host.querySelector<HTMLElement>('[role="status"]')!;
  let disposed = false;
  let scene: { dispose: () => void; flip: () => void; reset: () => void } | undefined;
  const image = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image(); img.decoding = 'async';
    img.onload = () => img.decode().then(() => resolve(img), reject); img.onerror = reject; img.src = src;
  });
  const makeCanvas = (width = 1024, height = 1440) => {
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    return { canvas, ctx: canvas.getContext('2d')! };
  };
  const cleanup = () => { disposed = true; scene?.dispose(); };
  window.addEventListener('pagehide', event => { if (!event.persisted) cleanup(); }, { once: true });
  document.addEventListener('astro:before-swap', cleanup, { once: true });
  void (async () => {
    const [{ createLanyard }, portrait, headshot, mailIcon, githubIcon, strategyIcon] = await Promise.all([
      import('./vendor/lanyard.js'), image('/mori/ember-v2-front.webp'), image('/mori/portrait-selected.webp'),
      image('/mori/icons/mail.svg'), image('/mori/icons/github.svg'), image('/mori/icons/strategy.svg'),
      document.fonts.load('800 64px "Mori Sans"'),
      document.fonts.load('188px Anton'),
      document.fonts.load('600 50px Switzer'),
    ]);
    if (disposed) return;
    const ink = '#292825', paper = '#f6f4ee', red = '#d64d36', card = '#eee7da';
    const { canvas: front, ctx: f } = makeCanvas();
    f.fillStyle = card; f.fillRect(0, 0, 1024, 1440);
    // Fine paper fibres are drawn beneath the printed content, never over the portrait.
    let seed = 31;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const { canvas: fibres, ctx: grain } = makeCanvas(128, 128);
    for (let i = 0; i < 1280; i++) {
      grain.fillStyle = i % 2 ? 'rgba(90,72,44,.065)' : 'rgba(255,255,255,.22)';
      grain.fillRect(random() * 128, random() * 128, .6 + random() * 1.5, .5 + random() * 3);
    }
    f.fillStyle = f.createPattern(fibres, 'repeat')!; f.fillRect(0, 0, 1024, 1440);
    f.fillStyle = red; f.font = '192px Anton, sans-serif'; f.fillText('MORI', 110, 248);
    f.save(); f.beginPath(); f.roundRect(110, 294, 804, 900, 24); f.clip();
    const cropHeight = portrait.naturalWidth * 780 / 804;
    f.drawImage(portrait, 0, (portrait.naturalHeight - cropHeight) / 2, portrait.naturalWidth, cropHeight, 110, 294, 804, 780);
    f.fillStyle = '#254747'; f.fillRect(110, 1074, 804, 120);
    f.drawImage(strategyIcon, 150, 1106, 56, 56);
    f.font = '600 64px Switzer, sans-serif'; f.fillStyle = '#fff5df';
    f.fillText('AI Strategy', 234, 1154);
    f.restore();
    f.beginPath(); f.roundRect(112.5, 296.5, 799, 895, 21.5);
    f.strokeStyle = '#a49886'; f.lineWidth = 5; f.stroke();
    f.drawImage(mailIcon, 110, 1230, 62, 62);
    f.drawImage(githubIcon, 110, 1320, 62, 62);
    f.fillStyle = ink; f.font = '600 50px Switzer, sans-serif'; f.fillText(host.dataset.email || '', 198, 1276, 716);
    f.fillText('GitHub / Xuzheee', 198, 1366);
    const { canvas: back, ctx: b } = makeCanvas();
    b.fillStyle = ink; b.fillRect(0, 0, 1024, 1440);
    const photoWidth = 740;
    const photoHeight = photoWidth * headshot.naturalHeight / headshot.naturalWidth;
    b.drawImage(headshot, (back.width - photoWidth) / 2, 135 + (1115 - photoHeight) / 2, photoWidth, photoHeight);
    b.fillStyle = paper; b.font = '500 44px "Mori Sans", sans-serif'; b.fillText('对人和系统保持好奇', 70, 1340);
    b.font = '600 38px Switzer, sans-serif'; b.fillText('Mori', 846, 1340);
    const { canvas: strap, ctx: s } = makeCanvas(720, 192);
    s.fillStyle = red; s.fillRect(0, 0, 720, 192); s.fillStyle = paper;
    s.font = '90px Anton, sans-serif'; s.fillText('MORI', 45, 130); s.fillText('MORI', 400, 130);
    s.fillStyle = 'rgba(255,255,255,.12)';
    for (let x = 0; x < 720; x += 4) s.fillRect(x, 0, 1, 192);
    s.fillStyle = 'rgba(61,27,16,.16)';
    for (let y = 0; y < 192; y += 4) s.fillRect(0, y, 720, 1);
    s.strokeStyle = 'rgba(255,234,211,.45)'; s.lineWidth = 2; s.setLineDash([5, 5]);
    s.beginPath(); s.moveTo(0, 10); s.lineTo(720, 10); s.moveTo(0, 182); s.lineTo(720, 182); s.stroke();
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    if (disposed) return;
    scene = createLanyard(stage, { frontImage: front, backImage: back, strapImage: strap, cardColor: card,
      strapColor: red, finish: 'matte', metal: 'silver', size: .75, strapLength: .43,
      strapWidth: .65, damping: .65, elasticity: .3, breeze: 0, intro: true });
    if (!scene) { stage.dataset.fallback = 'true'; return; }
    stage.tabIndex = 0;
    stage.setAttribute('role', 'button');
    stage.setAttribute('aria-pressed', 'false');
    stage.addEventListener('lanyardflip', () => {
      const back = stage.dataset.side === 'back';
      stage.setAttribute('aria-pressed', String(back));
      status.textContent = back ? '名牌背面，Mori 的真人证件照' : '名牌正面，Mori，AI Strategy';
    });
    stage.addEventListener('click', event => {
      if (event.detail === 0) scene?.flip();
    });
    stage.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!event.repeat) scene?.flip();
      }
    });
  })().catch(error => {
    if (disposed) return;
    stage.dataset.fallback = 'true';
    console.warn('Lanyard: using static badge', error);
  });
}
