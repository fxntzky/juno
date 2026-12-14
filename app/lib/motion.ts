import { useEffect, useRef, useState } from 'react';

/*
 * JUNO motion system.
 * One place for scroll reveals, parallax, scroll progress, scroll-spy and tilt.
 * Everything degrades to static content when prefers-reduced-motion is set
 * or IntersectionObserver is unavailable.
 */

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* Elements that reveal automatically, so page markup stays clean. */
const AUTO_REVEAL = [
  '.xp-kicker',
  '.xp-home h2',
  '.xp-editorial-copy > p:not(.xp-kicker)',
  '.xp-editorial-aside',
  '.xp-overview-text > *',
  '.xp-functions-copy > p:not(.xp-kicker)',
  '.xp-function-concept',
  '.xp-specs-lead .xp-footnote',
  '.xp-buy-copy > p:not(.xp-kicker)',
  '.xp-buy-actions > *',
  '.xp-collection-intro > *',
  '.xp-collection-heading > *',
].join(',');

const AUTO_MASK = [
  '.xp-editorial-media',
  '.xp-functions-photo',
].join(',');

const AUTO_STAGGER = [
  '.xp-function-grid',
  '.xp-spec-grid',
  '.xp-lineup',
  '.xp-collection-grid',
].join(',');

const AUTO_PARALLAX = [
  '.xp-editorial-media img',
].join(',');

export const useScrollReveal = (routeKey: string) => {
  useEffect(() => {
    const root = document.documentElement;

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      root.classList.remove('motion-ready');
      return;
    }

    root.classList.add('motion-ready');

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -9% 0px', threshold: 0 },
    );

    // Tracked per effect run, so a re-run (StrictMode, route change) observes again.
    const observed = new WeakSet<Element>();

    const scan = () => {
      document.querySelectorAll<HTMLElement>(AUTO_REVEAL).forEach((el) => {
        if (!el.dataset.reveal) el.dataset.reveal = 'up';
      });

      document.querySelectorAll<HTMLElement>(AUTO_MASK).forEach((el) => {
        if (!el.dataset.reveal) el.dataset.reveal = 'mask';
      });

      document.querySelectorAll<HTMLElement>(AUTO_PARALLAX).forEach((el) => {
        if (el.dataset.parallax === undefined) el.dataset.parallax = '';
      });

      document
        .querySelectorAll<HTMLElement>(`${AUTO_STAGGER}, [data-stagger]`)
        .forEach((container) => {
          Array.from(container.children).forEach((child, index) => {
            const el = child as HTMLElement;
            if (!el.dataset.reveal) el.dataset.reveal = 'up';
            el.style.setProperty('--d', `${Math.min(index, 8) * 75}ms`);
          });
        });

      document
        .querySelectorAll<HTMLElement>('[data-reveal]:not(.is-in)')
        .forEach((el) => {
          if (observed.has(el)) return;
          observed.add(el);
          io.observe(el);
        });
    };

    scan();

    // Catalog data and lazy sections arrive after the first paint.
    let pending = 0;
    const mo = new MutationObserver(() => {
      if (pending) return;
      pending = window.requestAnimationFrame(() => {
        pending = 0;
        scan();
      });
    });

    const main = document.querySelector('.site-main') ?? document.body;
    mo.observe(main, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      if (pending) window.cancelAnimationFrame(pending);
    };
  }, [routeKey]);
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/*
 * Writes scroll-linked CSS variables:
 * - html --scroll: page progress 0..1
 * - [data-parallax] --p: -1..1, position of its parent relative to the viewport centre
 * - [data-scrub] --scrub: 0..1, from entering the viewport to its centre line
 */
export const useScrollScene = (routeKey: string) => {
  useEffect(() => {
    const root = document.documentElement;
    const reduce = prefersReducedMotion();

    let raf = 0;

    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const max = root.scrollHeight - vh;
      root.style.setProperty('--scroll', max > 0 ? (window.scrollY / max).toFixed(4) : '0');

      if (reduce) return;

      document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
        const box = (el.parentElement ?? el).getBoundingClientRect();
        if (box.bottom < -200 || box.top > vh + 200) return;
        const centre = box.top + box.height / 2;
        const p = clamp((centre - vh / 2) / (vh / 2 + box.height / 2), -1, 1);
        el.style.setProperty('--p', p.toFixed(4));
      });

      document.querySelectorAll<HTMLElement>('[data-scrub]').forEach((el) => {
        const box = el.getBoundingClientRect();
        if (box.bottom < -200 || box.top > vh + 200) return;
        const start = vh * 0.92;
        const end = vh * 0.38;
        const s = clamp((start - box.top) / (start - end), 0, 1);
        el.style.setProperty('--scrub', s.toFixed(4));
      });
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    // Re-run once content (images, catalog) has settled.
    const late = window.setTimeout(update, 600);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.clearTimeout(late);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [routeKey]);
};

/* Returns the last id whose section top has crossed the given viewport line. */
export const useActiveSection = (ids: readonly string[], line = 0.45) => {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join('|');

  useEffect(() => {
    let raf = 0;

    const update = () => {
      raf = 0;
      const threshold = window.innerHeight * line;
      let current: string | null = null;

      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= threshold) current = id;
      }

      setActive((previous) => (previous === current ? previous : current));
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, line]);

  return active;
};

/* Pointer-driven 3D tilt for any element marked [data-tilt]. Delegated, so it covers async content. */
export const useTilt = () => {
  useEffect(() => {
    if (prefersReducedMotion() || !window.matchMedia('(hover: hover)').matches) return;

    let current: HTMLElement | null = null;

    const reset = (el: HTMLElement) => {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--gx', '50%');
      el.style.setProperty('--gy', '50%');
    };

    const onMove = (event: PointerEvent) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-tilt]') ?? null;

      if (current && current !== target) reset(current);
      current = target;
      if (!target) return;

      const box = target.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;

      target.style.setProperty('--ry', `${((x - 0.5) * 9).toFixed(2)}deg`);
      target.style.setProperty('--rx', `${((0.5 - y) * 7).toFixed(2)}deg`);
      target.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
      target.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
    };

    const onLeave = () => {
      if (current) reset(current);
      current = null;
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);

    return () => {
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);
};

/* Counts from 0 to `value` once the element scrolls into view. */
export const useCountUp = (value: number, duration = 1300) => {
  const ref = useRef<HTMLElement | null>(null);
  const [display, setDisplay] = useState(() => (prefersReducedMotion() ? value : 0));

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !('IntersectionObserver' in window)) {
      setDisplay(value);
      return;
    }

    let raf = 0;

    const io = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      io.disconnect();
      const start = performance.now();

      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 4);
        setDisplay(Math.round(value * eased));
        if (t < 1) raf = window.requestAnimationFrame(tick);
      };

      raf = window.requestAnimationFrame(tick);
    }, { threshold: 0.6 });

    io.observe(el);

    return () => {
      io.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  return { ref, display };
};
