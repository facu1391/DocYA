"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, Phone, CreditCard,
  Calendar, Users, CheckCircle2, Loader2, ChevronDown,
  UserRound,
} from "lucide-react";
import AddressInput from "./AddressInput";
import PatientDataCorrection from "./PatientDataCorrection";
import WhatsappConsultationConsent from "./WhatsappConsultationConsent";
import { usePedirTheme } from "./theme";
import { useI18n } from "@/lib/i18n/context";
import { cudQuery } from "@/lib/pedir/cudRequest";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WhatsappNoticeChoice, useWhatsappNoticeAvailability } from "./WhatsappNoticePreference";
import InternationalPhoneInput, { normalizePhoneNumber } from "@/components/common/InternationalPhoneInput";
import { getCountries, type CountryCode } from "libphonenumber-js";

const API = process.env.NEXT_PUBLIC_API_BASE!;

type PedirUser = { id: string; full_name: string; email: string; perfil_completo: boolean; access_token?: string };

const notify = (msg: string, ok = true) => {
  if (typeof document === "undefined") return;
  const el = document.createElement("div");
  el.textContent = msg;
  el.style.cssText = `position:fixed;bottom:24px;right:24px;z-index:9999;padding:12px 20px;border-radius:12px;font-size:14px;font-weight:600;color:#fff;background:${ok ? "rgba(0,179,166,0.9)" : "rgba(239,68,68,0.9)"};box-shadow:0 8px 24px rgba(0,0,0,0.25)`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3500);
};

export default function PerfilScreen() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const [user, setUser] = useState<PedirUser | null>(null);
  const { dark, bg, surface, brandBorder: border, text, muted, inputBg, headerBg, logo } = usePedirTheme();

  const [tipoDoc,     setTipoDoc]     = useState("dni");
  const [paisPasaporte, setPaisPasaporte] = useState("");
  const [nombreCompleto, setNombreCompleto] = useState("");
  const [nroDoc,      setNroDoc]      = useState("");
  const avisosDisponibles = useWhatsappNoticeAvailability();
  const [avisos, setAvisos] = useState<boolean>();
  const [telefono,    setTelefono]    = useState("");
  const [telefonoPais, setTelefonoPais] = useState<CountryCode>("AR");
  const [direccion,   setDireccion]   = useState("");
  const [fechaNac,    setFechaNac]    = useState("");
  const [sexo,        setSexo]        = useState("masculino");
  const [acepta,      setAcepta]      = useState(false);
  const [submitting,  setSubmitting]  = useState(false);
  const paises = useMemo(() => {
    const names = new Intl.DisplayNames(["es"], { type: "region" });
    return getCountries()
      .map(code => names.of(code) || code)
      .sort((a, b) => a.localeCompare(b, "es"));
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("pedir_user");
      if (!raw) { router.replace("/pedir"); return; }
      const u = JSON.parse(raw) as PedirUser;
      setUser(u);
      setNombreCompleto(u.full_name ?? "");
    } catch { router.replace("/pedir"); }
  }, [router]);

  // Si DocYa ya aprobó una corrección, el saludo del inicio muestra el nombre nuevo.
  const actualizarNombre = useCallback((full_name: string) => {
    try {
      const guardado = JSON.parse(localStorage.getItem("pedir_user") || "null");
      if (guardado && guardado.full_name !== full_name) localStorage.setItem("pedir_user", JSON.stringify({ ...guardado, full_name }));
    } catch {}
  }, []);

  const guardar = useCallback(async () => {
    if (!user) return;
    if (nombreCompleto.trim().split(/\s+/).length < 2) return notify("Ingresá tu nombre y apellido completos.", false);
    if (!nroDoc.trim())    return notify(t.perfil.dniRequerido, false);
    if (tipoDoc === "pasaporte" && !paisPasaporte) return notify("Seleccioná el país que emitió tu pasaporte.", false);
    if (!direccion.trim()) return notify(t.perfil.direccionRequerida, false);
    if (!fechaNac)         return notify(t.perfil.fechaRequerida, false);
    if (!telefono.trim())  return notify(t.perfil.telRequerido, false);
    if (!acepta)           return notify(t.perfil.terminosRequeridos, false);

    if (avisosDisponibles && user.access_token && avisos === undefined) return notify("Elegí si querés recibir avisos por WhatsApp.", false);
    const telefonoCom = normalizePhoneNumber(telefono, telefonoPais);
    if (!telefonoCom)
      return notify(t.perfil.telInvalido, false);

    setSubmitting(true);
    try {
      const res = await fetch(`${API}/completar_perfil`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(user.access_token && { Authorization: "Bearer " + user.access_token }) },
        body: JSON.stringify({
          user_id:          user.id,
          full_name:        nombreCompleto.trim(),
          telefono:         telefonoCom,
          acepta_avisos_whatsapp: avisosDisponibles && user.access_token ? avisos : undefined,
          tipo_documento:   tipoDoc,
          numero_documento: nroDoc.trim(),
          pais:             tipoDoc === "dni" ? "Argentina" : paisPasaporte,
          direccion:        direccion.trim(),
          fecha_nacimiento: fechaNac,
          sexo,
          acepta_terminos:  acepta,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.detail || t.perfil.errorGuardar);

      const updated: PedirUser = { ...user, full_name: data.user?.full_name ?? nombreCompleto.trim(), perfil_completo: true };
      localStorage.setItem("pedir_user", JSON.stringify(updated));
      notify(t.perfil.exito);
      const params = new URLSearchParams(window.location.search);
      const intent = params.get("intencion");
      const ads = params.get("origen") === "ads" ? "&origen=ads" : "";
      router.push(intent === "teleconsulta" || intent === "certificado" || intent === "domicilio" ? `/pedir?intencion=${intent}${params.get("pediatria") === "1" ? "&pediatria=1" : ""}${ads}${intent === "domicilio" ? cudQuery(params) : ""}` : "/pedir");
    } catch (e) {
      notify(e instanceof Error ? e.message : t.perfil.errorGeneral, false);
    } finally {
      setSubmitting(false);
    }
  }, [user, nombreCompleto, nroDoc, paisPasaporte, direccion, fechaNac, telefono, telefonoPais, acepta, avisos, avisosDisponibles, tipoDoc, sexo, router, t]);

  if (!user) return null;

  const inputStyle: React.CSSProperties = {
    width: "100%", background: inputBg, border: `1px solid ${border}`,
    borderRadius: 14, padding: "14px 16px", color: text, fontSize: 15,
    outline: "none", boxSizing: "border-box", fontFamily: "inherit",
  };

  return (
    <div style={{ minHeight: "100vh", background: bg, color: text, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>

      {/* HEADER */}
      <header style={{ borderBottom: `1px solid ${border}`, background: headerBg, backdropFilter: "blur(14px)", position: "sticky", top: 0, zIndex: 50, padding: "0 20px" }}>
        <div style={{ maxWidth: 720, margin: "0 auto", height: 60, display: "flex", alignItems: "center", gap: 16 }}>
          <Link href="/pedir" style={{ color: muted, display: "flex" }}><ArrowLeft size={22} /></Link>
          <Image src={logo} alt="DocYa" width={80} height={26} style={{ width: 80, height: "auto", maxHeight: 26, objectFit: "contain", display: "block", flexShrink: 0 }} />
        </div>
      </header>

      <main style={{ maxWidth: 720, margin: "0 auto", padding: "32px 20px 80px" }}>
        {user.perfil_completo ? (
          <>
            <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 24 }}>{locale === "en" ? "My profile" : "Mi perfil"}</h1>
            <PatientDataCorrection token={user.access_token} onName={actualizarNombre} />
            <WhatsappConsultationConsent token={user.access_token} />
          </>
        ) : <>
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(0,179,166,0.12)", border: "1px solid rgba(0,179,166,0.25)", borderRadius: 999, padding: "6px 14px", fontSize: 13, fontWeight: 600, color: "#00b3a6", marginBottom: 16 }}>
            <CheckCircle2 size={14} /> {t.perfil.badge}
          </div>
          <h1 style={{ fontSize: "clamp(22px, 4vw, 28px)", fontWeight: 900, marginBottom: 8, color: "#2dd4bf" }}>
            {t.perfil.title}
          </h1>
          <p style={{ color: muted, fontSize: 15, lineHeight: 1.6 }}>
            {t.perfil.hola} <strong style={{ color: text }}>{user.full_name.split(" ")[0]}</strong>{t.perfil.necesitamosDatos}
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

          {/* Nombre legal */}
          <div style={{ background: surface, border: `1.5px solid ${border}`, borderRadius: 20, padding: "22px 20px" }}>
            <Label icon={<UserRound size={15} />} text="Nombre y apellido" muted={muted} />
            <input
              value={nombreCompleto}
              onChange={e => setNombreCompleto(e.target.value)}
              autoComplete="name"
              placeholder="Nombre y apellido"
              style={inputStyle}
            />
            <p style={{ fontSize: 12, color: "#f59e0b", marginTop: 8, lineHeight: 1.5 }}>
              Verificá que sea tu nombre y apellido reales. Las recetas y los certificados médicos que se emitan durante tu atención saldrán con estos datos.
            </p>
          </div>

          {/* Datos personales */}
          <div style={{ background: surface, border: `1.5px solid ${border}`, borderRadius: 20, padding: "22px 20px" }}>
            <Label icon={<CreditCard size={15} />} text={t.perfil.documento} muted={muted} />
            <div style={{ display: "grid", gridTemplateColumns: "140px 1fr", gap: 12 }}>
              <div style={{ position: "relative" }}>
                <select
                  value={tipoDoc}
                  onChange={e => setTipoDoc(e.target.value)}
                  style={{ ...inputStyle, appearance: "none", paddingRight: 32, colorScheme: dark ? "dark" : "light" }}
                >
                  <option value="dni" style={{ backgroundColor: dark ? "#08242b" : "#ffffff", color: dark ? "#e6fffb" : "#0f172a" }}>{t.perfil.dni}</option>
                  <option value="pasaporte" style={{ backgroundColor: dark ? "#08242b" : "#ffffff", color: dark ? "#e6fffb" : "#0f172a" }}>{t.perfil.pasaporte}</option>
                  <option value="otro" style={{ backgroundColor: dark ? "#08242b" : "#ffffff", color: dark ? "#e6fffb" : "#0f172a" }}>{t.perfil.otro}</option>
                </select>
                <ChevronDown size={14} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: muted, pointerEvents: "none" }} />
              </div>
              <input
                value={nroDoc}
                onChange={e => setNroDoc(e.target.value)}
                placeholder={t.perfil.dniPlaceholder}
                style={inputStyle}
              />
            </div>
            {tipoDoc === "pasaporte" && (
              <div style={{ marginTop: 12 }}>
                <label htmlFor="pais-pasaporte" style={{ display: "block", fontSize: 12, color: muted, marginBottom: 6 }}>
                  País que emitió el pasaporte *
                </label>
                <select
                  id="pais-pasaporte"
                  value={paisPasaporte}
                  onChange={e => setPaisPasaporte(e.target.value)}
                  required
                  style={{ ...inputStyle, colorScheme: dark ? "dark" : "light" }}
                >
                  <option
                    value=""
                    style={{ backgroundColor: dark ? "#08242b" : "#ffffff", color: dark ? "#e6fffb" : "#0f172a" }}
                  >
                    Seleccioná un país
                  </option>
                  {paises.map(pais => (
                    <option
                      key={pais}
                      value={pais}
                      style={{ backgroundColor: dark ? "#08242b" : "#ffffff", color: dark ? "#e6fffb" : "#0f172a" }}
                    >
                      {pais}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Teléfono */}
          <div style={{ background: surface, border: `1.5px solid ${border}`, borderRadius: 20, padding: "22px 20px" }}>
            <Label icon={<Phone size={15} />} text="Número de WhatsApp o teléfono" muted={muted} />
            {avisosDisponibles && user?.access_token && <WhatsappNoticeChoice value={avisos} onChange={setAvisos} />}
            <InternationalPhoneInput
              country={telefonoPais}
              onCountryChange={setTelefonoPais}
              value={telefono}
              onChange={setTelefono}
              background={inputBg}
              menuBackground={dark ? "#08242b" : "#ffffff"}
              border={border}
              color={text}
              muted={muted}
            />
            <p style={{ fontSize: 12, color: muted, marginTop: 8 }}>{t.perfil.telefonoHint}</p>
          </div>

          {/* Dirección — usa el componente reutilizable */}
          <div style={{ background: surface, border: `1.5px solid ${border}`, borderRadius: 20, padding: "22px 20px" }}>
            <Label icon={<CheckCircle2 size={15} />} text={t.perfil.direccionLabel} muted={muted} />
            <AddressInput
              value={direccion}
              onChange={setDireccion}
              onPlaceSelect={(addr) => setDireccion(addr)}
              placeholder={t.perfil.direccionPlaceholder}
              dark={dark}
            />
            <p style={{ fontSize: 12, color: muted, marginTop: 8 }}>
              {t.perfil.direccionHint}
            </p>
          </div>

          {/* Fecha y sexo */}
          <div style={{ background: surface, border: `1.5px solid ${border}`, borderRadius: 20, padding: "22px 20px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <Label icon={<Calendar size={15} />} text={t.perfil.fechaNacimiento} muted={muted} />
                <input
                  type="date"
                  value={fechaNac}
                  onChange={e => setFechaNac(e.target.value)}
                  style={{ ...inputStyle, colorScheme: dark ? "dark" : "light" }}
                />
              </div>
              <div>
                <Label icon={<Users size={15} />} text={t.perfil.sexoBiologico} muted={muted} />
                <Select value={sexo} onValueChange={setSexo}>
                  <SelectTrigger
                    aria-label={t.perfil.sexoBiologico}
                    style={{ ...inputStyle, height: 50, padding: "14px 16px" }}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent
                    align="start"
                    style={{ background: inputBg, borderColor: border, color: text }}
                  >
                    <SelectItem value="masculino">{t.perfil.masculino}</SelectItem>
                    <SelectItem value="femenino">{t.perfil.femenino}</SelectItem>
                    <SelectItem value="otro">{t.perfil.otro}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Términos */}
          <div style={{ background: surface, border: `1.5px solid ${border}`, borderRadius: 20, padding: "18px 20px" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
              <input
                id="acepta-perfil"
                type="checkbox"
                checked={acepta}
                onChange={e => setAcepta(e.target.checked)}
                style={{ marginTop: 2, width: 18, height: 18, flexShrink: 0 }}
              />
              <label htmlFor="acepta-perfil" style={{ fontSize: 14, color: muted, cursor: "pointer", lineHeight: 1.5 }}>
                {t.perfil.acepto}{" "}
                <Link href="/legal/pacientes/terminos" target="_blank" style={{ color: "#00b3a6" }}>{t.perfil.terminosCondiciones}</Link>
                {" "}{t.perfil.yLa}{" "}
                <Link href="/legal/pacientes/privacidad" target="_blank" style={{ color: "#00b3a6" }}>{t.perfil.politicaPrivacidad}</Link>.
              </label>
            </div>
          </div>

          {/* Botón */}
          <button
            onClick={guardar}
            disabled={submitting}
            style={{ width: "100%", padding: "17px", borderRadius: 18, border: "none", background: submitting ? "rgba(0,179,166,0.5)" : "linear-gradient(90deg, #00b3a6, #2dd4bf)", color: "#fff", fontSize: 16, fontWeight: 700, cursor: submitting ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, fontFamily: "inherit", boxShadow: submitting ? "none" : "0 8px 24px rgba(0,179,166,0.35)" }}
          >
            {submitting ? <><Loader2 size={20} className="animate-spin" />{t.perfil.guardando}</> : <><CheckCircle2 size={20} />{t.perfil.guardarContinuar}</>}
          </button>
        </div>
        </>}
      </main>
    </div>
  );
}

function Label({ icon, text }: { icon: React.ReactNode; text: string; muted?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 800, color: "#2dd4bf", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 12 }}>
      {icon} {text}
    </div>
  );
}
