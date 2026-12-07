"use client";

import Link from "next/link";
import { translateInvestor, type InvestorLocale } from "@/lib/i18n/investors";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Instagram, Facebook, Linkedin, Mail, MapPin, Phone } from "lucide-react";
import AdvertisingPreferencesButton from "@/components/marketing/AdvertisingPreferencesButton";

const DOCYA_LOGO_URL = "https://res.cloudinary.com/dqsacd9ez/image/upload/v1788908618/docyanuevo_f1ukcy.png";

export default function Footer({ audience, locale }: { audience?: "public" | "pro"; locale?: InvestorLocale } = {}) {
  const t = (text: string) => translateInvestor(locale ?? "es", text);
  const year = new Date().getFullYear();
  const pathname = usePathname();

  const isPublicAudience = audience ? audience === "public" :
    pathname === "/" ||
    pathname === "/certificados" ||
    pathname === "/vision" ||
    pathname.startsWith("/legal/pacientes") ||
    pathname.startsWith("/registro/paciente") ||
    pathname.startsWith("/gracias") ||
    pathname.startsWith("/como-funciona") ||
    pathname.startsWith("/precios") ||
    pathname.startsWith("/cobertura") ||
    pathname.startsWith("/medico-a-domicilio") ||
    pathname.startsWith("/medico-online") ||
    pathname.startsWith("/teleconsulta") ||
    pathname.startsWith("/receta-medica-online") ||
    pathname.startsWith("/certificado-medico-online") ||
    pathname.startsWith("/centro-de-ayuda");
  const legalBase = isPublicAudience ? "/legal/pacientes" : "/legal/pro";

  const publicCopy =
    "Atencion medica y de enfermeria a domicilio. Profesionales verificados, tiempos rapidos y pagos seguros.";
  const proCopy =
    "Conectamos profesionales de la salud con pacientes a domicilio. Flexibilidad, herramientas digitales y pagos claros.";

  const logos = isPublicAudience
    ? { light: DOCYA_LOGO_URL, dark: DOCYA_LOGO_URL, alt: "DocYa" }
    : pathname === "/profesionales"
      ? { light: "/profesionales/logo-docya-pro.webp", dark: "/profesionales/logo-docya-pro.webp", alt: "DocYa Pro" }
      : { light: "/logo-pro-dark.png", dark: "/logo-pro-light.png", alt: "DocYa Pro" };

  const brandName = isPublicAudience ? "DocYa" : "DocYa Pro";

  const chipLinkCls =
    "md:p-0 md:rounded-none md:border-0 md:bg-transparent md:text-white/75 " +
    "inline-block rounded-full border px-3 py-1.5 text-white/85 hover:text-white " +
    "border-white/10 hover:bg-white/10 transition";

  const sectionTitleCls =
    "text-center text-[13px] font-semibold uppercase tracking-[0.16em] text-white/85 md:text-left";

  const socialIconCls =
    "inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#0AE6C7] transition hover:border-[#0AE6C7]/40 hover:bg-white/10 hover:brightness-110";

  return (
    <footer role="contentinfo" lang={locale} className="border-t border-white/10 bg-[#07141d] text-gray-300">
      <div className="container py-12 md:py-14">
        <div className="mx-auto w-full max-w-6xl px-4">
          {isPublicAudience ? (
            <div className="mx-auto max-w-5xl">
              <div className="grid gap-10 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-16">
                <div className="text-center md:text-left">
                  <Link href="/" aria-label={t("Ir a la Home")} className="inline-block">
                    <div className="relative mx-auto h-10 w-[156px] dark:hidden md:mx-0">
                      <Image src={logos.light} alt={logos.alt} fill className="object-contain" />
                    </div>
                    <div className="relative mx-auto hidden h-10 w-[156px] dark:block md:mx-0">
                      <Image src={logos.dark} alt={logos.alt} fill className="object-contain" />
                    </div>
                  </Link>

                  <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-white/60 md:mx-0">
                    {t(publicCopy)}
                  </p>

                  <ul className="mt-5 flex items-center justify-center gap-3 md:justify-start">
                    <li>
                      <a
                        href="https://www.linkedin.com/company/docya"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t("LinkedIn")}
                        className={socialIconCls}
                      >
                        <Linkedin className="h-4.5 w-4.5" />
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://instagram.com/docya.argentina"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t("Instagram")}
                        className={socialIconCls}
                      >
                        <Instagram className="h-4.5 w-4.5" />
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://facebook.com/docya"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t("Facebook")}
                        className={socialIconCls}
                      >
                        <Facebook className="h-4.5 w-4.5" />
                      </a>
                    </li>
                    <li>
                      <a href="mailto:soporte@docya.com.ar" aria-label={t("Email")} className={socialIconCls}>
                        <Mail className="h-4.5 w-4.5" />
                      </a>
                    </li>
                  </ul>
                </div>

                <div className="border-t border-white/10 pt-6 lg:pt-1">
                  <div className="grid gap-8 sm:grid-cols-3">
                    <div className="text-center md:text-left">
                      <h4 className={sectionTitleCls}>{t("Legal")}</h4>
                      <ul className="mt-3 flex flex-wrap justify-center gap-2 text-sm md:block md:space-y-2">
                        <li>
                          <Link href={`${legalBase}/terminos`} className={chipLinkCls}>
                            {t("Terminos y Condiciones")}
                          </Link>
                        </li>
                        <li>
                          <Link href={`${legalBase}/privacidad`} className={chipLinkCls}>
                            {t("Politica de Privacidad")}
                          </Link>
                        </li>
                      </ul>
                    </div>

                    <div className="text-center md:text-left">
                      <h4 className={sectionTitleCls}>{t("Descargas")}</h4>
                      <ul className="mt-3 flex flex-wrap justify-center gap-2 text-sm md:block md:space-y-2">
                        <li>
                          <Link href="/descargas" className={chipLinkCls}>
                            {t("Descargar DocYa")}
                          </Link>
                        </li>
                        <li>
                          <Link href="/centro-de-ayuda" className={chipLinkCls}>
                            {t("Centro de Ayuda")}
                          </Link>
                        </li>
                        <li>
                          <Link href={locale === "en" ? "/vision?lang=en" : "/vision"} className={chipLinkCls} aria-current={pathname === "/vision" ? "page" : undefined}>
                            {locale === "en" ? "Our vision" : "Nuestra visión"}
                          </Link>
                        </li>
                      </ul>
                    </div>

                    <div className="text-center md:text-left">
                      <h4 className={sectionTitleCls}>{t("Contacto")}</h4>
                      <ul className="mt-3 space-y-3 text-sm">
                        <li className="flex justify-center gap-2 text-white/75 md:justify-start">
                          <Mail className="h-4 w-4 text-[#0AE6C7]" />
                          <a href="mailto:soporte@docya.com.ar" className="transition hover:text-[#0AE6C7]">
                            {t("soporte@docya.com.ar")}
                          </a>
                        </li>
                        <li className="flex justify-center gap-2 text-white/75 md:justify-start">
                          <Phone className="h-4 w-4 text-[#0AE6C7]" />
                          <a
                            href="https://wa.me/5491168700607"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="transition hover:text-[#0AE6C7]"
                          >
                            +54 9 11 6870-0607
                          </a>
                        </li>
                        <li className="flex justify-center gap-2 text-white/75 md:justify-start">
                          <MapPin className="h-4 w-4 text-[#0AE6C7]" />
                          <span className="text-white/60">{t("CABA")}</span>
                        </li>
                      </ul>
                    </div>
                  </div>

                  <div className="mt-8 border-t border-white/10 pt-6 text-center md:text-left">
                    <h4 className={sectionTitleCls}>{t("Respaldo institucional")}</h4>
                    <div className="mt-4 grid gap-8 sm:grid-cols-2">
                      <div className="mx-auto w-full max-w-[250px] md:mx-0">
                        <Image
                          src="https://res.cloudinary.com/dqsacd9ez/image/upload/v1776466341/Dise%C3%B1o_sin_t%C3%ADtulo_31_zqxiuz.png"
                          alt={t("Logo del Ministerio de Salud de la Nacion")}
                          width={250}
                          height={80}
                          className="h-20 w-full object-contain object-center md:object-left"
                        />
                        <p className="mt-3 text-sm leading-6 text-white/70">
                          {t("DocYa se encuentra registrada en el Ministerio de Salud de la Nacion (ID 0259).")}
                        </p>
                      </div>

                      <div className="mx-auto w-full max-w-[250px] md:mx-0">
                        <Image
                          src="https://res.cloudinary.com/dqsacd9ez/image/upload/v1775043651/logosisa_dxtx66.png"
                          alt={t("Logo SISA")}
                          width={250}
                          height={64}
                          className="h-16 w-full object-contain object-center md:object-left"
                        />
                        <p className="mt-3 text-sm leading-6 text-white/70">
                          {t("Todos nuestros profesionales estan validados en SISA.")}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-8 md:grid-cols-2 md:gap-10 lg:grid-cols-4">
              <div className="text-center md:text-left">
                <Link href="/" aria-label={t("Ir a la Home")} className="inline-block">
                  <div className="relative mx-auto h-9 w-[150px] dark:hidden md:mx-0">
                    <Image src={logos.light} alt={logos.alt} fill className="object-contain" />
                  </div>
                  <div className="relative mx-auto hidden h-9 w-[150px] dark:block md:mx-0">
                    <Image src={logos.dark} alt={logos.alt} fill className="object-contain" />
                  </div>
                </Link>

                <p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-white/60 md:mx-0">
                  {t(proCopy)}
                </p>

                <ul className="mt-5 flex items-center justify-center gap-3 md:justify-start">
                  <li>
                    <a
                      href="https://www.linkedin.com/company/docya"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("LinkedIn")}
                      className={socialIconCls}
                    >
                      <Linkedin className="h-4.5 w-4.5" />
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://instagram.com/docya.argentina"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("Instagram")}
                      className={socialIconCls}
                    >
                      <Instagram className="h-4.5 w-4.5" />
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://facebook.com/docya"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("Facebook")}
                      className={socialIconCls}
                    >
                      <Facebook className="h-4.5 w-4.5" />
                    </a>
                  </li>
                  <li>
                    <a href="mailto:soporte@docya.com.ar" aria-label={t("Email")} className={socialIconCls}>
                      <Mail className="h-4.5 w-4.5" />
                    </a>
                  </li>
                </ul>
              </div>

              <div className="border-t border-white/10 pt-6 text-center md:border-0 md:pt-0 md:text-left">
                <h4 className={sectionTitleCls}>{t("Producto")}</h4>
                <ul className="mt-3 flex flex-wrap justify-center gap-2 text-sm md:block md:space-y-2">
                  <li><Link href="/ingresos" className={chipLinkCls}>{t("Ingresos")}</Link></li>
                  <li><Link href="/faqs" className={chipLinkCls}>{t("FAQs")}</Link></li>
                  <li><Link href="/contacto" className={chipLinkCls}>{t("Contacto")}</Link></li>
                  <li><Link href="/descargas" className={chipLinkCls}>{t("Descargas")}</Link></li>
                  <li><Link href="/registro" className={chipLinkCls}>{t("Registrate")}</Link></li>
                </ul>
              </div>

              <div className="border-t border-white/10 pt-6 text-center md:border-0 md:pt-0 md:text-left">
                <h4 className={sectionTitleCls}>{t("Legal")}</h4>
                <ul className="mt-3 flex flex-wrap justify-center gap-2 text-sm md:block md:space-y-2">
                  <li>
                    <Link href={`${legalBase}/terminos`} className={chipLinkCls}>
                      {t("Terminos y Condiciones")}
                    </Link>
                  </li>
                  <li>
                    <Link href={`${legalBase}/privacidad`} className={chipLinkCls}>
                      {t("Politica de Privacidad")}
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="border-t border-white/10 pt-6 text-center md:border-0 md:pt-0 md:text-left">
                <h4 className={sectionTitleCls}>{t("Contacto")}</h4>
                <ul className="mt-3 space-y-3 text-sm">
                  <li className="flex justify-center gap-2 text-white/75 md:justify-start">
                    <Mail className="h-4 w-4 text-[#0AE6C7]" />
                    <a href="mailto:soporte@docya.com.ar" className="transition hover:text-[#0AE6C7]">
                      {t("soporte@docya.com.ar")}
                    </a>
                  </li>
                  <li className="flex justify-center gap-2 text-white/75 md:justify-start">
                    <Phone className="h-4 w-4 text-[#0AE6C7]" />
                    <a
                      href="https://wa.me/5491168700607"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition hover:text-[#0AE6C7]"
                    >
                      +54 9 11 6870-0607
                    </a>
                  </li>
                  <li className="flex justify-center gap-2 text-white/75 md:justify-start">
                    <MapPin className="h-4 w-4 text-[#0AE6C7]" />
                    <span className="text-white/60">{t("CABA")}</span>
                  </li>
                </ul>
              </div>
            </div>
          )}

          <div className="mt-10 border-t border-white/10 pt-6">
            <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-3 text-center text-xs text-white/55">
              <p>
                © {year} <span className="text-white">{brandName}</span> {t("- Todos los derechos reservados.")}
              </p>
              <span className="hidden opacity-40 sm:block">•</span>
              <Link href={`${legalBase}/privacidad`} className="transition hover:text-[#0AE6C7]">
                {t("Privacidad")}
              </Link>
              <Link href={`${legalBase}/terminos`} className="transition hover:text-[#0AE6C7]">
                {t("Terminos")}
              </Link>
              <AdvertisingPreferencesButton locale={locale} className="underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"/>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
