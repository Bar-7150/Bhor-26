import Lenis from 'lenis';

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => value * value * (3 - 2 * value);

export function initializeMotion() {
  const issueElement = document.querySelector<HTMLElement>('.issue');
  const toggleElement = document.querySelector<HTMLButtonElement>('#motion-toggle');
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  const listenerOptions = { signal: listeners.signal };

  let paused = false;
  let frame = 0;
  let lenisRaf = 0;
  let lastProgress = '';

  const lenis = new Lenis({
    lerp: 0.085,
    smoothWheel: true,
    anchors: true,
  });

  function paint() {
    frame = 0;
    if (!issueElement) return;
    const still = paused || preference.matches;

    if (still) {
      if (lastProgress !== '1') {
        lastProgress = '1';
        issueElement.style.setProperty('--issue-progress', '1');
      }
      return;
    }

    const height = window.innerHeight || 1;
    const top = issueElement.getBoundingClientRect().top;

    // Section 5: once white screen enters (top <= 0.15vh), pan 200vw track horizontally to magazine showcase, then hold centered
    const maxStickyScroll = Math.max(height, issueElement.offsetHeight - height);
    const startTop = height * 0.15;
    const endTop = -(maxStickyScroll * 0.52);
    const progress = ease(clamp((startTop - top) / Math.max(1, startTop - endTop))).toFixed(3);

    if (progress !== lastProgress) {
      lastProgress = progress;
      issueElement.style.setProperty('--issue-progress', progress);
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function isBlocked() {
    return paused || preference.matches || document.body.style.overflow === 'hidden';
  }

  function tickLenis(time: number) {
    if (isBlocked() || document.hidden) {
      lenisRaf = 0;
      return;
    }
    lenis.raf(time);
    lenisRaf = requestAnimationFrame(tickLenis);
  }

  function syncLenisState() {
    if (isBlocked()) {
      lenis.stop();
      if (lenisRaf) {
        cancelAnimationFrame(lenisRaf);
        lenisRaf = 0;
      }
    } else {
      lenis.start();
      if (!lenisRaf && !document.hidden) {
        lenisRaf = requestAnimationFrame(tickLenis);
      }
    }
  }

  function syncPreference() {
    if (toggleElement) {
      toggleElement.hidden = preference.matches;
    }
    document.documentElement.dataset.motionPaused =
      paused || preference.matches ? 'true' : 'false';
    syncLenisState();
    schedule();
  }

  if (toggleElement) {
    toggleElement.addEventListener(
      'click',
      () => {
        paused = !paused;
        toggleElement.textContent = paused ? 'Resume motion' : 'Pause motion';
        syncPreference();
      },
      listenerOptions
    );
  }

  lenis.on('scroll', schedule);
  window.addEventListener('scroll', schedule, { ...listenerOptions, passive: true });
  window.addEventListener('resize', () => {
    lenis.resize();
    schedule();
  }, listenerOptions);
  preference.addEventListener('change', syncPreference, listenerOptions);

  const bodyObserver = new MutationObserver(syncLenisState);
  bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['style'] });
  document.addEventListener('visibilitychange', syncLenisState, listenerOptions);

  syncPreference();

  return () => {
    listeners.abort();
    bodyObserver.disconnect();
    cancelAnimationFrame(frame);
    cancelAnimationFrame(lenisRaf);
    lenis.destroy();
    delete document.documentElement.dataset.motionPaused;
  };
}
