import { useCallback, useEffect, useRef, useState } from 'react';

/*
 * Interactive M83 module: a working concept of the watch's interaction design.
 * Four pushers, one segmented display. Modes: TIME → CHRONO → TIMER → DUAL.
 */

type Mode = 'time' | 'chrono' | 'timer' | 'dual';
type Pusher = 'light' | 'mode' | 'start' | 'reset';

const MODES: Mode[] = ['time', 'chrono', 'timer', 'dual'];

const MODE_FLASH: Record<Mode, string> = { time: 'TIME', chrono: 'STOPWATCH', timer: 'TIMER', dual: 'DUAL' };

// Countdown presets, cycled with RESET while the timer is stopped at its set time.
const TIMER_PRESETS = [
  { ms: 10_000, label: '10 SEC' },
  { ms: 60_000, label: '1 MIN' },
  { ms: 180_000, label: '3 MIN' },
  { ms: 300_000, label: '5 MIN' },
  { ms: 600_000, label: '10 MIN' },
] as const;

const ALARM_MS = 3000;

const ZONES = [
  { code: 'TYO', zone: 'Asia/Tokyo' },
  { code: 'NYC', zone: 'America/New_York' },
  { code: 'LON', zone: 'Europe/London' },
] as const;

const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/* ---------- Seven-segment digit ---------- */

const T = 6;

const hSeg = (y: number, x1: number, x2: number) =>
  `${x1},${y} ${x1 + T / 2},${y - T / 2} ${x2 - T / 2},${y - T / 2} ${x2},${y} ${x2 - T / 2},${y + T / 2} ${x1 + T / 2},${y + T / 2}`;

const vSeg = (x: number, y1: number, y2: number) =>
  `${x},${y1} ${x + T / 2},${y1 + T / 2} ${x + T / 2},${y2 - T / 2} ${x},${y2} ${x - T / 2},${y2 - T / 2} ${x - T / 2},${y1 + T / 2}`;

const SEGMENTS = {
  a: hSeg(4, 6, 34),
  b: vSeg(36, 6, 35),
  c: vSeg(36, 37, 66),
  d: hSeg(68, 6, 34),
  e: vSeg(4, 37, 66),
  f: vSeg(4, 6, 35),
  g: hSeg(36, 6, 34),
} as const;

const GLYPHS: Record<string, string> = {
  '0': 'abcdef',
  '1': 'bc',
  '2': 'abged',
  '3': 'abgcd',
  '4': 'fgbc',
  '5': 'afgcd',
  '6': 'afgedc',
  '7': 'abc',
  '8': 'abcdefg',
  '9': 'abcdfg',
  '-': 'g',
  ' ': '',
};

const Digit = ({ char }: { char: string }) => {
  const lit = GLYPHS[char] ?? '';

  return (
    <svg className="lcd-digit" viewBox="-2 0 44 72" aria-hidden="true">
      <g transform="skewX(-6) translate(4 0)">
        {(Object.keys(SEGMENTS) as Array<keyof typeof SEGMENTS>).map((key) => (
          <polygon
            key={key}
            points={SEGMENTS[key]}
            className={lit.includes(key) ? 'is-on' : 'is-off'}
          />
        ))}
      </g>
    </svg>
  );
};

type ColonMode = 'both' | 'top' | 'bottom';

const Digits = ({ value, size, colon = 'both' }: { value: string; size: 'xl' | 'sm'; colon?: ColonMode }) => (
  <span className={`lcd-digits lcd-digits--${size}`}>
    {value.split('').map((char, index) =>
      char === ':' ? (
        <span key={index} className={`lcd-colon lcd-colon--${colon}`} aria-hidden="true">
          <i />
          <i />
        </span>
      ) : (
        <Digit key={index} char={char} />
      ),
    )}
  </span>
);

/* ---------- Helpers ---------- */

const pad = (n: number) => String(n).padStart(2, '0');

const zoned = (date: Date, timeZone: string) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);

  return { h: get('hour'), m: get('minute'), s: get('second') };
};

let audio: AudioContext | null = null;

const beep = (frequency = 4096, ms = 45) => {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    audio ??= new Ctor();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'square';
    osc.frequency.value = frequency;
    gain.gain.value = 0.018;
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + ms / 1000);
  } catch {
    // Sound is decorative only.
  }
};

/* ---------- Watch logic (shared by the hero and the module) ---------- */

export type { Pusher };

export const useM83Watch = () => {
  const [now, setNow] = useState(() => new Date());
  const [mode, setMode] = useState<Mode>('time');
  const [h24, setH24] = useState(true);
  const [chime, setChime] = useState(false);
  const [zoneIndex, setZoneIndex] = useState(0);
  const [light, setLight] = useState(false);
  const [sound, setSound] = useState(true);
  const [pressed, setPressed] = useState<Pusher | null>(null);
  const [touched, setTouched] = useState(false);
  const [announce, setAnnounce] = useState('');
  // Short on-screen confirmation, so every press has a visible result.
  const [flash, setFlash] = useState<string | null>(null);
  const flashTimer = useRef<number>();

  // Chronograph: accumulated ms + running start timestamp.
  const [chronoBase, setChronoBase] = useState(0);
  const [chronoStart, setChronoStart] = useState<number | null>(null);
  const [, setFrame] = useState(0);

  // Countdown: remaining ms while stopped, target timestamp while running.
  const [presetIndex, setPresetIndex] = useState(1);
  const [timerRemaining, setTimerRemaining] = useState<number>(TIMER_PRESETS[1].ms);
  const [timerEnd, setTimerEnd] = useState<number | null>(null);
  const [alarm, setAlarm] = useState(false);

  const lightTimer = useRef<number>();

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 250);
    return () => window.clearInterval(id);
  }, []);

  // Smooth hundredths only while the chronograph runs and is visible.
  useEffect(() => {
    if (chronoStart === null || mode !== 'chrono') return;
    let raf = 0;
    const tick = () => {
      setFrame((value) => value + 1);
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [chronoStart, mode]);

  // The countdown keeps running in every mode, like a real watch.
  useEffect(() => {
    if (timerEnd === null) return;
    const id = window.setTimeout(() => {
      setTimerEnd(null);
      setTimerRemaining(TIMER_PRESETS[presetIndex].ms);
      setAlarm(true);
      setAnnounce('Countdown finished');
    }, Math.max(0, timerEnd - performance.now()));
    return () => window.clearTimeout(id);
  }, [timerEnd, presetIndex]);

  // Time-up alarm: a beep pattern for three seconds, or until any button is pressed.
  useEffect(() => {
    if (!alarm) return;
    let count = 0;
    const pattern = window.setInterval(() => {
      if (sound && count % 4 !== 3) beep(4096, 70);
      count += 1;
    }, 160);
    const stop = window.setTimeout(() => setAlarm(false), ALARM_MS);
    return () => {
      window.clearInterval(pattern);
      window.clearTimeout(stop);
    };
  }, [alarm, sound]);

  useEffect(
    () => () => {
      window.clearTimeout(lightTimer.current);
      window.clearTimeout(flashTimer.current);
    },
    [],
  );

  const showFlash = (text: string) => {
    setFlash(text);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(null), 1400);
  };

  const press = useCallback(
    (pusher: Pusher) => {
      setTouched(true);
      setPressed(pusher);
      window.setTimeout(() => setPressed((p) => (p === pusher ? null : p)), 140);

      // Any button silences a ringing alarm, and does nothing else.
      if (alarm) {
        setAlarm(false);
        setAnnounce('Alarm stopped');
        return;
      }

      if (sound && pusher !== 'light') beep(pusher === 'mode' ? 4096 : 3600);

      switch (pusher) {
        case 'light': {
          setLight(true);
          setAnnounce('Backlight on');
          window.clearTimeout(lightTimer.current);
          lightTimer.current = window.setTimeout(() => setLight(false), 3000);
          break;
        }
        case 'mode': {
          const next = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
          setMode(next);
          showFlash(MODE_FLASH[next]);
          setAnnounce(
            next === 'time'
              ? 'Time mode'
              : next === 'chrono'
                ? 'Stopwatch mode'
                : next === 'timer'
                  ? 'Countdown timer mode'
                  : `Dual time mode, ${ZONES[zoneIndex].code}`,
          );
          break;
        }
        case 'start': {
          if (mode === 'time') {
            setH24((value) => !value);
            showFlash(h24 ? '12H' : '24H');
            setAnnounce(h24 ? '12 hour format' : '24 hour format');
          } else if (mode === 'chrono') {
            if (chronoStart === null) {
              setChronoStart(performance.now());
              showFlash('START');
              setAnnounce('Stopwatch started');
            } else {
              setChronoBase((base) => base + performance.now() - chronoStart);
              setChronoStart(null);
              showFlash('STOP');
              setAnnounce('Stopwatch stopped');
            }
          } else if (mode === 'timer') {
            if (timerEnd === null) {
              const from = timerRemaining > 0 ? timerRemaining : TIMER_PRESETS[presetIndex].ms;
              setTimerEnd(performance.now() + from);
              showFlash('START');
              setAnnounce('Countdown started');
            } else {
              setTimerRemaining(Math.max(0, timerEnd - performance.now()));
              setTimerEnd(null);
              showFlash('STOP');
              setAnnounce('Countdown paused');
            }
          } else {
            const next = (zoneIndex + 1) % ZONES.length;
            setZoneIndex(next);
            showFlash(ZONES[next].code);
            setAnnounce(`Second time zone ${ZONES[next].code}`);
          }
          break;
        }
        case 'reset': {
          if (mode === 'chrono') {
            if (chronoStart === null) {
              setChronoBase(0);
              showFlash('RESET');
              setAnnounce('Stopwatch reset');
            } else {
              showFlash('STOP 1ST');
              setAnnounce('Stop the stopwatch before resetting');
            }
          } else if (mode === 'timer') {
            const preset = TIMER_PRESETS[presetIndex];
            if (timerEnd !== null) {
              showFlash('STOP 1ST');
              setAnnounce('Pause the countdown before resetting');
            } else if (timerRemaining !== preset.ms) {
              setTimerRemaining(preset.ms);
              showFlash('RESET');
              setAnnounce(`Countdown reset to ${preset.label.toLowerCase()}`);
            } else {
              const nextIndex = (presetIndex + 1) % TIMER_PRESETS.length;
              const next = TIMER_PRESETS[nextIndex];
              setPresetIndex(nextIndex);
              setTimerRemaining(next.ms);
              showFlash(next.label);
              setAnnounce(`Countdown set to ${next.label.toLowerCase()}`);
            }
          } else {
            setChime((value) => !value);
            showFlash(chime ? 'SIG OFF' : 'SIG ON');
            setAnnounce(chime ? 'Hourly signal off' : 'Hourly signal on');
          }
          break;
        }
      }
    },
    [alarm, chime, chronoStart, h24, mode, presetIndex, sound, timerEnd, timerRemaining, zoneIndex],
  );

  /* ----- What the display shows ----- */

  let label = 'TIME';
  let main = '';
  let small = '';
  let indicator = '';

  if (mode === 'time') {
    const h = now.getHours();
    const shown = h24 ? h : h % 12 || 12;
    main = `${h24 ? pad(shown) : String(shown).padStart(2, ' ')}:${pad(now.getMinutes())}`;
    small = pad(now.getSeconds());
    indicator = h24 ? '24H' : h < 12 ? 'AM' : 'PM';
  } else if (mode === 'chrono') {
    label = 'CHR';
    const elapsed = chronoBase + (chronoStart === null ? 0 : performance.now() - chronoStart);
    const totalSeconds = Math.floor(elapsed / 1000);
    main = `${pad(Math.floor(totalSeconds / 60) % 100)}:${pad(totalSeconds % 60)}`;
    small = pad(Math.floor((elapsed % 1000) / 10));
    indicator = chronoStart === null ? (elapsed > 0 ? 'STOP' : 'READY') : 'RUN';
  } else if (mode === 'timer') {
    label = 'TMR';
    const remaining = timerEnd === null ? timerRemaining : Math.max(0, timerEnd - performance.now());
    // Round up, so it reads 01:00 at the start and only shows 00:00 at the end.
    const secs = Math.ceil(remaining / 1000);
    main = `${pad(Math.floor(secs / 60) % 100)}:${pad(secs % 60)}`;
    small = '';
    indicator = alarm ? 'END' : timerEnd !== null ? 'RUN' : remaining === TIMER_PRESETS[presetIndex].ms ? 'SET' : 'STOP';
  } else {
    const zone = ZONES[zoneIndex];
    const t = zoned(now, zone.zone);
    label = 'DUAL';
    main = `${pad(t.h)}:${pad(t.m)}`;
    small = pad(t.s);
    indicator = zone.code;
  }

  const colonBlink = (mode === 'time' || mode === 'dual') && now.getMilliseconds() >= 500;

  return {
    now,
    mode,
    light,
    chime,
    pressed,
    touched,
    announce,
    sound,
    setSound,
    press,
    label,
    main,
    small,
    indicator,
    colonBlink,
    alarm,
    timerRunning: timerEnd !== null,
    flash: alarm ? 'TIME UP' : flash,
    seconds: now.getSeconds(),
  };
};

export const DAY_NAMES = DAYS;
export { Digits, pad };

/* ---------- Component ---------- */

export const LcdModule = ({ compact = false }: { compact?: boolean }) => {
  const { now, mode, light, chime, pressed, touched, announce, sound, setSound, press, label, main, small, indicator, colonBlink, flash, alarm } =
    useM83Watch();

  const pusher = (id: Pusher, side: 'left' | 'right', position: 'top' | 'bottom', text: string) => (
    <button
      type="button"
      className={`lcd-pusher lcd-pusher--${side} lcd-pusher--${position} ${pressed === id ? 'is-pressed' : ''} ${
        id === 'light' && !touched ? 'is-hint' : ''
      }`}
      onClick={() => press(id)}
      aria-label={text}
    >
      <span className="lcd-pusher-cap" aria-hidden="true" />
      <span className={`lcd-pusher-label lcd-pusher-label--${side}`} aria-hidden="true">
        {text}
      </span>
    </button>
  );

  return (
    <div className={`lcd-module ${compact ? 'lcd-module--compact' : ''}`}>
      <div className="lcd-watch">
        {pusher('reset', 'left', 'top', 'Reset')}
        {pusher('mode', 'left', 'bottom', 'Mode')}
        {pusher('light', 'right', 'top', 'Light')}
        {pusher('start', 'right', 'bottom', 'Start')}

        <div className="lcd-case">
          <div className="lcd-bezel">
            <div className="lcd-brand-row" aria-hidden="true">
              <span>JUNO</span>
              <span>DIGITAL TIME</span>
            </div>

            <div
              className={`lcd-panel ${light ? 'is-lit' : ''} ${colonBlink ? 'is-blink' : ''} ${alarm ? 'is-alarm' : ''}`}
              role="img"
              aria-label={`M83 display, ${label.toLowerCase()} mode, ${main.trim()}`}
            >
              <div className="lcd-top">
                <span className="lcd-label" key={flash ?? label}>
                  {flash ?? label}
                </span>
                <span className="lcd-flags">
                  {chime ? <span className="lcd-flag">♪</span> : null}
                  <span className="lcd-flag">{indicator}</span>
                </span>
                <span className="lcd-date">
                  {DAYS[now.getDay()]} <Digits value={pad(now.getDate())} size="sm" />
                </span>
              </div>

              <div className="lcd-main" key={mode}>
                <Digits value={main} size="xl" />
                <Digits value={small} size="sm" />
              </div>
            </div>

            <p className="lcd-model" aria-hidden="true">
              M83 · ALARM CHRONOGRAPH
            </p>
          </div>
        </div>
      </div>

      {compact ? null : (
        <div className="lcd-legend">
          <p className="lcd-legend-title">Try the module</p>
          <ul>
            <li>
              <button type="button" onClick={() => press('light')}>
                <kbd>Light</kbd> <span>Upper right. Cyan backlight, three seconds.</span>
              </button>
            </li>
            <li>
              <button type="button" onClick={() => press('mode')}>
                <kbd>Mode</kbd> <span>Lower left. Time → Stopwatch → Countdown → Dual time.</span>
              </button>
            </li>
            <li>
              <button type="button" onClick={() => press('start')}>
                <kbd>Start</kbd> <span>Lower right. 12/24h · start-stop · run countdown · next city.</span>
              </button>
            </li>
            <li>
              <button type="button" onClick={() => press('reset')}>
                <kbd>Reset</kbd> <span>Upper left. Hourly signal · reset · set countdown time.</span>
              </button>
            </li>
          </ul>
          <button
            type="button"
            className="lcd-sound"
            aria-pressed={sound}
            onClick={() => setSound((value) => !value)}
          >
            Beep {sound ? 'on' : 'off'}
          </button>
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  );
};
