import { AD_MARK_KEY, consent, patientSession } from "@/lib/marketing/measurement";

const KEY = "docya_ads_landing_journey";
const SIGNUP_KEY = "docya_ads_signup";
const ORIGIN_KEY = "docya_origin_sent";
const PATIENT_AD_KEY = "docya_ad_mark_account";
const ANSWER_KEY = "docya_how_heard";
const DAY_MS = 24 * 60 * 60 * 1000;
const MARK_DAYS = 30;
const argentinaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" });

export type AdPage = "teleconsulta" | "certificados" | "domicilio" | "escolar" | "otra";
export type HowHeard = "google" | "instagram" | "recomendacion" | "otro";

/** The ad this browser opened in the last 30 days: only the day and the page, never the person or the search. */
export function readAdMark(): { day: string; page: AdPage } | null {
  try {
    if (consent()?.advertising === false) return null;
    const mark = JSON.parse(localStorage.getItem(AD_MARK_KEY) || "null");
    const age = Date.now() - Number(mark?.at);
    return age >= 0 && age < MARK_DAYS * DAY_MS ? { day: argentinaDay.format(mark.at), page: mark.page } : null;
  } catch { return null; }
}

export function rememberAdsSignup(page: AdPage) {
  try {
    if (consent()?.advertising !== false) localStorage.setItem(AD_MARK_KEY, JSON.stringify({ at: Date.now(), page }));
  } catch { /* Registration stays available. */ }
  try {
    sessionStorage.setItem(SIGNUP_KEY, JSON.stringify({
      expires: Date.now() + DAY_MS,
      documentStartedAt: performance.timeOrigin,
    }));
  } catch { /* Registration stays available. */ }
}

export function hasAdsSignup() {
  if (readAdMark()) return true;
  try {
    const entry = JSON.parse(sessionStorage.getItem(SIGNUP_KEY) || "null");
    if (!entry || entry.expires <= Date.now()) return false;

    // An external referral in a new document starts a separate visit.
    if (entry.documentStartedAt !== performance.timeOrigin && document.referrer &&
        new URL(document.referrer).origin !== location.origin) {
      sessionStorage.removeItem(SIGNUP_KEY);
      return false;
    }
    return true;
  } catch { return false; }
}

export async function sendLandingEvent(path: string, journeyId: string, request?: { consultationId: number; token: string }) {
  try {
    const api = process.env.NEXT_PUBLIC_API_BASE;
    if (!api) return false;
    const result = await fetch(`${api}/marketing/ads-landing/${path}`, {
      method: "POST",
      keepalive: true,
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json", ...(request ? { Authorization: `Bearer ${request.token}` } : {}) },
      body: JSON.stringify({ journey_id: journeyId, ...(request ? { consultation_id: request.consultationId } : {}) }),
    });
    return result.ok;
  } catch { return false; }
}

const AD_REF_PAGES: Record<AdPage, string> = { teleconsulta: "T", certificados: "C", domicilio: "D", escolar: "E", otra: "O" };

/** Added to the WhatsApp message of whoever came from an ad: the page and the day, nothing about the person. */
export function adReference() {
  const mark = readAdMark();
  const page = mark && AD_REF_PAGES[mark.page];
  return page ? `\n\n(Ref: ${page}${mark.day.slice(5).replace("-", "")})` : "";
}

/** Leaves the ad in the patient's account, once per ad day, so an order from the app or WhatsApp also counts. */
export async function linkAdToAccount() {
  try {
    const mark = readAdMark();
    const patient = patientSession();
    const api = process.env.NEXT_PUBLIC_API_BASE;
    if (!mark || !patient || !api) return;
    const key = `${patient.id}:${mark.day}`;
    if (localStorage.getItem(PATIENT_AD_KEY) === key) return;
    const result = await fetch(`${api}/marketing/me/ad`, {
      method: "POST",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${patient.access_token}` },
      body: JSON.stringify({ ad_day: mark.day, page: mark.page }),
    });
    if (result.ok) localStorage.setItem(PATIENT_AD_KEY, key);
  } catch { /* Measurement stays independent of care. */ }
}

async function sendOrigin(consultationId: string, token: string, origin: { ad_day?: string; page?: AdPage; answer?: HowHeard }) {
  const api = process.env.NEXT_PUBLIC_API_BASE;
  if (!api || !/^\d+$/.test(consultationId)) return false;
  try {
    const result = await fetch(`${api}/marketing/consultations/${consultationId}/origin`, {
      method: "POST",
      keepalive: true,
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(origin),
    });
    // A rejected origin will not be accepted later either: only outages are retried.
    return result.status < 500;
  } catch { return false; }
}

/** Tells DocYa, once per consultation, that this browser came from an ad. */
export async function sendAdMark(consultationId: string, token: string) {
  try {
    const mark = readAdMark();
    if (!mark || localStorage.getItem(ORIGIN_KEY) === consultationId) return;
    if (await sendOrigin(consultationId, token, { ad_day: mark.day, page: mark.page })) localStorage.setItem(ORIGIN_KEY, consultationId);
  } catch { /* Measurement stays independent of care. */ }
}

export function hasAnsweredHowHeard() {
  try { return localStorage.getItem(ANSWER_KEY) !== null; } catch { return true; }
}

export async function sendHowHeard(consultationId: string, token: string, answer: HowHeard) {
  try { localStorage.setItem(ANSWER_KEY, "1"); } catch { /* It may be asked again. */ }
  await sendOrigin(consultationId, token, { answer });
}

export function saveLandingJourney(id: string) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ id, expires: Date.now() + DAY_MS })); } catch { /* Care stays available. */ }
}

export async function countLandingRequest(consultationId: string, token: string) {
  try {
    const journey = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (!journey || journey.expires <= Date.now() || !/^\d+$/.test(consultationId)) return;
    const recorded = await sendLandingEvent("request", journey.id, { consultationId: Number(consultationId), token });
    if (recorded && JSON.parse(sessionStorage.getItem(KEY) || "null")?.id === journey.id) {
      sessionStorage.removeItem(KEY);
    }
  } catch { /* Measurement stays independent of care. */ }
}
