import type { APIRoute } from 'astro';
import objectStyles from '../../styles/mori-object-document.css?raw';
import bookshelfSource from '../../assets/bookshelf.html?raw';

export const GET: APIRoute = () => {
  const integration = `<style>${objectStyles}
html,body{height:auto;min-height:0}
html{background:transparent;color-scheme:light}
html[data-theme="dark"]{color-scheme:dark}
header,.made-with,.actions .cap,.stats{display:none}
#btns{position:relative;inset:auto;flex-direction:row;flex-wrap:wrap;gap:6px 8px;max-width:none;margin:0 0 10px}
#btns .stepwrap{display:contents}
#btns .chips{position:static;order:1;flex:0 0 100%;width:100%;max-width:100%;min-width:0}
#btns .chip{max-width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere;text-align:left}
#btns .chip:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style>\x3cscript>
const syncShelfTheme = t => { if(t === 'dark' || t === 'light') document.documentElement.dataset.theme = t; };
try { syncShelfTheme(localStorage.getItem('mori-theme')); } catch {}
addEventListener('message', e => { if(e.data?.type === 'mori-theme') syncShelfTheme(e.data.theme); });
parent.postMessage({type:'mori-request-theme'}, '*');
const shelfControls = document.getElementById('btns');
shelfControls?.setAttribute('role', 'group');
shelfControls?.setAttribute('aria-label', '书架操作');
shelfControls?.addEventListener('click', event => {
  const trigger = event.target.closest('.chip')?.closest('.stepwrap')?.querySelector('.act');
  if (trigger) queueMicrotask(() => trigger.focus());
}, true);
shelfControls?.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const trigger = shelfControls.querySelector('.stepwrap.open > .act');
  if (trigger) { trigger.click(); trigger.focus(); }
});
const reportBookshelfHeight = () => parent.postMessage({type:'mori-bookshelf-height',height:Math.ceil(document.body.getBoundingClientRect().height)}, '*');
new ResizeObserver(reportBookshelfHeight).observe(document.body);
addEventListener('load', reportBookshelfHeight);
addEventListener('message', event => { if(event.source === parent && event.data?.type === 'mori-bookshelf-measure') reportBookshelfHeight(); });
<\/script>`;
  const bookshelfDocument = bookshelfSource.replace('</body>', `${integration}</body>`);

  return new Response(bookshelfDocument, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
};
