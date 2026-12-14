import { useEffect, useMemo, useState } from 'react';
import type { ProductSummary } from '../../commerce/provider-interface/commerce-provider';
import { productGalleryBySlug, productImageBySlug } from '../../catalog/media-manifest';
import { formatMoney } from '../lib/money';
import { useCart } from '../providers/CartProvider';
import { useCommerceServices } from '../providers/CommerceProviderContext';

/*
 * Digital Time — the product family page.
 * One platform, four characters: the page is organised around what makes
 * each model different (its display), then lets people compare and buy.
 * Specifications are concept values, not certified hardware claims.
 */

type Tech = 'lcd' | 'led' | 'eink';

type Model = {
  slug: string;
  code: string;
  ref: string;
  refNote: string;
  character: string;
  tagline: string;
  tech: Tech;
  display: string;
  readout: string;
  swatch: string;
  glow: string;
  profile: string;
  strap: string;
  bestFor: string;
};

const MODELS: Model[] = [
  {
    slug: 'junom83',
    code: 'M83',
    ref: 'Messier 83',
    refNote: 'The Southern Pinwheel',
    character: 'The reference',
    tagline: 'Bold segmented numerals, balanced symmetry, a cyan backlight. The watch the whole family is measured against.',
    tech: 'lcd',
    display: 'Segmented LCD',
    readout: 'Grey on silver, cyan backlight',
    swatch: '#c7c9c1',
    glow: 'rgba(110, 205, 210, .35)',
    profile: 'Balanced square',
    strap: 'Integrated steel links',
    bestFor: 'Every day, every outfit',
  },
  {
    slug: 'junom64',
    code: 'M64',
    ref: 'Messier 64',
    refNote: 'The Black Eye galaxy',
    character: 'The quiet one',
    tagline: 'A compact case and a red LED that only speaks when asked. Calm proportions, matte finishes, nothing extra.',
    tech: 'led',
    display: 'Red LED',
    readout: 'Red on black glass',
    swatch: '#ff3b2f',
    glow: 'rgba(255, 59, 47, .32)',
    profile: 'Compact',
    strap: 'Integrated steel links',
    bestFor: 'Smaller wrists, low-key looks',
  },
  {
    slug: 'junom31',
    code: 'M31',
    ref: 'Messier 31',
    refNote: 'Andromeda, the nearest neighbour',
    character: 'The everyday',
    tagline: 'A slim profile and cyan digits with vertical rhythm. Light on the wrist, precise at a glance.',
    tech: 'led',
    display: 'Cyan LED',
    readout: 'Cyan on black glass',
    swatch: '#38d9ee',
    glow: 'rgba(56, 217, 238, .3)',
    profile: 'Slim',
    strap: 'Steel links',
    bestFor: 'All-day wear, under a cuff',
  },
  {
    slug: 'junob612',
    code: 'B612',
    ref: 'Asteroid B-612',
    refNote: 'A small planet for a small prince',
    character: 'The playful one',
    tagline: 'A sculpted case, a paper-like display and a leather strap. Date, weather and battery, read like a page.',
    tech: 'eink',
    display: 'E-ink',
    readout: 'Black on paper white',
    swatch: '#e8e5da',
    glow: 'rgba(232, 229, 218, .22)',
    profile: 'Bold, wide bezel',
    strap: 'Black leather',
    bestFor: 'Statement wear, evenings',
  },
];

const TECH_LABEL: Record<Tech, string> = { lcd: 'LCD', led: 'LED', eink: 'E-ink' };
const FILTERS: Array<{ id: 'all' | Tech; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'lcd', label: 'LCD' },
  { id: 'led', label: 'LED' },
  { id: 'eink', label: 'E-ink' },
];

const SHARED = ['Four side pushers', 'Stopwatch', 'Countdown', 'Dual time', 'Auto calendar', 'Hourly signal'];

const COMPARE_ROWS: Array<{ label: string; get: (m: Model) => string }> = [
  { label: 'Character', get: (m) => m.character },
  { label: 'Display', get: (m) => m.display },
  { label: 'Readout', get: (m) => m.readout },
  { label: 'Profile', get: (m) => m.profile },
  { label: 'Strap', get: (m) => m.strap },
  { label: 'Best for', get: (m) => m.bestFor },
];

/* ---------- Quick add ---------- */

const useQuickAdd = (products: ProductSummary[]) => {
  const { addToCart, cart } = useCart();
  const [state, setState] = useState<Record<string, 'adding' | 'added' | undefined>>({});

  const canAdd = (product?: ProductSummary) => {
    if (!product) return false;
    const inCart = cart?.lines.find((line) => line.productId === product.id)?.quantity ?? 0;
    return product.availability.sellable !== false && product.inventory.quantity - inCart > 0;
  };

  const add = async (slug: string) => {
    const product = products.find((p) => p.slug === slug);
    if (!product || !canAdd(product)) return;
    setState((s) => ({ ...s, [slug]: 'adding' }));
    try {
      await addToCart({ productId: product.id, quantity: 1 });
      setState((s) => ({ ...s, [slug]: 'added' }));
      window.setTimeout(() => setState((s) => ({ ...s, [slug]: undefined })), 1800);
    } catch {
      setState((s) => ({ ...s, [slug]: undefined }));
    }
  };

  return { state, add, canAdd };
};

const AddButton = ({
  slug,
  code,
  product,
  quick,
  variant,
}: {
  slug: string;
  code: string;
  product?: ProductSummary;
  quick: ReturnType<typeof useQuickAdd>;
  variant: 'chip' | 'full';
}) => {
  const status = quick.state[slug];
  const available = quick.canAdd(product);
  return (
    <button
      type="button"
      className={`wt-add wt-add--${variant} ${status === 'added' ? 'is-added' : ''}`}
      disabled={!available || status === 'adding'}
      onClick={() => void quick.add(slug)}
      aria-label={variant === 'chip' ? `Add ${code} to demo cart` : undefined}
    >
      {status === 'added' ? (
        <>
          Added <span aria-hidden="true">✓</span>
        </>
      ) : status === 'adding' ? (
        'Adding…'
      ) : !available ? (
        'Unavailable'
      ) : variant === 'chip' ? (
        <>
          <span aria-hidden="true">+</span> Add
        </>
      ) : (
        <>
          Add to demo cart <span aria-hidden="true">+</span>
        </>
      )}
    </button>
  );
};

/* ---------- Model chapter with its own gallery ---------- */

const ModelChapter = ({
  model,
  index,
  product,
  quick,
  navigate,
}: {
  model: Model;
  index: number;
  product?: ProductSummary;
  quick: ReturnType<typeof useQuickAdd>;
  navigate: (to: string) => void;
}) => {
  const gallery = (productGalleryBySlug[model.slug] ?? []).slice(0, 4);
  const [active, setActive] = useState(0);
  const image = gallery[active];

  return (
    <article
      className={`wt-chapter ${index % 2 ? 'wt-chapter--flip' : ''}`}
      id={model.code.toLowerCase()}
      style={{ '--glow': model.glow, '--swatch': model.swatch } as React.CSSProperties}
      aria-labelledby={`wt-${model.slug}-title`}
    >
      <div className="wt-chapter-media" data-reveal="mask">
        {image ? (
          <img key={image.url} className="wt-chapter-image xp-swap-in" src={image.url} alt={image.alt} loading="lazy" />
        ) : null}
        <div className="wt-chapter-thumbs" role="group" aria-label={`${model.code} photographs`}>
          {gallery.map((item, i) => (
            <button
              type="button"
              key={item.url}
              className={i === active ? 'is-active' : ''}
              aria-pressed={i === active}
              aria-label={`Show ${item.alt}`}
              onClick={() => setActive(i)}
            >
              <img src={item.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      </div>

      <div className="wt-chapter-copy">
        <p className="wt-chapter-index" data-reveal="up">
          <span>{String(index + 1).padStart(2, '0')}</span> / 04 · {model.character}
        </p>
        <h2 id={`wt-${model.slug}-title`} data-reveal="up">
          {model.code}
        </h2>
        <p className="wt-chapter-ref" data-reveal="up">
          Named after {model.ref}. <span>{model.refNote}.</span>
        </p>
        <p className="wt-chapter-tagline" data-reveal="up">
          {model.tagline}
        </p>

        <dl className="wt-chapter-specs" data-stagger="">
          <div>
            <dt>Display</dt>
            <dd>
              <i className="wt-swatch" aria-hidden="true" /> {model.display}
            </dd>
          </div>
          <div>
            <dt>Readout</dt>
            <dd>{model.readout}</dd>
          </div>
          <div>
            <dt>Profile</dt>
            <dd>{model.profile}</dd>
          </div>
          <div>
            <dt>Strap</dt>
            <dd>{model.strap}</dd>
          </div>
        </dl>

        <div className="wt-chapter-buy" data-reveal="up">
          <p className="wt-price">
            {product ? formatMoney(product.currentPrice) : '—'}
            <span>Illustrative price</span>
          </p>
          <div className="wt-chapter-actions">
            <button type="button" className="xp-button xp-button--light" onClick={() => navigate(`/product/${model.slug}`)}>
              Explore {model.code} <span aria-hidden="true">↗</span>
            </button>
            <AddButton slug={model.slug} code={model.code} product={product} quick={quick} variant="full" />
          </div>
        </div>
      </div>
    </article>
  );
};

/* ---------- Page ---------- */

export const CollectionPage = ({ collectionId, navigate }: { collectionId: 'digital-time' | 'analog-time'; navigate: (to: string) => void }) => {
  const { catalogService } = useCommerceServices();
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | Tech>('all');
  const [focus, setFocus] = useState<string | null>(null);
  const quick = useQuickAdd(products);

  useEffect(() => {
    let live = true;
    catalogService
      .listProductsByCollection(collectionId)
      .then((items) => {
        if (live) setProducts(items);
      })
      .catch((caught) => {
        if (live) setError(caught instanceof Error ? caught.message : 'Could not load collection.');
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [catalogService, collectionId]);

  const bySlug = useMemo(() => Object.fromEntries(products.map((p) => [p.slug, p])), [products]);
  const lowest = useMemo(
    () => products.reduce<ProductSummary | null>((min, p) => (!min || p.currentPrice.amount < min.currentPrice.amount ? p : min), null),
    [products],
  );
  const matches = (m: Model) => filter === 'all' || m.tech === filter;
  const matchCount = MODELS.filter(matches).length;

  const jump = (code: string) => {
    document.getElementById(code.toLowerCase())?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="wt-page">
      {/* ---------- Heading ---------- */}
      <header className="wt-head">
        <div className="wt-head-copy">
          <p className="xp-eyebrow" data-reveal="up">
            JUNO / Product family
          </p>
          <h1 data-reveal="up">Digital Time.</h1>
          <p className="wt-lede" data-reveal="up">
            One platform, four characters. The same module and the same four pushers, dressed in three display
            technologies. Pick the one that sounds like you.
          </p>
        </div>
        <dl className="wt-facts" data-stagger="">
          <div>
            <dt>Models</dt>
            <dd>4</dd>
          </div>
          <div>
            <dt>Display technologies</dt>
            <dd>3</dd>
          </div>
          <div>
            <dt>Shared platform</dt>
            <dd>1</dd>
          </div>
          <div>
            <dt>From</dt>
            <dd>{lowest ? formatMoney(lowest.currentPrice).replace(/\.00$/, '') : '—'}</dd>
          </div>
        </dl>
      </header>

      {/* ---------- Lineup ---------- */}
      <section className="wt-lineup-wrap" aria-labelledby="wt-lineup-title">
        <div className="wt-toolbar">
          <h2 id="wt-lineup-title" className="wt-toolbar-title">
            The lineup
          </h2>
          <div className="wt-filters" role="group" aria-label="Highlight by display technology">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                className={filter === f.id ? 'is-active' : ''}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
                <small>{f.id === 'all' ? MODELS.length : MODELS.filter((m) => m.tech === f.id).length}</small>
              </button>
            ))}
          </div>
          <p className="wt-filter-status" aria-live="polite">
            {filter === 'all' ? 'Showing all four models' : `${matchCount} ${TECH_LABEL[filter]} model${matchCount > 1 ? 's' : ''}`}
          </p>
        </div>

        {loading ? <p className="xp-state">Loading collection…</p> : null}
        {error ? (
          <p className="xp-state" role="alert">
            {error}
          </p>
        ) : null}

        <ul className="wt-lineup" data-stagger="">
          {MODELS.map((model, index) => {
            const product = bySlug[model.slug];
            const gallery = productGalleryBySlug[model.slug] ?? [];
            const alt = gallery[1]?.url;
            const muted = !matches(model);
            return (
              <li
                key={model.slug}
                // State lives in a data attribute: the reveal system owns this element's classes.
                className="wt-card"
                data-muted={muted || undefined}
                style={{ '--glow': model.glow, '--swatch': model.swatch } as React.CSSProperties}
                aria-hidden={muted || undefined}
              >
                <button
                  type="button"
                  className="wt-card-media"
                  data-tilt=""
                  tabIndex={muted ? -1 : undefined}
                  onClick={() => navigate(`/product/${model.slug}`)}
                  aria-label={`Explore JUNO ${model.code}`}
                >
                  <img className="wt-card-img" src={productImageBySlug[model.slug] ?? product?.thumbnailUrl} alt="" loading="lazy" />
                  {alt ? <img className="wt-card-img wt-card-img--alt" src={alt} alt="" loading="lazy" /> : null}
                  <span className="wt-card-index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="wt-card-tech">
                    <i className="wt-swatch" aria-hidden="true" />
                    {TECH_LABEL[model.tech]}
                  </span>
                  <span className="wt-card-character">{model.character}</span>
                </button>
                <div className="wt-card-info">
                  <div>
                    <h3>JUNO {model.code}</h3>
                    <p>{model.display}</p>
                  </div>
                  <div className="wt-card-price">
                    <strong>{product ? formatMoney(product.currentPrice) : '—'}</strong>
                    <AddButton slug={model.slug} code={model.code} product={product} quick={quick} variant="chip" />
                  </div>
                </div>
                <button type="button" className="wt-card-more" tabIndex={muted ? -1 : undefined} onClick={() => jump(model.code)}>
                  Read the story <span aria-hidden="true">↓</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------- One chapter per model ---------- */}
      <section className="wt-chapters" aria-label="The four models">
        {MODELS.map((model, index) => (
          <ModelChapter
            key={model.slug}
            model={model}
            index={index}
            product={bySlug[model.slug]}
            quick={quick}
            navigate={navigate}
          />
        ))}
      </section>

      {/* ---------- Compare ---------- */}
      <section className="wt-compare" aria-labelledby="wt-compare-title">
        <div className="wt-compare-head">
          <p className="xp-eyebrow" data-reveal="up">
            Side by side
          </p>
          <h2 id="wt-compare-title" data-reveal="up">
            Compare the family.
          </h2>
        </div>
        <div className="wt-compare-scroll" data-reveal="up" onMouseLeave={() => setFocus(null)}>
          <table>
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Feature</span>
                </th>
                {MODELS.map((m) => (
                  <th
                    scope="col"
                    key={m.slug}
                    className={focus === m.slug ? 'is-focus' : ''}
                    onMouseEnter={() => setFocus(m.slug)}
                    style={{ '--swatch': m.swatch } as React.CSSProperties}
                  >
                    <button type="button" className="wt-compare-model" onClick={() => navigate(`/product/${m.slug}`)}>
                      <img src={productImageBySlug[m.slug]} alt="" loading="lazy" />
                      <span>{m.code}</span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  {MODELS.map((m) => (
                    <td key={m.slug} className={focus === m.slug ? 'is-focus' : ''} onMouseEnter={() => setFocus(m.slug)}>
                      {row.label === 'Display' ? <i className="wt-swatch" style={{ '--swatch': m.swatch } as React.CSSProperties} aria-hidden="true" /> : null}
                      {row.get(m)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="wt-compare-price">
                <th scope="row">Price</th>
                {MODELS.map((m) => (
                  <td key={m.slug} className={focus === m.slug ? 'is-focus' : ''} onMouseEnter={() => setFocus(m.slug)}>
                    <strong>{bySlug[m.slug] ? formatMoney(bySlug[m.slug].currentPrice) : '—'}</strong>
                    <AddButton slug={m.slug} code={m.code} product={bySlug[m.slug]} quick={quick} variant="chip" />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ---------- Shared platform ---------- */}
      <section className="wt-platform" aria-labelledby="wt-platform-title">
        <div>
          <p className="xp-eyebrow" data-reveal="up">
            Inside every model
          </p>
          <h2 id="wt-platform-title" data-reveal="up">
            One platform.
            <br />
            Four characters.
          </h2>
          <p className="wt-platform-copy" data-reveal="up">
            Every JUNO shares the same digital module and the same interaction model, so learning one means knowing
            them all. What changes is how the time is drawn and how the case sits on the wrist.
          </p>
          <button type="button" className="wt-link" data-reveal="up" onClick={() => navigate('/case-study#family')}>
            How the family was designed <span aria-hidden="true">↗</span>
          </button>
        </div>
        <ul className="wt-shared" data-stagger="">
          {SHARED.map((item, i) => (
            <li key={item}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              {item}
            </li>
          ))}
        </ul>
      </section>

      <p className="wt-disclaimer">
        Concept collection. Names, specifications and prices are illustrative. No real payment or shipping.
      </p>
    </div>
  );
};
