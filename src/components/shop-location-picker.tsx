'use client';

import { useLanguage } from '@/components/language';

import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { areaCenters, defaultArea, isCoordinates, matchArea } from '@/lib/locations';
import type { Coordinates } from '@/lib/types';

const span = 0.018;
const keyboardStep = span / 40;

export function ShopLocationPicker({ area, location, onConfirm }: { area: string; location?: Coordinates; onConfirm: (pin: Coordinates) => void }) {
  const { t } = useLanguage();
  const startingArea = matchArea(area) ?? defaultArea;
  const centre = location ?? areaCenters[startingArea];
  const [point, setPoint] = useState<Coordinates>(centre);
  const valid = isCoordinates(point);
  const x = 50 + (point.lng - centre.lng) / span * 100;
  const y = 50 - (point.lat - centre.lat) / span * 100;

  return (
    <div className="grid gap-4">
      <p className="note">{t("Tap the grid to place your shop pin, or use the arrow keys to move it. The grid shows approximate positions around")} {location ? 'your current pin' : startingArea}.</p>
      <button type="button" className="location-grid" aria-label={t("Shop pin. Use arrow keys to move it.")} onKeyDown={e => {
        const moves: Record<string, [number, number]> = {
          ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
        };
        const move = moves[e.key];
        if (!move) return;
        e.preventDefault();
        setPoint(current => ({
          lat: Math.max(centre.lat - span / 2, Math.min(centre.lat + span / 2, current.lat + move[0] * keyboardStep)),
          lng: Math.max(centre.lng - span / 2, Math.min(centre.lng + span / 2, current.lng + move[1] * keyboardStep)),
        }));
      }} onClick={e => {
        if (e.detail === 0) return;
        const rect = e.currentTarget.getBoundingClientRect();
        setPoint({ lat: centre.lat + (0.5 - (e.clientY - rect.top) / rect.height) * span, lng: centre.lng + ((e.clientX - rect.left) / rect.width - 0.5) * span });
      }}>
        {valid && x >= 0 && x <= 100 && y >= 0 && y <= 100 && (
          <MapPin className="location-grid__pin" size={32} style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true" />
        )}
        <span className="location-grid__label">N ↑</span>
      </button>
      <button type="button" className="btn btn--primary justify-self-start" disabled={!valid} onClick={() => onConfirm(point)}>{t("Confirm location")}</button>
    </div>
  );
}
