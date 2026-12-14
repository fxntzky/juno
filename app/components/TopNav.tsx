import { useEffect, useRef, useState } from 'react';
import { useCart } from '../providers/CartProvider';
import type { AppRoute } from '../routes/AppRouter';
import { useActiveSection } from '../lib/motion';

type Props = {
  currentRoute: AppRoute;
  navigate: (to: string) => void;
};

/*
 * Navigation model
 * - One global bar, identical on every route: JUNO · Watches · Case study · Cart.
 * - On the home, an M83 bar appears only after the hero, with scroll-spy.
 * - Scrolling down hides the global bar; scrolling up brings it back.
 */

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'design-notes', label: 'Design' },
  { id: 'functions', label: 'Functions' },
  { id: 'specifications', label: 'Specs' },
] as const;

const SECTION_IDS = [...SECTIONS.map((section) => section.id), 'buy'];

const TOP_ZONE = 90;
const DELTA = 8;

export const TopNav = ({ currentRoute, navigate }: Props) => {
  const { itemCount } = useCart();
  const onHome = currentRoute.kind === 'home';

  const active = useActiveSection(onHome ? SECTION_IDS : []);

  const [hidden, setHidden] = useState(false);
  const [pastHero, setPastHero] = useState(false);

  // Direction-aware visibility, reset on every route change.
  useEffect(() => {
    setHidden(false);
    let last = window.scrollY;
    let raf = 0;

    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const heroEnd = (document.querySelector('.xp-hero')?.getBoundingClientRect().bottom ?? 0) + y;

      setPastHero(onHome && y > heroEnd - 140);

      if (y < TOP_ZONE) setHidden(false);
      else if (y > last + DELTA) setHidden(true);
      else if (y < last - DELTA) setHidden(false);
      else return;

      last = y;
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [onHome, currentRoute]);

  // Cart count bumps whenever it changes, never on first paint.
  const [bump, setBump] = useState(0);
  const previousCount = useRef(itemCount);
  useEffect(() => {
    if (previousCount.current !== itemCount) {
      setBump((value) => value + 1);
      setHidden(false);
    }
    previousCount.current = itemCount;
  }, [itemCount]);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const showLocal = onHome && pastHero;

  const links = [
    { label: 'Watches', to: '/collection/digital-time', current: currentRoute.kind === 'collection' || currentRoute.kind === 'product' },
    { label: 'Case study', to: '/case-study', current: currentRoute.kind === 'story' },
  ];

  return (
    <header className={`xp-header ${hidden ? 'is-hidden' : ''} ${showLocal ? 'has-local' : ''}`}>
      <div className="xp-global-nav">
        <button
          type="button"
          className="xp-brand"
          aria-label="JUNO home"
          aria-current={onHome ? 'page' : undefined}
          onClick={() => (onHome ? window.scrollTo({ top: 0, behavior: 'smooth' }) : navigate('/'))}
        >
          JUNO
        </button>

        <nav className="xp-global-links" aria-label="Primary navigation">
          {links.map((link) => (
            <button
              key={link.to}
              type="button"
              className="xp-nav-link"
              aria-current={link.current ? 'page' : undefined}
              onClick={() => navigate(link.to)}
            >
              {link.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          className="xp-cart-link"
          onClick={() => navigate('/cart')}
          aria-label={`Cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
          aria-current={currentRoute.kind === 'cart' ? 'page' : undefined}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8Z" />
            <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
          </svg>
          <span className="xp-cart-label">Cart</span>
          <span className={`xp-cart-count ${bump ? 'is-bumping' : ''} ${itemCount ? '' : 'is-empty'}`} key={bump}>
            {itemCount}
          </span>
        </button>
      </div>

      {onHome ? (
        <div className="xp-local-wrap" aria-hidden={!showLocal}>
          <nav className="xp-product-nav" aria-label="M83 sections">
            <button type="button" className="xp-local-title" tabIndex={showLocal ? 0 : -1} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              M83 <span>Digital Time</span>
            </button>

            <div className="xp-local-links">
              {SECTIONS.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  tabIndex={showLocal ? 0 : -1}
                  className={active === section.id ? 'is-active' : undefined}
                  aria-current={active === section.id ? 'location' : undefined}
                  onClick={() => scrollTo(section.id)}
                >
                  {section.label}
                </button>
              ))}
            </div>

            <button type="button" tabIndex={showLocal ? 0 : -1} className={`xp-subnav-buy ${active === 'buy' ? 'is-active' : ''}`} onClick={() => scrollTo('buy')}>
              Buy
            </button>
          </nav>
        </div>
      ) : null}

      <span className="xp-progress" aria-hidden="true" />
    </header>
  );
};
