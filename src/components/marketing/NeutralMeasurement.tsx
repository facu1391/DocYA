"use client";

import { useEffect } from "react";
import { analyticsConsent } from "@/lib/marketing/analyticsConsent";
import { CONSENT_EVENT, neutralMarketingPath } from "@/lib/marketing/measurement";
import { ANALYTICS_ID, denied, referralOrigin } from "./GoogleMeasurement";

const TITLE = "Servicio a domicilio";
type FrameWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

/**
 * GA4 for pages whose address reveals a health-related interest. The Google tag
 * reads the address, title and clicks of the document it runs in, whatever its
 * configuration says. So it runs in an empty frame with a neutral address, never
 * in the page itself. Google Ads is not loaded at all.
 */
export default function NeutralMeasurement({ path }: { path: string }) {
  useEffect(() => {
    let frame: HTMLIFrameElement | null = null;
    const context = { send_to: ANALYTICS_ID, page_location: location.origin + neutralMarketingPath(path), page_title: TITLE };

    function start(w: FrameWindow) {
      const layer: unknown[] = w.dataLayer = [];
      // eslint-disable-next-line prefer-rest-params
      const gtag = w.gtag = function () { layer.push(arguments); } as NonNullable<FrameWindow["gtag"]>;
      gtag("consent", "default", { ...denied, analytics_storage: "granted" });
      gtag("set", { ads_data_redaction: true, url_passthrough: false, allow_ad_personalization_signals: false, allow_google_signals: false });
      gtag("js", new Date());
      gtag("config", ANALYTICS_ID, {
        ...context, send_page_view: false, page_referrer: "",
        allow_google_signals: false, allow_ad_personalization_signals: false,
      });
      gtag("event", "page_view", { ...context, page_referrer: referralOrigin() });
      const script = w.document.createElement("script");
      script.async = true;
      script.referrerPolicy = "no-referrer";
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + ANALYTICS_ID;
      w.document.head.appendChild(script);
    }

    function measure() {
      if (analyticsConsent() !== true) {
        frame?.remove();
        frame = null;
        return;
      }
      if (frame) return;
      const created = document.createElement("iframe");
      created.hidden = true;
      created.title = "Medición";
      created.referrerPolicy = "no-referrer";
      created.src = "/medicion/servicio.html";
      created.onload = () => { if (created.contentWindow) start(created.contentWindow); };
      frame = created;
      document.body.appendChild(created);
    }

    function click(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement)) return;
      if (link.hasAttribute("data-request-cta")) {
        const w = frame?.contentWindow as FrameWindow | null | undefined;
        w?.gtag?.("event", "service_request_click", { ...context, service_group: "documentacion", transport_type: "beacon" });
      }
      // The next page starts in a new document, so a Google tag loaded there never
      // sees this address through the browser history.
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey
        || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const destination = new URL(link.href);
      if (destination.origin !== location.origin || (destination.pathname === location.pathname && destination.hash)) return;
      event.preventDefault();
      location.assign(destination.href);
    }

    measure();
    document.addEventListener("click", click, true);
    window.addEventListener(CONSENT_EVENT, measure);
    window.addEventListener("storage", measure);
    return () => {
      frame?.remove();
      document.removeEventListener("click", click, true);
      window.removeEventListener(CONSENT_EVENT, measure);
      window.removeEventListener("storage", measure);
    };
  }, [path]);

  return null;
}
