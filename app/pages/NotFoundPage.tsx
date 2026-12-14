export const NotFoundPage = ({ navigate }: { navigate: (to: string) => void }) => (
  <section className="cx-page cx-empty" aria-labelledby="cx-404">
    <p className="xp-eyebrow">Error 404</p>
    <h1 id="cx-404">
      Lost in
      <br />
      <em>time.</em>
    </h1>
    <p className="cx-lede">This page is not part of the JUNO prototype.</p>
    <button type="button" className="xp-button xp-button--dark" onClick={() => navigate('/')}>
      Back to JUNO <span aria-hidden="true">↗</span>
    </button>
  </section>
);
