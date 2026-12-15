import { navigate } from './navigation';

function bindGate(form: HTMLFormElement) {
  const study = form.closest<HTMLElement>('[data-case-study]')!;
  const heading = study.querySelector<HTMLElement>('[data-case-heading]')!;
  const brief = study.querySelector<HTMLElement>('.m-case-brief')!;
  const gate = form.closest<HTMLElement>('.m-case-gate')!;
  const body = study.querySelector<HTMLElement>('.m-case-body')!;
  const prose = study.querySelector<HTMLElement>('[data-case-prose]')!;
  const lockButton = study.querySelector<HTMLButtonElement>('[data-case-lock]')!;
  const input = form.querySelector('input')!;
  const submit = form.querySelector('button')!;
  const status = form.querySelector<HTMLElement>('[role="status"]')!;
  const publicTitle = heading.innerHTML;
  let request: AbortController | undefined;
  submit.disabled = false;
  const refresh = () => document.dispatchEvent(new Event('mori:case-change'));

  // Discard the unlocked DOM before the browser puts this document into its back/forward cache.
  function lock() {
    request?.abort();
    request = undefined;
    input.value = '';
    input.removeAttribute('aria-invalid');
    submit.disabled = false;
    status.textContent = '';
    if (body.hidden) return;
    body.hidden = lockButton.hidden = true;
    prose.replaceChildren();
    heading.innerHTML = publicTitle;
    brief.replaceChildren(gate);
    refresh();
  }
  window.addEventListener('pagehide', lock);
  lockButton.addEventListener('click', () => {
    lock();
    history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo(0, 0);
    input.focus({ preventScroll: true });
  });
  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    status.textContent = '';
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (request) return;
    const controller = new AbortController();
    request = controller;
    const timer = window.setTimeout(() => controller.abort(), 12000);
    submit.disabled = true;
    status.textContent = '正在验证…';
    const payload = JSON.stringify({ password: input.value });
    input.value = '';
    try {
      const response = await fetch(form.action, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        cache: 'no-store', credentials: 'omit', redirect: 'error',
        signal: controller.signal, body: payload,
      });
      if (controller !== request) return;
      if (response.status === 401 || response.status === 400) {
        input.setAttribute('aria-invalid', 'true');
        status.textContent = '密码不正确，请重试。';
        input.focus();
        return;
      }
      if (response.status === 429) {
        const wait = Math.ceil(Number(response.headers.get('Retry-After')) / 60);
        status.textContent = wait > 0 ? `尝试次数过多，请在 ${wait} 分钟后重试。` : '尝试次数过多，请稍后再试。';
        return;
      }
      if (!response.ok) throw new Error();
      const content = await response.json();
      if (controller !== request) return;
      // The same-origin handler serves only trusted, pre-rendered fragments.
      if (![content.heading, content.brief, content.prose].every(s => typeof s === 'string' && s.length)) throw new Error();
      heading.innerHTML = content.heading;
      brief.innerHTML = content.brief;
      prose.innerHTML = content.prose;
      body.hidden = lockButton.hidden = false;
      refresh();
      if (/^#sec-[1-7]$/.test(location.hash)) navigate(location.href);
      else {
        window.scrollTo(0, 0);
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    } catch {
      if (controller === request) status.textContent = '暂时无法验证密码，请稍后再试。';
    } finally {
      window.clearTimeout(timer);
      if (controller === request) {
        request = undefined;
        submit.disabled = false;
      }
    }
  });
}

const gate = document.querySelector<HTMLFormElement>('[data-case-access]');
if (gate) bindGate(gate);
