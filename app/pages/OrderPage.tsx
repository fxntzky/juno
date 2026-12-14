import { useEffect, useState } from "react";
import type { OrderSnapshot } from "../../commerce/provider-interface/commerce-provider";
import { formatMoney } from "../lib/money";
import { useCommerceServices } from "../providers/CommerceProviderContext";
import { CommerceSteps, DemoNote, LineImage, SummaryRow, modelCode } from "../components/commerce/CommerceUI";

export const OrderPage = ({ orderId, navigate }: { orderId: string; navigate: (to: string) => void }) => {
  const { checkoutService } = useCommerceServices();
  const [order, setOrder] = useState<OrderSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    checkoutService
      .getOrder(orderId)
      .then((next) => {
        if (!active) {
          return;
        }

        if (!next) {
          setError("Demo order not found. Sample orders disappear when the page is reloaded.");
          setOrder(null);
          return;
        }

        setOrder(next);
      })
      .catch((caught) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : "Unable to load order");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [checkoutService, orderId]);

  if (loading) {
    return <section className="cx-page cx-state">Loading order…</section>;
  }

  if (!order) {
    return (
      <section className="cx-page cx-state">
        <p className="cx-error" role="alert">{error ?? "Order not found."}</p>
        <button type="button" className="xp-button xp-button--dark" onClick={() => navigate("/")}>
          Back to JUNO <span aria-hidden="true">↗</span>
        </button>
      </section>
    );
  }

  const created = new Date(order.createdAtIso);

  return (
    <section className="cx-page cx-order" aria-labelledby="cx-order-title">
      <CommerceSteps current={2} />

      <header className="cx-confirm">
        <svg className="cx-check" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="30" />
          <path d="M19 33 l9 9 l17 -19" />
        </svg>
        <div>
          <p className="xp-eyebrow cx-in" style={{ ["--d" as string]: "350ms" }}>Demo order · {order.orderNumber}</p>
          <h1 id="cx-order-title" className="cx-in" style={{ ["--d" as string]: "450ms" }}>
            It’s yours.
            <br />
            <em>In theory.</em>
          </h1>
          <p className="cx-lede cx-in" style={{ ["--d" as string]: "560ms" }}>
            Created {created.toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" })} at{" "}
            {created.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}. The flow ran end to end;
            no charge, shipment or email took place. This order disappears when you reload.
          </p>
        </div>
      </header>

      <div className="cx-order-grid" data-stagger="">
        <section className="cx-card" aria-labelledby="cx-order-items">
          <h2 id="cx-order-items">Items</h2>
          <ul className="cx-mini-lines">
            {order.lines.map((line) => (
              <li key={line.lineId}>
                <LineImage line={line} />
                <span>
                  <strong>{modelCode(line)}</strong>
                  <small>{line.quantity} × {formatMoney(line.unitPrice)}</small>
                </span>
                <span>{formatMoney(line.lineTotal)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="cx-card" aria-labelledby="cx-order-ship">
          <h2 id="cx-order-ship">Delivery · sample</h2>
          <address>
            {order.shippingAddress.firstName} {order.shippingAddress.lastName}
            <br />
            {order.shippingAddress.line1}
            <br />
            {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}
            <br />
            {order.shippingAddress.country}
          </address>
          <p className="cx-fixture-caption">{order.shippingOption.label} · about {order.shippingOption.etaDays} days</p>
        </section>

        <section className="cx-card" aria-labelledby="cx-order-totals">
          <h2 id="cx-order-totals">Simulated totals</h2>
          <dl>
            <SummaryRow label="Subtotal">{formatMoney(order.subtotal)}</SummaryRow>
            <SummaryRow label="Shipping">{formatMoney(order.shippingTotal)}</SummaryRow>
            <SummaryRow label="Tax">{formatMoney(order.taxTotal)}</SummaryRow>
            <SummaryRow label="Total" total>{formatMoney(order.total)}</SummaryRow>
          </dl>
        </section>
      </div>

      <div className="cx-order-end" data-reveal="up">
        <DemoNote>You just walked the whole store: discover, decide, check out, confirm.</DemoNote>
        <div className="cx-order-actions">
          <button type="button" className="xp-button xp-button--dark" onClick={() => navigate("/")}>
            Back to JUNO <span aria-hidden="true">↗</span>
          </button>
          <button type="button" className="xp-button xp-button--ghost" onClick={() => navigate("/case-study#commerce")}>
            How the store was designed <span aria-hidden="true">↗</span>
          </button>
        </div>
      </div>
    </section>
  );
};
