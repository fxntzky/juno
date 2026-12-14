import { useEffect, useRef, useState } from 'react';

/* A quiet, always-available explanation of what this site is. */
export const PrototypeBadge = ({
  navigate,
  onCaseStudy,
}: {
  navigate: (to: string) => void;
  onCaseStudy: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    const onPointer = (event: PointerEvent) => {
      if (!panelRef.current?.contains(event.target as Node)) setOpen(false);
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);

    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  return (
    <div className={`xp-proto ${open ? 'is-open' : ''}`} ref={panelRef}>
      <div className="xp-proto-card" id="xp-proto-card" role="dialog" aria-label="About this prototype" hidden={!open}>
        <p className="xp-proto-eyebrow">Design case study</p>
        <p className="xp-proto-title">This watch doesn’t exist. Yet.</p>
        <p>
          JUNO is a fictional brand designed end to end: the object, the identity, the store and the
          front-end that runs it. Nothing is for sale, no payment is taken, nothing ships.
        </p>
        <ol className="xp-proto-steps" aria-label="Process">
          {['Idea', 'Object', 'Brand', 'Store', 'Code'].map((step, index) => (
            <li key={step} style={{ ['--d' as string]: `${index * 60}ms` }}>
              {step}
            </li>
          ))}
        </ol>
        {onCaseStudy ? (
          <button type="button" className="xp-proto-cta" onClick={() => { setOpen(false); navigate('/'); }}>
            Explore the product <span aria-hidden="true">↗</span>
          </button>
        ) : (
          <button type="button" className="xp-proto-cta" onClick={() => { setOpen(false); navigate('/case-study'); }}>
            Read the case study <span aria-hidden="true">↗</span>
          </button>
        )}
      </div>

      <button
        type="button"
        className="xp-proto-pill"
        aria-expanded={open}
        aria-controls="xp-proto-card"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="xp-proto-dot" aria-hidden="true" />
        {open ? 'Close' : 'Prototype · Not for sale'}
      </button>
    </div>
  );
};
