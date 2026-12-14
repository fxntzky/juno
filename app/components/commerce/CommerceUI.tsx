import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { CartLine, Money } from '../../../commerce/provider-interface/commerce-provider';
import { productImageBySlug } from '../../../catalog/media-manifest';
import { formatMoney } from '../../lib/money';
import { prefersReducedMotion } from '../../lib/motion';

/* Shared building blocks for cart, checkout and order. */

const STEPS = ['Cart', 'Checkout', 'Confirmation'] as const;

export const CommerceSteps = ({ current }: { current: 0 | 1 | 2 }) => (
  <ol className="cx-steps" aria-label="Purchase progress">
    {STEPS.map((step, index) => (
      <li
        key={step}
        className={index < current ? 'is-done' : index === current ? 'is-current' : undefined}
        aria-current={index === current ? 'step' : undefined}
      >
        <span className="cx-step-dot" aria-hidden="true">
          {index < current ? '✓' : String(index + 1).padStart(2, '0')}
        </span>
        {step}
      </li>
    ))}
  </ol>
);

export const DemoNote = ({ children }: { children: ReactNode }) => (
  <p className="cx-demo-note" role="note">
    <span className="cx-demo-dot" aria-hidden="true" />
    <span>{children}</span>
  </p>
);

export const modelCode = (line: Pick<CartLine, 'name'>) => line.name.replace(/^JUNO\s+/i, '');

export const LineImage = ({ line }: { line: Pick<CartLine, 'slug' | 'thumbnailUrl' | 'name'> }) => {
  const src = productImageBySlug[line.slug] ?? line.thumbnailUrl;
  return <span className="cx-line-image">{src ? <img src={src} alt="" loading="lazy" /> : null}</span>;
};

/* Money that tweens between values, so totals visibly react to changes. */
export const AnimatedMoney = ({ value }: { value: Money }) => {
  const [shown, setShown] = useState(value.amount);
  const from = useRef(value.amount);

  useEffect(() => {
    const start = from.current;
    const end = value.amount;
    if (start === end || prefersReducedMotion()) {
      from.current = end;
      setShown(end);
      return;
    }

    let raf = 0;
    const began = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / 600);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = start + (end - start) * eased;
      from.current = next;
      setShown(next);
      if (t < 1) raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [value.amount]);

  return <>{formatMoney({ currency: value.currency, amount: Math.round(shown * 100) / 100 })}</>;
};

export const SummaryRow = ({ label, children, total = false }: { label: ReactNode; children: ReactNode; total?: boolean }) => (
  <div className={`cx-row ${total ? 'cx-row--total' : ''}`}>
    <dt>{label}</dt>
    <dd>{children}</dd>
  </div>
);
