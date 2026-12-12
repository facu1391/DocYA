"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { loadGoogleMaps } from "@/lib/load-google-maps";
import styles from "./portal.module.css";

export type Point = [number, number];
const buenosAires = { lat: -34.6037, lng: -58.3816 };

export default function VisitMap({ point, onPick }: { point: Point | null; onPick?: (point: Point) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const marker = useRef<google.maps.Circle | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const interactive = !!onPick;

  useEffect(() => {
    let mounted = true;
    let listener: google.maps.MapsEventListener | undefined;
    void loadGoogleMaps().then(async (api) => {
      const { Map, Circle } = await api.importLibrary("maps") as google.maps.MapsLibrary;
      if (!mounted || !container.current) return;
      const instance = new Map(container.current, {
        center: buenosAires, zoom: 11, disableDefaultUI: true, zoomControl: interactive,
        keyboardShortcuts: interactive, gestureHandling: interactive ? "cooperative" : "none",
        clickableIcons: false,
      });
      map.current = instance;
      if (onPick) {
        marker.current = new Circle({ radius: 16, strokeColor: "#006b5f", strokeWeight: 2, fillColor: "#14aa91", fillOpacity: 1 });
        listener = instance.addListener("click", (event: google.maps.MapMouseEvent) => {
          if (event.latLng) onPick([event.latLng.lat(), event.latLng.lng()]);
        });
      }
      setReady(true);
    }).catch(() => { if (mounted) setFailed(true); });
    return () => {
      mounted = false;
      listener?.remove();
      marker.current?.setMap(null);
      marker.current = null;
      map.current = null;
    };
  }, [interactive, onPick]);

  const lat = point?.[0];
  const lng = point?.[1];
  useEffect(() => {
    const instance = map.current;
    if (!ready || !instance) return;
    if (lat == null || lng == null) {
      marker.current?.setMap(null);
      return;
    }
    const center = { lat, lng };
    instance.setCenter(center);
    instance.setZoom(Math.max(instance.getZoom() ?? 11, 15));
    marker.current?.setCenter(center);
    marker.current?.setMap(instance);
  }, [ready, lat, lng]);

  return <div className={interactive ? styles.map : styles.trackingMap}>
    <div aria-label="Mapa de la dirección de atención" ref={container} className={styles.mapCanvas} />
    {!interactive && <div className={styles.searchBeacon} aria-hidden="true"><span /><span /><i><MapPin size={24} /></i></div>}
    {failed && <p className={styles.mapNotice}>{interactive ? "No se pudo cargar el mapa. Podés seleccionar la dirección de las sugerencias." : "Mapa no disponible"}</p>}
  </div>;
}
