import type { APIRoute } from 'astro';
import objectStyles from '../../styles/mori-object-document.css?raw';
import recordPlayerSource from '../../assets/record-player.html?raw';
import { recordTracks } from '../../data/mori';

export const GET: APIRoute = () => {
  let playerDocument = recordPlayerSource.replaceAll('\r\n', '\n');
  for (const track of recordTracks) {
    playerDocument = playerDocument.replaceAll(`music/${track.id}.mp3`, track.previewUrl);
  }
  playerDocument = playerDocument.replace(
    'TRACKS.forEach((t, i) => { const el = trackEl(i); if (el) el.load(); });',
    '// Audio streams load lazily on user selection.'
  );
  const integration = `<style>${objectStyles}
html,body{height:auto;min-height:0}
header,.made-with{display:none}
/* Keep the deck still when opening a selector, even when the choices wrap. */
#btns{z-index:4}
#btns .chips{position:absolute;inset:calc(100% + 8px) 0 auto}
#fig:focus:not(:focus-visible){outline:none}
#fig:focus-visible{outline:2px dashed var(--signal);outline-offset:6px}
@media(min-width:620px){
  #btns{position:absolute;inset:0 0 auto}
  #btns .chips{top:calc(100% + 16px)}
  #stats{position:absolute;top:0}
}
@media(max-width:619px){
  #toast{top:auto!important;bottom:0}
}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style>\x3cscript>
const syncObjTheme = t => { if(t === 'dark' || t === 'light') document.documentElement.dataset.theme = t; };
try { syncObjTheme(localStorage.getItem('mori-theme')); } catch {}
addEventListener('message', e => { if(e.data?.type === 'mori-theme') syncObjTheme(e.data.theme); });
parent.postMessage({type:'mori-request-theme'}, '*');
const reportHeight = () => parent.postMessage({type:'mori-record-player-height',height:Math.ceil(document.body.getBoundingClientRect().height)}, '*');
new ResizeObserver(reportHeight).observe(document.body);
addEventListener('load', reportHeight);
addEventListener('pagehide', () => { if(typeof stopAudio === 'function') stopAudio(); });
<\/script>`;
  playerDocument = playerDocument.replace('</body>', `${integration}</body>`);

  return new Response(playerDocument, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
};
