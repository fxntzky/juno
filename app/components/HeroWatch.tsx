import { DAY_NAMES, Digits, pad, useM83Watch, type Pusher } from './LcdModule';

/*
 * The hero photograph, made usable.
 * A live display sits exactly over the photographed LCD and invisible
 * hit areas sit over the four photographed pushers. Positions are
 * percentages of the 1536 × 1024 source image.
 *
 * Button layout follows the classic square G-Shock:
 *   upper-left RESET · lower-left MODE · upper-right LIGHT · lower-right START/STOP
 */

const PUSHERS: Array<{ id: Pusher; side: 'left' | 'right'; row: 'top' | 'bottom'; label: string }> = [
  { id: 'reset', side: 'left', row: 'top', label: 'Reset' },
  { id: 'mode', side: 'left', row: 'bottom', label: 'Mode' },
  { id: 'light', side: 'right', row: 'top', label: 'Light' },
  { id: 'start', side: 'right', row: 'bottom', label: 'Start' },
];

const MODE_NAMES = { time: 'Time', chrono: 'Stopwatch', timer: 'Countdown', dual: 'Dual time' } as const;

// What the two right-hand and upper-left buttons do in each mode.
const MODE_HELP = {
  time: 'Start 12/24h · Reset hourly signal',
  chrono: 'Start start/stop · Reset clear',
  timer: 'Start run/pause · Reset set time',
  dual: 'Start next city',
} as const;

export const HeroWatch = ({ src }: { src: string }) => {
  const { now, light, chime, pressed, touched, announce, press, label, main, small, indicator, mode, flash, seconds, colonBlink, alarm } = useM83Watch();

  // No seconds digits in time modes: the colon is the second hand.
  // Both dots stay lit; the one for the current half-minute blinks once per second
  // (upper dot for seconds 0–29, lower dot for 30–59).
  const clockMode = mode === 'time' || mode === 'dual';
  const colon = !clockMode ? 'both' : seconds < 30 ? 'top' : 'bottom';
  const blinkOff = clockMode && colonBlink;

  const topLeft = flash ?? (mode === 'time' ? `${DAY_NAMES[now.getDay()]} ${pad(now.getDate())}` : label);

  return (
    <div className="xp-hero-watch" data-parallax="">
      <img
        className="xp-hero-photo"
        src={src}
        alt="JUNO M83 digital watch, full front view, showing the current time"
        loading="eager"
        draggable={false}
      />

      <div
        className={`xp-hero-screen ${light ? 'is-lit' : ''} ${blinkOff ? 'is-blink-off' : ''} ${alarm ? 'is-alarm' : ''}`}
        role="img"
        aria-label={`Display: ${label.toLowerCase()} ${main.trim()}`}
      >
        <span className="xp-hero-screen-inner">
          <span className="xp-hero-screen-top" aria-hidden="true">
            <span key={topLeft} className={flash ? 'is-flash' : undefined}>
              {topLeft}
            </span>
            <span>
              {chime ? '♪ ' : ''}
              {indicator}
            </span>
          </span>
          <span className="xp-hero-screen-main" key={mode} aria-hidden="true">
            <Digits value={main} size="xl" colon={colon} />
            {mode === 'chrono' ? <Digits value={small} size="sm" /> : null}
          </span>
        </span>
      </div>

      {PUSHERS.map((pusher) => (
        <button
          key={pusher.id}
          type="button"
          className={`xp-hero-pusher xp-hero-pusher--${pusher.side} xp-hero-pusher--${pusher.row} ${
            pressed === pusher.id ? 'is-pressed' : ''
          } ${pusher.id === 'light' && !touched ? 'is-hint' : ''}`}
          onClick={() => press(pusher.id)}
          aria-label={`${pusher.label} button`}
        >
          <span className="xp-hero-pusher-label" aria-hidden="true">
            {pusher.label}
          </span>
        </button>
      ))}

      <div className="xp-hero-try" aria-hidden="true">
        <p>It keeps your time.</p>
        <p>Press the buttons.</p>
        <p className="xp-hero-try-mode" key={mode}>
          <span>Mode</span> {MODE_NAMES[mode]}
        </p>
        <p className="xp-hero-try-help" key={`${mode}-help`}>
          {MODE_HELP[mode]}
        </p>
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  );
};
