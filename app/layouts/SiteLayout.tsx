import { useEffect, useRef, type PropsWithChildren } from "react";
import type { AppRoute } from "../routes/AppRouter";
import { TopNav } from "../components/TopNav";
import { PrototypeBadge } from "../components/PrototypeBadge";
import { useScrollReveal, useScrollScene, useTilt } from "../lib/motion";

export const SiteLayout = ({
  currentRoute,
  navigate,
  children,
}: PropsWithChildren<{ currentRoute: AppRoute; navigate: (to: string) => void }>) => {
  const routeKey = JSON.stringify(currentRoute);
  const onCaseStudy = currentRoute.kind === "story";

  // Fade between routes, but not on first paint (the home has its own preloader).
  const firstPaint = useRef(true);
  useEffect(() => {
    firstPaint.current = false;
  }, []);

  useScrollReveal(routeKey);
  useScrollScene(routeKey);
  useTilt();

  return (
    <div className="site-shell">
      <TopNav currentRoute={currentRoute} navigate={navigate} />
      <main className="site-main">
        <div className={`xp-route ${firstPaint.current ? "" : "xp-route--enter"}`} key={routeKey}>
          {children}
        </div>
      </main>
      <footer className="site-footer">
        <p>JUNO · A product & UX/UI design case study · Designed in Argentina</p>
        {onCaseStudy ? null : (
          <button type="button" className="xp-link" onClick={() => navigate("/case-study")}>
            Read the case study <span aria-hidden="true">↗</span>
          </button>
        )}
      </footer>
      <PrototypeBadge navigate={navigate} onCaseStudy={onCaseStudy} />
    </div>
  );
};
