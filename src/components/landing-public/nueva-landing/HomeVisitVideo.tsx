export default function HomeVisitVideo({ english }: { english: boolean }) {
  return (
    <video
      src="/videos/docya-domicilio-home.mp4"
      poster="/videos/docya-domicilio-home.webp"
      controls
      playsInline
      preload="none"
      aria-label={english ? "How to request a doctor at home with DocYa" : "Cómo pedir un médico a domicilio con DocYa"}
    />
  );
}
