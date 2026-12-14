import { useEffect, useMemo, useRef, useState } from "react";
import type { CheckoutPaymentInput, CheckoutSnapshot, ShippingAddress, ShippingOption } from "../../commerce/provider-interface/commerce-provider";
import { formatMoney } from "../lib/money";
import { emitCommerceEvent } from "../lib/analytics";
import { validateCheckoutInput } from "../lib/checkoutValidation";
import { useCart } from "../providers/CartProvider";
import { useCommerceServices } from "../providers/CommerceProviderContext";
import { AnimatedMoney, CommerceSteps, DemoNote, LineImage, SummaryRow, modelCode } from "../components/commerce/CommerceUI";

const STAGES = ["Opening checkout", "Adding address", "Setting delivery", "Simulating payment", "Placing order"] as const;

// Internal demo fixtures. Visitors are never asked to supply or edit personal/payment data.
const DEMO_EMAIL = "visitor@example.com";

const DEMO_ADDRESS: ShippingAddress = {
  firstName: "Demo",
  lastName: "Visitor",
  line1: "123 Sample Street",
  city: "Demo City",
  state: "CA",
  postalCode: "90001",
  country: "US",
};

const DEMO_PAYMENT: CheckoutPaymentInput = {
  cardholderName: "JUNO DEMO",
  cardNumber: "4111111111111111",
  expiryMonth: "12",
  expiryYear: "99",
  cvv: "123",
};

export const CheckoutPage = ({ navigate }: { navigate: (to: string) => void }) => {
  const { cart, cartId, cartLoading, clearCart } = useCart();
  const { checkoutService } = useCommerceServices();

  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
  const [checkout, setCheckout] = useState<CheckoutSnapshot | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [stage, setStage] = useState(-1);
  const [error, setError] = useState<string | null>(null);
  const [shippingOptionId, setShippingOptionId] = useState("standard");
  const trackedBeginCheckoutCartId = useRef<string | null>(null);
  const orderPlacedRef = useRef(false);

  const validation = useMemo(
    () =>
      validateCheckoutInput({
        email: DEMO_EMAIL,
        address: DEMO_ADDRESS,
        shippingOptionId,
        validShippingOptionIds: shippingOptions.map((option) => option.id),
        payment: DEMO_PAYMENT,
      }),
    [shippingOptionId, shippingOptions],
  );

  useEffect(() => {
    let active = true;

    checkoutService
      .listShippingOptions({ country: DEMO_ADDRESS.country })
      .then((options) => {
        if (!active) return;

        setShippingOptions(options);
        if (options.length > 0) {
          setShippingOptionId(options[0].id);
        }
      })
      .catch((caught) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : "Failed to load shipping options.");
        }
      });

    return () => {
      active = false;
    };
  }, [checkoutService]);

  const hasCartItems = useMemo(() => (cart?.lines.length ?? 0) > 0, [cart]);

  useEffect(() => {
    if (cartLoading || hasCartItems || orderPlacedRef.current) return;
    navigate("/cart");
  }, [cartLoading, hasCartItems, navigate]);

  useEffect(() => {
    if (!cartId || !cart || !hasCartItems) return;
    if (trackedBeginCheckoutCartId.current === cartId) return;

    trackedBeginCheckoutCartId.current = cartId;
    emitCommerceEvent("begin_checkout", {
      cart_id: cartId,
      item_count: cart.itemCount,
      subtotal: cart.subtotal.amount,
      source: "checkout_page",
    });
  }, [cartId, cart, hasCartItems]);

  const selectedShippingOption = shippingOptions.find((option) => option.id === shippingOptionId);
  const shippingPreview = selectedShippingOption?.price.amount ?? 0;
  const subtotalPreview = cart?.subtotal.amount ?? 0;
  const beforeTaxPreview = { currency: "USD" as const, amount: subtotalPreview + shippingPreview };

  const handlePlaceOrder = async () => {
    if (!cartId || !hasCartItems) {
      setError("Your cart is empty.");
      return;
    }

    if (!validation.valid) {
      setError("The demo checkout is not ready. Please select an available shipping option.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      let nextCheckout = checkout;
      setStage(0);

      if (!nextCheckout) {
        nextCheckout = await checkoutService.beginCheckout({ cartId, email: DEMO_EMAIL });
      }

      setStage(1);
      nextCheckout = await checkoutService.setCheckoutAddress({
        checkoutId: nextCheckout.checkoutId,
        address: DEMO_ADDRESS,
      });

      setStage(2);
      nextCheckout = await checkoutService.setCheckoutShippingOption({
        checkoutId: nextCheckout.checkoutId,
        shippingOptionId,
      });

      setStage(3);
      nextCheckout = await checkoutService.setCheckoutPayment({
        checkoutId: nextCheckout.checkoutId,
        payment: DEMO_PAYMENT,
      });

      setCheckout(nextCheckout);

      setStage(4);
      const order = await checkoutService.placeOrder({ checkoutId: nextCheckout.checkoutId });
      // A brief, legible beat so each simulated step can be read.
      await new Promise((resolve) => window.setTimeout(resolve, 450));
      orderPlacedRef.current = true;
      await clearCart();
      navigate(`/order/${order.orderId}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to place demo order.");
    } finally {
      setSubmitting(false);
      setStage(-1);
    }
  };

  if (cartLoading && !cart) {
    return <section className="cx-page cx-state">Loading checkout…</section>;
  }

  if (!hasCartItems) {
    return (
      <section className="cx-page cx-state">
        <p>Your cart is empty.</p>
        <button type="button" className="xp-button xp-button--dark" onClick={() => navigate("/cart")}>
          Go to cart <span aria-hidden="true">↗</span>
        </button>
      </section>
    );
  }

  const progress = stage < 0 ? 0 : (stage + 1) / STAGES.length;

  return (
    <section className="cx-page" aria-labelledby="cx-checkout-title">
      <CommerceSteps current={1} />

      <header className="cx-head">
        <p className="xp-eyebrow">Demo checkout</p>
        <h1 id="cx-checkout-title">Checkout</h1>
        <DemoNote>
          Nothing to fill in. Contact and address are fixed fictional examples, payment is simulated, and no money,
          email or parcel ever moves. Only the delivery option is yours to choose.
        </DemoNote>
      </header>

      <div className="cx-layout">
        <div className="cx-form">
          <section className="cx-block" aria-labelledby="cx-contact">
            <h2 id="cx-contact"><span>01</span>Contact</h2>
            <dl className="cx-fixture">
              <div>
                <dt>Email</dt>
                <dd>{DEMO_EMAIL}</dd>
              </div>
            </dl>
          </section>

          <section className="cx-block" aria-labelledby="cx-address">
            <h2 id="cx-address"><span>02</span>Delivery address</h2>
            <dl className="cx-fixture cx-fixture--grid">
              <div>
                <dt>Recipient</dt>
                <dd>{DEMO_ADDRESS.firstName} {DEMO_ADDRESS.lastName}</dd>
              </div>
              <div>
                <dt>Address</dt>
                <dd>{DEMO_ADDRESS.line1}</dd>
              </div>
              <div>
                <dt>City</dt>
                <dd>{DEMO_ADDRESS.city}, {DEMO_ADDRESS.state} {DEMO_ADDRESS.postalCode}</dd>
              </div>
              <div>
                <dt>Country</dt>
                <dd>{DEMO_ADDRESS.country}</dd>
              </div>
            </dl>
            <p className="cx-fixture-caption">Sample data · locked</p>
          </section>

          <fieldset className="cx-block" disabled={submitting || shippingOptions.length === 0}>
            <legend><h2><span>03</span>Delivery option</h2></legend>
            <div className="cx-options">
              {shippingOptions.length === 0 ? <p className="cx-fixture-caption">Loading options…</p> : null}
              {shippingOptions.map((option) => (
                <label key={option.id} className={`cx-option ${option.id === shippingOptionId ? "is-selected" : ""}`}>
                  <input
                    type="radio"
                    name="shipping"
                    value={option.id}
                    checked={option.id === shippingOptionId}
                    onChange={() => {
                      setShippingOptionId(option.id);
                      setError(null);
                    }}
                  />
                  <span className="cx-option-radio" aria-hidden="true" />
                  <span className="cx-option-text">
                    <strong>{option.label}</strong>
                    <small>Arrives in about {option.etaDays} days · simulated</small>
                  </span>
                  <span className="cx-option-price">{formatMoney(option.price)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <section className="cx-block" aria-labelledby="cx-payment">
            <h2 id="cx-payment"><span>04</span>Payment</h2>
            <div className="cx-paycard" aria-label="Simulated payment, no card required">
              <span className="cx-paycard-brand">JUNO</span>
              <span className="cx-paycard-chip" aria-hidden="true" />
              <span className="cx-paycard-label">Simulated payment</span>
              <span className="cx-paycard-sub">No card · no bank · no provider</span>
            </div>
          </section>

          <button
            type="button"
            className={`xp-button xp-button--dark cx-place ${submitting ? "is-working" : ""}`}
            disabled={submitting || !validation.valid}
            onClick={() => void handlePlaceOrder()}
            style={{ ["--progress" as string]: progress }}
          >
            <span className="cx-place-bar" aria-hidden="true" />
            <span className="cx-place-label" key={stage}>
              {submitting && stage >= 0 ? `${STAGES[stage]}…` : "Place demo order"}
            </span>
            {submitting ? null : <span aria-hidden="true">↗</span>}
          </button>
          <p className="sr-only" aria-live="polite">{submitting && stage >= 0 ? STAGES[stage] : ""}</p>
        </div>

        <aside className="cx-summary" aria-labelledby="cx-order-summary">
          <p className="cx-summary-kicker" id="cx-order-summary">Order summary</p>
          <ul className="cx-mini-lines">
            {cart?.lines.map((line) => (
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
          <dl>
            <SummaryRow label="Subtotal">{formatMoney(cart?.subtotal ?? { currency: "USD", amount: 0 })}</SummaryRow>
            <SummaryRow label="Shipping">
              {selectedShippingOption ? <AnimatedMoney value={selectedShippingOption.price} /> : "—"}
            </SummaryRow>
            <SummaryRow label="Tax">At confirmation</SummaryRow>
            <SummaryRow label="Before tax" total>
              <AnimatedMoney value={beforeTaxPreview} />
            </SummaryRow>
          </dl>
          <button type="button" className="xp-link cx-clear" onClick={() => navigate("/cart")}>
            ← Edit cart
          </button>
        </aside>
      </div>

      {error ? (
        <p className="cx-error" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
};
