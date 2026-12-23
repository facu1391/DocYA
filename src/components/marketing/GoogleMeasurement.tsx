"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { analyticsConsent } from "@/lib/marketing/analyticsConsent";
import { ADS_ID, CONSENT_EVENT, neutralMarketingPath, permitted, publicMarketingPath } from "@/lib/marketing/measurement";

export const ANALYTICS_ID = "G-4XHELG8M9X";
type GoogleWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
export const denied = {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
};

const publicTagParams = new Set([
  "gclid", "gbraid", "wbraid", "gad_source", "gad_campaignid",
  "utm_source", "utm_medium", "utm_campaign", "utm_id", "utm_term", "utm_content",
  "gtm_debug",
]);

function eligibleUrl(url: URL) {
  // Neutral pages never run Google here: see NeutralMeasurement.
  return publicMarketingPath(url.pathname) && !neutralMarketingPath(url.pathname) && /^([#][a-z0-9-]*)?$/i.test(url.hash)
    && [...url.searchParams].every(([key, value]) => publicTagParams.has(key) && /^[a-z0-9_.-]{1,160}$/i.test(value));
}

export function referralOrigin() {
  try {
    const referrer = new URL(document.referrer);
    return /^https?:$/.test(referrer.protocol) && referrer.origin !== location.origin
      ? referrer.origin + "/"
      : "";
  } catch {
    return "";
  }
}

export default function GoogleMeasurement() {
  const path = usePathname();
  const configured = useRef(new Set<string>());
  const previous = useRef("");

  useLayoutEffect(() => {
    const w = window as GoogleWindow;

    function measure() {
      const publicPage = eligibleUrl(new URL(location.href));
      const analytics = publicPage && analyticsConsent() === true;
      const ads = publicPage && permitted();
      const active = [analytics && ANALYTICS_ID, ads && ADS_ID].filter((id): id is string => Boolean(id));
      Object.assign(w, { ["ga-disable-" + ANALYTICS_ID]: !analytics });
      if (!configured.current.size && !active.length) return;

      if ([...configured.current].some(id => !active.includes(id))) {
        w.gtag?.("consent", "update", denied);
        // A new document removes the vendor runtime and its automatic listeners.
        location.reload();
        return;
      }

      const first = configured.current.size === 0;
      if (first) {
        w.dataLayer ??= [];
        // eslint-disable-next-line prefer-rest-params
        w.gtag ??= function () { w.dataLayer!.push(arguments); };
        w.gtag("consent", "default", denied);
        w.gtag("set", {
          ads_data_redaction: true,
          url_passthrough: false,
          allow_ad_personalization_signals: false,
          allow_google_signals: false,
          restricted_data_processing: true,
          linker: { accept_incoming: false, domains: [] },
        });
        w.gtag("js", new Date());
      }

      const page = location.origin + location.pathname;
      const consentState = {
        ...denied,
        analytics_storage: analytics ? "granted" : "denied",
        ad_storage: ads ? "granted" : "denied",
      };
      if (active.some(id => !configured.current.has(id))) {
        w.gtag?.("consent", "update", consentState);
        for (const id of active) {
          if (configured.current.has(id)) continue;
          w.gtag?.("config", id, {
            // Ads uses its automatic URL rule. GA4 sends its own page view below.
            send_page_view: id === ADS_ID,
            allow_google_signals: false,
            allow_ad_personalization_signals: false,
            allow_enhanced_conversions: false,
            restricted_data_processing: true,
            page_location: page,
            page_referrer: "",
          });
          configured.current.add(id);
        }
      }
      if (first) {
        const script = document.createElement("script");
        script.async = true;
        script.dataset.docyaGoogleTag = "true";
        script.referrerPolicy = "no-referrer";
        script.src = "https://www.googletagmanager.com/gtag/js?id=" + active[0];
        document.head.appendChild(script);
      }
      if (analytics && previous.current !== page) {
        w.gtag?.("event", "page_view", {
          send_to: ANALYTICS_ID, page_location: page, page_title: "",
          page_referrer: previous.current || referralOrigin(),
        });
        previous.current = page;
      }
    }

    function leavePublicPage(event: MouseEvent) {
      if (!configured.current.size || event.defaultPrevented || event.button !== 0
        || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const destination = new URL(link.href);
      if (destination.origin !== location.origin || eligibleUrl(destination)) return;
      event.preventDefault();
      location.assign(destination.href);
    }

    measure();
    document.addEventListener("click", leavePublicPage, true);
    window.addEventListener(CONSENT_EVENT, measure);
    window.addEventListener("storage", measure);
    window.addEventListener("focus", measure);
    window.addEventListener("hashchange", measure);
    window.addEventListener("popstate", measure);
    window.addEventListener("pageshow", measure);
    return () => {
      document.removeEventListener("click", leavePublicPage, true);
      window.removeEventListener(CONSENT_EVENT, measure);
      window.removeEventListener("storage", measure);
      window.removeEventListener("focus", measure);
      window.removeEventListener("hashchange", measure);
      window.removeEventListener("popstate", measure);
      window.removeEventListener("pageshow", measure);
    };
  }, [path]);

  return null;
}
