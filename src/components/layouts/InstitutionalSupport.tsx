import Image from "next/image";
import { translateInvestor, type InvestorLocale } from "@/lib/i18n/investors";

export default function InstitutionalSupport({ locale, className, heading: Heading = "h2" }: {
  locale: InvestorLocale;
  className: string;
  heading?: "h2" | "h4";
}) {
  const t = (text: string) => translateInvestor(locale, text);

  return (
    <section className={className}>
      <Heading className="text-[13px] font-semibold uppercase tracking-[0.16em] text-white/85">{t("Respaldo institucional")}</Heading>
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
            {t("DocYa está inscripta en el ReNaPDiS del Ministerio de Salud de la Nación (ID 0259).")}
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
    </section>
  );
}
