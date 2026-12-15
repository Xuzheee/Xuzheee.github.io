import { recordTracks } from '../data/mori';

function initHomeInteractions() {
  // 1. Dual-Surface Toggle on Inky Paper (Model <-> UI)
  const switchWrap = document.querySelector<HTMLElement>('[data-surface-switch]');
  const dualArtwork = document.querySelector<HTMLElement>('[data-dual-artwork]');
  if (switchWrap && dualArtwork && switchWrap.dataset.bound !== 'true') {
    switchWrap.dataset.bound = 'true';
    const btns = [...switchWrap.querySelectorAll<HTMLButtonElement>('[data-surface-set]')];
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.surfaceSet || 'model';
        dualArtwork.dataset.dualArtwork = mode;
        btns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
      });
    });
  }

  // 2. Homepage 15-Second Vinyl Audio Preview Bar
  const audioBar = document.querySelector<HTMLElement>('[data-home-audio]');
  if (audioBar && audioBar.dataset.bound !== 'true') {
    audioBar.dataset.bound = 'true';
    const toggleBtn = audioBar.querySelector<HTMLButtonElement>('[data-audio-toggle]')!;
    const progressFill = audioBar.querySelector<HTMLElement>('[data-audio-progress]')!;
    const status = audioBar.querySelector<HTMLElement>('[data-audio-status]')!;
    const trackBtns = [...audioBar.querySelectorAll<HTMLButtonElement>('[data-audio-track]')];

    const audio = new Audio();
    audio.preload = 'none';
    audio.volume = 0.72;

    let currentIdx = 0;
    let playing = false;
    let raf = 0;
    let playRequest = 0;

    const syncUI = () => {
      const track = recordTracks[currentIdx];
      audioBar.classList.toggle('is-playing', playing);
      toggleBtn.setAttribute('aria-pressed', String(playing));
      toggleBtn.setAttribute('aria-label', playing ? `暂停 ${track.title}` : `播放 ${track.title}`);
      trackBtns.forEach((btn, idx) => {
        const active = idx === currentIdx;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    };

    const tickProgress = () => {
      raf = 0;
      if (!audio.paused && audio.duration > 0) {
        const pct = Math.min(100, (audio.currentTime / audio.duration) * 100);
        progressFill.style.width = `${pct.toFixed(1)}%`;
        raf = requestAnimationFrame(tickProgress);
      }
    };

    const reportError = () => {
      playing = false;
      cancelAnimationFrame(raf);
      raf = 0;
      progressFill.style.width = '0%';
      status.textContent = `「${recordTracks[currentIdx].title}」试听加载失败，请重试。`;
      syncUI();
    };

    const playTrack = async (idx: number) => {
      const targetTrack = recordTracks[idx];
      if (!targetTrack) return;
      const request = ++playRequest;
      status.textContent = '';
      if (currentIdx !== idx || !audio.src || audio.error) {
        currentIdx = idx;
        playing = false;
        audio.src = targetTrack.previewUrl;
        progressFill.style.width = '0%';
      }
      syncUI();
      try {
        await audio.play();
        if (request !== playRequest) return;
        playing = true;
        syncUI();
        if (!raf) raf = requestAnimationFrame(tickProgress);
      } catch {
        if (request === playRequest) reportError();
      }
    };

    const pauseTrack = () => {
      playRequest += 1;
      audio.pause();
      playing = false;
      cancelAnimationFrame(raf);
      raf = 0;
      syncUI();
    };

    toggleBtn.addEventListener('click', () => {
      if (playing) pauseTrack();
      else void playTrack(currentIdx);
    });

    trackBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.audioTrack || 0);
        if (idx === currentIdx && playing) pauseTrack();
        else void playTrack(idx);
      });
    });

    audio.addEventListener('ended', () => {
      playing = false;
      progressFill.style.width = '0%';
      syncUI();
    });
    audio.addEventListener('error', () => {
      if (audio.error) reportError();
    });

    window.addEventListener('pagehide', pauseTrack);
    syncUI();
  }
}

initHomeInteractions();
document.addEventListener('DOMContentLoaded', initHomeInteractions);
