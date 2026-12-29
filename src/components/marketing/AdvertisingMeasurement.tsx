"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ShieldCheck, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { CONSENT_EVENT, OPEN_CONSENT_EVENT, MARKETING_ENABLED, attachConsultation, consent, ensureVisit, landingEvidence,
  marketingFetch, patientSession, permitted, readProof, retryWithdrawals, saveConsent, publicMarketingPath } from "@/lib/marketing/measurement";
import { linkAdToAccount, rememberAdsSignup } from "@/lib/marketing/adsLanding";
import GoogleMeasurement from "./GoogleMeasurement";
import { analyticsConsent, saveAnalyticsConsent } from "@/lib/marketing/analyticsConsent";
import styles from "./advertising-measurement.module.css";

const NOTICE_SESSION_KEY = "docya_ad_notice_dismissed_v1";

export default function AdvertisingMeasurement() {
  const path=usePathname();
  const {locale}=useI18n();
  const en=locale==="en";
  const [choice,setChoice]=useState<boolean | null>(null);
  const [analytics,setAnalytics]=useState(false);
  const [open,setOpen]=useState(false);
  const [autoPath,setAutoPath]=useState<string | null>(null);
  const dismissedAutomatically=useRef(false);
  const [analyticsError,setAnalyticsError]=useState(false);
  const evidence=useRef<ReturnType<typeof landingEvidence> | null>(null);
  const notice=useRef<HTMLElement>(null);
  const returnFocus=useRef<HTMLElement | null>(null);
  const linked=useRef<string | null>(null);
  const adsLandingEntry=useRef(false);
  const canMeasure=publicMarketingPath(path) || path.startsWith("/pedir");
  const autoOpen=autoPath===path && choice===null;
  const visible=open || autoOpen;

  useEffect(()=>{

    adsLandingEntry.current=["/teleconsulta-ads", "/certificados/ads", "/medico-a-domicilio-ads"].includes(location.pathname);
    evidence.current=landingEvidence(location.href,document.referrer);
    const update=()=>{
      const c=consent();
      setChoice(c?.advertising ?? null);
      setAnalytics(analyticsConsent() === true);
      if (!c?.advertising) linked.current=null;
    };
    const preferences=()=>{
      returnFocus.current=document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setAnalytics(analyticsConsent() === true);
      setAnalyticsError(false);
      setOpen(true);
    };
    update();void retryWithdrawals();
    const withdrawalTimer=setInterval(()=>{
      void retryWithdrawals();
      if (!consent()) {
        setChoice(null);
        linked.current=null;
      }
    },60000);
    window.addEventListener(CONSENT_EVENT,update);
    window.addEventListener(OPEN_CONSENT_EVENT,preferences);
    window.addEventListener("storage",update);
    return ()=>{clearInterval(withdrawalTimer);window.removeEventListener(CONSENT_EVENT,update);window.removeEventListener(OPEN_CONSENT_EVENT,preferences);window.removeEventListener("storage",update);};
  },[]);

  useEffect(()=>{
    const url=new URL(location.href);
    const dedicatedLanding=["/teleconsulta-ads", "/certificados/ads", "/medico-a-domicilio-ads"].includes(path);
    const taggedLanding=["gclid", "gbraid", "wbraid"].some(key =>
      /^[A-Za-z0-9_-]{10,160}$/.test(url.searchParams.get(key) ?? ""),
    ) || (url.searchParams.get("utm_source")?.toLowerCase()==="google" &&
      ["cpc", "ppc", "paidsearch"].includes(url.searchParams.get("utm_medium")?.toLowerCase() ?? ""));
    // The ad landings remember their own page.
    if (taggedLanding && !dedicatedLanding) rememberAdsSignup("otra");
    void linkAdToAccount();
    let dismissed=dismissedAutomatically.current;
    try { dismissed ||= sessionStorage.getItem(NOTICE_SESSION_KEY)==="1"; }
    catch { /* Keep dismissal in memory if storage is unavailable. */ }
    setAutoPath(MARKETING_ENABLED && publicMarketingPath(path) &&
      (dedicatedLanding || taggedLanding) && !dismissed && consent()===null ? path : null);
  },[path]);

  useEffect(()=>{
    if (!open) return;
    const id=requestAnimationFrame(()=>{notice.current?.scrollIntoView({block:"start",behavior:"instant"});notice.current?.focus({preventScroll:true});});
    return ()=>cancelAnimationFrame(id);
  },[open]);

  useEffect(()=>{
    if (!choice || !MARKETING_ENABLED || !canMeasure) return;
    let closed=false,busy=false;
    const tick=async()=>{
      if (closed || busy || !permitted()) return;
      busy=true;
      try {
        const entry=evidence.current;
        const hasAdsUtm=adsLandingEntry.current && entry?.utm_source === "google"
          && entry.utm_medium === "cpc" && Boolean(entry.utm_campaign);
        const proof=entry && (entry.gclid || hasAdsUtm) ? await ensureVisit(entry) : readProof();
        if (!proof || closed || !permitted()) return;
        const patient=patientSession();
        if (!patient) return;
        const key=`${proof.visit_id}:${patient.id}`;
        if (linked.current!==key) {
          await marketingFetch("/me/attribution",{visit_id:proof.visit_id,visit_token:proof.visit_token},patient.access_token);
          linked.current=key;
        }
        const consultation=new URLSearchParams(location.search).get("consulta_id");
        if (consultation) await attachConsultation(consultation,patient.access_token);
      } catch { /* Measurement never interrupts login, payment or care. */ }
      finally {busy=false;}
    };
    void tick();const timer=setInterval(()=>void tick(),30000);
    return ()=>{closed=true;clearInterval(timer);};
  },[choice,path,canMeasure]);


  function restoreFocus() {returnFocus.current?.focus();returnFocus.current=null;}
  function dismiss() {
    if (autoOpen) {
      dismissedAutomatically.current=true;
      try { sessionStorage.setItem(NOTICE_SESSION_KEY,"1"); }
      catch { /* Keep dismissal in memory if storage is unavailable. */ }
    }
    setAutoPath(null);setOpen(false);restoreFocus();
  }
  function choose(value:boolean) {
    try {if (MARKETING_ENABLED) saveConsent(value);setAutoPath(null);setOpen(false);} catch {setChoice(false);setOpen(false);}
    restoreFocus();
  }
  function saveAnalytics() {
    try {
      saveAnalyticsConsent(analytics);
    } catch {
      setAnalyticsError(true);
      return;
    }
    setOpen(false);restoreFocus();
  }
  return <>
    <GoogleMeasurement />
    {visible && <section ref={notice} tabIndex={-1} role="region" aria-label={en ? "Advertising preferences" : "Preferencias publicitarias"}
      className={styles.banner} onKeyDown={event=>{if (event.key==="Escape") {event.stopPropagation();dismiss();}}}>
      <ShieldCheck size={21} className={styles.icon} aria-hidden="true"/>
      <div className={styles.copy}><h2>{en ? "Your privacy, your choice" : "Tu privacidad, tu elección"}</h2>
        <p>{!open ? (en ? "Allow Google Ads to measure visits to public pages?" : "¿Permitís que Google Ads mida visitas a páginas públicas?") : en ? "Choose whether to allow advertising measurement and, separately, Google Analytics on public pages." : "Elegí si querés permitir la medición publicitaria o Google Analytics en páginas públicas. Las preferencias se guardan por separado."}</p>
        {open && <><div className={styles.analyticsControls}>
        <label><input type="checkbox" checked={analytics} onChange={event=>setAnalytics(event.target.checked)} />{" "}
          {en ? "Allow Google Analytics on public pages" : "Permitir Google Analytics en páginas públicas"}</label>
        <button type="button" onClick={saveAnalytics}>{en ? "Save Analytics preference" : "Guardar preferencia de Analytics"}</button>
        </div>
        {analyticsError && <p role="alert">{en ? "Your browser could not save this preference." : "Tu navegador no pudo guardar esta preferencia."}</p>}
        </>}
        <a href="/legal/pacientes/privacidad#cookies">{en ? "Privacy details" : "Ver privacidad"}</a>
        {MARKETING_ENABLED && choice!==null && <span className={styles.current}>{en ? `Current choice: ${choice ? "accepted" : "rejected"}` : `Tu elección actual: ${choice ? "aceptada" : "rechazada"}`}</span>}
      </div>
      {MARKETING_ENABLED && <div className={styles.actions}><button type="button" onClick={()=>choose(false)}>{en ? "Reject" : "Rechazar"}</button><button type="button" onClick={()=>choose(true)}>{en ? "Accept" : "Aceptar"}</button></div>}
      <button type="button" className={styles.close} onClick={dismiss} aria-label={en ? "Close without changing your choice" : "Cerrar sin cambiar tu elección"}><X size={17}/></button>
    </section>}
  </>;
}
