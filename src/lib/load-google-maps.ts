let loading: Promise<typeof google.maps> | undefined;
type MapCallbackWindow = Window & { docYaGoogleMapsReady?: () => void };

export function loadGoogleMaps(): Promise<typeof google.maps> {
  const current = window.google?.maps;
  if (typeof current?.importLibrary === "function") return Promise.resolve(current);
  if (loading) return loading;

  const key = process.env.NEXT_PUBLIC_GOOGLE_PLACES_API_KEY;
  if (!key) return Promise.reject(new Error("Google Maps is not configured"));

  loading = new Promise<typeof google.maps>((resolve, reject) => {
    const script = document.getElementById("gplaces-sdk") as HTMLScriptElement | null;
    const tag = script ?? document.createElement("script");
    const mapWindow = window as MapCallbackWindow;
    const onReady = () => {
      delete mapWindow.docYaGoogleMapsReady;
      if (typeof window.google?.maps?.importLibrary === "function") resolve(window.google.maps);
      else reject(new Error("Google Maps did not initialize"));
    };
    tag.addEventListener("error", () => {
      delete mapWindow.docYaGoogleMapsReady;
      tag.remove();
      reject(new Error("Google Maps could not be loaded"));
    }, { once: true });
    if (script) {
      tag.addEventListener("load", onReady, { once: true });
    } else {
      mapWindow.docYaGoogleMapsReady = onReady;
      tag.id = "gplaces-sdk";
      tag.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&libraries=places&loading=async&callback=docYaGoogleMapsReady&language=es&region=AR`;
      tag.async = true;
      document.head.appendChild(tag);
    }
  }).catch((error: unknown) => {
    loading = undefined;
    throw error;
  });
  return loading;
}
