"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CUD_REQUEST_HREF, isCudRequest } from "@/lib/pedir/cudRequest";
import { PATIENT_LOGIN_RETURN_KEY, PATIENT_SESSION_INVALID, PATIENT_SESSION_MESSAGE, isPatientTokenUsable, patientFetch, paymentLoginReturnPath } from "@/lib/pedir/session";

const requireProfile = new Set(["/pedir/filtro", "/pedir/solicitar", "/pedir/pago", "/pedir/qr", "/pedir/paypal", "/pedir/transferencia"]);

export default function PatientSessionGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [verifiedPath, setVerifiedPath] = useState<string | null>(null);
  const [profileError, setProfileError] = useState(false);
  const [retry, setRetry] = useState(0);
  const checkingProfile = requireProfile.has(pathname) && verifiedPath !== pathname;

  useEffect(() => {
    const protectedPath = requireProfile.has(pathname);
    if (!protectedPath) {
      setVerifiedPath(null);
      setProfileError(false);
      if (pathname !== "/pedir") return;
    }
    const controller = new AbortController();
    async function verifyProfile() {
      const user = JSON.parse(localStorage.getItem("pedir_user") || "null");
      if (!user) {
        if (protectedPath) router.replace("/pedir");
        return;
      }
      const profile = () => {
        const query = new URLSearchParams(window.location.search);
        const intent = query.get("intencion") || (query.get("tipo") === "teleconsulta" ? "teleconsulta" : query.get("tipo") === "medico" ? "domicilio" : "");
        if (intent) query.set("intencion", intent);
        const profileQuery = new URLSearchParams([...query].filter(([key]) => ["intencion", "origen", "pediatria", "servicio"].includes(key)));
        localStorage.setItem("pedir_user", JSON.stringify({ ...user, perfil_completo: false }));
        router.replace(`/pedir/perfil${profileQuery.size ? "?" + profileQuery : ""}`);
      };
      if (!isPatientTokenUsable(user.access_token)) return;
      if (user.perfil_completo !== true) { profile(); return; }
      if (!protectedPath) return;
      setProfileError(false);
      setVerifiedPath(null);
      const res = await patientFetch(`${process.env.NEXT_PUBLIC_API_BASE}/consultas/perfil-requerido`, {
        headers: { Authorization: `Bearer ${user.access_token}` },
        cache: "no-store",
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (res.status === 403) { profile(); return; }
      if (!res.ok) throw new Error("No se pudo verificar el perfil");
      setVerifiedPath(pathname);
    }
    void verifyProfile().catch(() => { if (!controller.signal.aborted) setProfileError(true); });
    return () => controller.abort();
  }, [pathname, router, retry]);
  const [invalid, setInvalid] = useState(false);
  const loginButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const showLogin = () => setInvalid(true);
    const checkSession = () => {
      try {
        const raw = localStorage.getItem("pedir_user");
        if (!raw) return;
        const user = JSON.parse(raw);
        if (!isPatientTokenUsable(user?.access_token)) showLogin();
      } catch { showLogin(); }
    };
    window.addEventListener(PATIENT_SESSION_INVALID, showLogin);
    window.addEventListener("focus", checkSession);
    checkSession();
    return () => {
      window.removeEventListener(PATIENT_SESSION_INVALID, showLogin);
      window.removeEventListener("focus", checkSession);
    };
  }, [pathname]);

  useEffect(() => {
    if (invalid) loginButton.current?.focus();
  }, [invalid]);

  const login = () => {
    // Conservamos la consulta y los pagos pendientes para su recuperación.
    try {
      const user = JSON.parse(localStorage.getItem("pedir_user") || "null");
      const path = window.location.pathname + window.location.search;
      if (user?.id && paymentLoginReturnPath(path)) {
        sessionStorage.setItem(PATIENT_LOGIN_RETURN_KEY, JSON.stringify({ ownerId: String(user.id), path }));
      }
    } catch { /* Volver a ingresar sigue disponible sin recuperación local. */ }
    localStorage.removeItem("pedir_user");
    sessionStorage.removeItem("pedir_user");
    window.location.assign(isCudRequest(new URLSearchParams(window.location.search)) ? CUD_REQUEST_HREF : "/pedir");
  };

  return <>
    {!checkingProfile && <div inert={invalid}>{children}</div>}
    {checkingProfile && !invalid && <div role="status" className="mx-auto max-w-lg p-6">
      {profileError ? <><p>No pudimos verificar tu perfil.</p>
        <button type="button" className="mt-3 underline" onClick={() => setRetry(value => value + 1)}>Reintentar</button></>
        : "Verificando tu perfil…"}
    </div>}
    {invalid && <div role="alertdialog" aria-modal="true" aria-labelledby="patient-session-title" aria-describedby="patient-session-description" style={{ position: "fixed", inset: 0, zIndex: 20000, display: "grid", placeItems: "center", padding: 20, background: "rgba(2,12,20,.82)", backdropFilter: "blur(8px)" }}>
      <div style={{ width: "100%", maxWidth: 420, borderRadius: 24, padding: 28, background: "#102730", color: "#fff", boxShadow: "0 24px 80px rgba(0,0,0,.4)" }}>
        <h2 id="patient-session-title" style={{ margin: 0, fontSize: 23 }}>Volvé a iniciar sesión</h2>
        <p id="patient-session-description" style={{ lineHeight: 1.6, color: "#c4d8dc" }}>{PATIENT_SESSION_MESSAGE}</p>
        <p style={{ lineHeight: 1.5, color: "#c4d8dc", fontSize: 14 }}>Si ya hiciste la transferencia, no la repitas. Iniciá sesión para continuar con tu solicitud.</p>
        <button ref={loginButton} type="button" onClick={login} style={{ width: "100%", minHeight: 50, marginTop: 10, border: 0, borderRadius: 14, background: "#00b3a6", color: "#fff", fontSize: 16, fontWeight: 750, cursor: "pointer" }}>Iniciar sesión</button>
      </div>
    </div>}
  </>;
}
