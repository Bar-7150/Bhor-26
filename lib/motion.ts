const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => value * value * (3 - 2 * value);

export function initializeMotion() {
  const sequenceElement = document.querySelector<HTMLElement>('.story-sequence');
  const heroElement = document.querySelector<HTMLElement>('#hero');
  const loaderElement = document.querySelector<HTMLElement>('#intro-loader');
  const skip = loaderElement?.querySelector<HTMLButtonElement>('[data-intro-skip]') ?? null;
  const toggleElement = document.querySelector<HTMLButtonElement>('#motion-toggle');
  if (!sequenceElement || !heroElement || !toggleElement) return;

  const [sequence, hero, toggle] = [sequenceElement, heroElement, toggleElement] as const;
  const stages = [...hero.querySelectorAll<HTMLImageElement>('[data-bloom-stage]')];
  const firstStage = stages[0];
  if (!firstStage) return;

  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  const listenerOptions = { signal: listeners.signal };

  let visited = false;
  try {
    visited = sessionStorage.getItem('bhor-intro-seen') === '1';
  } catch {
    /* Private browsing can disable storage. */
  }

  let showTimer: number | undefined;
  let endTimer: number | undefined;
  let frame = 0;
  let paused = false;
  let loaderDone = !loaderElement || !skip || visited;

  function finishIntro(focus = false) {
    if (!loaderElement) {
      loaderDone = true;
      return;
    }
    const restoreFocus = focus || loaderElement.contains(document.activeElement);
    clearTimeout(showTimer);
    clearTimeout(endTimer);
    loaderDone = true;
    loaderElement.hidden = true;
    try {
      sessionStorage.setItem('bhor-intro-seen', '1');
    } catch {
      /* Storage is optional. */
    }
    if (restoreFocus) document.querySelector('main')?.focus({ preventScroll: true });
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function syncPreference() {
    toggle.hidden = preference.matches;
    if (preference.matches) finishIntro();
    schedule();
  }

  function paint() {
    frame = 0;
    const height = window.innerHeight;
    const still = paused || preference.matches;
    sequence.dataset.paused = still ? 'true' : 'false';
    const maxScroll = Math.max(1, sequence.offsetHeight - height);
    const raw = clamp(-sequence.getBoundingClientRect().top / maxScroll);
    const bloomProgress = still ? 1 : clamp(raw / 0.48);
    const slideProgress = still ? 0 : ease(clamp((raw - 0.54) / 0.42));

    sequence.style.setProperty('--story-progress', bloomProgress.toFixed(3));
    sequence.style.setProperty('--slide-progress', slideProgress.toFixed(3));
    sequence.style.setProperty('--issue-progress', slideProgress.toFixed(3));

    const progress = bloomProgress * 2;
    for (const [i, stage] of stages.entries()) {
      stage.style.opacity = i === 0 ? '1' : String(ease(clamp(progress - i + 1)));
    }
  }

  if (loaderElement && skip) {
    skip.addEventListener('click', () => finishIntro(true), listenerOptions);
    document.addEventListener(
      'focusin',
      (event) => {
        if (!loaderDone && event.target instanceof Node && !loaderElement.contains(event.target)) {
          finishIntro();
        }
      },
      listenerOptions
    );
  }

  toggle.addEventListener(
    'click',
    () => {
      paused = !paused;
      toggle.textContent = paused ? 'Resume motion' : 'Pause motion';
      schedule();
    },
    listenerOptions
  );

  window.addEventListener('resize', schedule, listenerOptions);
  window.addEventListener(
    'scroll',
    () => {
      if (!loaderDone) finishIntro();
      schedule();
    },
    { ...listenerOptions, passive: true }
  );
  preference.addEventListener('change', syncPreference, listenerOptions);

  if (loaderElement && !loaderDone && !preference.matches && !firstStage.complete && !location.hash && scrollY === 0) {
    showTimer = window.setTimeout(() => {
      if (!loaderDone) loaderElement.hidden = false;
    }, 260);
    endTimer = window.setTimeout(() => finishIntro(), 1200);
    firstStage.addEventListener('load', () => finishIntro(), listenerOptions);
    firstStage.addEventListener('error', () => finishIntro(), listenerOptions);
  } else if (!loaderDone) {
    finishIntro();
  }

  syncPreference();

  return () => {
    listeners.abort();
    clearTimeout(showTimer);
    clearTimeout(endTimer);
    cancelAnimationFrame(frame);
    if (loaderElement) loaderElement.hidden = true;
  };
}
