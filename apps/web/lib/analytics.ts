type EventParams = Record<string, string | number | boolean>;

declare global {
  interface Window {
    gtag: (...args: any[]) => void;
    dataLayer: any[];
  }
}

function getGaId() {
  return process.env.NEXT_PUBLIC_GA_ID || "";
}

export function trackPageView(path: string) {
  const gaId = getGaId();
  if (!gaId || typeof window === "undefined") return;
  try {
    window.gtag?.("config", gaId, { page_path: path });
  } catch {}
}

export function trackEvent(action: string, params?: EventParams) {
  const gaId = getGaId();
  if (!gaId || typeof window === "undefined") return;
  try {
    window.gtag?.("event", action, params);
  } catch {}
}

export const analytics = {
  addToCart(productId: string, productName: string, price: number, quantity: number) {
    trackEvent("add_to_cart", {
      currency: "EGP",
      value: price * quantity,
      items: JSON.stringify([{ item_id: productId, item_name: productName, price, quantity }]),
    });
  },

  removeFromCart(productId: string) {
    trackEvent("remove_from_cart", { product_id: productId });
  },

  viewProduct(productId: string, productName: string, price: number) {
    trackEvent("view_item", {
      currency: "EGP",
      value: price,
      items: JSON.stringify([{ item_id: productId, item_name: productName, price }]),
    });
  },

  beginCheckout(total: number) {
    trackEvent("begin_checkout", { currency: "EGP", value: total });
  },

  purchase(orderId: string, total: number, items: number) {
    trackEvent("purchase", {
      transaction_id: orderId,
      value: total,
      currency: "EGP",
      items,
    });
  },

  search(query: string, resultsCount: number) {
    trackEvent("search", { search_term: query, results_count: resultsCount });
  },

  signUp(method: "email" | "google") {
    trackEvent("sign_up", { method });
  },

  login(method: "email" | "google") {
    trackEvent("login", { method });
  },

  addToWishlist(productId: string) {
    trackEvent("add_to_wishlist", { product_id: productId });
  },

  viewPromotion(promotionName: string) {
    trackEvent("view_promotion", { promotion_name: promotionName });
  },

  b2bApply() {
    trackEvent("b2b_apply");
  },

  share(type: "product" | "blog", id: string) {
    trackEvent("share", { content_type: type, item_id: id });
  },

  error(errorType: string, message: string) {
    trackEvent("exception", { description: `${errorType}: ${message}`, fatal: 0 });
  },
};
