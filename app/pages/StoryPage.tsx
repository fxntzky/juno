import { useEffect, useRef, useState } from 'react';
import { campaignMedia, productImageBySlug } from '../../catalog/media-manifest';
import { LcdModule } from '../components/LcdModule';
import { useActiveSection, useCountUp } from '../lib/motion';

/*
 * /case-study (and legacy /story)
 * The portfolio layer: how JUNO went from an idea to an object, a brand and a store.
 */

const CHAPTERS = [
  { id: 'idea', label: 'Idea' },
  { id: 'object', label: 'Object' },
  { id: 'brand', label: 'Brand' },
  { id: 'family', label: 'Family' },
  { id: 'commerce', label: 'Commerce' },
  { id: 'code', label: 'Code' },
  { id: 'next', label: 'Next' },
] as const;

const CHAPTER_IDS = CHAPTERS.map((chapter) => chapter.id);

const META = [
  { term: 'Role', value: 'Product design · UX/UI · Brand · Front-end' },
  { term: 'Scope', value: 'Concept object, identity, e-commerce, prototype' },
  { term: 'Stack', value: 'React · TypeScript · Vite · SCSS · Vitest' },
  { term: 'Status', value: 'Interactive prototype · Not for sale' },
];

const PRINCIPLES = [
  { title: 'An honest display', body: 'Bold segmented numerals, readable in one glance. No decorative screens.' },
  { title: 'Four tactile pushers', body: 'Every function reachable with the same four controls, by feel.' },
  { title: 'One continuous form', body: 'Case, bracelet and caseback share a single restrained language.' },
  { title: 'Nothing fake-technical', body: 'No detail added only to look engineered. Capability lives inside.' },
];

const GALLERY = [
  { src: campaignMedia.front, caption: 'Front / the face' },
  { src: campaignMedia.angle, caption: 'Three-quarter / volume' },
  { src: campaignMedia.display, caption: 'Display / legibility' },
  { src: campaignMedia.closeup, caption: 'Case / pushers' },
  { src: campaignMedia.caseback, caption: 'Caseback / continuity' },
  { src: campaignMedia.angleWide, caption: 'Bracelet / integration' },
  { src: campaignMedia.onWrist, caption: 'Wrist / scale' },
];

const PALETTE = [
  { name: 'Paper', hex: '#F5F5F3', ink: '#1C2427' },
  { name: 'Ink', hex: '#1C2427', ink: '#F5F5F3' },
  { name: 'Charcoal', hex: '#151819', ink: '#F5F5F3' },
  { name: 'Steel', hex: '#D4D6D7', ink: '#1C2427' },
  { name: 'Backlight', hex: '#AAD8D9', ink: '#1C2427' },
];

const FAMILY = [
  { slug: 'junom83', code: 'M83', ref: 'Messier 83', note: 'The Southern Pinwheel. The flagship, the reference.' },
  { slug: 'junom64', code: 'M64', ref: 'Messier 64', note: 'Balanced proportions, the quiet one.' },
  { slug: 'junom31', code: 'M31', ref: 'Messier 31', note: 'Andromeda. The nearest neighbour, the everyday.' },
  { slug: 'junob612', code: 'B612', ref: 'Asteroid B-612', note: 'A small planet for a small prince. The playful one.' },
];

const DECISIONS = [
  {
    title: 'Editorial first, grid second',
    body: 'The home is a product film in scroll, not a shopping grid. Buying stays one tap away in the sticky sub-navigation.',
  },
  {
    title: 'One-viewport product page',
    body: 'Image, price, quantity and the primary action fit the first desktop viewport. Story modules come after the decision, not before.',
  },
  {
    title: 'An honest demo checkout',
    body: 'No personal data or card fields at all. Contact and address are fictional fixtures; only shipping is editable, so the flow can be tested end to end safely.',
  },
  {
    title: 'A cart that remembers',
    body: 'The cart survives reloads but stores only product IDs and quantities. Orders and inventory reset on refresh.',
  },
];

const FLOW = [
  { label: 'Discover', to: '/', note: 'Editorial home' },
  { label: 'Compare', to: '/collection/digital-time', note: 'Collection' },
  { label: 'Decide', to: '/product/junom83', note: 'Product page' },
  { label: 'Review', to: '/cart', note: 'Cart' },
  { label: 'Check out', to: '/checkout', note: 'Demo checkout' },
  { label: 'Confirm', to: null, note: 'Order summary' },
] as const;

const LAYERS = [
  { name: 'Catalog', detail: 'Products as JSON + Markdown, validated by JSON Schema.' },
  { name: 'Commerce contract', detail: 'A typed provider interface: catalog, cart, checkout, orders.' },
  { name: 'Mock provider', detail: 'In-browser implementation. Swappable for a real platform later.' },
  { name: 'Services', detail: 'Cart, checkout, product and collection logic, unit-tested.' },
  { name: 'Interface', detail: 'React views, motion system and this case study.' },
];

const NEXT = [
  { title: 'Physical prototype', body: 'Validate proportions and pusher feel with a printed and machined mock-up.' },
  { title: 'Usability testing', body: 'Test the store flow with real people, starting with product page and checkout.' },
  { title: 'Real commerce backend', body: 'Swap the mock provider for a production platform behind the same contract.' },
  { title: 'Launch campaign', body: 'A small first run, told with the same voice as the site.' },
];

const STATEMENT = 'A time machine to the kid you were.';

/* ---------- Small pieces ---------- */

const Kicker = ({ index, label }: { index: string; label: string }) => (
  <p className="xp-kicker">
    <span>{index}</span>
    <span className="xp-rule" aria-hidden="true" />
    <span>{label}</span>
  </p>
);

const Stat = ({ value, label }: { value: number; label: string }) => {
  const { ref, display } = useCountUp(value);

  return (
    <div className="cs-stat">
      <strong ref={ref}>{display}</strong>
      <span>{label}</span>
    </div>
  );
};

const Palette = () => {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
    } catch {
      // Clipboard may be blocked; the feedback still confirms the value.
    }
    setCopied(hex);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 1400);
  };

  return (
    <div className="cs-palette" data-stagger="">
      {PALETTE.map((swatch) => (
        <button
          key={swatch.hex}
          type="button"
          className="cs-swatch"
          style={{ background: swatch.hex, color: swatch.ink }}
          onClick={() => void copy(swatch.hex)}
          aria-label={`Copy ${swatch.name} ${swatch.hex}`}
        >
          <span>{swatch.name}</span>
          <code>{copied === swatch.hex ? 'Copied ✓' : swatch.hex}</code>
        </button>
      ))}
    </div>
  );
};

const TypeSpecimen = () => {
  const [weight, setWeight] = useState(530);

  return (
    <div className="cs-type" data-reveal="up">
      <p className="cs-type-sample" style={{ fontVariationSettings: `'wght' ${weight}`, fontWeight: weight }}>
        JUNO 12:24
      </p>
      <label className="cs-type-control">
        <span>Google Sans Flex · weight {weight}</span>
        <input
          type="range"
          min={100}
          max={1000}
          step={10}
          value={weight}
          onChange={(event) => setWeight(Number(event.target.value))}
        />
      </label>
    </div>
  );
};

/* Horizontal gallery that also scrolls by dragging with a mouse. */
const Gallery = () => {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  return (
    <div
      className="cs-gallery"
      ref={ref}
      tabIndex={0}
      aria-label="M83 design views. Scroll or drag horizontally."
      onPointerDown={(event) => {
        if (event.pointerType !== 'mouse' || !ref.current) return;
        drag.current = { x: event.clientX, left: ref.current.scrollLeft, moved: false };
        ref.current.classList.add('is-dragging');
      }}
      onPointerMove={(event) => {
        if (!drag.current || !ref.current) return;
        const dx = event.clientX - drag.current.x;
        if (Math.abs(dx) > 3) drag.current.moved = true;
        ref.current.scrollLeft = drag.current.left - dx;
      }}
      onPointerUp={() => {
        drag.current = null;
        ref.current?.classList.remove('is-dragging');
      }}
      onPointerLeave={() => {
        drag.current = null;
        ref.current?.classList.remove('is-dragging');
      }}
    >
      {GALLERY.map((item, index) => (
        <figure key={item.src} className="cs-gallery-item" data-reveal="up" style={{ ['--d' as string]: `${index * 70}ms` }}>
          <img src={item.src} alt={`JUNO M83, ${item.caption}`} loading="lazy" draggable={false} />
          <figcaption>
            <span>{String(index + 1).padStart(2, '0')}</span>
            {item.caption}
          </figcaption>
        </figure>
      ))}
    </div>
  );
};

/* ---------- Page ---------- */

export const StoryPage = ({ navigate }: { navigate: (to: string) => void }) => {
  const active = useActiveSection(CHAPTER_IDS, 0.4);
  const activeIndex = active ? CHAPTER_IDS.indexOf(active as (typeof CHAPTER_IDS)[number]) : -1;

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const id = window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ block: 'start' }), 80);
    return () => window.clearTimeout(id);
  }, []);

  const words = STATEMENT.split(' ');

  return (
    <div className="cs-page">
      {/* HERO */}
      <header className="cs-hero" aria-labelledby="cs-title">
        <div className="cs-hero-text">
          <p className="xp-eyebrow cs-in" style={{ ['--d' as string]: '0ms' }}>
            Case study / JUNO Digital Time
          </p>
          <h1 id="cs-title">
            <span className="cs-line"><span style={{ ['--d' as string]: '80ms' }}>From idea</span></span>
            <span className="cs-line"><span style={{ ['--d' as string]: '180ms' }}>to object</span></span>
            <span className="cs-line"><span style={{ ['--d' as string]: '280ms' }}>to store.</span></span>
          </h1>
          <p className="cs-lede cs-in" style={{ ['--d' as string]: '420ms' }}>
            JUNO is a fictional watch brand designed end to end: the product, its interaction, the identity and the
            store, then built as a working front-end prototype. Nothing here is for sale. Everything here is designed.
          </p>
        </div>

        <figure className="cs-hero-media">
          <img src={campaignMedia.angle} alt="JUNO M83, three-quarter view" loading="eager" data-parallax="" />
        </figure>

        <dl className="cs-meta">
          {META.map((item, index) => (
            <div key={item.term} className="cs-in" style={{ ['--d' as string]: `${520 + index * 80}ms` }}>
              <dt>{item.term}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="cs-body">
        {/* CHAPTER INDEX */}
        <nav className="cs-index" aria-label="Case study chapters">
          <span className="cs-index-track" aria-hidden="true">
            <span style={{ ['--progress' as string]: activeIndex < 0 ? 0 : (activeIndex + 1) / CHAPTERS.length }} />
          </span>
          <ol>
            {CHAPTERS.map((chapter, index) => (
              <li key={chapter.id}>
                <a
                  href={`#${chapter.id}`}
                  className={active === chapter.id ? 'is-active' : index < activeIndex ? 'is-past' : undefined}
                  aria-current={active === chapter.id ? 'location' : undefined}
                  onClick={(event) => {
                    event.preventDefault();
                    document.getElementById(chapter.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    window.history.replaceState({}, '', `#${chapter.id}`);
                  }}
                >
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  {chapter.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="cs-chapters">
          {/* 01 IDEA */}
          <section className="cs-chapter" id="idea" aria-labelledby="cs-idea">
            <Kicker index="01" label="The idea" />
            <h2 id="cs-idea" data-reveal="up">A familiar<br />feeling.</h2>
            <div className="cs-columns">
              <p data-reveal="up">
                JUNO began with a question: what if a digital watch could keep the emotional clarity of the objects we
                grew up with, without feeling locked in the past?
              </p>
              <p data-reveal="up">
                Not retro for the sake of retro. Something direct, legible and quietly expressive, with enough capability
                to belong in everyday life now.
              </p>
            </div>

            <blockquote className="cs-statement" data-scrub="" style={{ ['--n' as string]: words.length }}>
              {words.map((word, index) => (
                <span key={index} style={{ ['--i' as string]: index }}>
                  {word}{' '}
                </span>
              ))}
            </blockquote>

            <div className="cs-brief" data-reveal="up">
              <p className="cs-brief-title">The brief I gave myself</p>
              <ol data-stagger="">
                <li><strong>Make nostalgia useful.</strong> Memory is the hook; utility is the reason to wear it.</li>
                <li><strong>Keep it quiet.</strong> Less outside, more inside. Restraint as the brand.</li>
                <li><strong>Design the whole journey.</strong> Object, identity and store tell one story.</li>
              </ol>
            </div>
          </section>

          {/* 02 OBJECT */}
          <section className="cs-chapter cs-chapter--dark" id="object" aria-labelledby="cs-object">
            <Kicker index="02" label="The object" />
            <h2 id="cs-object" data-reveal="up">Less outside.<br />More inside.</h2>
            <p className="cs-intro" data-reveal="up">
              The M83 builds its identity around a simple case, an honest segmented display, tactile side controls and
              an integrated bracelet. Inside that simplicity sits a full everyday toolkit.
            </p>

            <ul className="cs-principles" data-stagger="">
              {PRINCIPLES.map((item, index) => (
                <li key={item.title}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </li>
              ))}
            </ul>

            <Gallery />

            <div className="cs-interaction">
              <div data-reveal="up">
                <p className="xp-eyebrow">Interaction design</p>
                <h3>The interface has four buttons.</h3>
                <p>
                  Time, stopwatch, countdown, dual time, hourly signal and light all live behind the same four pushers. Mapping them was
                  designed like any screen flow: modes, states, feedback. This is that model, running.
                </p>
              </div>
              <div data-reveal="scale">
                <LcdModule />
              </div>
            </div>
          </section>

          {/* 03 BRAND */}
          <section className="cs-chapter" id="brand" aria-labelledby="cs-brand">
            <Kicker index="03" label="The brand" />
            <h2 id="cs-brand" data-reveal="up">Quiet, on<br />purpose.</h2>
            <p className="cs-intro" data-reveal="up">
              A wide-tracked wordmark, a calm industrial palette and one accent borrowed from the backlight. The voice
              follows the object: short sentences, calm confidence, no jargon.
            </p>

            <div className="cs-wordmark" data-reveal="up" aria-label="JUNO wordmark">
              {'JUNO'.split('').map((letter, index) => (
                <span key={index} aria-hidden="true">{letter}</span>
              ))}
            </div>

            <Palette />
            <p className="cs-hint">Click a swatch to copy its value.</p>

            <TypeSpecimen />

            <ul className="cs-voice" data-stagger="">
              <li>“Less noise. More time.”</li>
              <li>“Quiet outside. Capable inside.”</li>
              <li>“Details make it real.”</li>
            </ul>
          </section>

          {/* 04 FAMILY */}
          <section className="cs-chapter cs-chapter--steel" id="family" aria-labelledby="cs-family">
            <Kicker index="04" label="The family" />
            <h2 id="cs-family" data-reveal="up">Names borrowed<br />from the sky.</h2>
            <p className="cs-intro" data-reveal="up">
              One platform, four personalities. Each model takes its name from a catalogue of the night sky, a small
              reminder of looking up as a kid.
            </p>

            <div className="cs-family" data-stagger="">
              {FAMILY.map((model) => (
                <button
                  key={model.slug}
                  type="button"
                  className="cs-model"
                  data-tilt=""
                  onClick={() => navigate(`/product/${model.slug}`)}
                >
                  <span className="cs-model-media">
                    <img src={productImageBySlug[model.slug]} alt="" loading="lazy" />
                  </span>
                  <strong>{model.code}</strong>
                  <small>{model.ref}</small>
                  <span className="cs-model-note">{model.note}</span>
                  <span className="cs-model-go" aria-hidden="true">View ↗</span>
                </button>
              ))}
            </div>
          </section>

          {/* 05 COMMERCE */}
          <section className="cs-chapter" id="commerce" aria-labelledby="cs-commerce">
            <Kicker index="05" label="The store" />
            <h2 id="cs-commerce" data-reveal="up">A store that<br />tells a story.</h2>
            <p className="cs-intro" data-reveal="up">
              Commerce was designed as part of the narrative, not bolted on after it. Every route below is live: click
              a step to walk the flow.
            </p>

            <ol className="cs-flow" data-reveal="flow">
              {FLOW.map((step, index) => (
                <li key={step.label} style={{ ['--d' as string]: `${index * 110}ms` }}>
                  {step.to ? (
                    <button type="button" onClick={() => navigate(step.to)}>
                      <span className="cs-flow-dot" aria-hidden="true" />
                      <strong>{step.label}</strong>
                      <small>{step.note}</small>
                    </button>
                  ) : (
                    <span className="cs-flow-static">
                      <span className="cs-flow-dot" aria-hidden="true" />
                      <strong>{step.label}</strong>
                      <small>{step.note}</small>
                    </span>
                  )}
                </li>
              ))}
            </ol>

            <div className="cs-decisions" data-stagger="">
              {DECISIONS.map((item, index) => (
                <article key={item.title}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </article>
              ))}
            </div>
          </section>

          {/* 06 CODE */}
          <section className="cs-chapter cs-chapter--dark" id="code" aria-labelledby="cs-code">
            <Kicker index="06" label="The build" />
            <h2 id="cs-code" data-reveal="up">Designed in<br />the browser.</h2>
            <div className="cs-columns">
              <p data-reveal="up">
                The store was prototyped as real software, not as static screens. Designing in code meant states,
                empty carts, errors and motion had to be decided, not implied.
              </p>
              <p data-reveal="up">
                The build was AI-assisted (vibe-coding) and design-led: I set the structure, contracts and states, used
                AI to move fast, then reviewed, tested and refined every screen.
              </p>
            </div>

            <ol className="cs-layers" data-stagger="">
              {LAYERS.map((layer, index) => (
                <li key={layer.name} style={{ ['--w' as string]: `${100 - index * 8}%` }}>
                  <strong>{layer.name}</strong>
                  <span>{layer.detail}</span>
                </li>
              ))}
            </ol>

            <div className="cs-stats">
              <Stat value={4} label="Models in the catalog" />
              <Stat value={7} label="Live routes" />
              <Stat value={6} label="Automated test suites" />
              <Stat value={0} label="Real payments taken" />
            </div>
          </section>

          {/* 07 NEXT */}
          <section className="cs-chapter" id="next" aria-labelledby="cs-next">
            <Kicker index="07" label="What comes next" />
            <h2 id="cs-next" data-reveal="up">From prototype<br />to product.</h2>

            <ul className="cs-next" data-stagger="">
              {NEXT.map((item) => (
                <li key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </li>
              ))}
            </ul>

            <div className="cs-end" data-reveal="up">
              <img src={campaignMedia.onWrist} alt="JUNO M83 worn on a wrist" loading="lazy" />
              <div>
                <h3>Time should feel like yours.</h3>
                <p>See the result as a customer would: the product story first, then the store.</p>
                <div className="cs-end-actions">
                  <button type="button" className="xp-button xp-button--dark" onClick={() => navigate('/')}>
                    Explore M83 <span aria-hidden="true">↗</span>
                  </button>
                  <button type="button" className="xp-button xp-button--ghost" onClick={() => navigate('/collection/digital-time')}>
                    Try the demo store <span aria-hidden="true">↗</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
