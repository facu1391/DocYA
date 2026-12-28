"use client";

import { patientFetch } from "@/lib/pedir/session";


import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { getCountries } from "libphonenumber-js";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft, Stethoscope, Video, HeartPulse, Baby, Gift,
  CreditCard, Wallet, Banknote, Landmark, Loader2, ChevronRight,
  Navigation, ShieldCheck, CheckCircle2, RotateCcw, UserRoundCheck,
  ChevronDown, Globe2, QrCode, Plus, X, UsersRound,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import AddressInput from "./AddressInput";
import RecipientChoice from "./RecipientChoice";
import MapView from "./MapView";
import { usePedirTheme } from "./theme";
import InternationalPaymentHelp from "./InternationalPaymentHelp";
import { allowTeleconsultOffer, useTeleconsultOffer } from "@/lib/pedir/teleconsultOffer";
import { useI18n } from "@/lib/i18n/context";
import { guardarPagoPendiente, limpiarPagoPendiente, solicitarConsulta } from "@/lib/pedir/pendingPayment";
import { getPatientReferrals, newReferralAttemptKey, reserveReferralReward } from "@/lib/pedir/patientReferrals";
import { PATIENT_REFERRALS_ENABLED } from "@/lib/pedir/referralFeature";
import { createPatientFamilyMember, getPatientFamily, familyMemberAge, type PatientFamilyMember } from "@/lib/pedir/patientFamily";
import CudRequestNotice from "./CudRequestNotice";
import { CUD_REASON_PREFILL, cudQuery, isCudRequest } from "@/lib/pedir/cudRequest";
import { TRANSFER_HOURS_EN, TRANSFER_HOURS_ES, useTransferAvailable } from "@/lib/pedir/transferHours";
import { paymentStatusMessage, RETRY_REQUEST_HANDOFF_KEY, saveRetryDraft, type RetryRequestDraft, type RetryRequestHandoff } from "@/lib/pedir/retryRequest";

const API = process.env.NEXT_PUBLIC_API_BASE!;

const fechaLocalISO = () => {
  const ahora = new Date();
  return new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

const familiarVacio = {
  full_name: "",
  document_type: "dni",
  document_number: "",
  document_country: "AR",
  birth_date: "",
  sex: "",
  relationship: "",
  phone: "",
  address: "",
  address_lat: null as number | null,
  address_lng: null as number | null,
  address_province: "",
  address_locality: "",
};

const familyDocumentTypes = new Map([
  ["dni", "DNI"],
  ["pasaporte", "Pasaporte"],
  ["ci", "Cédula de identidad"],
  ["otro", "Otro"],
]);

const countryNames = new Intl.DisplayNames(["es"], { type: "region" });
const documentCountries = getCountries()
  .map(code => ({ code, name: countryNames.of(code) ?? code }))
  .sort((a, b) => a.name.localeCompare(b.name, "es"));

function fechaFamiliar(value: string) {
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}/${month}/${year}` : value;
}

function sexoFamiliar(value: string) {
  const normalized = value.toLowerCase();
  if (normalized === "masculino" || normalized === "m") return "Masculino";
  if (normalized === "femenino" || normalized === "f") return "Femenino";
  return value || "Sin especificar";
}

type PedirUser = { id: string; full_name: string; email: string; perfil_completo: boolean; access_token?: string };
type MetodoPago = "tarjeta" | "saldo_mp" | "transferencia" | "efectivo" | "referral_voucher" | "qr_mp" | "paypal";
type Tarifa = { tipo?: string; monto: number; descripcion?: string };
type TranslationLanguage = "" | "en" | "pt-br";
type TranslationQuote = {
  available: boolean;
  languages: string[];
  consultation_base_amount: number;
  translation_fee: number;
  translation_charged: boolean;
  total_amount: number;
};
type CoverageResult = { cobertura: boolean; zona?: string | null; teleconsulta_disponible: boolean };

const TIPO_ICONS = {
  medico:       { icon: Stethoscope, color: "#00b3a6" },
  teleconsulta: { icon: Video,       color: "#818cf8" },
  enfermero:    { icon: HeartPulse,  color: "#f472b6" },
} as const;

function tarifaEndpoint(tipo: keyof typeof TIPO_ICONS) {
  if (tipo === "teleconsulta") return "teleconsulta";
  if (tipo === "enfermero") return "consulta-enfermero";
  return "consulta-medico";
}

function parseMonto(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

function formatPesos(value?: number | null, fallback = "...") {
  if (!value) return fallback;
  return `$${value.toLocaleString("es-AR")}`;
}

const notify = (msg: string, ok = true) => {
  if (typeof document === "undefined") return;
  const el = document.createElement("div");
  el.textContent = msg;
  el.style.cssText = `position:fixed;bottom:24px;right:24px;z-index:9999;padding:12px 20px;border-radius:12px;font-size:14px;font-weight:600;color:#fff;background:${ok ? "rgba(0,179,166,0.9)" : "rgba(239,68,68,0.9)"};box-shadow:0 8px 24px rgba(0,0,0,0.25)`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3500);
};

export default function SolicitarScreen() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const tipo = (params.get("tipo") ?? "medico") as keyof typeof TIPO_ICONS;
  const repeatSource = params.get("repetir");
  const [ignoredRepeat, setIgnoredRepeat] = useState<string | null>(null);
  const repetirConsultaId = process.env.NEXT_PUBLIC_REPEAT_TELECONSULTATION_ENABLED !== "false" && repeatSource !== ignoredRepeat
    ? repeatSource : null;
  const retrySourceId = params.get("retry") ?? "";
  const esPediatria = params.get("pediatria") === "1" && tipo !== "enfermero";
  const [otraPersona, setOtraPersona] = useState(esPediatria || params.get("recipient") === "other");
  const [recipientAuthorized, setRecipientAuthorized] = useState(false);
  const paraOtraPersona = esPediatria || otraPersona;
  const [qrEnabled, setQrEnabled] = useState(false);
  const [quoteVersion, setQuoteVersion] = useState(0);
  const [paymentIssue, setPaymentIssue] = useState<{ message: string; action?: "repeat" | "price" | "card" } | null>(null);
  const qrAttempt = useRef<{ payload: string; consultaId: number } | null>(null);
  const [paypalEnabled, setPaypalEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    patientFetch(`${API}/pagos/paypal/disponible`, { cache: "no-store" })
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (active) setPaypalEnabled(data?.enabled === true); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  const TIPO_CONFIG = {
    medico:       { label: t.solicitar.tipos.medico,     ...TIPO_ICONS.medico },
    teleconsulta: { label: t.solicitar.tipos.teleconsulta, ...TIPO_ICONS.teleconsulta },
    enfermero:    { label: t.solicitar.tipos.enfermeria,  ...TIPO_ICONS.enfermero },
  };

  // Cobrar con dinero en cuenta o débito cuesta mucho menos que con tarjeta en la web.
  const priorizarQr = tipo === "teleconsulta" && locale === "es" && qrEnabled;

  const METODOS: { id: MetodoPago; icon: typeof CreditCard; label: string; sub: string }[] = [
    { id: "transferencia", icon: Landmark, label: "Transferencia bancaria", sub: "Pago rápido y seguro" },
    { id: "tarjeta", icon: CreditCard, label: "Tarjeta de crédito/débito", sub: priorizarQr ? "Si no usás Mercado Pago" : t.solicitar.metodos.tarjetaSub },
    ...(qrEnabled ? [{ id: "qr_mp" as const, icon: QrCode, label: "Mercado Pago", sub: locale === "es" ? "Con tu dinero en cuenta o tarjeta de débito" : "Continue to the payment button" }] : []),
    ...(paypalEnabled && tipo === "teleconsulta" ? [{ id: "paypal" as const, icon: Wallet, label: t.paypalCheckout.label, sub: t.paypalCheckout.option }] : []),
    { id: "efectivo", icon: Banknote,   label: t.solicitar.metodos.efectivoTitle, sub: t.solicitar.metodos.efectivoSub },
  ];

  const METODOS_ONLINE = METODOS.filter(m => m.id !== "efectivo");
  const METODOS_PRINCIPALES = METODOS_ONLINE.filter(m => m.id === "qr_mp" || m.id === "tarjeta" || m.id === "paypal")
    .sort((a, b) => priorizarQr ? Number(b.id === "qr_mp") - Number(a.id === "qr_mp") : 0);
  const METODOS_SECUNDARIOS = METODOS_ONLINE.filter(m => m.id === "transferencia");

  const cfg = TIPO_CONFIG[tipo] ?? TIPO_CONFIG.medico;

  // AddressInput component maneja el autocomplete internamente

  const [user, setUser] = useState<PedirUser | null>(null);
  const cudRequest = tipo === "medico" && isCudRequest(params) && !retrySourceId && !repeatSource;
  const [motivo, setMotivo] = useState(cudRequest ? CUD_REASON_PREFILL : "");
  const [direccion, setDireccion] = useState("");
  const [indicacionesDomicilio, setIndicacionesDomicilio] = useState("");
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [provincia, setProvincia] = useState<string | null>(null);
  const [localidad, setLocalidad] = useState<string | null>(null);
  const [pacienteMenorNombre, setPacienteMenorNombre] = useState("");
  const [pacienteMenorDni, setPacienteMenorDni] = useState("");
  const [pacienteMenorFechaNacimiento, setPacienteMenorFechaNacimiento] = useState("");
  const [pacienteMenorSexo, setPacienteMenorSexo] = useState("");
  const [responsableVinculo, setResponsableVinculo] = useState("");
  const [familiares, setFamiliares] = useState<PatientFamilyMember[]>([]);
  const [familiarSeleccionadoId, setFamiliarSeleccionadoId] = useState<number | null>(null);
  const [modalFamiliarAbierto, setModalFamiliarAbierto] = useState(false);
  const [nuevoFamiliar, setNuevoFamiliar] = useState(familiarVacio);
  const [guardandoFamiliar, setGuardandoFamiliar] = useState(false);
  const [metodoPago, setMetodoPago] = useState<MetodoPago>(tipo === "teleconsulta" ? "tarjeta" : "efectivo");
  const metodoElegido = useRef(false);
  const [otrosMediosAbiertos, setOtrosMediosAbiertos] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [retryHandoff, setRetryHandoff] = useState<RetryRequestHandoff | null>(null);
  const [retryReady, setRetryReady] = useState(!retrySourceId);
  const [retryError, setRetryError] = useState("");
  const [tarifa, setTarifa] = useState<Tarifa | null>(null);
  const [tarifaLoading, setTarifaLoading] = useState(true);
  const [tarifaError, setTarifaError] = useState("");
  const [translationQuote, setTranslationQuote] = useState<TranslationQuote | null>(null);
  const [translationLanguage, setTranslationLanguage] = useState<TranslationLanguage>("");
  const [translationOpen, setTranslationOpen] = useState(false);
  const [confirmacionPaciente, setConfirmacionPaciente] = useState(false);
  const [avisosWhatsapp, setAvisosWhatsapp] = useState(false);
  const puedeOfrecerTeleconsulta = useTeleconsultOffer(tipo === "medico");
  const [fueraCobertura, setFueraCobertura] = useState<CoverageResult | null>(null);
  const [verificandoCobertura, setVerificandoCobertura] = useState(false);
  const [availableRewards, setAvailableRewards] = useState(0);
  const [referralAttemptKey, setReferralAttemptKey] = useState<string | null>(null);
  const { dark, bg, brandBorder: border, text, muted, inputBg, headerBg, logo } = usePedirTheme();
  const familyFieldStyle: CSSProperties = {
    width: "100%", minHeight: 52, marginTop: 6, background: dark ? "#102730" : "#fff",
    border: `1px solid ${border}`, borderRadius: 14, padding: "13px 14px", color: text,
    colorScheme: dark ? "dark" : "light", fontSize: 16, boxSizing: "border-box", fontFamily: "inherit",
  };
  const permiteEfectivo = tipo !== "teleconsulta";
  const categoriaConsulta = esPediatria ? "pediatria" : "adultos";
  const datosPediatricos = useMemo(() => paraOtraPersona
    ? {
        paciente_menor_nombre: pacienteMenorNombre.trim(),
        paciente_menor_dni: pacienteMenorDni.trim(),
        paciente_menor_fecha_nacimiento: pacienteMenorFechaNacimiento.trim() || undefined,
        paciente_menor_sexo: pacienteMenorSexo.trim() || undefined,
        responsable_vinculo: responsableVinculo.trim() || undefined,
        family_member_id: familiarSeleccionadoId || undefined,
        recipient_authorized: recipientAuthorized,
      }
    : {}, [paraOtraPersona, recipientAuthorized, pacienteMenorNombre, pacienteMenorDni, pacienteMenorFechaNacimiento, pacienteMenorSexo, responsableVinculo, familiarSeleccionadoId]);

  // Auth check
  useEffect(() => {
    try {
      const raw = localStorage.getItem("pedir_user");
      if (!raw) { router.replace("/pedir"); return; }
      setUser(JSON.parse(raw));
    } catch { router.replace("/pedir"); }
  }, [router]);

  useEffect(() => {
    if (!retrySourceId || !user?.id) return;
    try {
      const raw = sessionStorage.getItem(RETRY_REQUEST_HANDOFF_KEY);
      const handoff = raw ? JSON.parse(raw) as RetryRequestHandoff : null;
      if (!handoff || handoff.ownerId !== user.id || handoff.sourceConsultationId !== retrySourceId || handoff.targetType !== tipo) {
        setRetryError("No pudimos recuperar los datos de tu solicitud. Volvé al inicio y probá nuevamente.");
        setRetryReady(true);
        return;
      }
      setRetryHandoff(handoff);
      setMotivo(handoff.motivo ?? "");
      setDireccion(handoff.direccion ?? "");
      setLat(handoff.lat ?? null); setLng(handoff.lng ?? null);
      setProvincia(handoff.provincia ?? null); setLocalidad(handoff.localidad ?? null);
      setIndicacionesDomicilio(handoff.indicacionesDomicilio ?? "");
      setOtraPersona(handoff.paraOtraPersona === true);
      setRecipientAuthorized(handoff.recipientAuthorized === true);
      setFamiliarSeleccionadoId(handoff.familiarSeleccionadoId ?? null);
      setPacienteMenorNombre(handoff.pacienteMenorNombre ?? "");
      setPacienteMenorDni(handoff.pacienteMenorDni ?? "");
      setPacienteMenorFechaNacimiento(handoff.pacienteMenorFechaNacimiento ?? "");
      setPacienteMenorSexo(handoff.pacienteMenorSexo ?? "");
      setResponsableVinculo(handoff.responsableVinculo ?? "");
      const previousMethod = handoff.metodoPago;
      metodoElegido.current = previousMethod === "tarjeta";
      setMetodoPago(previousMethod === "transferencia" || previousMethod === "transfer_credit_available"
        ? "transferencia"
        : previousMethod === "efectivo" && tipo !== "teleconsulta" ? "efectivo" : "tarjeta");
      setRetryReady(true);
    } catch {
      setRetryError("No pudimos recuperar los datos de tu solicitud. Volvé al inicio y probá nuevamente.");
      setRetryReady(true);
    }
  }, [retrySourceId, tipo, user]);

  useEffect(() => {
    if (tipo !== "teleconsulta") return;
    try {
      const raw = sessionStorage.getItem("docya_coverage_handoff");
      if (!raw) return;
      sessionStorage.removeItem("docya_coverage_handoff");
      const data = JSON.parse(raw);
      setMotivo(data.motivo ?? "");
      setDireccion(data.direccion ?? "");
      setLat(data.lat ?? null); setLng(data.lng ?? null);
      setProvincia(data.provincia ?? null); setLocalidad(data.localidad ?? null);
      if (data.paraOtraPersona) {
        setOtraPersona(true);
        setFamiliarSeleccionadoId(data.familiarSeleccionadoId ?? null);
        setPacienteMenorNombre(data.pacienteMenorNombre ?? "");
        setPacienteMenorDni(data.pacienteMenorDni ?? "");
        setPacienteMenorFechaNacimiento(data.pacienteMenorFechaNacimiento ?? "");
        setPacienteMenorSexo(data.pacienteMenorSexo ?? "");
        setResponsableVinculo(data.responsableVinculo ?? "");
        setRecipientAuthorized(data.recipientAuthorized === true);
      }
    } catch {}
  }, [tipo]);

  const verificarCobertura = useCallback(async (addr: string, latitude: number, longitude: number, province?: string, city?: string) => {
    if (tipo === "teleconsulta") return;
    setVerificandoCobertura(true);
    try {
      const response = await patientFetch(`${API}/zonas-cobertura/verificar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat: latitude, lng: longitude, direccion: addr, provincia: province, localidad: city, servicio: esPediatria ? "pediatria" : tipo, canal_origen: "web" }),
      });
      if (!response.ok) return;
      const result = await response.json() as CoverageResult;
      setFueraCobertura(result.cobertura ? null : result);
    } catch {
      // No bloqueamos el flujo productivo si el verificador no responde.
    } finally {
      setVerificandoCobertura(false);
    }
  }, [tipo, esPediatria]);

  const continuarComoTeleconsulta = useCallback(() => {
    sessionStorage.setItem("docya_coverage_handoff", JSON.stringify({
      motivo, direccion, lat, lng, provincia, localidad, paraOtraPersona,
      familiarSeleccionadoId, pacienteMenorNombre, pacienteMenorDni,
      pacienteMenorFechaNacimiento, pacienteMenorSexo, responsableVinculo,
      recipientAuthorized,
    }));
    router.push(`/pedir/solicitar?tipo=teleconsulta${esPediatria ? "&pediatria=1&recipient=other" : paraOtraPersona ? "&recipient=other" : ""}`);
  }, [motivo, direccion, lat, lng, provincia, localidad, paraOtraPersona, familiarSeleccionadoId, pacienteMenorNombre, pacienteMenorDni, pacienteMenorFechaNacimiento, pacienteMenorSexo, responsableVinculo, recipientAuthorized, esPediatria, router]);

  useEffect(() => {
    if (!user?.access_token) return;
    getPatientFamily(user.access_token)
      .then(setFamiliares)
      .catch(() => notify("No pudimos cargar tu grupo familiar.", false));
  }, [user]);

  const seleccionarFamiliar = useCallback((member: PatientFamilyMember | null) => {
    setRecipientAuthorized(false);
    setOtraPersona(true);
    setFamiliarSeleccionadoId(member?.id ?? null);
    setPacienteMenorNombre(member?.full_name ?? "");
    setPacienteMenorDni(member?.document_number ?? "");
    setPacienteMenorFechaNacimiento(member?.birth_date ?? "");
    setPacienteMenorSexo(member?.sex ?? "");
    setResponsableVinculo(member?.relationship ?? "");
  }, []);

  const guardarFamiliar = useCallback(async () => {
    if (!user?.access_token) return notify("Volvé a iniciar sesión para guardar el familiar.", false);
    if (!nuevoFamiliar.full_name.trim() || !nuevoFamiliar.document_number.trim() || !nuevoFamiliar.birth_date || !nuevoFamiliar.sex.trim() || !nuevoFamiliar.relationship.trim()) {
      return notify("Completá los datos de la persona antes de guardarla.", false);
    }
    if (!nuevoFamiliar.document_country) {
      return notify("Seleccioná el país que emitió el documento.", false);
    }
    setGuardandoFamiliar(true);
    try {
      const member = await createPatientFamilyMember(user.access_token, {
        full_name: nuevoFamiliar.full_name.trim(),
        document_type: nuevoFamiliar.document_type,
        document_number: nuevoFamiliar.document_number.trim(),
        document_country: nuevoFamiliar.document_country,
        birth_date: nuevoFamiliar.birth_date,
        sex: nuevoFamiliar.sex.trim(),
        relationship: nuevoFamiliar.relationship.trim(),
        phone: nuevoFamiliar.phone.trim() || null,
        address: nuevoFamiliar.address.trim() || null,
        address_lat: nuevoFamiliar.address_lat,
        address_lng: nuevoFamiliar.address_lng,
        address_province: nuevoFamiliar.address_province.trim() || null,
        address_locality: nuevoFamiliar.address_locality.trim() || null,
        health_insurance: null,
        member_number: null,
      });
      setFamiliares(current => [...current, member]);
      seleccionarFamiliar(member);
      setModalFamiliarAbierto(false);
      setNuevoFamiliar(familiarVacio);
      notify("Familiar guardado correctamente.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "No se pudo guardar el familiar.", false);
    } finally {
      setGuardandoFamiliar(false);
    }
  }, [user, nuevoFamiliar, seleccionarFamiliar]);

  useEffect(() => {
    if (!PATIENT_REFERRALS_ENABLED || tipo !== "teleconsulta" || !user?.access_token) { setAvailableRewards(0); return; }
    getPatientReferrals(user.access_token)
      .then(data => setAvailableRewards(data.available_rewards_count))
      .catch(() => setAvailableRewards(0));
  }, [tipo, user]);

  // Geolocalización inicial
  useEffect(() => {
    if (retrySourceId) return;
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLat(pos.coords.latitude); setLng(pos.coords.longitude); },
      () => {}
    );
  }, [retrySourceId]);

  useEffect(() => {
    if (!permiteEfectivo && metodoPago === "efectivo") setMetodoPago("tarjeta");
  }, [permiteEfectivo, metodoPago]);

  useEffect(() => {
    if (tipo !== "teleconsulta" || metodoElegido.current || qrAttempt.current) return;
    const preferido = priorizarQr ? "qr_mp" : "tarjeta";
    setMetodoPago(actual => actual === "tarjeta" || actual === "qr_mp" ? preferido : actual);
  }, [tipo, priorizarQr, retryReady]);

  useEffect(() => {
    let alive = true;
    patientFetch(`${API}/pagos/qr/disponible/${encodeURIComponent(tipo)}`, { cache: "no-store" })
      .then(res => res.ok ? res.json() : { enabled: false })
      .then(data => {
        if (!alive) return;
        const enabled = data.enabled === true;
        setQrEnabled(enabled);
        if (!enabled && !qrAttempt.current) setMetodoPago(actual => actual === "qr_mp" ? "tarjeta" : actual);

      })
      .catch(() => { if (alive) setQrEnabled(false); });
    return () => { alive = false; };
  }, [tipo, quoteVersion]);

  useEffect(() => {
    let alive = true;
    setTarifaLoading(true);
    setTarifaError("");
    setTarifa(null);

    patientFetch(`${API}/tarifas/${tarifaEndpoint(tipo)}`, { cache: "no-store" })
      .then(async res => {
        if (!res.ok) throw new Error(t.solicitar.errorPrecio);
        const data = await res.json();
        const monto = parseMonto(data?.monto);
        if (!monto) throw new Error(t.solicitar.errorPrecio);
        if (alive) setTarifa({ tipo: data?.tipo, monto, descripcion: data?.descripcion });
      })
      .catch(e => {
        if (alive) setTarifaError(e instanceof Error ? e.message : t.solicitar.errorPrecio);
      })
      .finally(() => {
        if (alive) setTarifaLoading(false);
      });

    return () => { alive = false; };
  }, [tipo, t, quoteVersion]);

  useEffect(() => {
    if (tipo !== "teleconsulta" || !user?.access_token) {
      setTranslationQuote(null);
      setTranslationLanguage("");
      return;
    }
    let alive = true;
    patientFetch(`${API}/teleconsultations/translation/quote?client_kind=web`, {
      cache: "no-store",
      headers: { Authorization: `Bearer ${user.access_token}` },
    })
      .then(async (response) => response.ok ? response.json() : null)
      .then((quote) => {
        if (!alive) return;
        setTranslationQuote(quote?.available ? quote : null);
        if (!quote?.available) setTranslationLanguage("");
      })
      .catch(() => { if (alive) { setTranslationQuote(null); setTranslationLanguage(""); } });
    return () => { alive = false; };
  }, [tipo, user, quoteVersion]);

  const translationPayload = useMemo(() => translationLanguage && translationQuote?.available
    ? {
        translation_language: translationLanguage,
        translation_consent: true,
        translation_client_kind: "web",
        translation_capability: "realtime_translation_v1",
      }
    : {}, [translationLanguage, translationQuote]);


  const PLACES_KEY = process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY;

  const usarUbicacionActual = useCallback(() => {
    if (!navigator.geolocation) return notify(t.solicitar.geoNoDisponible, false);
    if (!PLACES_KEY) return notify(t.solicitar.geoError, false);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
        try {
          const res = await patientFetch(
            `https://maps.googleapis.com/maps/api/geocode/json?latlng=${pos.coords.latitude},${pos.coords.longitude}&key=${PLACES_KEY}&language=es`
          );
          const data = await res.json();
          const addr = data.results?.[0]?.formatted_address;
          if (addr) setDireccion(addr);
          const provinciaComp = data.results?.[0]?.address_components?.find(
            (c: { types: string[] }) => c.types.includes("administrative_area_level_1")
          );
          const localidadComp = data.results?.[0]?.address_components?.find(
            (c: { types: string[] }) => c.types.includes("locality") || c.types.includes("postal_town") || c.types.includes("administrative_area_level_2")
          );
          if (provinciaComp?.long_name) setProvincia(provinciaComp.long_name);
          if (localidadComp?.long_name) setLocalidad(localidadComp.long_name);
          if (addr) void verificarCobertura(addr, pos.coords.latitude, pos.coords.longitude, provinciaComp?.long_name, localidadComp?.long_name);
        } catch {}
      },
      () => notify(t.solicitar.geoError, false)
    );
  }, [PLACES_KEY, t, verificarCobertura]);

  const { available: transferAvailable, checking: transferChecking } = useTransferAvailable(user?.id, user?.access_token, tarifa?.monto);
  const transferSchedule = locale === "es" ? TRANSFER_HOURS_ES : TRANSFER_HOURS_EN;
  const transferClosed = !transferAvailable && !transferChecking;
  const transferClosedMessage = locale === "es"
    ? `La transferencia está disponible de ${transferSchedule}. Ahora podés pagar con ${qrEnabled ? "tarjeta o Mercado Pago" : "tarjeta"}.`
    : `Bank transfer is available ${transferSchedule}. Please choose another payment method.`;

  useEffect(() => {
    if (metodoPago !== "transferencia" || !transferClosed) return;
    setMetodoPago(priorizarQr ? "qr_mp" : "tarjeta");
    setPaymentIssue({ message: transferClosedMessage });
  }, [metodoPago, transferClosed, transferClosedMessage, priorizarQr]);

  const validarSolicitud = useCallback(() => {
    if (!user) return false;
    if (!motivo.trim()) { notify(t.solicitar.motivoRequerido, false); return false; }
    if (!direccion.trim()) { notify(t.solicitar.direccionRequerida, false); return false; }
    if (lat === null || lng === null || !Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) { notify(t.solicitar.coordenadasRequeridas, false); return false; }
    if (!permiteEfectivo && metodoPago === "efectivo") { notify(t.solicitar.teleconsultaEfectivo, false); return false; }
    if (!tarifa?.monto) { notify(t.solicitar.errorPrecioRetry, false); return false; }
    if (metodoPago === "transferencia" && !transferAvailable) { notify(transferClosedMessage, false); return false; }
    if (paraOtraPersona) {
      if (!familiarSeleccionadoId) { notify("Elegí quién recibirá la atención.", false); return false; }
      const edad = familyMemberAge(pacienteMenorFechaNacimiento);
      if (edad < 18 && !esPediatria) { notify("Para menores de 18 años, solicitá una consulta de Pediatría.", false); return false; }
      if (edad >= 18 && esPediatria) { notify("Para esta persona elegí atención de adultos.", false); return false; }
      if (edad >= 18 && !recipientAuthorized) { notify("Confirmá la autorización del paciente.", false); return false; }
      if (!pacienteMenorNombre.trim()) { notify(t.solicitar.nombreNinio, false); return false; }
      if (!pacienteMenorDni.trim()) { notify("Completá el número de documento de la persona atendida.", false); return false; }
      const fecha = pacienteMenorFechaNacimiento.trim();
      if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(Date.parse(fecha)) || fecha > fechaLocalISO()) {
        notify(t.solicitar.fechaFormato, false);
        return false;
      }
    }
    return true;
  }, [user, motivo, direccion, lat, lng, permiteEfectivo, metodoPago, tarifa, esPediatria, paraOtraPersona, recipientAuthorized, tipo, familiarSeleccionadoId, pacienteMenorNombre, pacienteMenorDni, pacienteMenorFechaNacimiento, t, transferAvailable, transferClosedMessage]);

  const checkoutAmount = translationLanguage && translationQuote?.available
    ? translationQuote.total_amount
    : (translationQuote?.consultation_base_amount ?? tarifa?.monto);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current || !user) return;
    if (qrAttempt.current && metodoPago !== "qr_mp") {
      setMetodoPago("qr_mp");
      setPaymentIssue({ message: "Primero confirmá el estado del QR anterior para evitar otro cobro." });
      return;
    }
    if (!validarSolicitud() || !tarifa?.monto) return;
    setConfirmacionPaciente(false);
    setPaymentIssue(null);

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const monto = tarifa.monto;
      const datosAcceso = tipo === "teleconsulta" ? { repetir_consulta_id: repetirConsultaId ?? undefined } : { indicaciones_domicilio: indicacionesDomicilio.trim() || undefined };
      const rememberRequest = (sourceConsultationId: number | string, method: string) => {
        const draft: RetryRequestDraft = {
          ownerId: user.id, sourceConsultationId: String(sourceConsultationId),
          tipo: tipo === "teleconsulta" ? "teleconsulta" : tipo === "enfermero" ? "enfermero" : "medico",
          motivo: motivo.trim(), direccion: direccion.trim(), lat, lng, provincia, localidad,
          indicacionesDomicilio: indicacionesDomicilio.trim(), categoriaConsulta,
          paraOtraPersona, familiarSeleccionadoId, pacienteMenorNombre, pacienteMenorDni,
          pacienteMenorFechaNacimiento, pacienteMenorSexo, responsableVinculo,
          recipientAuthorized, metodoPago: method,
        };
        saveRetryDraft(draft);
        if (puedeOfrecerTeleconsulta && avisosWhatsapp) allowTeleconsultOffer(sourceConsultationId, user.access_token);
        if (retrySourceId) sessionStorage.removeItem(RETRY_REQUEST_HANDOFF_KEY);
      };

      const handlePreparationError = async (response: Response) => {
        const { detail } = await response.json().catch(() => ({}));
        if (repetirConsultaId && (
          detail?.code === "repeat_doctor_unavailable" ||
          detail === "El profesional no está habilitado para esta teleconsulta" ||
          detail === "La solicitud dirigida no está disponible"
        )) {
          setPaymentIssue({
            message: locale === "es"
              ? "El profesional elegido ya no está disponible para esta solicitud. Aún no se inició el pago."
              : "The selected clinician is unavailable for this request. Payment has not started.",
            action: "repeat",
          });
          return true;
        }
        if (metodoPago !== "qr_mp") return false;
        if (detail?.code === "qr_price_changed" || detail?.code === "tariff_unavailable" || detail === "No hay una tarifa activa para este medio de pago") {
          setPaymentIssue({ message: "El importe del QR no se pudo confirmar. Actualizá la tarifa antes de continuar.", action: "price" });
        } else {
          setPaymentIssue({ message: "No pudimos preparar el QR y todavía no se creó el cobro. Revisá los datos o elegí otro medio de pago.", action: "card" });
        }
        return true;
      };

      if (metodoPago === "paypal") {
        if (!paypalEnabled || !user.access_token || tipo !== "teleconsulta") throw new Error(t.paypalCheckout.checkError);
        const result = await patientFetch(`${API}/consultas/crear_previa`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.access_token}` },
          body: JSON.stringify({
            paciente_uuid: user.id, motivo: motivo.trim(), direccion: direccion.trim(), lat, lng, tipo,
            canal_atencion: tipo === "teleconsulta" ? "teleconsulta" : "domicilio",
            consentimiento_teleconsulta: tipo === "teleconsulta",
            metodo_pago: "paypal", categoria_consulta: categoriaConsulta, provincia, localidad, canal_origen: "web",
            ...datosAcceso, ...translationPayload, ...datosPediatricos,
          }),
        });
        if (!result.ok) {
          if (await handlePreparationError(result)) return;
          throw new Error(t.paypalCheckout.checkError);
        }
        const { consulta_id } = await result.json();
        if (!consulta_id) throw new Error(t.paypalCheckout.checkError);
        rememberRequest(consulta_id, "paypal");
        guardarPagoPendiente({ consulta_id, tipo, paciente_uuid: user.id, metodo_pago: "paypal" });
        router.push(`/pedir/paypal?consulta_id=${encodeURIComponent(consulta_id)}`);
        return;
      }

      if (metodoPago === "qr_mp") {
        if ((!qrEnabled && !qrAttempt.current) || !user.access_token) throw new Error("Mercado Pago no está disponible en este momento.");
        if (!checkoutAmount) throw new Error(t.solicitar.errorPrecioRetry);
        const payload = JSON.stringify({
          paciente_uuid: user.id, motivo: motivo.trim(), direccion: direccion.trim(), lat, lng, tipo,
          canal_atencion: tipo === "teleconsulta" ? "teleconsulta" : "domicilio",
          metodo_pago: "qr_mp", categoria_consulta: categoriaConsulta, provincia, localidad,
          canal_origen: "web", qr_expected_amount: checkoutAmount, ...datosAcceso, ...translationPayload, ...datosPediatricos,
        });
        if (qrAttempt.current && qrAttempt.current.payload !== payload) {
          setPaymentIssue({ message: "Volvé a los datos del QR anterior y verificá el pago antes de iniciar otro." });
          return;
        }

        const headers = { "Content-Type": "application/json", Authorization: `Bearer ${user.access_token}` };
        let consulta_id = qrAttempt.current?.consultaId;
        if (!consulta_id) {
          const previaRes = await patientFetch(`${API}/consultas/crear_previa`, { method: "POST", headers, body: payload });
          if (!previaRes.ok) {
            await handlePreparationError(previaRes);
            return;
          }
          const previa = await previaRes.json();
          const id = Number(previa.consulta_id);
          if (!Number.isSafeInteger(id) || id <= 0) throw new Error("No pudimos identificar la solicitud. No se generó un cobro.");
          consulta_id = id;
          qrAttempt.current = { payload, consultaId: id };
          rememberRequest(id, "qr_mp");
          guardarPagoPendiente({ consulta_id: id, tipo, motivo: motivo.trim(), direccion: direccion.trim(), lat, lng, paciente_uuid: user.id, access_token: user.access_token, categoria_consulta: categoriaConsulta, provincia: provincia ?? undefined, localidad: localidad ?? undefined, metodo_pago: "qr_mp", ...datosPediatricos });
        }
        const orderRes = await patientFetch(`${API}/pagos/qr/orden`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.access_token}` },
          body: JSON.stringify({ consulta_id, paciente_uuid: user.id }),
        });
        if (!orderRes.ok) throw new Error("No pudimos verificar el QR. Tocá Continuar para consultar la misma solicitud.");
        const order = await orderRes.json();
        if (order.method === "checkout") {
          qrAttempt.current = null;
          limpiarPagoPendiente();
          setPaymentIssue({ message: "Las cajas QR están ocupadas. Podés elegir otro medio de pago.", action: "card" });
          return;
        }
        if (order.method !== "qr" || !/^https:\/\/mpago\.la\/pos\/\d+$/.test(order.url) || !order.order_id) throw new Error("Mercado Pago no confirmó el enlace QR.");
        guardarPagoPendiente({ consulta_id, tipo, motivo: motivo.trim(), direccion: direccion.trim(), lat, lng, paciente_uuid: user.id, access_token: user.access_token, categoria_consulta: categoriaConsulta, provincia: provincia ?? undefined, localidad: localidad ?? undefined, metodo_pago: "qr_mp", qr_url: order.url, qr_order_id: order.order_id, qr_amount: String(order.amount), ...datosPediatricos });
        const qrParams = new URLSearchParams({ consulta_id: String(consulta_id), url: order.url, monto: String(order.amount), order_id: order.order_id });
        if (order.expires_at) qrParams.set("expires_at", order.expires_at);
        router.push(`/pedir/qr?${qrParams.toString()}`);
        return;
      }

      if (metodoPago === "referral_voucher") {
        if (repetirConsultaId) throw new Error("Elegi un medio de pago para esta solicitud.");
        if (tipo !== "teleconsulta") throw new Error("Este beneficio sólo está disponible para teleconsultas.");
        const attemptKey = referralAttemptKey ?? newReferralAttemptKey();
        setReferralAttemptKey(attemptKey);
        const previaRes = await patientFetch(`${API}/consultas/crear_previa`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.access_token}` },
          body: JSON.stringify({ paciente_uuid: user.id, motivo: motivo.trim(), direccion: direccion.trim(), lat, lng, tipo, canal_atencion: "teleconsulta", metodo_pago: "referral_voucher", categoria_consulta: categoriaConsulta, provincia, localidad, canal_origen: "web", ...datosAcceso, ...translationPayload, ...datosPediatricos }),
        });
        if (!previaRes.ok) throw new Error(t.solicitar.errorPreparar);
        const { consulta_id } = await previaRes.json();
        rememberRequest(consulta_id, "referral_voucher");
        const pending = { consulta_id, tipo, motivo: motivo.trim(), direccion: direccion.trim(), lat, lng, paciente_uuid: user.id, access_token: user.access_token, categoria_consulta: categoriaConsulta, provincia: provincia ?? undefined, localidad: localidad ?? undefined, metodo_pago: "referral_voucher", idempotency_key: attemptKey, ...translationPayload, ...datosPediatricos };
        guardarPagoPendiente(pending);
        await reserveReferralReward(user.access_token, Number(consulta_id), attemptKey);
        await solicitarConsulta(pending);
        limpiarPagoPendiente();
        localStorage.setItem("docya_consulta_activa", JSON.stringify({ consulta_id, tipo }));
        setReferralAttemptKey(null);
        router.push(`/pedir/buscando?consulta_id=${consulta_id}&tipo=teleconsulta&metodo=referral_voucher`);
        return;
      }

      if (metodoPago === "transferencia") {
        const previaRes = await patientFetch(`${API}/consultas/crear_previa`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.access_token}` },
          body: JSON.stringify({ paciente_uuid: user.id, motivo: motivo.trim(), direccion: direccion.trim(), lat, lng, tipo, canal_atencion: tipo === "teleconsulta" ? "teleconsulta" : "domicilio", metodo_pago: "transferencia", categoria_consulta: categoriaConsulta, provincia, localidad, canal_origen: "web", ...datosAcceso, ...translationPayload, ...datosPediatricos }),
        });
        if (!previaRes.ok) {
          if (await handlePreparationError(previaRes)) return;
          throw new Error(t.solicitar.errorPreparar);
        }
        const { consulta_id } = await previaRes.json();
        rememberRequest(consulta_id, "transferencia");
        guardarPagoPendiente({
          consulta_id, tipo, motivo: motivo.trim(), direccion: direccion.trim(), lat, lng,
          paciente_uuid: user.id, access_token: user.access_token,
          categoria_consulta: categoriaConsulta, provincia: provincia ?? undefined, localidad: localidad ?? undefined,
          metodo_pago: "transferencia", ...translationPayload, ...datosPediatricos,
        });
        router.push(`/pedir/transferencia?consulta_id=${consulta_id}&tipo=${tipo}&monto=${monto}`);
        return;
      }

      if (metodoPago === "tarjeta") {
        // Crear previa y abrir formulario MP en modal
        const previaRes = await patientFetch(`${API}/consultas/crear_previa`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.access_token}` },
          body: JSON.stringify({ paciente_uuid: user.id, motivo: motivo.trim(), direccion: direccion.trim(), lat, lng, tipo, categoria_consulta: categoriaConsulta, provincia, localidad, canal_origen: "web", ...datosAcceso, ...translationPayload, ...datosPediatricos }),
        });
        if (!previaRes.ok) {
          if (await handlePreparationError(previaRes)) return;
          throw new Error(t.solicitar.errorPreparar);
        }
        const { consulta_id } = await previaRes.json();
        rememberRequest(consulta_id, "tarjeta");

        // Guardar datos para recuperarlos si se cierra/refresca la pestaña
        // después de autorizar la tarjeta pero antes de que el iframe
        // confirme por postMessage (el mismo riesgo que ya cubríamos para
        // saldo_mp, ahora también acá).
        guardarPagoPendiente({
          consulta_id, tipo,
          motivo: motivo.trim(),
          direccion: direccion.trim(),
          lat, lng,
          paciente_uuid: user.id,
          access_token: user.access_token,
          categoria_consulta: categoriaConsulta,
          provincia: provincia ?? undefined,
          localidad: localidad ?? undefined,
          metodo_pago: "tarjeta",
          ...translationPayload, ...datosPediatricos,
        });

        const mpUrl = `${API}/pagos/embebido/formulario/${consulta_id}`;
        const pagoParams = new URLSearchParams({
          url: mpUrl,
          consulta_id: String(consulta_id),
          motivo: motivo.trim(),
          direccion: direccion.trim(),
          lat: String(lat),
          lng: String(lng),
          tipo,
          metodo: "tarjeta",
          monto: String(monto),
          categoria_consulta: categoriaConsulta,
        });
        if (provincia) pagoParams.set("provincia", provincia);
        if (localidad) pagoParams.set("localidad", localidad);
        Object.entries(datosPediatricos).forEach(([key, value]) => {
          if (value) pagoParams.set(key, String(value));
        });
        router.push(`/pedir/pago?${pagoParams.toString()}`);
        return;
      }

      if (metodoPago === "saldo_mp") {
        const previaRes = await patientFetch(`${API}/consultas/crear_previa`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.access_token}` },
          body: JSON.stringify({ paciente_uuid: user.id, motivo: motivo.trim(), direccion: direccion.trim(), lat, lng, tipo, categoria_consulta: categoriaConsulta, provincia, localidad, canal_origen: "web", ...datosAcceso, ...translationPayload, ...datosPediatricos }),
        });
        if (!previaRes.ok) {
          if (await handlePreparationError(previaRes)) return;
          throw new Error(t.solicitar.errorPreparar);
        }
        const { consulta_id } = await previaRes.json();
        rememberRequest(consulta_id, "saldo_mp");

        const return_base_url = window.location.origin;
        const prefRes = await patientFetch(`${API}/pagos/saldo-mp/preferencia`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.access_token}` },
          body: JSON.stringify({ paciente_uuid: user.id, consulta_id, monto, motivo: motivo.trim(), return_base_url }),
        });
        if (!prefRes.ok) throw new Error(t.solicitar.errorPreferencia);
        const { init_point } = await prefRes.json();

        // Guardar datos para recuperarlos al volver de MP. En iOS/Safari el
        // redirect externo puede perder una de las dos copias; y si ni
        // siquiera vuelve a esta pestaña, la recuperación global del Home
        // (recuperarConsultaPendienteGlobal) lo reconstruye desde el backend.
        guardarPagoPendiente({
          consulta_id, tipo,
          motivo: motivo.trim(),
          direccion: direccion.trim(),
          lat, lng,
          paciente_uuid: user.id,
          access_token: user.access_token,
          categoria_consulta: categoriaConsulta,
          provincia: provincia ?? undefined,
          localidad: localidad ?? undefined,
          metodo_pago: "saldo_mp",
          ...translationPayload, ...datosPediatricos,
        });

        // Redirect full-page a MP (no iframe — MP bloquea embedding)
        window.location.href = init_point;
        return;
      }

      // Efectivo: solicitar directo
      const res = await patientFetch(`${API}/consultas/solicitar`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${user.access_token}` },
        body: JSON.stringify({ paciente_uuid: user.id, motivo: motivo.trim(), direccion: direccion.trim(), lat, lng, metodo_pago: "efectivo", tipo, categoria_consulta: categoriaConsulta, provincia, canal_origen: "web", ...datosAcceso, ...datosPediatricos }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail?.mensaje || err.detail || t.solicitar.errorIniciar);
      }
      const data = await res.json();
      rememberRequest(data.consulta_id, "efectivo");
      router.push(`/pedir/buscando?consulta_id=${data.consulta_id}&tipo=${tipo}&metodo=efectivo`);
    } catch (e) {
      if (metodoPago === "qr_mp" && qrAttempt.current) {
        setPaymentIssue({ message: "No pudimos confirmar el estado del QR. Tocá Continuar para retomar la misma solicitud." });
      } else {
        notify(e instanceof Error ? e.message : t.solicitar.errorSolicitar, false);
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [validarSolicitud, user, tarifa, metodoPago, tipo, motivo, avisosWhatsapp, puedeOfrecerTeleconsulta, direccion, indicacionesDomicilio, lat, lng, categoriaConsulta, provincia, localidad, datosPediatricos, translationPayload, router, t, referralAttemptKey, qrEnabled, checkoutAmount, paypalEnabled, paraOtraPersona, familiarSeleccionadoId, pacienteMenorNombre, pacienteMenorDni, pacienteMenorFechaNacimiento, pacienteMenorSexo, responsableVinculo, recipientAuthorized, retrySourceId, repetirConsultaId, locale]);

  if (!user || (retrySourceId && !retryReady)) return null;
  if (retryError) return <main style={{ maxWidth: 560, margin: "12vh auto", padding: 24, color: text, background: inputBg, border: `1px solid ${border}`, borderRadius: 22 }}><h1 style={{ fontSize: 22 }}>No pudimos recuperar tu solicitud</h1><p>{retryError}</p><Link href="/pedir" style={{ color: "#2dd4bf", fontWeight: 800 }}>Volver al inicio</Link></main>;

  const Icon = cfg.icon;
  const whatsappSupportUrl = `https://wa.me/5491168700607?text=${encodeURIComponent(`Hola, estoy solicitando una teleconsulta en DocYa${checkoutAmount ? ` por ${formatPesos(checkoutAmount)}` : ""} y necesito ayuda.`)}`;
  const translationLabel = translationLanguage === "en"
    ? t.solicitar.idiomaIngles
    : translationLanguage === "pt-br" ? t.solicitar.idiomaPortugues : t.solicitar.sinTraduccion;

  const continueWithoutRepeat = () => {
    if (submittingRef.current || qrAttempt.current) return;
    setIgnoredRepeat(repeatSource);
    setPaymentIssue(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("repetir");
    window.history.replaceState(null, "", url);
  };

  const seleccionarMetodoPago = (metodo: MetodoPago) => {
    if (submittingRef.current) return;
    if (qrAttempt.current && metodo !== "qr_mp") {
      setPaymentIssue({ message: "Primero confirmá el estado del QR anterior para evitar otro cobro." });
      return;
    }
    setPaymentIssue(null);
    metodoElegido.current = true;
    setMetodoPago(metodo);
    if (metodo === "saldo_mp" || metodo === "transferencia") setOtrosMediosAbiertos(true);
  };

  const renderMetodoOnline = (m: typeof METODOS_ONLINE[number]) => {
    const selected = metodoPago === m.id;
    const closed = m.id === "transferencia" && !transferAvailable;
    const sub = m.id !== "transferencia" ? m.sub : locale === "es"
      ? closed ? `Ahora no disponible. Horario: ${transferSchedule}` : `Disponible de ${transferSchedule}`
      : `${closed ? "Not available now. Open" : "Available"} ${transferSchedule}`;
    const recommended = m.id === "qr_mp" && priorizarQr;
    const IconPago = m.icon;

    return (
      <button
        key={m.id}
        type="button"
        onClick={() => seleccionarMetodoPago(m.id)}
        aria-pressed={selected}
        disabled={closed}
        style={{ opacity: closed ? 0.6 : 1, minHeight: recommended ? 76 : 72, display: "flex", alignItems: "center", gap: 10, padding: "12px", borderRadius: 14, border: `1.5px solid ${selected ? cfg.color : border}`, background: selected ? `${cfg.color}16` : inputBg, cursor: closed ? "not-allowed" : "pointer", color: selected ? cfg.color : muted, fontFamily: "inherit", transition: "border-color 0.15s, background 0.15s, box-shadow 0.15s", textAlign: "left", boxShadow: selected ? `0 4px 14px ${cfg.color}18` : "none" }}
      >
        <IconPago size={18} style={{ flexShrink: 0 }} />
        <span style={{ minWidth: 0 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: selected ? cfg.color : text }}>{m.label}</span>
            {recommended && (
              <span style={{ borderRadius: 999, background: cfg.color, color: "#fff", padding: "3px 7px", fontSize: 9, fontWeight: 900, letterSpacing: "0.55px", lineHeight: 1 }}>
                RECOMENDADO
              </span>
            )}
          </span>
          <span style={{ display: "block", color: muted, fontSize: 11, fontWeight: 600, marginTop: 3, lineHeight: 1.3 }}>{sub}</span>
        </span>
      </button>
    );
  };

  const renderMetodoEfectivo = () => permiteEfectivo ? (
    <button
      type="button"
      onClick={() => setMetodoPago("efectivo")}
      aria-pressed={metodoPago === "efectivo"}
      style={{ width: "100%", marginBottom: 12, display: "flex", alignItems: "center", gap: 14, padding: "16px", borderRadius: 16, border: `1.5px solid ${metodoPago === "efectivo" ? cfg.color : border}`, background: metodoPago === "efectivo" ? `${cfg.color}14` : inputBg, color: text, cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}
    >
      <div style={{ width: 42, height: 42, borderRadius: 14, background: metodoPago === "efectivo" ? `${cfg.color}20` : `${border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Banknote size={20} color={metodoPago === "efectivo" ? cfg.color : muted} /></div>
      <div style={{ flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}><p style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>Efectivo o transferencia al profesional</p><span style={{ borderRadius: 999, background: cfg.color, color: "#fff", padding: "3px 7px", fontSize: 9, fontWeight: 900, letterSpacing: ".55px" }}>RECOMENDADO</span></div>
        <p style={{ fontSize: 12, color: muted, margin: "4px 0 0" }}>Pagale directamente al profesional cuando llegue, en efectivo o por transferencia.</p>
      </div>
      <div style={{ width: 20, height: 20, borderRadius: 999, border: `2px solid ${metodoPago === "efectivo" ? cfg.color : border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{metodoPago === "efectivo" && <div style={{ width: 10, height: 10, borderRadius: 999, background: cfg.color }} />}</div>
    </button>
  ) : null;

  return (
    <>

      <div style={{ minHeight: "100vh", background: bg, color: text, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>

        {/* HEADER */}
        <header style={{ borderBottom: "1px solid rgba(0,179,166,0.2)", background: headerBg, backdropFilter: "blur(14px)", position: "sticky", top: 0, zIndex: 50, padding: "0 20px" }}>
          <div style={{ maxWidth: 720, margin: "0 auto", height: 60, display: "flex", alignItems: "center", gap: 16 }}>
            <Link href="/pedir" style={{ color: muted, display: "flex", alignItems: "center" }}>
              <ArrowLeft size={22} />
            </Link>
            <Image src={logo} alt="DocYa" width={80} height={26} style={{ width: 80, height: "auto", maxHeight: 26, objectFit: "contain", display: "block", flexShrink: 0 }} />
            <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, background: `${cfg.color}18`, border: `1px solid ${cfg.color}40`, borderRadius: 999, padding: "4px 12px 4px 8px" }}>
              <Icon size={14} color={cfg.color} />
              <span style={{ fontSize: 13, fontWeight: 600, color: cfg.color }}>{cfg.label}</span>
            </div>
          </div>
        </header>

        <main style={{ maxWidth: 720, margin: "0 auto", padding: tipo === "teleconsulta" ? "32px 20px 150px" : "32px 20px 80px" }}>
          <h1 style={{ fontSize: "clamp(22px, 4vw, 30px)", fontWeight: 900, marginBottom: 8, color: "#2dd4bf" }}>
            {retryHandoff ? `Nueva solicitud de ${cfg.label.toLowerCase()}` : `${t.solicitar.pageTitle} ${cfg.label.toLowerCase()}`}
          </h1>
          <p style={{ color: muted, fontSize: 15, marginBottom: 32 }}>
            {retryHandoff ? "Revisá el precio actualizado y confirmá el nuevo pago para iniciar otra búsqueda." : <>{t.solicitar.hola} <strong style={{ color: text }}>{user.full_name.split(" ")[0]}</strong>{t.solicitar.completaDatos}</>}
          </p>

          {(tipo === "medico" || tipo === "teleconsulta") && (
            <p className="mb-5 rounded-xl border px-4 py-3 text-sm leading-relaxed" style={{ color: muted, borderColor: border, background: inputBg }}>
              {locale === "es" ? "Si el médico emite documentos después de la consulta, como recetas, certificados u órdenes de estudios, podés consultarlos en " : "If your doctor issues documents after your consultation, such as prescriptions, medical certificates or test orders, you can find them under "}
              <strong style={{ color: text }}>{locale === "es" ? "Mi historial de atención" : "My care history"}</strong>
              {locale === "es" ? " en el menú principal de DocYa." : " on the DocYa home screen."}
            </p>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

            {retryError && <div role="alert" style={{ padding: 16, borderRadius: 16, background: "rgba(239,68,68,.12)", color: text }}>{retryError} <Link href="/pedir" style={{ color: cfg.color, fontWeight: 800 }}>Volver al inicio</Link></div>}
            {retryHandoff ? (
              <div style={{ padding: 20, borderRadius: 20, border: `1.5px solid ${cfg.color}55`, background: `${cfg.color}10`, color: text }}>
                <p style={{ margin: "0 0 10px", color: cfg.color, fontWeight: 900 }}>Nueva solicitud · datos recuperados</p>
                <p style={{ margin: "0 0 7px", lineHeight: 1.5 }}><strong>Paciente:</strong> {retryHandoff.paraOtraPersona ? retryHandoff.pacienteMenorNombre || "Persona seleccionada" : user.full_name}</p>
                <p style={{ margin: "0 0 7px", lineHeight: 1.5 }}><strong>Motivo:</strong> {motivo}</p>
                {tipo !== "teleconsulta" && <p style={{ margin: "0 0 7px", lineHeight: 1.5 }}><strong>Dirección:</strong> {direccion}</p>}
                <p style={{ margin: "10px 0 0", color: muted, fontSize: 13, lineHeight: 1.5 }}>{paymentStatusMessage(retryHandoff.previousPaymentStatus, retryHandoff.metodoPago)}</p>
              </div>
            ) : <>
            <RecipientChoice other={paraOtraPersona} pediatrics={esPediatria} onChange={value => { setOtraPersona(value); setRecipientAuthorized(false); if (!value) { setFamiliarSeleccionadoId(null); setDireccion(""); setLat(null); setLng(null); } }} />
            {paraOtraPersona && pacienteMenorNombre && <p>Paciente: <strong>{pacienteMenorNombre}</strong> · {familyMemberAge(pacienteMenorFechaNacimiento)} años<br />Solicitado por: {user.full_name}</p>}
            {/* PEDIATRÍA */}
            {paraOtraPersona && (<>
              <div style={{ width: "100%", display: "flex", alignItems: "center", gap: 14, padding: "18px 20px", borderRadius: 20, border: `1.5px solid ${cfg.color}`, background: `${cfg.color}14`, boxSizing: "border-box" }}>
                <div style={{ width: 44, height: 44, borderRadius: 14, background: `${cfg.color}18`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {pacienteMenorFechaNacimiento && familyMemberAge(pacienteMenorFechaNacimiento) < 18 ? <Baby size={21} color={cfg.color} /> : <UserRoundCheck size={21} color={cfg.color} />}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 15, fontWeight: 800, margin: 0, color: text }}>{esPediatria ? "Consulta pediátrica" : "Atención para otra persona"}</p>
                  <p style={{ fontSize: 12, color: muted, margin: "2px 0 0" }}>Los documentos y la historia clínica quedarán a nombre del paciente seleccionado.</p>
                </div>
              </div>
              {tipo === "teleconsulta" && pacienteMenorNombre && <div style={{ padding: "18px 20px", borderRadius: 18, border: "1px solid rgba(129,140,248,.35)", background: "rgba(129,140,248,.10)", color: text }}>
                <p style={{ margin: 0, fontSize: 15, fontWeight: 900 }}>Teleconsulta para {pacienteMenorNombre}</p>
                <p style={{ margin: "7px 0 0", color: muted, fontSize: 13, lineHeight: 1.55 }}>Cuando el médico acepte, vas a poder enviarle un acceso temporal. No necesita tener cuenta ni instalar DocYa para ingresar.</p>
                <p style={{ margin: "8px 0 0", color: "#c4b5fd", fontSize: 13, fontWeight: 750 }}>La historia clínica, recetas, certificados y órdenes se emitirán a nombre de {pacienteMenorNombre}.</p>
              </div>}

              <div style={{ background: "rgba(0,179,166,0.05)", border: "1.5px solid rgba(0,179,166,0.18)", borderRadius: 20, padding: "22px 20px" }}>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 900, color: "#2dd4bf", textTransform: "uppercase", letterSpacing: "0.7px", marginBottom: 12 }}>
                    ¿Para quién es la atención?
                  </label>
                  {familiares.length > 0 ? (
                    <div className="family-member-grid" role="radiogroup" aria-label="Elegí quién recibirá la atención">
                      {familiares.map(member => {
                        const seleccionado = familiarSeleccionadoId === member.id;
                        const documentType = familyDocumentTypes.get(member.document_type) ?? "Documento";
                        const documentCountry = documentCountries.find(country => country.code === member.document_country);
                        return (
                          <button
                            key={member.id}
                            type="button"
                            role="radio"
                            aria-checked={seleccionado}
                            onClick={() => seleccionarFamiliar(member)}
                            style={{ minWidth: 0, padding: 16, borderRadius: 16, border: `2px solid ${seleccionado ? cfg.color : border}`, background: seleccionado ? `${cfg.color}14` : inputBg, color: text, cursor: "pointer", textAlign: "left", fontFamily: "inherit", boxShadow: seleccionado ? `0 8px 24px ${cfg.color}1f` : "none", transition: "border-color .15s, background .15s, transform .15s" }}
                          >
                            <span style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                              <span style={{ width: 40, height: 40, borderRadius: 13, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: seleccionado ? `${cfg.color}22` : `${cfg.color}10` }}>
                                {familyMemberAge(member.birth_date) < 18 ? <Baby size={20} color={cfg.color} /> : <UserRoundCheck size={20} color={cfg.color} />}
                              </span>
                              <span style={{ flex: 1, minWidth: 0 }}>
                                <span style={{ display: "block", fontSize: 16, fontWeight: 900, overflowWrap: "anywhere" }}>{member.full_name}</span>
                                <span style={{ display: "block", marginTop: 3, fontSize: 13, fontWeight: 750, color: cfg.color }}>{member.relationship} · {familyMemberAge(member.birth_date)} años</span>
                              </span>
                              <span aria-hidden="true" style={{ width: 21, height: 21, borderRadius: 999, border: `2px solid ${seleccionado ? cfg.color : border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                                {seleccionado && <span style={{ width: 11, height: 11, borderRadius: 999, background: cfg.color }} />}
                              </span>
                            </span>
                            <span style={{ display: "block", marginTop: 13, paddingTop: 11, borderTop: `1px solid ${border}`, color: muted, fontSize: 12.5, lineHeight: 1.55 }}>
                              {documentType} {member.document_number || "Sin informar"}
                              {documentCountry && ` · ${documentCountry.name}`}
                              {` · ${fechaFamiliar(member.birth_date)} · ${sexoFamiliar(member.sex)}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ padding: "24px 18px", borderRadius: 17, border: `1px dashed ${border}`, background: inputBg, textAlign: "center" }}>
                      <div style={{ width: 48, height: 48, margin: "0 auto 12px", borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", background: `${cfg.color}12` }}>
                        <UsersRound size={23} color={cfg.color} />
                      </div>
                      <p style={{ margin: 0, color: text, fontSize: 16, fontWeight: 850 }}>Pedí atención para un familiar</p>
                      <p style={{ margin: "6px auto 0", maxWidth: 410, color: muted, fontSize: 13, lineHeight: 1.5 }}>Agregá sus datos una sola vez y después podrás solicitar atención para esa persona cuando lo necesite.</p>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => { setNuevoFamiliar(familiarVacio); setModalFamiliarAbierto(true); }}
                    style={{ width: "100%", minHeight: 48, marginTop: 14, border: `1.5px solid ${cfg.color}`, borderRadius: 14, padding: "11px 16px", background: "transparent", color: cfg.color, fontSize: 14, fontWeight: 850, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
                  >
                    <Plus size={18} /> {familiares.length ? "Agregar persona" : "Agregar persona"}
                  </button>
                </div>
                {pacienteMenorFechaNacimiento && familyMemberAge(pacienteMenorFechaNacimiento) < 18 && !esPediatria && <div role="alert" style={{ padding: 16, borderRadius: 16, background: "#f472b620", color: text }}>
                  <p>Para menores de 18 años, solicitá una consulta de Pediatría.</p>
                  <button type="button" onClick={() => router.replace(`/pedir/solicitar?tipo=${tipo === "enfermero" ? "medico" : tipo}&pediatria=1&recipient=other${tipo === "medico" ? cudQuery(params) : ""}`)} style={{ minHeight: 48, padding: 12, borderRadius: 12, background: "#ec4899", color: "#fff", border: 0, fontWeight: 700 }}>Solicitar Pediatría</button>
                </div>}
                {pacienteMenorFechaNacimiento && familyMemberAge(pacienteMenorFechaNacimiento) >= 18 && esPediatria && <div role="alert"><p>Esta persona necesita atención de adultos.</p><button type="button" onClick={() => router.replace(`/pedir/solicitar?tipo=${tipo}${tipo === "medico" ? cudQuery(params) : ""}`)}>Solicitar atención de adultos</button></div>}
                {pacienteMenorFechaNacimiento && familyMemberAge(pacienteMenorFechaNacimiento) >= 18 && <label style={{ display: "flex", gap: 12, padding: 16, border: `1px solid ${border}`, borderRadius: 16, lineHeight: 1.5 }}><input type="checkbox" checked={recipientAuthorized} onChange={e => setRecipientAuthorized(e.target.checked)} style={{ width: 22, height: 22, flexShrink: 0 }} />Confirmo que cuento con autorización del paciente para solicitar esta atención y gestionar desde mi cuenta la información y los documentos de esta consulta. El profesional confirmará el consentimiento para la atención.</label>}
              </>
            )}
            </>}
            {/* MOTIVO */}
            {!retryHandoff && <div style={{ background: "rgba(0,179,166,0.05)", border: "1.5px solid rgba(0,179,166,0.18)", borderRadius: 20, padding: "22px 20px" }}>
              {cudRequest && <CudRequestNotice id="aviso-cud" english={locale !== "es"} text={text} muted={muted} />}
              <label htmlFor="motivo-consulta" style={{ display: "block", fontSize: 11, fontWeight: 800, color: "#2dd4bf", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 12 }}>
                {t.solicitar.motivoLabel}
              </label>
              <textarea
                id="motivo-consulta"
                aria-describedby={cudRequest ? "aviso-cud" : undefined}
                value={motivo}
                onChange={e => setMotivo(e.target.value)}
                rows={3}
                placeholder={t.solicitar.motivoPlaceholder}
                style={{ width: "100%", background: inputBg, border: `1px solid ${border}`, borderRadius: 14, padding: "14px 16px", color: text, fontSize: 15, resize: "none", outline: "none", boxSizing: "border-box", fontFamily: "inherit", lineHeight: 1.5 }}
              />
              <p style={{ fontSize: 12, color: muted, marginTop: 8 }}>
                {t.solicitar.motivoHint}
              </p>
            </div>}

            {/* DIRECCIÓN */}
            {!retryHandoff && <div style={{ background: "rgba(0,179,166,0.05)", border: "1.5px solid rgba(0,179,166,0.18)", borderRadius: 20, padding: "22px 20px" }}>
              <label style={{ display: "block", fontSize: 11, fontWeight: 800, color: "#2dd4bf", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 12 }}>
                {tipo === "teleconsulta" ? t.solicitar.ubicacionTeleconsulta : t.solicitar.direccionLabel}
              </label>
              <AddressInput
                value={direccion}
                onChange={(value) => {
                  setDireccion(value);
                  setLat(null);
                  setLng(null);
                  setProvincia(null);
                  setLocalidad(null);
                }}
                onPlaceSelect={(addr, lat, lng, provincia, localidad) => {
                  setDireccion(addr);
                  if (lat !== undefined) setLat(lat);
                  if (lng !== undefined) setLng(lng);
                  if (provincia) setProvincia(provincia);
                  if (localidad) setLocalidad(localidad);
                  if (lat !== undefined && lng !== undefined) void verificarCobertura(addr, lat, lng, provincia, localidad);
                }}
                placeholder={t.solicitar.direccionPlaceholder}
                dark={dark}
              />
              {tipo !== "teleconsulta" && <div style={{ marginTop: 12 }}>
                <label htmlFor="indicaciones-domicilio" style={{ display: "block", color: text, fontSize: 13, fontWeight: 750, marginBottom: 7 }}>Piso, departamento o indicaciones para llegar <span style={{ color: muted, fontWeight: 500 }}>(opcional)</span></label>
                <textarea id="indicaciones-domicilio" value={indicacionesDomicilio} onChange={(event) => setIndicacionesDomicilio(event.target.value.slice(0, 500))} rows={2} maxLength={500} placeholder="Ej.: piso 4, depto B, tocar timbre 2 o avisar en recepción" style={{ width: "100%", boxSizing: "border-box", resize: "vertical", background: inputBg, border: `1px solid ${border}`, borderRadius: 14, padding: "13px 16px", color: text, fontSize: 15, lineHeight: 1.45, outline: "none", fontFamily: "inherit" }} />
                <p style={{ margin: "6px 0 0", color: muted, fontSize: 12, lineHeight: 1.4 }}>El médico verá esta información junto con la dirección.</p>
              </div>}
              <button
                onClick={usarUbicacionActual}
                style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 10, fontSize: 13, color: cfg.color, background: "none", border: "none", cursor: "pointer", padding: 0, fontFamily: "inherit" }}
              >
                <Navigation size={14} />
                {t.solicitar.usarUbicacion}
              </button>

              {tipo === "teleconsulta" && (
                <p style={{ fontSize: 12, lineHeight: 1.5, color: muted, margin: "12px 0 0" }}>
                  Necesitamos tu ubicación para conocer desde qué ciudad solicitás la teleconsulta y mejorar la disponibilidad de profesionales en tu zona. No afecta la modalidad online de la atención.
                </p>
              )}

              {/* Mini mapa Leaflet */}
              {lat !== null && lng !== null && (
                <MapView lat={lat} lng={lng} height={180} />
              )}
              {verificandoCobertura && tipo !== "teleconsulta" && (
                <p style={{ margin: "12px 0 0", color: muted, fontSize: 12 }}>
                  <Loader2 size={14} className="animate-spin" style={{ verticalAlign: "middle", marginRight: 6 }} />
                  Verificando cobertura...
                </p>
              )}
            </div>}


            <div style={{ background: inputBg, border: `1.5px solid ${tarifaError ? "rgba(239,68,68,0.35)" : border}`, borderRadius: 20, padding: "18px 20px", display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 44, height: 44, borderRadius: 14, background: `${cfg.color}18`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <CreditCard size={21} color={cfg.color} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 12, color: muted, margin: "0 0 4px", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.6px" }}>{t.solicitar.precioServicio}</p>
                <p style={{ fontSize: 26, fontWeight: 950, color: tarifaError ? "#f87171" : text, margin: 0, lineHeight: 1.1 }}>
                  {tarifaError ? t.solicitar.noDisponible : tarifaLoading ? t.solicitar.cargando : formatPesos(tarifa?.monto, t.solicitar.cargando)}
                </p>
                <p style={{ fontSize: 12, color: muted, margin: "6px 0 0", lineHeight: 1.4 }}>
                  {tarifaError || tarifa?.descripcion || t.solicitar.montoActualizado}
                </p>
                {tipo === "teleconsulta" && !tarifaError && (
                  <p style={{ fontSize: 13.5, color: text, margin: "8px 0 0", lineHeight: 1.45 }}>{t.solicitar.todoIncluido}</p>
                )}
              </div>
            </div>

            {tipo === "teleconsulta" && translationQuote?.available && (
              <>
                <div style={{ background: "rgba(37,215,200,0.06)", border: "1.5px solid rgba(37,215,200,0.24)", borderRadius: 20, overflow: "hidden" }}>
                  <button type="button" onClick={() => setTranslationOpen(open => !open)} aria-expanded={translationOpen} aria-controls="translation-options" style={{ width: "100%", minHeight: 70, display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", border: 0, background: "transparent", color: text, cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}>
                    <Globe2 size={22} color="#25d7c8" style={{ flexShrink: 0 }} />
                    <span style={{ minWidth: 0, flex: 1 }}>
                      <span style={{ display: "block", fontSize: 15, fontWeight: 850 }}>{translationLanguage ? "Traducción durante la consulta" : t.solicitar.traduccionTitulo}</span>
                      <span style={{ display: "block", marginTop: 3, color: muted, fontSize: 13 }}>{translationLanguage ? `${translationLabel} · +${formatPesos(translationQuote.translation_fee)}` : "Sin traducción · Opcional"}</span>
                    </span>
                    <ChevronDown size={21} color={muted} style={{ flexShrink: 0, transform: translationOpen ? "rotate(180deg)" : "none", transition: "transform 0.15s" }} />
                  </button>
                  {translationOpen && <div id="translation-options" style={{ borderTop: `1px solid ${border}`, padding: "10px 16px 14px" }}>
                    {[
                      { value: "" as TranslationLanguage, label: t.solicitar.sinTraduccion },
                      ...(translationQuote.languages.includes("en") ? [{ value: "en" as TranslationLanguage, label: `${t.solicitar.idiomaIngles} + ${formatPesos(translationQuote.translation_fee)}` }] : []),
                      ...(translationQuote.languages.includes("pt-br") ? [{ value: "pt-br" as TranslationLanguage, label: `${t.solicitar.idiomaPortugues} + ${formatPesos(translationQuote.translation_fee)}` }] : []),
                    ].map(option => (
                      <label key={option.value || "none"} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 46, padding: "7px 0", cursor: "pointer", fontWeight: 750 }}>
                        <input type="radio" name="translation-language" checked={translationLanguage === option.value} onChange={() => { setTranslationLanguage(option.value); setTranslationOpen(false); if (option.value && metodoPago === "paypal") setMetodoPago("tarjeta"); }} />
                        {option.label}
                      </label>
                    ))}
                  </div>}
                </div>
                <div aria-label="Resumen del precio" style={{ borderRadius: 18, border: `1px solid ${border}`, background: inputBg, padding: "16px", fontSize: 14 }}>
                  <p style={{ fontSize: 13, fontWeight: 850, margin: "0 0 12px", color: muted, textTransform: "uppercase", letterSpacing: "0.5px" }}>Resumen</p>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}><span>{t.solicitar.teleconsultaLinea}</span><strong>{formatPesos(translationQuote.consultation_base_amount)}</strong></div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginTop: 8 }}><span>{t.solicitar.traduccionIaLinea}</span><strong>{translationLanguage ? formatPesos(translationQuote.translation_fee) : "$0"}</strong></div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginTop: 12, paddingTop: 12, borderTop: `1px solid ${border}`, fontSize: 18 }}><span>{t.solicitar.totalLinea}</span><strong>{metodoPago === "paypal" ? "USD 16" : formatPesos(checkoutAmount)}</strong></div>
                  {translationLanguage && !translationQuote.translation_charged && <p style={{ margin: "10px 0 0", color: muted, fontSize: 11.5 }}>{t.solicitar.traduccionNoIncluida}</p>}
                </div>
              </>
            )}

            {/* MÉTODO DE PAGO */}
            <div style={{ background: "rgba(0,179,166,0.05)", border: "1.5px solid rgba(0,179,166,0.18)", borderRadius: 20, padding: "22px 20px" }}>
              {PATIENT_REFERRALS_ENABLED && tipo === "teleconsulta" && !repetirConsultaId && availableRewards > 0 && (
                <div style={{ padding: 16, marginBottom: 16, borderRadius: 16, border: "1px solid rgba(129,140,248,.45)", background: "rgba(129,140,248,.13)" }}>
                  <p style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 900 }}><Gift size={19} style={{ verticalAlign: "middle", marginRight: 7 }} />Tenés {availableRewards === 1 ? "una teleconsulta gratis" : `${availableRewards} teleconsultas gratis`}</p>
                  <label style={{ display: "flex", gap: 10, alignItems: "center", cursor: "pointer", fontWeight: 750 }}><input type="radio" checked={metodoPago === "referral_voucher"} onChange={() => setMetodoPago("referral_voucher")} />Usar mi teleconsulta gratis</label>
                  <label style={{ display: "flex", gap: 10, alignItems: "center", cursor: "pointer", marginTop: 10, color: muted }}><input type="radio" checked={metodoPago !== "referral_voucher"} onChange={() => setMetodoPago(transferAvailable ? "transferencia" : priorizarQr ? "qr_mp" : "tarjeta")} />Elegir otra forma de pago</label>
                </div>
              )}
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: muted, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 14 }}>
                {t.solicitar.metodoPago}
              </label>
              {metodoPago !== "referral_voucher" && <>
                {renderMetodoEfectivo()}
                <div className="payment-methods-primary">
                  {METODOS_PRINCIPALES.filter(method => method.id !== "paypal" || !translationLanguage).map(renderMetodoOnline)}
                </div>
                <div style={{ marginBottom: 18 }}>
                  <button
                    type="button"
                    aria-expanded={otrosMediosAbiertos}
                    onClick={() => {
                      if (metodoPago === "saldo_mp" || metodoPago === "transferencia") setOtrosMediosAbiertos(true);
                      else setOtrosMediosAbiertos(abierto => !abierto);
                    }}
                    style={{ width: "100%", minHeight: 48, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "11px 13px", borderRadius: 14, border: `1px solid ${metodoPago === "saldo_mp" || metodoPago === "transferencia" ? cfg.color : border}`, background: metodoPago === "saldo_mp" || metodoPago === "transferencia" ? `${cfg.color}10` : "transparent", color: text, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 800, textAlign: "left" }}
                  >
                    <span>Otros medios de pago{metodoPago === "transferencia" ? " · Transferencia seleccionada" : ""}</span>
                    <ChevronDown size={18} color={metodoPago === "saldo_mp" || metodoPago === "transferencia" ? cfg.color : muted} style={{ flexShrink: 0, transform: otrosMediosAbiertos ? "rotate(180deg)" : "rotate(0deg)", transition: "transform .15s" }} />
                  </button>
                  {otrosMediosAbiertos && (
                    <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
                      {METODOS_SECUNDARIOS.map(renderMetodoOnline)}
                    </div>
                  )}
                </div>
              </>}
              {metodoPago !== "referral_voucher" && metodoPago !== "efectivo" && (
                <div style={{ marginBottom: 18 }}><InternationalPaymentHelp monto={checkoutAmount} /></div>
              )}
              {metodoPago === "referral_voucher" && (
                <div style={{ borderRadius: 16, border: `1px solid ${border}`, padding: 16, background: inputBg }}><div style={{ display: "flex", justifyContent: "space-between" }}><span>Precio de la teleconsulta</span><strong>{formatPesos(tarifa?.monto)}</strong></div><div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, color: "#a5b4fc" }}><span>Beneficio</span><strong>Teleconsulta gratis</strong></div><div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, paddingTop: 14, borderTop: `1px solid ${border}`, fontSize: 18 }}><span>Total a pagar</span><strong>$0</strong></div></div>
              )}
              {repetirConsultaId && !paymentIssue && (
                <p className="my-3 text-sm" style={{ color: muted }}>
                  {locale === "es" ? "Estás solicitando al profesional de tu consulta anterior. " : "You requested the clinician from your previous visit. "}
                  <button type="button" className="underline underline-offset-4" onClick={continueWithoutRepeat}>
                    {locale === "es" ? "Buscar otro profesional" : "Find another clinician"}
                  </button>
                </p>
              )}
              {paymentIssue && (
                <div role="alert" className="my-3 space-y-2 rounded-xl border p-3 text-sm" style={{ borderColor: border, color: text }}>
                  <p>{paymentIssue.message}</p>
                  {paymentIssue.action === "repeat" && <button type="button" className="underline underline-offset-4" onClick={continueWithoutRepeat}>
                    {locale === "es" ? "Buscar otro profesional" : "Find another clinician"}
                  </button>}
                  {paymentIssue.action === "price" && <button type="button" className="underline underline-offset-4" onClick={() => {
                    setQuoteVersion(version => version + 1);
                    setPaymentIssue(null);
                  }}>Actualizar importe</button>}
                  {paymentIssue.action === "card" && <button type="button" className="underline underline-offset-4" onClick={() => seleccionarMetodoPago("tarjeta")}>Elegir tarjeta</button>}
                </div>
              )}
              {metodoPago === "qr_mp" && <div style={{ borderRadius: 16, border: `1px solid ${border}`, padding: 16, background: inputBg, lineHeight: 1.5 }}>Se prepara un cobro por {formatPesos(checkoutAmount)}. El pago se confirma antes de buscar un profesional. Si nadie acepta, te devolvemos el importe.{priorizarQr && <><br /><strong>¿No tenés Mercado Pago?</strong> Elegí la opción de tarjeta.</>}</div>}
              {metodoPago === "paypal" && <p style={{ color: muted, lineHeight: 1.6 }}>{t.paypalCheckout.before}</p>}
              {metodoPago !== "efectivo" && metodoPago !== "transferencia" && metodoPago !== "referral_voucher" && metodoPago !== "qr_mp" && metodoPago !== "paypal" && (
                <div style={{ borderRadius: 18, border: `1px solid ${border}`, background: inputBg, padding: "18px 16px", display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <ShieldCheck size={22} color={cfg.color} />
                    <div>
                      <p style={{ fontSize: 17, fontWeight: 900, color: text, margin: 0 }}>{t.solicitar.pagoPreautorizacion}</p>
                      <p style={{ fontSize: 12, color: muted, margin: "2px 0 0" }}>
                        {metodoPago === "tarjeta" ? t.solicitar.reservamos.replace("{monto}", formatPesos(tarifa?.monto, t.solicitar.cargando)) : t.solicitar.generamosPago.replace("{monto}", formatPesos(tarifa?.monto, t.solicitar.cargando))}
                      </p>
                    </div>
                  </div>

                  {[
                    { icon: CreditCard, strong: t.solicitar.noSeCobraAhora, text: metodoPago === "tarjeta" ? t.solicitar.montoReservado : t.solicitar.mpPreparaPago },
                    { icon: CheckCircle2, strong: tipo === "enfermero" ? t.solicitar.seCobraEnfermero : t.solicitar.seCobraMedico, text: t.solicitar.enMomentoAcepta },
                    { icon: RotateCcw, strong: t.solicitar.siNadieAcepta, text: t.solicitar.reservaLibera },
                  ].map(({ icon: BulletIcon, strong, text: itemText }) => (
                    <div key={strong} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                      <BulletIcon size={17} color={cfg.color} style={{ flexShrink: 0, marginTop: 2 }} />
                      <p style={{ fontSize: 14, color: muted, lineHeight: 1.45, margin: 0 }}>
                        <strong style={{ color: text }}>{strong}</strong> {itemText}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              {metodoPago === "transferencia" && (
                <div style={{ borderRadius: 18, border: `1px solid ${border}`, background: inputBg, padding: "18px 16px", display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <ShieldCheck size={22} color={cfg.color} />
                    <p style={{ fontSize: 17, fontWeight: 900, color: text, margin: 0 }}>Tu transferencia está protegida</p>
                  </div>
                  {[
                    { icon: Landmark, strong: `Transferís ${formatPesos(checkoutAmount)} para solicitar la consulta.`, text: "" },
                    { icon: CheckCircle2, strong: "El pago corresponde únicamente a una consulta confirmada.", text: "" },
                    { icon: RotateCcw, strong: "Si ningún médico acepta tu solicitud, te devolvemos el 100% del importe.", text: "" },
                    { icon: ShieldCheck, strong: "No perdés tu dinero si no conseguimos un profesional.", text: "" },
                  ].map(({ icon: BulletIcon, strong }) => (
                    <div key={strong} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                      <BulletIcon size={17} color={cfg.color} style={{ flexShrink: 0, marginTop: 2 }} />
                      <p style={{ fontSize: 14, color: text, lineHeight: 1.45, margin: 0, fontWeight: 700 }}>{strong}</p>
                    </div>
                  ))}
                </div>
              )}
              {!permiteEfectivo && (
                <p style={{ fontSize: 12, color: muted, marginTop: 12, lineHeight: 1.5 }}>
                  {t.solicitar.teleconsultaEfectivoDisabled}
                </p>
              )}
            </div>

            {puedeOfrecerTeleconsulta && (
              <label style={{ display: "flex", alignItems: "flex-start", gap: 10, color: text, fontSize: 14, lineHeight: 1.45, cursor: "pointer" }}>
                <input type="checkbox" checked={avisosWhatsapp} onChange={event => setAvisosWhatsapp(event.target.checked)} style={{ width: 20, height: 20, flexShrink: 0, margin: 0, accentColor: cfg.color }} />
                {locale === "es"
                  ? "Avisame por WhatsApp sobre mi pedido y otras opciones de atención."
                  : "Message me on WhatsApp about my request and other care options."}
              </label>
            )}
            {/* BOTÓN SUBMIT */}
            <button
              onClick={() => {
                if (validarSolicitud()) setConfirmacionPaciente(true);
              }}
              disabled={submitting || tarifaLoading || !!tarifaError}
              style={{ width: "100%", padding: "17px 20px", borderRadius: 18, border: "none", background: (submitting || tarifaLoading || tarifaError) ? "rgba(0,179,166,0.5)" : `linear-gradient(90deg, ${cfg.color}, #2dd4bf)`, color: "#fff", fontSize: 16, fontWeight: 700, cursor: (submitting || tarifaLoading || tarifaError) ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, fontFamily: "inherit", boxShadow: submitting ? "none" : `0 8px 24px ${cfg.color}44` }}
            >
              {submitting ? (
                <><Loader2 size={20} className="animate-spin" /> {t.solicitar.buscandoProfesional}</>
              ) : tarifaLoading ? (
                <><Loader2 size={20} className="animate-spin" /> {t.solicitar.cargandoPrecio}</>
              ) : (
                <>{metodoPago === "referral_voucher" ? "Solicitar teleconsulta gratis" : metodoPago === "efectivo" ? t.solicitar.solicitarBtn : metodoPago === "paypal" ? t.paypalCheckout.continue : metodoPago === "qr_mp" ? `Continuar con Mercado Pago - ${formatPesos(checkoutAmount, t.solicitar.cargando)}` : metodoPago === "transferencia" ? `Pagar por transferencia - ${formatPesos(checkoutAmount, t.solicitar.cargando)}` : metodoPago === "saldo_mp" ? `Continuar con Mercado Pago - ${formatPesos(checkoutAmount, t.solicitar.cargando)}` : `${t.solicitar.autorizarPedir} ${cfg.label.toLowerCase()} - ${formatPesos(checkoutAmount, t.solicitar.cargando)}`} <ChevronRight size={20} /></>
              )}
            </button>
            {tipo === "teleconsulta" && <a href={whatsappSupportUrl} target="_blank" rel="noreferrer" style={{ alignSelf: "center", color: muted, fontSize: 13, textDecoration: "underline", textUnderlineOffset: 3 }}>¿Tenés alguna duda? Hablá con nosotros por WhatsApp</a>}

          </div>
        </main>
      </div>

      {tipo === "teleconsulta" && <a className="teleconsulta-whatsapp-help" href={whatsappSupportUrl} target="_blank" rel="noreferrer" aria-label="Contactar a DocYa por WhatsApp">
        <FaWhatsapp size={25} color="#fff" aria-hidden="true" /> <span>¿Necesitás ayuda?</span>
      </a>}

      {fueraCobertura && (
        <div role="dialog" aria-modal="true" aria-labelledby="fuera-cobertura-titulo" style={{ position: "fixed", inset: 0, zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, background: "rgba(2,12,20,.78)", backdropFilter: "blur(8px)" }}>
          <div style={{ width: "100%", maxWidth: 480, padding: 26, borderRadius: 26, border: `1px solid ${border}`, background: inputBg, color: text, boxShadow: "0 28px 80px rgba(0,0,0,.42)" }}>
            <div style={{ width: 62, height: 62, borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(245,158,11,.14)", marginBottom: 18 }}><Navigation size={30} color="#f59e0b" /></div>
            <h2 id="fuera-cobertura-titulo" style={{ margin: 0, fontSize: 23, fontWeight: 900 }}>Todavía no llegamos a tu zona</h2>
            <p style={{ margin: "12px 0 20px", color: muted, lineHeight: 1.6 }}>Por el momento no contamos con atención a domicilio en esta ubicación.</p>
            {fueraCobertura.teleconsulta_disponible && <div style={{ padding: 16, borderRadius: 16, background: "rgba(129,140,248,.10)", border: "1px solid rgba(129,140,248,.28)", marginBottom: 18 }}><strong style={{ display: "block", marginBottom: 5 }}>Podemos atenderte por teleconsulta</strong><span style={{ color: muted, fontSize: 13, lineHeight: 1.5 }}>Hablá con un médico y recibí tratamiento y, cuando corresponda, recetas, certificados u órdenes médicas digitales.</span></div>}
            <div style={{ display: "grid", gap: 10 }}>
              {fueraCobertura.teleconsulta_disponible && <button type="button" onClick={continuarComoTeleconsulta} style={{ minHeight: 52, border: 0, borderRadius: 15, background: "linear-gradient(90deg,#818cf8,#2dd4bf)", color: "#fff", fontWeight: 850, cursor: "pointer" }}>Continuar con teleconsulta</button>}
              <button type="button" onClick={() => { setFueraCobertura(null); setLat(null); setLng(null); }} style={{ minHeight: 48, borderRadius: 15, border: `1px solid ${border}`, background: "transparent", color: text, fontWeight: 800, cursor: "pointer" }}>Cambiar dirección</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .teleconsulta-whatsapp-help { position: fixed; right: 20px; bottom: max(20px, env(safe-area-inset-bottom)); z-index: 40; display: inline-flex; align-items: center; gap: 8px; min-height: 48px; padding: 0 16px; border-radius: 999px; background: #25d366; color: #063b24; text-decoration: none; font-size: 14px; font-weight: 800; box-shadow: 0 8px 24px rgba(0,0,0,.22); }
        .payment-methods-primary { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 10px; }
        .family-member-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
        .family-modal-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
        @media (max-width: 640px) { .teleconsulta-whatsapp-help { right: 16px; bottom: max(16px, env(safe-area-inset-bottom)); width: 52px; height: 52px; min-height: 52px; padding: 0; justify-content: center; } .teleconsulta-whatsapp-help span { display: none; } }
        @media (max-width: 560px) { .family-member-grid, .family-modal-fields { grid-template-columns: 1fr; } }
        @media (max-width: 420px) { .payment-methods-primary { grid-template-columns: 1fr; } }
      `}</style>

      {modalFamiliarAbierto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="nuevo-familiar-titulo"
          onMouseDown={event => { if (event.target === event.currentTarget && !guardandoFamiliar) setModalFamiliarAbierto(false); }}
          style={{ position: "fixed", inset: 0, zIndex: 1100, display: "flex", alignItems: "center", justifyContent: "center", padding: 18, background: "rgba(2, 12, 20, 0.78)", backdropFilter: "blur(8px)" }}
        >
          <div style={{ width: "100%", maxWidth: 620, maxHeight: "calc(100vh - 36px)", overflowY: "auto", borderRadius: 26, border: `1px solid ${border}`, background: inputBg, color: text, boxShadow: "0 28px 90px rgba(0,0,0,.45)" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 14, padding: "22px 22px 16px", background: `linear-gradient(180deg, ${cfg.color}15, transparent)` }}>
              <div style={{ width: 46, height: 46, borderRadius: 15, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, background: `${cfg.color}1e` }}>
                {esPediatria ? <Baby size={23} color={cfg.color} /> : <UsersRound size={23} color={cfg.color} />}
              </div>
              <div style={{ flex: 1 }}>
                <h2 id="nuevo-familiar-titulo" style={{ margin: 0, fontSize: 21, fontWeight: 900 }}>Agregar familiar</h2>
                <p style={{ margin: "5px 0 0", color: muted, fontSize: 13, lineHeight: 1.5 }}>Estos datos se usarán para su historia clínica, recetas, certificados y órdenes.</p>
              </div>
              <button type="button" aria-label="Cerrar" disabled={guardandoFamiliar} onClick={() => setModalFamiliarAbierto(false)} style={{ width: 38, height: 38, borderRadius: 12, border: `1px solid ${border}`, background: "transparent", color: muted, cursor: guardandoFamiliar ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <X size={19} />
              </button>
            </div>

            <div className="family-modal-fields" style={{ padding: "8px 22px 22px" }}>
              {nuevoFamiliar.birth_date && familyMemberAge(nuevoFamiliar.birth_date) < 18 && !esPediatria && <p role="status" style={{ gridColumn: "1 / -1", color: text }}>Para menores de 18 años, solicitá una consulta de Pediatría. Podés guardar sus datos y luego elegir Pediatría.</p>}
              <label style={{ gridColumn: "1 / -1", color: muted, fontSize: 12, fontWeight: 750 }}>
                Nombre y apellido
                <input autoFocus value={nuevoFamiliar.full_name} onChange={e => setNuevoFamiliar(current => ({ ...current, full_name: e.target.value }))} placeholder={t.solicitar.nombreApellido} style={{ width: "100%", minHeight: 52, marginTop: 6, background: dark ? "#102730" : "#fff", border: `1px solid ${border}`, borderRadius: 14, padding: "13px 14px", color: text, fontSize: 16, outline: "none", boxSizing: "border-box", fontFamily: "inherit" }} />
              </label>
              <label style={{ color: muted, fontSize: 12, fontWeight: 750 }}>
                Tipo de documento
                <select
                  value={nuevoFamiliar.document_type}
                  onChange={event => {
                    const documentType = event.target.value;
                    setNuevoFamiliar(current => ({
                      ...current,
                      document_type: documentType,
                      document_number: "",
                      document_country: documentType === "dni" ? "AR" : "",
                    }));
                  }}
                  style={familyFieldStyle}
                >
                  {Array.from(familyDocumentTypes, ([type, label]) => <option key={type} value={type}>{label}</option>)}
                </select>
              </label>
              <label style={{ color: muted, fontSize: 12, fontWeight: 750 }}>
                Número de documento
                <input
                  value={nuevoFamiliar.document_number}
                  onChange={event => {
                    const value = event.target.value;
                    setNuevoFamiliar(current => ({
                      ...current,
                      document_number: current.document_type === "dni" ? value.replace(/\D/g, "") : value,
                    }));
                  }}
                  inputMode={nuevoFamiliar.document_type === "dni" ? "numeric" : "text"}
                  required
                  maxLength={40}
                  style={familyFieldStyle}
                />
              </label>
              <label style={{ color: muted, fontSize: 12, fontWeight: 750 }}>
                País emisor del documento
                <select
                  value={nuevoFamiliar.document_country}
                  onChange={event => {
                    const country = event.target.value;
                    setNuevoFamiliar(current => ({ ...current, document_country: country }));
                  }}
                  required
                  style={familyFieldStyle}
                >
                  <option value="">Seleccioná un país</option>
                  {documentCountries.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
                </select>
              </label>
              <label style={{ color: muted, fontSize: 12, fontWeight: 750 }}>
                Fecha de nacimiento
                <input type="date" required max={fechaLocalISO()} value={nuevoFamiliar.birth_date} onChange={e => setNuevoFamiliar(current => ({ ...current, birth_date: e.target.value }))} style={{ width: "100%", minHeight: 52, marginTop: 6, background: dark ? "#102730" : "#fff", border: `1px solid ${border}`, borderRadius: 14, padding: "13px 14px", color: text, colorScheme: dark ? "dark" : "light", fontSize: 16, outline: "none", boxSizing: "border-box", fontFamily: "inherit" }} />
              </label>
              <label style={{ color: muted, fontSize: 12, fontWeight: 750 }}>
                Sexo para documentos médicos
                <select value={nuevoFamiliar.sex} onChange={e => setNuevoFamiliar(current => ({ ...current, sex: e.target.value }))} required style={{ width: "100%", minHeight: 52, marginTop: 6, background: dark ? "#102730" : "#fff", border: `1px solid ${border}`, borderRadius: 14, padding: "13px 14px", color: nuevoFamiliar.sex ? text : muted, colorScheme: dark ? "dark" : "light", fontSize: 16, outline: "none", boxSizing: "border-box", fontFamily: "inherit", cursor: "pointer" }}>
                  <option value="">Seleccionar</option>
                  <option value="masculino">{t.perfil.masculino}</option>
                  <option value="femenino">{t.perfil.femenino}</option>
                  <option value="otro">{t.perfil.otro}</option>
                </select>
              </label>
              <label style={{ color: muted, fontSize: 12, fontWeight: 750 }}>
                Vínculo
                <input value={nuevoFamiliar.relationship} onChange={e => setNuevoFamiliar(current => ({ ...current, relationship: e.target.value }))} placeholder="Ej.: hijo, hija, nieto/a" style={{ width: "100%", minHeight: 52, marginTop: 6, background: dark ? "#102730" : "#fff", border: `1px solid ${border}`, borderRadius: 14, padding: "13px 14px", color: text, fontSize: 16, outline: "none", boxSizing: "border-box", fontFamily: "inherit" }} />
              </label>
              <label style={{ color: muted, fontWeight: 750, fontSize: 12 }}>
                Teléfono del paciente (opcional)
                <input type="tel" placeholder="+54… / +55…" maxLength={50} value={nuevoFamiliar.phone} onChange={e => setNuevoFamiliar(current => ({ ...current, phone: e.target.value }))} style={familyFieldStyle} />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 10, padding: "0 22px 22px" }}>
              <button type="button" disabled={guardandoFamiliar} onClick={() => setModalFamiliarAbierto(false)} style={{ minHeight: 50, borderRadius: 14, border: `1px solid ${border}`, background: "transparent", color: text, fontWeight: 800, cursor: guardandoFamiliar ? "not-allowed" : "pointer", fontFamily: "inherit" }}>Cancelar</button>
              <button type="button" disabled={guardandoFamiliar} onClick={() => void guardarFamiliar()} style={{ minHeight: 50, borderRadius: 14, border: "none", background: `linear-gradient(90deg, ${cfg.color}, #2dd4bf)`, color: "#fff", fontWeight: 850, cursor: guardandoFamiliar ? "wait" : "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                {guardandoFamiliar ? <><Loader2 size={18} className="animate-spin" /> Guardando...</> : "Guardar y seleccionar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmacionPaciente && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirmacion-paciente-titulo"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            background: "rgba(2, 12, 20, 0.74)",
            backdropFilter: "blur(8px)",
          }}
        >
          <div style={{ width: "100%", maxWidth: 500, overflow: "hidden", borderRadius: 28, border: `1px solid ${border}`, background: inputBg, color: text, boxShadow: "0 28px 80px rgba(0,0,0,0.38)" }}>
            <div style={{ padding: "28px 26px 20px", textAlign: "center", background: `linear-gradient(180deg, ${cfg.color}18, transparent)` }}>
              <div style={{ width: 66, height: 66, margin: "0 auto 16px", borderRadius: 22, display: "flex", alignItems: "center", justifyContent: "center", background: `${cfg.color}1f`, border: `1px solid ${cfg.color}45` }}>
                <UserRoundCheck size={32} color={cfg.color} />
              </div>
              <h2 id="confirmacion-paciente-titulo" style={{ margin: 0, fontSize: 23, fontWeight: 900, letterSpacing: "-0.3px" }}>
                {t.solicitar.confirmarPacienteTitulo}
              </h2>
              <p style={{ margin: "10px auto 0", maxWidth: 410, color: muted, fontSize: 14, lineHeight: 1.6 }}>
                {t.solicitar.confirmarPacienteIntro}
              </p>
            </div>

            <div style={{ padding: "0 26px 24px", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ padding: "15px 16px", borderRadius: 16, background: `${cfg.color}10`, border: `1px solid ${cfg.color}30` }}>
                <p style={{ margin: 0, color: text, fontSize: 14, lineHeight: 1.55 }}>
                  Paciente: <strong>{paraOtraPersona ? pacienteMenorNombre : user.full_name}</strong>
                  {paraOtraPersona && <> · {familyMemberAge(pacienteMenorFechaNacimiento)} años<br />Solicitado por: {user.full_name}</>}
                </p>
              </div>
              <p style={{ color: muted, lineHeight: 1.5 }}>La historia clínica y los documentos se emitirán a nombre de la persona que recibe la atención.</p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.35fr", gap: 10, padding: "0 26px 26px" }}>
              <button
                type="button"
                onClick={() => setConfirmacionPaciente(false)}
                style={{ padding: "14px 16px", borderRadius: 15, border: `1px solid ${border}`, background: "transparent", color: text, fontSize: 14, fontWeight: 750, cursor: "pointer", fontFamily: "inherit" }}
              >
                {t.solicitar.confirmarPacienteRevisar}
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                style={{ padding: "14px 16px", borderRadius: 15, border: "none", background: `linear-gradient(90deg, ${cfg.color}, #2dd4bf)`, color: "#fff", fontSize: 14, fontWeight: 800, cursor: submitting ? "wait" : "pointer", fontFamily: "inherit", boxShadow: `0 10px 24px ${cfg.color}35` }}
              >
                {submitting ? t.solicitar.buscandoProfesional : t.solicitar.confirmarPacienteContinuar}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
