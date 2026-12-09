export default function TeleconsultaGuideVideo({ english = false, className }: {
  english?: boolean;
  className?: string;
}) {
  return (
    <video
      className={className}
      src="/videos/docya-teleconsulta-guia.mp4"
      poster="/videos/docya-teleconsulta-guia.webp"
      controls
      playsInline
      preload="none"
      aria-label={english ? "How a video consultation works" : "Cómo funciona una teleconsulta"}
    />
  );
}
