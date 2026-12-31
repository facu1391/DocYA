"use client";

import { isPatientTokenUsable, PATIENT_LOGIN_RETURN_KEY, paymentLoginReturnPath, requestPatientLogin } from "@/lib/pedir/session";
import { hasAdsSignup, linkAdToAccount } from "@/lib/marketing/adsLanding";
import { cudQuery } from "@/lib/pedir/cudRequest";
import TeleconsultaDeviceModal from "./TeleconsultaDeviceModal";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import Image from "next/image";
import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck, ChevronRight,
  Phone, LogOut, User, ChevronDown, Sun, Moon,
  AlertTriangle, Globe, Gift, Eye, EyeOff,
} from "lucide-react";
import { usePedirTheme } from "./theme";
import { useI18n } from "@/lib/i18n/context";
import { leerPagoPendienteLocal, recuperarConsultaPendienteGlobal } from "@/lib/pedir/pendingPayment";
import { getPatientReferrals, type PatientReferralSummary } from "@/lib/pedir/patientReferrals";
import { patientPhotoUrl } from "@/lib/pedir/patientPhoto";
import { AppStoreBadges } from "./PatientAppCard";
import PatientCredential from "./PatientCredential";
import PatientHomeDashboard from "./PatientHomeDashboard";
import GoogleRating from "@/components/google-reviews/GoogleRating";
import InstitutionalSupport from "@/components/layouts/InstitutionalSupport";
import WhatsappNoticePreference from "./WhatsappNoticePreference";
import WhatsappAccountOrder from "./WhatsappAccountOrder";
import TransferenciaPendiente from "./TransferenciaPendiente";
import { useWhatsappAssistant, whatsappOrderLink } from "@/lib/whatsapp-assistant";
import { PATIENT_REFERRALS_ENABLED } from "@/lib/pedir/referralFeature";

const API = (process.env.NEXT_PUBLIC_API_BASE || process.env.NEXT_PUBLIC_API_URL || "https://docya-railway-production.up.railway.app").replace(/\/$/, "");
const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  "327572770521-tom99oocat1tcp9pahlejsar4iu62lhg.apps.googleusercontent.com";
const APPLE_SERVICE_ID = process.env.NEXT_PUBLIC_APPLE_SERVICE_ID || "com.docya.web";

const CHRISTMAS_LOGO_START = Date.parse("2026-12-01T00:00:00-03:00");
const CHRISTMAS_LOGO_END = Date.parse("2027-01-01T00:00:00-03:00");

type PedirUser = { id: string; full_name: string; email: string; perfil_completo: boolean; access_token?: string; foto_url?: string };
type AppleWin = Window & { AppleID?: { auth?: { init: (c: object) => void; signIn: () => Promise<{ authorization: { id_token: string }; user?: { name?: { firstName?: string; lastName?: string }; email?: string } }> } } };
type GoogleWin = Window & { google?: { accounts?: { id?: { initialize: (c: object) => void; renderButton: (el: HTMLElement, opts: object) => void } } } };
type ServicioId = "medico" | "teleconsulta" | "enfermero";
type PrecioServicio = { monto: number; descripcion?: string };


const TARIFA_ENDPOINTS: Record<ServicioId, string> = {
  medico: "consulta-medico",
  teleconsulta: "teleconsulta",
  enfermero: "consulta-enfermero",
};

function parseMonto(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

const notify = (msg: string, ok = true) => {
  if (typeof document === "undefined") return;
  const el = document.createElement("div");
  el.textContent = msg;
  el.style.cssText = `position:fixed;bottom:24px;right:24px;z-index:9999;padding:12px 20px;border-radius:12px;font-size:14px;font-weight:600;color:#fff;background:${ok ? "rgba(0,179,166,0.9)" : "rgba(239,68,68,0.9)"};box-shadow:0 8px 24px rgba(0,0,0,0.25)`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3500);
};

export default function PedirHome() {
  const router = useRouter();
  const params = useSearchParams();
  const intent = params.get("intencion");
  const wantsCertificate = intent === "certificado";
  const wantsTeleconsulta = intent === "teleconsulta" || wantsCertificate;
  const wantsHome = intent === "domicilio";
  const childIntent = params.get("pediatria") === "1";
  const fromAds = wantsTeleconsulta && params.get("origen") === "ads";
  const reasonQuery = wantsHome ? cudQuery(params) : "";
  const intentQuery = wantsTeleconsulta || wantsHome ? `?intencion=${intent}${childIntent ? "&pediatria=1" : ""}${fromAds ? "&origen=ads" : ""}${reasonQuery}` : "";
  const profileRoute = `/pedir/perfil${intentQuery}`;
  const registerRoute = `/registro/paciente/email${intentQuery}`;
  const [deviceModalOpen, setDeviceModalOpen] = useState(false);
  const [telePediatricaPendiente, setTelePediatricaPendiente] = useState(false);
  const devicesTested = useRef(false);
  const markDevicesTested = () => { devicesTested.current = true; };
  const checkAccess = () => {
    if (isPatientTokenUsable(user?.access_token)) return true;
    requestPatientLogin();
    return false;
  };
  const startTeleconsulta = (pediatrica = false) => {
    if (!checkAccess()) return;
    setTelePediatricaPendiente(pediatrica);
    const destino = `/pedir/filtro?tipo=teleconsulta${pediatrica ? "&pediatria=1" : ""}`;
    if (devicesTested.current) router.push(destino);
    else setDeviceModalOpen(true);
  };
  const googleRef = useRef<HTMLDivElement | null>(null);
  const googleInitialized = useRef(false);
  const [appleDevice, setAppleDevice] = useState(false);
  const [emailView, setEmailView] = useState(params.get("acceso") === "email");
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoaded, setGoogleLoaded] = useState(false);
  const [googleUnavailable, setGoogleUnavailable] = useState(false);
  const [appleLoaded, setAppleLoaded]   = useState(false);
  const [googleBusy, setGoogleBusy]     = useState(false);
  const [appleBusy, setAppleBusy]       = useState(false);
  const [emailBusy, setEmailBusy]       = useState(false);
  const [emailLogin, setEmailLogin]     = useState("");
  const [passwordLogin, setPasswordLogin] = useState("");
  const [emailLoginError, setEmailLoginError] = useState("");
  const [user, setUser]                 = useState<PedirUser | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [pricesLoading, setPricesLoading] = useState(true);
  const [precios, setPrecios]           = useState<Partial<Record<ServicioId, PrecioServicio>>>({});
  const [referralSummary, setReferralSummary] = useState<PatientReferralSummary | null>(null);
  const { dark, setTheme, cardBg, border, text, muted, logo } = usePedirTheme();
  const { t, locale, setLocale } = useI18n();
  const [showChristmasLogo, setShowChristmasLogo] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    function updateChristmasLogo() {
      const now = Date.now();
      setShowChristmasLogo(now >= CHRISTMAS_LOGO_START && now < CHRISTMAS_LOGO_END);

      const nextChange = now < CHRISTMAS_LOGO_START ? CHRISTMAS_LOGO_START : CHRISTMAS_LOGO_END;
      if (now < nextChange) {
        // Browser timers cannot wait longer than about 24 days.
        timer = window.setTimeout(updateChristmasLogo, Math.min(nextChange - now, 2_147_483_647));
      }
    }

    updateChristmasLogo();
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("pedir_user");
      if (raw) setUser(JSON.parse(raw));
    } catch {}
  }, []);

  // Retomar solicitudes confirmadas por el servidor al volver al inicio.
  useEffect(() => {
    if (!user || !isPatientTokenUsable(user.access_token)) return;
    const qr = leerPagoPendienteLocal();
    if (qr?.metodo_pago === "paypal" && String(qr.paciente_uuid) === String(user.id)) {
      router.replace(`/pedir/paypal?consulta_id=${encodeURIComponent(qr.consulta_id)}`);
      return;
    }
    if (qr?.metodo_pago === "qr_mp" && qr.qr_url && qr.qr_order_id && qr.qr_amount && String(qr.paciente_uuid) === String(user.id)) {
      const query = new URLSearchParams({ consulta_id: String(qr.consulta_id), url: qr.qr_url, order_id: qr.qr_order_id, monto: qr.qr_amount });
      router.replace(`/pedir/qr?${query.toString()}`);
      return;
    }
    let cancelado = false;
    recuperarConsultaPendienteGlobal(user).then(info => {
      if (cancelado) return;
      if (info) {
        router.replace(`/pedir/buscando?consulta_id=${info.consultaId}&tipo=${info.tipo}`);
      } else if (wantsTeleconsulta && user.perfil_completo && isPatientTokenUsable(user.access_token)) {
        setTelePediatricaPendiente(childIntent);
        setDeviceModalOpen(true);
      } else if (wantsHome && user.perfil_completo && isPatientTokenUsable(user.access_token)) {
        router.replace("/pedir/filtro?tipo=medico" + (childIntent ? "&pediatria=1" : "") + reasonQuery);
      }
    });
    return () => { cancelado = true; };
  }, [user, router, wantsTeleconsulta, wantsHome, childIntent, reasonQuery]);

  useEffect(() => {
    if (!PATIENT_REFERRALS_ENABLED || !user?.access_token) { setReferralSummary(null); return; }
    getPatientReferrals(user.access_token).then(setReferralSummary).catch(() => undefined);
  }, [user]);

  useEffect(() => {
    let alive = true;
    Promise.all(
      (Object.entries(TARIFA_ENDPOINTS) as [ServicioId, string][]).map(async ([id, endpoint]) => {
        try {
          const res = await fetch(`${API}/tarifas/${endpoint}`, { cache: "no-store" });
          if (!res.ok) return null;
          const data = await res.json();
          const monto = parseMonto(data?.monto);
          if (!monto) return null;
          return [id, { monto, descripcion: data?.descripcion }] as const;
        } catch {
          return null;
        }
      })
    ).then(items => {
      if (!alive) return;
      setPrecios(Object.fromEntries(items.filter(Boolean) as [ServicioId, PrecioServicio][]));
      setPricesLoading(false);
    });
    return () => { alive = false; };
  }, []);

  // Fondo claro para quien entra por primera vez; el botón de tema sigue mandando.
  useEffect(() => {
    try {
      if (!localStorage.getItem("theme") && !localStorage.getItem("pedir_user")) setTheme("light");
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // El asistente solo toma teleconsultas, no visitas a domicilio.
  const offersWhatsapp = !wantsHome;
  // Sin enlace, el asistente no está abierto y no se ofrece.
  const whatsappUrl = useWhatsappAssistant(offersWhatsapp);
  useEffect(() => {
    setAppleDevice(/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent));
  }, []);

  const saveUser = (u: PedirUser) => {
    localStorage.setItem("pedir_user", JSON.stringify(u));
    void linkAdToAccount();
    try {
      const documentId = sessionStorage.getItem("docya:document-return");
      sessionStorage.removeItem("docya:document-return");
      if (documentId && (/^[a-f0-9-]{36}$/i.test(documentId) || /^(receta|certificado|orden|receta-anterior|certificado-anterior)\/[1-9][0-9]*$/.test(documentId))) {
        router.replace("/pedir/documento#" + documentId);
        return true;
      }
    } catch { /* Login remains usable if browser storage is blocked. */ }
    try {
      if (sessionStorage.getItem("docya:documents-return") === "1") {
        sessionStorage.removeItem("docya:documents-return");
        router.replace("/pedir/mis-documentos");
        return true;
      }
      const raw = sessionStorage.getItem(PATIENT_LOGIN_RETURN_KEY);
      sessionStorage.removeItem(PATIENT_LOGIN_RETURN_KEY);
      const resume = raw ? JSON.parse(raw) : null;
      if (u.perfil_completo && resume?.ownerId === String(u.id) && typeof resume.path === "string" && paymentLoginReturnPath(resume.path)) {
        window.location.assign(resume.path);
        return true;
      }
    } catch { /* El ingreso no depende del almacenamiento de recuperación. */ }
    setUser(u);
    return false;
  };

  const logout = () => {
    localStorage.removeItem("pedir_user");
    setUser(null);
    setEmailView(false);
    setShowPassword(false);
    setPasswordLogin("");
    setEmailLoginError("");
    setUserMenuOpen(false);
  };

  const handleGoogleCredential = useCallback(async (credential: string) => {
    setGoogleBusy(true);
    try {
      const res = await fetch(`${API}/auth/google`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_token: credential, origen: fromAds || hasAdsSignup() ? "ads" : "organic" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.detail || "Error con Google");
      const u: PedirUser = {
        id: String(data.user?.id ?? ""), full_name: data.user?.full_name ?? "Usuario",
        email: data.user?.email ?? "", perfil_completo: data.perfil_completo ?? data.user?.perfil_completo ?? false,
        access_token: data.access_token, foto_url: patientPhotoUrl(data.user?.foto_url),
      };
      if (saveUser(u)) return;
      notify(t.pedir.bienvenido);
      if (!u.perfil_completo) router.push(profileRoute);
    } catch (e) {
      notify(e instanceof Error ? e.message : t.pedir.errorLogin, false);
    } finally { setGoogleBusy(false); }
  }, [fromAds, profileRoute, router, t]);

  const handleEmailLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEmailLoginError("");
    setEmailBusy(true);
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailLogin.trim(), password: passwordLogin }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.detail || (locale === "es" ? "No se pudo iniciar sesión." : "Could not sign in."));

      const u: PedirUser = {
        id: String(data.user?.id ?? data.user_id ?? ""),
        full_name: data.user?.full_name ?? data.full_name ?? "Usuario",
        email: data.user?.email ?? emailLogin.trim(),
        perfil_completo: data.perfil_completo ?? data.user?.perfil_completo ?? false,
        access_token: data.access_token, foto_url: patientPhotoUrl(data.user?.foto_url),
      };
      if (!u.id || !u.access_token) throw new Error(locale === "es" ? "La respuesta de acceso no fue válida." : "The sign-in response was invalid.");
      setPasswordLogin("");
      if (saveUser(u)) return;
      notify(locale === "es" ? "¡Bienvenido/a a DocYa!" : "Welcome to DocYa!");
      if (!u.perfil_completo) router.push(profileRoute);
    } catch (cause) {
      setEmailLoginError(cause instanceof Error ? cause.message : (locale === "es" ? "Error de conexión." : "Connection error."));
    } finally {
      setEmailBusy(false);
    }
  };

  const googleCallback = useRef(handleGoogleCredential);
  useEffect(() => { googleCallback.current = handleGoogleCredential; }, [handleGoogleCredential]);

  useEffect(() => {
    if (!googleLoaded || !googleRef.current || user || emailView) return;
    const g = (window as GoogleWin).google?.accounts?.id;
    if (!g) return;
    const node = googleRef.current;
    if (!googleInitialized.current) {
      g.initialize({ client_id: GOOGLE_CLIENT_ID, callback: (r: { credential?: string }) => {
        if (r.credential) void googleCallback.current(r.credential);
      } });
      googleInitialized.current = true;
    }
    let width = 0;
    const render = () => {
      const available = Math.min(node.clientWidth, 400);
      if (!available || available === width) return;
      width = available;
      node.replaceChildren();
      g.renderButton(node, { theme: "outline", size: "large", shape: "rectangular",
        text: "signin_with", locale: locale === "es" ? "es-419" : "en", width, logo_alignment: "left" });
    };
    render();
    const resize = new ResizeObserver(render);
    resize.observe(node);
    return () => resize.disconnect();
  }, [googleLoaded, user, emailView, locale]);

  const handleApple = useCallback(async () => {
    setAppleBusy(true);
    try {
      const a = (window as AppleWin).AppleID?.auth;
      a?.init({ clientId: APPLE_SERVICE_ID, scope: "name email", redirectURI: "https://www.docya.com.ar/pedir", usePopup: true });
      const resp = await a?.signIn();
      if (!resp) throw new Error("Apple no respondió");
      const token = resp.authorization?.id_token;
      if (!token) throw new Error("Token inválido");
      const firstName = resp.user?.name?.firstName ?? "";
      const lastName  = resp.user?.name?.lastName ?? "";
      const fullName  = [firstName, lastName].filter(Boolean).join(" ") || undefined;
      const res = await fetch(`${API}/auth/apple`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identity_token: token,
          full_name: fullName,
          email: resp.user?.email,
          origen: fromAds || hasAdsSignup() ? "ads" : "organic",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.detail || "Error con Apple");
      const u: PedirUser = {
        id: String(data.user?.id ?? ""), full_name: data.user?.full_name ?? fullName ?? "Usuario",
        email: data.user?.email ?? "", perfil_completo: data.perfil_completo ?? data.user?.perfil_completo ?? false,
        access_token: data.access_token, foto_url: patientPhotoUrl(data.user?.foto_url),
      };
      if (saveUser(u)) return;
      notify(t.pedir.bienvenido);
      if (!u.perfil_completo) router.push(profileRoute);
    } catch (e: unknown) {
      if (e && typeof e === "object" && "error" in e && (e as { error: string }).error === "popup_closed_by_user") return;
      notify(e instanceof Error ? e.message : t.pedir.errorApple, false);
    } finally { setAppleBusy(false); }
  }, [fromAds, profileRoute, router, t]);

  // Quien ya usa Apple tiene que poder entrar desde cualquier equipo: fuera de Apple queda en "Ya tengo cuenta".
  const appleButton = (
    <button type="button" onClick={handleApple} disabled={appleBusy || !appleLoaded} className="pedir-access-button pedir-apple">
                      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 814 1000" fill="currentColor">
                    <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76 0-103.7 40.8-165.9 40.8s-105-42.3-150.9-103.2c-46-60.9-85.5-159-85.5-252.9 0-73.4 13.1-145.8 41.1-207.8 40.2-91.5 105-150 165.9-150 62.5 0 101.6 39.5 165.9 39.5 62.5 0 100.2-39.5 165.9-39.5 62.5 0 126.2 58.4 165.9 150zm-114.3-258.8c27.6-31.7 47.6-75.7 47.6-119.8 0-6.1-.5-12.2-1.6-17.3-45.1 1.6-98.8 30.3-130.5 63.2-27.6 29.9-51.2 73.9-51.2 118.5 0 6.7 1.1 13.4 1.6 15.5 2.7.5 7.1 1.1 11.6 1.1 41.9 0 91.5-28.1 122.5-61.2z" />
                  </svg>{appleBusy ? t.pedir.verificando : (locale === "es" ? "Ingresar con Apple" : "Sign in with Apple")}
    </button>
  );
  const institutionalSupport = (
    <InstitutionalSupport locale={locale} className="pedir-institutional rounded-2xl border border-white/10 bg-[#0c232b] p-6 text-center md:text-left" />
  );
  const whatsappSupport = (
    <a
      className="pedir-whatsapp-support"
      href={`https://wa.me/5491168700607?text=${encodeURIComponent(locale === "es" ? "Hola DocYa, tengo una duda antes de solicitar atención médica." : "Hi DocYa, I have a question before requesting medical care.")}`}
      target="_blank"
      rel="noopener noreferrer"
      style={{ color: text, background: dark ? "#25d36614" : "#ffffff" }}
    >
      <FaWhatsapp size={27} color={dark ? "#70e5a0" : "#167c42"} aria-hidden="true" />
      <span>
        <strong>{locale === "es" ? "Hablá con nosotros por WhatsApp" : "Talk to us on WhatsApp"}</strong>
        <small style={{ color: muted }}>{locale === "es" ? "Nuestro equipo te ayuda con tus dudas antes de pedir atención" : "Our team can answer your questions before you request care"}</small>
      </span>
      <ChevronRight size={18} aria-hidden="true" />
    </a>
  );

  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={() => { setGoogleUnavailable(false); setGoogleLoaded(true); }} onError={() => setGoogleUnavailable(true)} />
      <Script src="https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js" strategy="afterInteractive" onReady={() => setAppleLoaded(true)} />

      <div className={`pedir-ambient-page${user ? " pedir-app-page" : ""}`} style={{ minHeight: "100vh", color: text, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>

        <div className="pedir-ambient" aria-hidden="true" />

        {/* HEADER */}
        <header className={user ? "pedir-header pedir-app-shell" : "pedir-header pedir-access-header"} style={{ borderBottom: "1px solid var(--glass-line)", background: "var(--glass-bar)", backdropFilter: "blur(20px) saturate(1.4)", WebkitBackdropFilter: "blur(20px) saturate(1.4)", position: "sticky", top: 0, zIndex: 50 }}>
          <div className="pedir-header-inner" style={{ maxWidth: 1200, margin: "0 auto" }}>
            <Link href={user ? "/pedir" : "/"} className="pedir-header-logo">
              <Image
                src={showChristmasLogo ? "/docya-logo-navidad.webp" : logo}
                alt="DocYa"
                width={showChristmasLogo ? 480 : 190}
                height={showChristmasLogo ? 177 : 60}
                unoptimized={showChristmasLogo}
                style={{ width: "clamp(150px, 22vw, 190px)", height: "auto", maxHeight: 60, objectFit: "contain", display: "block", flexShrink: 0 }}
              />
            </Link>
            <div className="pedir-header-controls">
            {user && (
              <Link href="/pedir/consultas" className="pedir-header-consultas" style={{ fontSize: 13, fontWeight: 600, color: muted, textDecoration: "none", padding: "8px 12px", borderRadius: 999, border: `1px solid ${border}`, transition: "all 0.15s", flexShrink: 0 }}>
                {t.pedir.misConsultas}
              </Link>
            )}
            {user ? (
              <div className="pedir-header-user-menu" style={{ position: "relative" }}>
                <button
                  onClick={() => setUserMenuOpen(o => !o)}
                  aria-label={locale === "es" ? "Mi cuenta" : "My account"}
                  aria-expanded={userMenuOpen}
                  className="pedir-header-user"
                  style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: 999, border: `1px solid ${border}`, background: "transparent", color: text, cursor: "pointer", fontSize: 14, fontWeight: 600, fontFamily: "inherit" }}
                >
                  <User size={16} />
                  <span className="pedir-header-user-name">{user.full_name.split(" ")[0]}</span>
                  <ChevronDown size={14} style={{ color: muted }} />
                </button>
                {userMenuOpen && (
                  <div style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", background: dark ? "#0f2a35" : "#fff", border: `1px solid ${border}`, borderRadius: 14, padding: "8px", minWidth: 180, boxShadow: "0 12px 40px rgba(0,0,0,0.25)", zIndex: 100 }}>
                    <p style={{ fontSize: 12, color: muted, padding: "4px 12px 8px" }}>{user.email}</p>
                    <button onClick={() => router.push("/pedir/perfil")} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "10px 12px", borderRadius: 10, background: "none", border: "none", color: text, cursor: "pointer", fontSize: 14, fontWeight: 600, fontFamily: "inherit" }}><User size={15} />{locale === "es" ? "Mi perfil" : "My profile"}</button>
                    {PATIENT_REFERRALS_ENABLED && <button onClick={() => router.push("/pedir/invitar")} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "10px 12px", borderRadius: 10, background: "none", border: "none", color: text, cursor: "pointer", fontSize: 14, fontWeight: 600, fontFamily: "inherit" }}>
                      <Gift size={15} /> {locale === "es" ? "Invitá amigos" : "Invite friends"}
                    </button>}
                    <button onClick={logout} style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "10px 12px", borderRadius: 10, background: "none", border: "none", color: "#f87171", cursor: "pointer", fontSize: 14, fontWeight: 600, fontFamily: "inherit" }}>
                      <LogOut size={15} /> {t.pedir.salir}
                    </button>
                  </div>
                )}
              </div>
            ) : null}
            <button className="pedir-header-language" onClick={() => setLocale(locale === "es" ? "en" : "es")} aria-label={locale === "es" ? "Switch to English" : "Cambiar a Español"} title={locale === "es" ? "English" : "Español"} style={{ background: "none", cursor: "pointer", color: muted, padding: 8, borderRadius: 999, display: "flex", alignItems: "center", gap: 4, border: `1px solid ${border}`, position: "relative" }}>
              <Globe size={18} />
              <span style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase" }}>{user ? (locale === "es" ? "EN" : "ES") : (locale === "es" ? "English" : "Español")}</span>
            </button>
            <button className="pedir-header-theme" onClick={() => setTheme(dark ? "light" : "dark")} aria-label={locale === "es" ? dark ? "Usar tema claro" : "Usar tema oscuro" : dark ? "Switch to light mode" : "Switch to dark mode"} style={{ background: "none", cursor: "pointer", color: muted, padding: 8, borderRadius: 999, display: "flex", alignItems: "center", border: `1px solid ${border}` }}>
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            </div>
          </div>
        </header>

        <main className={user ? "pedir-app-main" : undefined} style={{ maxWidth: 1200, margin: "0 auto", padding: "0 24px 48px" }}>
          {user ? (
            /* ── LOGUEADO ─────────────────────────────────────── */
            <>
              <TransferenciaPendiente api={API} user={user} english={locale === "en"} dark={dark} />
              <WhatsappNoticePreference token={user.perfil_completo ? user.access_token : undefined} />
              <PatientHomeDashboard
                name={user.full_name.split(" ")[0]}
                photo={user.foto_url}
                dark={dark}
                locale={locale}
                prices={precios}
                pricesLoading={pricesLoading}
                referralsEnabled={PATIENT_REFERRALS_ENABLED}
                referralSummary={referralSummary}
                onService={(service, pediatrics = false) => {
                  if (!checkAccess()) return;
                  if (service === "teleconsulta") startTeleconsulta(pediatrics);
                  else router.push(service === "enfermero" ? "/pedir/solicitar?tipo=enfermero" : `/pedir/filtro?tipo=medico${pediatrics ? "&pediatria=1" : ""}`);
                }}
                onReferral={() => referralSummary && referralSummary.available_rewards_count > 0 ? startTeleconsulta() : router.push("/pedir/invitar")}
                help={whatsappSupport}
                credential={isPatientTokenUsable(user.access_token)
                  ? <PatientCredential key={user.id} token={user.access_token} locale={locale} dark={dark} /> : null}
                whatsapp={offersWhatsapp && whatsappUrl && isPatientTokenUsable(user.access_token)
                  ? <WhatsappAccountOrder api={API} token={user.access_token} english={locale === "en"} canOrder={() => {
                      if (!checkAccess()) return false;
                      if (!user.perfil_completo) router.push("/pedir/perfil");
                      return user.perfil_completo;
                    }} /> : null}
              />

              <p className="mb-6 text-center text-sm leading-relaxed" style={{ color: muted }}>{t.pedir.trustSummary}</p>

              {/* EMERGENCY STRIP */}
              <div style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.18)", borderRadius: 16, padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <AlertTriangle size={22} color="#f87171" />
                  <div>
                    <p style={{ fontWeight: 700, color: dark ? "#fca5a5" : "#b91c1c", fontSize: 16, margin: 0 }}>{t.pedir.emergencia}</p>
                    <p style={{ color: muted, fontSize: 14, margin: 0 }}>{t.pedir.emergenciaDetalle}</p>
                  </div>
                </div>
                <a href="tel:107" style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 48, padding: "8px 24px", borderRadius: 12, background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)", color: dark ? "#fca5a5" : "#b91c1c", fontWeight: 700, fontSize: 16, textDecoration: "none" }}>
                  <Phone size={16} /> {t.pedir.llamar107}
                </a>
              </div>
            </>
          ) : (
            <div className="pedir-login">
              <div className="pedir-login-intro">
                <h1 tabIndex={-1} className="pedir-access-title">
                  {emailView ? (locale === "es" ? "Ingresá con tu correo" : "Sign in with email")
                    : wantsCertificate ? (locale === "es" ? "Consulta por certificado médico" : "Medical certificate consultation")
                    : wantsTeleconsulta ? (locale === "es" ? "Pedí tu teleconsulta" : "Request a video consultation")
                    : (locale === "es" ? "Pedí un médico ahora" : "See a doctor now")}
                </h1>
                <p className="pedir-access-intro">
                  {emailView ? (locale === "es" ? "Usá el correo y la contraseña de tu cuenta DocYa." : "Use the email and password for your DocYa account.")
                    : wantsTeleconsulta ? (locale === "es" ? "Vas a ver el precio antes de pagar." : "You will see the price before paying.")
                    : (locale === "es" ? "Las 24 horas, sin turno." : "24 hours a day, no appointment.")}
                </p>
                <GoogleRating english={locale === "en"} className="mt-4" />
              </div>
              <section className="pedir-login-card">
                {!emailView ? (
                  <div className="pedir-access-options">
                    <div className="pedir-access-main">
                    <div className="pedir-google">
                      <div ref={googleRef} style={{ visibility: googleBusy ? "hidden" : "visible", width: "100%", colorScheme: "light" }} />
                      {googleBusy && <span role="status">{t.pedir.verificando}</span>}
                      {googleUnavailable && <span role="status">{locale === "es" ? "Google no está disponible. Elegí otra opción." : "Google is unavailable. Choose another option."}</span>}
                    </div>
                    <p className="pedir-access-note">{locale === "es" ? "Google es lo más fácil: no necesitás contraseña." : "Google is the easiest way: no password needed."}</p>
                    </div>
                    {appleDevice && appleButton}
                    <Link href={registerRoute} className="pedir-access-button pedir-access-create">
                      {locale === "es" ? "Crear cuenta con mi correo" : "Create an account with my email"}
                    </Link>
                    <button type="button" className="pedir-access-button" onClick={() => setEmailView(true)}>
                      {locale === "es" ? "Ya tengo cuenta" : "I already have an account"}
                    </button>
                    <div className="pedir-access-app">
                      <p>{locale === "es" ? "O pedilo desde la app DocYa" : "Or request it from the DocYa app"}</p>
                      <AppStoreBadges download={locale === "es" ? "Descargar DocYa en" : "Download DocYa on"} />
                    </div>
                    {offersWhatsapp && whatsappUrl && (
                      <a className="pedir-whatsapp-order" target="_blank" rel="noopener noreferrer"
                        href={whatsappOrderLink(whatsappUrl, locale === "en")}>
                        <span className="pedir-whatsapp-icon"><FaWhatsapp size={24} aria-hidden="true" /></span>
                        <span className="pedir-whatsapp-copy">
                          <strong>{locale === "es" ? "¿Te resulta difícil? Pedilo por WhatsApp" : "Finding it hard? Request on WhatsApp"}</strong>
                          <small>{locale === "es" ? "Te guía DocYa IA, nuestra asistente virtual, y la videollamada es con un médico. Escribí o mandá un audio, sin crear una cuenta." : "DocYa AI, our virtual assistant, guides you, and the video call is with a doctor. Text or voice message, no account needed."}</small>
                        </span>
                      </a>
                    )}
                    {offersWhatsapp && whatsappUrl && locale === "es" && (
                      <Link className="pedir-whatsapp-how" href="/medico-por-whatsapp">Cómo funciona por WhatsApp</Link>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleEmailLogin} className="pedir-access-options">
                    <label className="pedir-access-field">
                      {locale === "es" ? "Correo electrónico" : "Email address"}
                      <input autoFocus type="email" autoComplete="username" required value={emailLogin} onChange={event => setEmailLogin(event.target.value)} />
                    </label>
                    <div className="pedir-access-field">
                      <label htmlFor="pedir-login-password">{locale === "es" ? "Tu contraseña" : "Your password"}</label>
                      <div className="pedir-password-field">
                        <input id="pedir-login-password" type={showPassword ? "text" : "password"} autoComplete="current-password" required value={passwordLogin} onChange={event => setPasswordLogin(event.target.value)} />
                        <button type="button" onClick={() => setShowPassword(value => !value)}
                          aria-label={locale === "es" ? (showPassword ? "Ocultar contraseña" : "Mostrar contraseña") : (showPassword ? "Hide password" : "Show password")}>
                          {showPassword ? <EyeOff size={22} aria-hidden="true" /> : <Eye size={22} aria-hidden="true" />}
                        </button>
                      </div>
                    </div>
                    {emailLoginError && <p role="alert" className="pedir-access-error">{emailLoginError}</p>}
                    <button type="submit" className="pedir-access-button pedir-access-primary" disabled={emailBusy}>
                      {emailBusy ? (locale === "es" ? "Ingresando…" : "Signing in…") : (locale === "es" ? "Ingresar" : "Sign in")}
                    </button>
                    {!appleDevice && appleButton}
                    <button type="button" className="pedir-access-button" disabled={emailBusy} onClick={() => {
                      setPasswordLogin(""); setShowPassword(false); setEmailLoginError(""); setEmailView(false);
                    }}>
                      {locale === "es" ? "Volver a las opciones de acceso" : "Back to sign-in options"}
                    </button>
                  </form>
                )}
                <div className="pedir-access-support">
                  <a href="https://wa.me/5491168700607" target="_blank" rel="noopener noreferrer">
                    <FaWhatsapp aria-hidden="true" /> {locale === "es" ? "Hablá con una persona" : "Talk to a person"}
                  </a>
                  <p><ShieldCheck size={18} aria-hidden="true" /> {locale === "es" ? "Tus datos están protegidos" : "Your data is protected"}</p>
                </div>
              </section>
              {institutionalSupport}
            </div>
          )}
          {user && institutionalSupport}
        </main>

        {/* FOOTER */}
        <footer style={{ borderTop: `1px solid ${border}`, padding: "24px 24px", textAlign: "center" }}>
          <p style={{ fontSize: 14, lineHeight: "24px", color: muted }}>
            {t.pedir.footerText}
            <Link href="/legal/pacientes/terminos" style={{ color: muted, textDecoration: "underline" }}>{t.pedir.terminos}</Link>
            {" · "}
            <Link href="/legal/pacientes/privacidad" style={{ color: muted, textDecoration: "underline" }}>{t.pedir.privacidad}</Link>
          </p>
        </footer>
      </div>

      {deviceModalOpen && <TeleconsultaDeviceModal onClose={() => setDeviceModalOpen(false)} onSuccess={markDevicesTested} onContinue={() => {
        setDeviceModalOpen(false);
        router.push(`/pedir/filtro?tipo=teleconsulta${telePediatricaPendiente ? "&pediatria=1" : ""}`);
      }} />}
      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }
        .pedir-header { width: 100%; padding: 0 16px; }
        .pedir-header-inner { min-width: 0; height: 64px; display: flex; align-items: center; gap: 10px; }
        .pedir-header-logo { display: flex; align-items: center; flex: 0 0 auto; min-width: 0; }
        .pedir-header-controls { min-width: 0; margin-left: auto; display: flex; align-items: center; gap: 10px; }
        .pedir-header-consultas, .pedir-header-user, .pedir-header-language, .pedir-header-theme { flex: 0 0 auto; }
        .pedir-header-user-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .pedir-hero { display: grid; grid-template-columns: 1fr auto; gap: 24px; align-items: center; padding: 40px 0 36px; }
        .pedir-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 40px; }
        .pedir-documents-banner { display: flex; align-items: center; gap: 16px; min-height: 92px; padding: 18px 20px; margin: -18px 0 32px; border-radius: 20px; transition: transform .15s, box-shadow .15s; }
        .pedir-documents-banner:hover { transform: translateY(-2px); box-shadow: 0 10px 28px rgba(0,0,0,.12); }
        .pedir-documents-icon { width: 46px; height: 46px; flex: 0 0 auto; display: flex; align-items: center; justify-content: center; border-radius: 14px; background: rgba(0,179,166,.11); }
        .pedir-documents-copy { min-width: 0; flex: 1; }
        .pedir-documents-arrow { flex: 0 0 auto; }
        .pedir-login { display: grid; grid-template-columns: minmax(0, 480px); justify-content: center; gap: var(--space-3); padding: var(--space-4) 0 0; }
        .pedir-login-intro { text-align: center; }
        .pedir-access-title { font-size: var(--text-display); line-height: 40px; font-weight: 800; margin: 0 0 var(--space-1); }
        .pedir-access-intro { font-size: var(--text-lead); line-height: 24px; margin: 0; opacity: .82; }
        .pedir-login-card { width: 100%; min-width: 0; padding: var(--space-3); border: 1px solid var(--glass-line); border-radius: var(--radius-panel); background: var(--glass-card); box-shadow: var(--glass-shadow); }
        .pedir-access-options { display: grid; gap: var(--space-2); }
        .pedir-access-main { min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-1); padding: var(--space-2); border: 1px solid var(--panel-main-line); border-radius: var(--radius-card); background: var(--panel-main); }
        .pedir-google { min-width: 0; min-height: 48px; display: flex; position: relative; align-items: center; justify-content: center; }
        .pedir-google > [role=status] { position: absolute; }
        .pedir-access-note { margin: 0; text-align: center; font-size: var(--text-body); line-height: 24px; }
        .pedir-login-card .pedir-access-button { min-height: 56px; }
        .pedir-access-button { width: 100%; display: flex; align-items: center; justify-content: center; gap: var(--space-1); padding: var(--space-1) var(--space-2); border: 1px solid var(--glass-line); border-radius: var(--radius-control); background: transparent; color: inherit; text-align: center; text-decoration: none; font: inherit; font-size: var(--text-lead); line-height: 24px; font-weight: 700; cursor: pointer; transition: background-color .18s ease, border-color .18s ease; }
        .pedir-access-create { background: var(--glass-inset); border-color: rgba(20,184,166,.6); }
        .pedir-access-button:hover { background-color: rgba(20,184,166,.14); }
        .pedir-access-primary, .pedir-access-primary:hover, .light .pedir-access-create, .light .pedir-access-create:hover { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
        .pedir-apple, .pedir-apple:hover { background: #161f2c; color: #fff; border-color: #526276; }
        .pedir-access-button:disabled { cursor: wait; opacity: .65; }
        .pedir-access-app { display: grid; justify-items: center; gap: var(--space-2); padding: var(--space-1) 0; }
        .pedir-access-app p { margin: 0; font-size: var(--text-body); line-height: 24px; font-weight: 600; text-align: center; }
        .pedir-whatsapp-order { display: flex; align-items: flex-start; gap: var(--space-2); padding: var(--space-2); border: 1px solid rgba(37,168,92,.5); border-radius: var(--radius-card); background: var(--panel-whatsapp); color: inherit; text-decoration: none; transition: border-color .18s ease; }
        .pedir-whatsapp-order:hover { border-color: #25a85c; }
        .pedir-whatsapp-icon { display: grid; place-items: center; flex: 0 0 48px; height: 48px; border-radius: var(--radius-control); background: #0f7a3d; color: #fff; }
        .pedir-whatsapp-copy { display: grid; gap: 4px; min-width: 0; }
        .pedir-whatsapp-copy strong { font-size: var(--text-lead); line-height: 24px; }
        .pedir-whatsapp-copy small { font-size: var(--text-body); line-height: 24px; }
        .pedir-whatsapp-how { justify-self: center; padding: var(--space-1); font-size: var(--text-body); line-height: 24px; text-decoration: underline; text-underline-offset: 4px; }
        .pedir-access-support { margin-top: var(--space-2); padding-top: var(--space-2); border-top: 1px solid var(--glass-line); }
        .pedir-access-support a, .pedir-access-support p { display: flex; align-items: center; justify-content: center; gap: var(--space-1); font-size: var(--text-body); line-height: 24px; text-align: center; }
        .pedir-access-support a { min-height: 48px; color: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 4px; }
        .pedir-access-support p { margin: 0; }
        .pedir-access-field { display: grid; gap: var(--space-1); font-size: var(--text-body); line-height: 24px; font-weight: 600; }
        .pedir-access-field input { width: 100%; min-height: 56px; border: 1px solid rgba(0,150,137,.6); border-radius: var(--radius-control); background: var(--glass-inset); color: inherit; padding: var(--space-1) var(--space-2); font-size: var(--text-body); }
        .pedir-password-field { position: relative; }
        .pedir-password-field input { padding-right: 56px; }
        .pedir-password-field button { position: absolute; right: 4px; top: 4px; width: 48px; height: 48px; display: grid; place-items: center; color: inherit; cursor: pointer; }
        .pedir-access-error { margin: 0; padding: var(--space-1) var(--space-2); background: rgba(239,68,68,.15); border-radius: var(--radius-control); }
        .pedir-login-card :is(button,a,input):focus-visible { outline: 3px solid #00a998; outline-offset: 3px; }
        .pedir-app-main .pedir-institutional { margin-top: var(--space-4); }
        @media (min-width: 1000px) {
          .pedir-login { grid-template-columns: minmax(0, 1fr) 480px; grid-template-rows: auto 1fr; column-gap: var(--space-8); row-gap: var(--space-4); align-items: start; max-width: 1056px; margin: 0 auto; padding-top: var(--space-6); }
          .pedir-login-intro { text-align: left; padding-top: var(--space-6); }
          .pedir-access-title { font-size: 56px; line-height: 64px; margin-bottom: var(--space-2); }
          .pedir-access-intro { font-size: var(--text-title); line-height: 32px; }
          .pedir-login-card { grid-column: 2; grid-row: 1 / span 2; }
        }
        .wa-card { min-width: 220px; }
        .pedir-help-options { display: grid; gap: 12px; width: 340px; max-width: 100%; min-width: 0; }
        .pedir-whatsapp-support { display: flex; align-items: center; gap: 16px; width: 100%; min-height: 80px; padding: 16px 24px; border: 1px solid #25a85c70; border-radius: 16px; box-shadow: var(--glass-shadow); text-decoration: none; transition: border-color .18s ease, background-color .18s ease; }
        .pedir-whatsapp-support:hover { border-color: #25a85c; }
        .pedir-whatsapp-support > :global(svg) { flex-shrink: 0; }
        .pedir-whatsapp-support > span { display: grid; gap: 4px; min-width: 0; flex: 1; }
        .pedir-whatsapp-support strong { font-size: 16px; line-height: 24px; }
        .pedir-whatsapp-support small { font-size: 14px; line-height: 20px; }
        @media (max-width: 900px) {
          .pedir-cards { grid-template-columns: 1fr; }
          .pedir-documents-banner { margin-top: -22px; }

        }
        @media (max-width: 640px) {
          .pedir-header { padding: 10px 12px 12px; }
          .pedir-header-inner { height: auto; display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; }
          .pedir-header-logo { height: 42px; justify-self: start; }
          .pedir-header-logo img { width: 160px !important; }
          .pedir-header-controls { width: 100%; min-width: 0; margin-left: 0; display: grid; grid-template-columns: minmax(76px, .9fr) minmax(88px, 1.1fr) 50px 44px; gap: 6px; align-items: center; }
          .pedir-header-consultas, .pedir-header-user, .pedir-header-language, .pedir-header-theme { min-width: 0; min-height: 46px; justify-content: center; }
          .pedir-header-consultas { padding: 8px 6px !important; font-size: 12px !important; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .pedir-header-user-menu { min-width: 0; }
          .pedir-header-user { width: 100%; padding: 8px 8px !important; gap: 5px !important; }
          .pedir-header-user-name { min-width: 0; flex: 1; text-align: left; }
          .pedir-header-language { padding: 8px 6px !important; gap: 3px !important; }
          .pedir-header-theme { padding: 8px 10px !important; }
          .pedir-header-user-menu > div { right: 0; max-width: calc(100vw - 24px); }
          .pedir-hero { grid-template-columns: 1fr; gap: 16px; padding: 24px 0 28px; }
          .wa-card { min-width: auto; width: 100%; }
          .pedir-help-options { width: 100%; }
          .pedir-documents-banner { min-height: 0; gap: 12px; padding: 16px; margin: -20px 0 28px; align-items: flex-start; }
          .pedir-documents-icon { width: 42px; height: 42px; border-radius: 13px; }
          .pedir-documents-banner p:first-child { font-size: 15px !important; }
          .pedir-documents-secondary { display: none; }
          .pedir-documents-arrow { margin-top: 10px; }
          .pedir-login { padding-top: var(--space-3); }
          .pedir-login-card { padding: var(--space-2); }
          .pedir-access-header { padding: 0 16px; }
          .pedir-access-header .pedir-header-inner { display: flex; height: 64px; }
          .pedir-access-header .pedir-header-logo img { width: 120px !important; }
          .pedir-access-header .pedir-header-controls { display: flex; width: auto; margin-left: auto; gap: 8px; }
          .pedir-access-header .pedir-header-language { padding: 8px 12px !important; gap: 4px !important; }
          .pedir-access-header .pedir-header-theme { width: 46px; justify-content: center; }
        }
        @media (max-width: 340px) {
          .pedir-header-controls { grid-template-columns: minmax(70px, .85fr) minmax(76px, 1.15fr) 46px 42px; gap: 4px; }
          .pedir-header-consultas { font-size: 11px !important; }
          .pedir-header-user { font-size: 13px !important; padding: 8px 6px !important; }
          .pedir-header-language { font-size: 0; }
        }
        .pedir-app-shell { padding: 0 20px; }
        .pedir-app-shell .pedir-header-inner { position: relative; display: flex; align-items: center; height: 72px; min-height: 72px; }
        .pedir-app-shell .pedir-header-logo { position: absolute; left: 50%; transform: translateX(-50%); height: auto; }
        .pedir-app-shell .pedir-header-logo img { width: clamp(120px, 22vw, 158px) !important; max-height: 50px !important; }
        .pedir-app-shell .pedir-header-controls { display: flex; width: auto; gap: 6px; margin-left: auto; }
        .pedir-app-shell .pedir-header-consultas { display: none; }
        .pedir-app-shell .pedir-header-language { position: absolute !important; left: 0; min-width: 54px; min-height: 40px; padding: 8px !important; }
        .pedir-app-shell .pedir-header-user, .pedir-app-shell .pedir-header-theme { display: flex; justify-content: center; width: 38px; height: 40px; min-height: 40px; padding: 8px !important; }
        .pedir-app-shell .pedir-header-user-name, .pedir-app-shell .pedir-header-user > svg:last-child { display: none; }
        @media (max-width: 640px) {
          .pedir-app-shell { padding: 0 16px; }
          .pedir-app-shell .pedir-header-inner { height: 66px; min-height: 66px; }
          .pedir-app-shell .pedir-header-logo img { width: 120px !important; }
          .pedir-app-shell .pedir-header-user, .pedir-app-shell .pedir-header-theme { width: 34px; padding: 7px !important; }
          .pedir-app-shell .pedir-header-controls { gap: 4px; }
          .pedir-app-main { padding-left: 16px !important; padding-right: 16px !important; }
          .pedir-app-page { padding-bottom: calc(76px + env(safe-area-inset-bottom)); }
          .pedir-app-main .pedir-whatsapp-support { padding: 16px; }
        }
      `}</style>
    </>
  );
}
