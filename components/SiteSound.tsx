'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './SiteSound.module.css';

const mutePreferenceKey = 'bhor-sound-muted';
const SFX_CACHE_PREFIX = 'bhor-sfx-cache-v1:';
const TAP_SFX_URL =
  'https://res.cloudinary.com/jaboeclf/video/upload/v1796167366/bhor-26/audio/tap.mp3';
const PAGE_SFX_URL =
  'https://res.cloudinary.com/jaboeclf/video/upload/v1796167367/bhor-26/audio/page.mp3';

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export default function SiteSound() {
  const pathname = usePathname();
  const isAtTop = pathname === '/read' || pathname === '/archive';
  const musicRef = useRef<HTMLAudioElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const buffersRef = useRef<{ tap: AudioBuffer | null; page: AudioBuffer | null }>({
    tap: null,
    page: null,
  });
  const buffersLoadingRef = useRef(false);
  const enabledRef = useRef(true);
  const [isEnabled, setIsEnabled] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [fullscreen, setFullscreen] = useState<Element | null>(null);

  const ensureBuffersLoaded = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      audioCtxRef.current = new Ctx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended' && enabledRef.current) {
      void ctx.resume().catch(() => {});
    }
    if (buffersLoadingRef.current) return;
    buffersLoadingRef.current = true;

    const loadBuffer = async (url: string, key: 'tap' | 'page') => {
      try {
        const storageKey = `${SFX_CACHE_PREFIX}${key}`;
        let arr: ArrayBuffer | null = null;
        try {
          const cached = localStorage.getItem(storageKey);
          if (cached) {
            arr = base64ToArrayBuffer(cached);
          }
        } catch {
          // Ignore storage read errors.
        }

        if (!arr) {
          const res = await fetch(url);
          if (!res.ok) return;
          arr = await res.arrayBuffer();
          try {
            localStorage.setItem(storageKey, arrayBufferToBase64(arr));
          } catch {
            // Ignore storage quota errors.
          }
        }

        buffersRef.current[key] = await ctx.decodeAudioData(arr);
      } catch {
        // Ignore decode errors if audio is unavailable.
      }
    };

    void loadBuffer(TAP_SFX_URL, 'tap');
    void loadBuffer(PAGE_SFX_URL, 'page');
  }, []);

  const playEffect = useCallback(
    (key: 'tap' | 'page') => {
      if (!enabledRef.current) return;
      ensureBuffersLoaded();
      const ctx = audioCtxRef.current;
      const buffer = buffersRef.current[key];
      if (!ctx || !buffer) return;

      const trigger = () => {
        if (!enabledRef.current) return;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
      };

      if (ctx.state === 'suspended') {
        void ctx.resume().then(trigger).catch(() => {});
      } else {
        trigger();
      }
    },
    [ensureBuffersLoaded]
  );

  const playMusic = useCallback(() => {
    const music = musicRef.current;
    if (!enabledRef.current || !music || music.error) return;
    music.muted = false;
    if (!music.paused) return;

    void music.play().catch((error: DOMException) => {
      if (enabledRef.current && error.name !== 'NotAllowedError' && error.name !== 'AbortError') {
        setHasError(true);
      }
    });
  }, []);

  useEffect(() => {
    const updateFullscreen = () => setFullscreen(document.fullscreenElement);
    document.addEventListener('fullscreenchange', updateFullscreen);
    return () => document.removeEventListener('fullscreenchange', updateFullscreen);
  }, []);

  useEffect(() => {
    try {
      enabledRef.current = localStorage.getItem(mutePreferenceKey) !== 'true';
      setIsEnabled(enabledRef.current);
    } catch {
      // Sound still works when storage is unavailable.
    }
    if (enabledRef.current) {
      ensureBuffersLoaded();
      playMusic();
    }

    const playButtonSound = (event: MouseEvent) => {
      if (!enabledRef.current || !event.isTrusted || !(event.target instanceof Element)) return;
      if (event.target.closest('[data-site-sound="off"]')) return;

      playMusic();

      const button = event.target.closest('button');
      if (!button || button.matches(':disabled, [aria-disabled="true"]')) return;

      playEffect(button.dataset.siteSound === 'page' ? 'page' : 'tap');
    };

    const playOnKey = (event: KeyboardEvent) => {
      if (!enabledRef.current || !event.isTrusted || event.repeat) return;
      if (event.target instanceof Element && event.target.closest('[data-site-sound="off"]')) return;
      ensureBuffersLoaded();
      playMusic();
    };

    const unlockOnPointerDown = (event: PointerEvent) => {
      if (!enabledRef.current || !event.isTrusted) return;
      ensureBuffersLoaded();
    };

    document.addEventListener('pointerdown', unlockOnPointerDown, { capture: true, passive: true });
    document.addEventListener('click', playButtonSound, true);
    document.addEventListener('keydown', playOnKey, true);
    return () => {
      document.removeEventListener('pointerdown', unlockOnPointerDown, true);
      document.removeEventListener('click', playButtonSound, true);
      document.removeEventListener('keydown', playOnKey, true);
    };
  }, [ensureBuffersLoaded, playEffect, playMusic]);

  function toggleSound() {
    const nextEnabled = !enabledRef.current;
    enabledRef.current = nextEnabled;
    setIsEnabled(nextEnabled);

    try {
      localStorage.setItem(mutePreferenceKey, String(!nextEnabled));
    } catch {
      // The toggle still applies for this visit.
    }

    const music = musicRef.current;
    if (!nextEnabled) {
      if (music) {
        music.muted = true;
        music.pause();
      }
      if (audioCtxRef.current?.state === 'running') {
        void audioCtxRef.current.suspend().catch(() => {});
      }
      return;
    }

    if (music) music.muted = false;
    if (music?.error) music.load();
    setHasError(false);
    ensureBuffersLoaded();
    playMusic();
  }

  const control = (
    <div className={styles.control} data-at-top={isAtTop} data-reader-ui>
      <button
        type="button"
        className={styles.button}
        aria-label={isEnabled ? 'Mute sound' : 'Unmute sound'}
        aria-pressed={isEnabled}
        data-site-sound="off"
        onClick={toggleSound}
      >
        <span aria-hidden="true" className={styles.waveform}>
          <span className={styles.bar} />
          <span className={styles.bar} />
          <span className={styles.bar} />
          <span className={styles.bar} />
          <span className={styles.bar} />
          <span className={styles.bar} />
          <span className={styles.bar} />
        </span>
      </button>
      <span className={styles.message} role="status">
        {isEnabled && hasError && 'Audio unavailable. Toggle Sound to retry.'}
      </span>
    </div>
  );

  return (
    <>
      {fullscreen ? createPortal(control, fullscreen) : control}
      <audio
        ref={musicRef}
        src="/audio/dawn.mp3"
        loop
        preload="none"
        onPlaying={(e) => {
          if (!enabledRef.current) {
            e.currentTarget.muted = true;
            e.currentTarget.pause();
            return;
          }
          setHasError(false);
        }}
        onError={() => setHasError(true)}
      />
    </>
  );
}
