"use client";

import React, { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import type { MaldivesLocation, Story } from "@/types/intelligence";

interface MaldivesIntelMapProps {
  stories: Story[];
  locations: MaldivesLocation[];
  onSelectStory: (storyId: string) => void;
  focusPreset: "archipelago" | "male" | "north" | "south" | "indian_ocean";
}

const PRESET_VIEWS: Record<
  MaldivesIntelMapProps["focusPreset"],
  { center: [number, number]; zoom: number }
> = {
  archipelago: { center: [73.22, 3.25], zoom: 5.8 },
  male: { center: [73.515, 4.192], zoom: 11.4 },
  north: { center: [73.15, 6.35], zoom: 7.5 },
  south: { center: [73.22, -0.05], zoom: 7.3 },
  indian_ocean: { center: [75.0, 4.5], zoom: 4.1 },
};

export default function MaldivesIntelMap({
  stories,
  locations,
  onSelectStory,
  focusPreset,
}: MaldivesIntelMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const onSelectRef = useRef(onSelectStory);
  onSelectRef.current = onSelectStory;

  const buildStoriesGeoJson = (items: Story[]): GeoJSON.FeatureCollection => {
    // Apply slight deterministic micro-jitter when multiple distinct stories share exact island coords
    // so markers can be individually clicked at high zoom while clustering cleanly at low zoom
    const coordCount = new Map<string, number>();

    const features: GeoJSON.Feature[] = items
      .filter((s) => s.latitude !== null && s.longitude !== null)
      .map((s) => {
        const key = `${s.latitude?.toFixed(3)},${s.longitude?.toFixed(3)}`;
        const seen = coordCount.get(key) ?? 0;
        coordCount.set(key, seen + 1);

        const angle = seen * 1.9;
        const offset = seen === 0 ? 0 : 0.008 * Math.ceil(seen / 2);
        const lng = (s.longitude ?? 73.5093) + Math.cos(angle) * offset;
        const lat = (s.latitude ?? 4.1755) + Math.sin(angle) * offset;

        const markerColor =
          s.verification_status === "unverified"
            ? "#f59e0b"
            : s.priority === "CRITICAL" || s.content_kind === "incident"
            ? "#f97316"
            : s.verification_status === "officially_confirmed"
            ? "#10b981"
            : "#22d3ee";

        return {
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: [lng, lat],
          },
          properties: {
            id: s.id,
            headline: s.headline,
            category: s.category,
            location_name: s.location_name || "Maldives",
            source_count: s.source_count,
            verification: s.verification_status,
            color: markerColor,
          },
        };
      });

    return { type: "FeatureCollection", features };
  };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
        sources: {
          "carto-dark": {
            type: "raster",
            tiles: [
              "https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png",
              "https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png",
            ],
            tileSize: 256,
            attribution: "© OpenStreetMap contributors © CARTO",
          },
        },
        layers: [
          {
            id: "carto-dark-layer",
            type: "raster",
            source: "carto-dark",
            minzoom: 0,
            maxzoom: 19,
          },
        ],
      },
      center: PRESET_VIEWS.archipelago.center,
      zoom: PRESET_VIEWS.archipelago.zoom,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    map.on("load", () => {
      // Atoll & Island Reference Labels
      const gazetteerGeoJson: GeoJSON.FeatureCollection = {
        type: "FeatureCollection",
        features: locations
          .filter((l) => l.island_type !== "region")
          .map((l) => ({
            type: "Feature",
            geometry: {
              type: "Point",
              coordinates: [l.longitude, l.latitude],
            },
            properties: {
              label: `${l.name} (${l.atoll_code})`,
            },
          })),
      };

      map.addSource("maldives-gazetteer", {
        type: "geojson",
        data: gazetteerGeoJson,
      });

      map.addLayer({
        id: "maldives-gazetteer-dots",
        type: "circle",
        source: "maldives-gazetteer",
        paint: {
          "circle-radius": 2.5,
          "circle-color": "#334155",
          "circle-stroke-width": 1,
          "circle-stroke-color": "#475569",
        },
      });

      map.addLayer({
        id: "maldives-gazetteer-labels",
        type: "symbol",
        source: "maldives-gazetteer",
        layout: {
          "text-field": ["get", "label"],
          "text-font": ["Open Sans Regular"],
          "text-size": 10,
          "text-offset": [0, 1.1],
          "text-anchor": "top",
        },
        paint: {
          "text-color": "#94a3b8",
          "text-halo-color": "#080c14",
          "text-halo-width": 1.2,
        },
      });

      // Clustered Intelligence Stories Source
      map.addSource("intel-stories", {
        type: "geojson",
        data: buildStoriesGeoJson(stories),
        cluster: true,
        clusterMaxZoom: 11,
        clusterRadius: 38,
      });

      // Cluster circles
      map.addLayer({
        id: "intel-clusters",
        type: "circle",
        source: "intel-stories",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": [
            "step",
            ["get", "point_count"],
            "#1d4ed8",
            3,
            "#0891b2",
            6,
            "#ea580c",
          ],
          "circle-radius": ["step", ["get", "point_count"], 16, 4, 21, 8, 26],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#e2e8f0",
        },
      });

      map.addLayer({
        id: "intel-cluster-count",
        type: "symbol",
        source: "intel-stories",
        filter: ["has", "point_count"],
        layout: {
          "text-field": "{point_count_abbreviated}",
          "text-font": ["Open Sans Bold"],
          "text-size": 11,
        },
        paint: {
          "text-color": "#ffffff",
        },
      });

      // Individual story/incident markers
      map.addLayer({
        id: "intel-unclustered-glow",
        type: "circle",
        source: "intel-stories",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": ["get", "color"],
          "circle-radius": 13,
          "circle-opacity": 0.22,
        },
      });

      map.addLayer({
        id: "intel-unclustered",
        type: "circle",
        source: "intel-stories",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": ["get", "color"],
          "circle-radius": 7,
          "circle-stroke-width": 2,
          "circle-stroke-color": "#080c14",
        },
      });

      // Click cluster to zoom in
      map.on("click", "intel-clusters", async (e) => {
        const features = map.queryRenderedFeatures(e.point, {
          layers: ["intel-clusters"],
        });
        const clusterId = features[0]?.properties?.cluster_id;
        const src = map.getSource("intel-stories") as maplibregl.GeoJSONSource;
        if (clusterId !== undefined && src) {
          const zoom = await src.getClusterExpansionZoom(clusterId);
          const coords = (features[0].geometry as GeoJSON.Point).coordinates as [
            number,
            number
          ];
          map.easeTo({ center: coords, zoom });
        }
      });

      // Click marker -> popup + open Story Investigation Drawer
      map.on("click", "intel-unclustered", (e) => {
        const feature = e.features?.[0];
        if (!feature) return;
        const props = feature.properties as {
          id: string;
          headline: string;
          category: string;
          location_name: string;
          source_count: number;
        };
        const coords = (feature.geometry as GeoJSON.Point).coordinates.slice() as [
          number,
          number
        ];

        new maplibregl.Popup({ closeButton: true, maxWidth: "280px" })
          .setLngLat(coords)
          .setHTML(
            `<div style="font-family: sans-serif;">
              <div style="font-size:10px;text-transform:uppercase;color:#22d3ee;margin-bottom:4px;">${props.location_name} • ${props.category}</div>
              <div style="font-size:12px;font-weight:600;line-height:1.35;margin-bottom:6px;">${props.headline}</div>
              <div style="font-size:10px;color:#94a3b8;">${props.source_count} linked source(s) — Dossier opened</div>
            </div>`
          )
          .addTo(map);

        onSelectRef.current(props.id);
      });

      map.on("mouseenter", "intel-clusters", () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "intel-clusters", () => {
        map.getCanvas().style.cursor = "";
      });
      map.on("mouseenter", "intel-unclustered", () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "intel-unclustered", () => {
        map.getCanvas().style.cursor = "";
      });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update GeoJSON data whenever filtered stories change
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const src = map.getSource("intel-stories") as maplibregl.GeoJSONSource | undefined;
    if (src) {
      src.setData(buildStoriesGeoJson(stories));
    }
  }, [stories]);

  // Fly to preset region
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const target = PRESET_VIEWS[focusPreset];
    map.flyTo({ center: target.center, zoom: target.zoom, duration: 900 });
  }, [focusPreset]);

  return (
    <div
      ref={containerRef}
      className="h-[560px] w-full rounded border border-[#1c273d] bg-[#060911]"
    />
  );
}
