import { useState } from 'react';
import { productImageBySlug } from '../../catalog/media-manifest';
import { formatMoney } from '../lib/money';
import { useCart } from '../providers/CartProvider';
import { AnimatedMoney, CommerceSteps, DemoNote, LineImage, SummaryRow, modelCode } from '../components/commerce/CommerceUI';

const ESTIMATED_SHIPPING = 12;
const REMOVE_MS = 380;

const MODELS = [
  { slug: 'junom83', code: 'M83' },
  { slug: 'junom64', code: 'M64' },
  { slug: 'junom31', code: 'M31' },
  { slug: 'junob612', code: 'B612' },
];

export const CartPage = ({ navigate }: { navigate: (to: string) => void }) => {
  const { cart, cartLoading, updateCartLine, removeCartLine, clearCart } = useCart();
  const [error, setError] = useState<string | null>(null);
  const [busyLine, setBusyLine] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<Set<string>>(() => new Set());

  const hasItems = (cart?.lines.length ?? 0) > 0;
  const disabled = cartLoading || !hasItems;
  const shipping = { currency: 'USD' as const, amount: hasItems ? ESTIMATED_SHIPPING : 0 };

  const handleQty = async (lineId: string, quantity: number) => {
    setBusyLine(lineId);
    setError(null);
    try {
      await updateCartLine({ lineId, quantity });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update this item.');
    } finally {
      setBusyLine(null);
    }
  };

  // Let the line fold away before it leaves the cart.
  const handleRemove = async (lineId: string) => {
    setBusyLine(lineId);
    setError(null);
    setLeaving((set) => new Set(set).add(lineId));
    await new Promise((resolve) => window.setTimeout(resolve, REMOVE_MS));
    try {
      await removeCartLine({ lineId });
    } catch (caught) {
      setLeaving((set) => {
        const next = new Set(set);
        next.delete(lineId);
        return next;
      });
      setError(caught instanceof Error ? caught.message : 'Unable to remove this item.');
    } finally {
      setBusyLine(null);
    }
  };

  const handleClear = async () => {
    setError(null);
    if (cart) setLeaving(new Set(cart.lines.map((line) => line.lineId)));
    await new Promise((resolve) => window.setTimeout(resolve, REMOVE_MS));
    try {
      await clearCart();
    } catch (caught) {
      setLeaving(new Set());
      setError(caught instanceof Error ? caught.message : 'Unable to clear the cart.');
    }
  };

  if (cartLoading && !cart) {
    return <section className="cx-page cx-state">Loading your cart…</section>;
  }

  if (!hasItems) {
    return (
      <section className="cx-page cx-empty" aria-labelledby="cx-empty-title">
        <CommerceSteps current={0} />
        <p className="xp-eyebrow" data-reveal="up">Your cart</p>
        <h1 id="cx-empty-title" data-reveal="up">
          Nothing here.
          <br />
          <em>Yet.</em>
        </h1>
        <p className="cx-lede" data-reveal="up">Choose a model from Digital Time and it will wait for you here.</p>

        <div className="cx-empty-models" data-stagger="">
          {MODELS.map((model) => (
            <button key={model.slug} type="button" data-tilt="" onClick={() => navigate(`/product/${model.slug}`)}>
              <img src={productImageBySlug[model.slug]} alt="" loading="lazy" />
              <span>
                {model.code} <i aria-hidden="true">↗</i>
              </span>
            </button>
          ))}
        </div>

        <button type="button" className="xp-button xp-button--dark" onClick={() => navigate('/collection/digital-time')}>
          Explore the collection <span aria-hidden="true">↗</span>
        </button>
      </section>
    );
  }

  return (
    <section className="cx-page" aria-labelledby="cx-cart-title">
      <CommerceSteps current={0} />

      <header className="cx-head">
        <p className="xp-eyebrow">Your cart</p>
        <h1 id="cx-cart-title">
          Your selection<span className="cx-count">{cart?.itemCount}</span>
        </h1>
      </header>

      <div className="cx-layout">
        <ul className="cx-lines" aria-label="Items in your cart">
          {cart?.lines.map((line, index) => (
            <li
              key={line.lineId}
              className={`cx-line ${leaving.has(line.lineId) ? 'is-leaving' : ''}`}
              style={{ ['--d' as string]: `${index * 80}ms` }}
            >
              <button type="button" className="cx-line-media" onClick={() => navigate(`/product/${line.slug}`)} aria-label={`View ${line.name}`}>
                <LineImage line={line} />
              </button>

              <div className="cx-line-info">
                <p className="cx-line-kicker">JUNO / Digital Time</p>
                <h2>{modelCode(line)}</h2>
                <p className="cx-line-unit">{formatMoney(line.unitPrice)} each</p>

                <div className="cx-line-actions">
                  <div className="xp-quantity-control" aria-label={`Quantity for ${line.name}`}>
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={busyLine === line.lineId || line.quantity <= 1}
                      onClick={() => void handleQty(line.lineId, line.quantity - 1)}
                    >
                      −
                    </button>
                    <span aria-live="polite" key={line.quantity} className="xp-qty-value">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={busyLine === line.lineId}
                      onClick={() => void handleQty(line.lineId, line.quantity + 1)}
                    >
                      +
                    </button>
                  </div>

                  <button type="button" className="xp-link cx-remove" disabled={busyLine === line.lineId} onClick={() => void handleRemove(line.lineId)}>
                    Remove
                  </button>
                </div>
              </div>

              <strong className="cx-line-total">
                <AnimatedMoney value={line.lineTotal} />
              </strong>
            </li>
          ))}
        </ul>

        <aside className="cx-summary" aria-labelledby="cx-summary-title">
          <p className="cx-summary-kicker" id="cx-summary-title">
            Summary
          </p>
          <dl>
            <SummaryRow label={`Items · ${cart?.itemCount ?? 0}`}>
              <AnimatedMoney value={cart?.subtotal ?? { currency: 'USD', amount: 0 }} />
            </SummaryRow>
            <SummaryRow label="Estimated shipping">{formatMoney(shipping)}</SummaryRow>
            <SummaryRow label="Estimated total" total>
              <AnimatedMoney value={{ currency: 'USD', amount: (cart?.subtotal.amount ?? 0) + shipping.amount }} />
            </SummaryRow>
          </dl>

          <button type="button" className="xp-button xp-button--dark cx-primary" disabled={disabled} onClick={() => navigate('/checkout')}>
            Continue to checkout <span aria-hidden="true">↗</span>
          </button>
          <button type="button" className="xp-link cx-clear" disabled={disabled} onClick={() => void handleClear()}>
            Clear cart
          </button>

          <DemoNote>Demo store. Prices are illustrative; nothing is charged or shipped.</DemoNote>
        </aside>
      </div>

      {error ? (
        <p className="cx-error" role="alert">
          {error}
        </p>
      ) : null}

      <button type="button" className="cx-back" onClick={() => navigate('/collection/digital-time')}>
        <span aria-hidden="true">←</span> Keep exploring
      </button>
    </section>
  );
};
