"use client";

import { useEffect, useRef, useState } from "react";
import type { CircleMarker, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import styles from "./portal.module.css";

export type Point = [number, number];

export default function VisitMap({ point, onPick }: { point: Point | null; onPick: (point: Point) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const marker = useRef<CircleMarker | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    void import("leaflet").then((leaflet) => {
      if (!mounted || !container.current) return;
      const instance = leaflet.map(container.current, { scrollWheelZoom: false }).setView([-34.6037, -58.3816], 10);
      leaflet.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
        maxZoom: 20,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; CARTO',
      }).addTo(instance);
      marker.current = leaflet.circleMarker([0, 0], { color: "#056758", fillColor: "#00a991", radius: 8, fillOpacity: 1 });
      instance.on("click", (event) => onPick([event.latlng.lat, event.latlng.lng]));
      map.current = instance;
      setReady(true);
    }).catch(() => {});
    return () => {
      mounted = false;
      map.current?.remove();
      map.current = null;
    };
  }, [onPick]);

  useEffect(() => {
    if (!ready || !map.current || !marker.current) return;
    if (!point) {
      marker.current.remove();
      return;
    }
    marker.current.setLatLng(point).addTo(map.current);
    map.current.setView(point, Math.max(map.current.getZoom(), 15));
  }, [point, ready]);

  return <div aria-label="Mapa de la dirección de atención" ref={container} className={styles.map} />;
}
