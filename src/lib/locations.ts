import type { Coordinates } from './types';

export const areaCenters = {
  Mohammadpur: { lat: 23.7651, lng: 90.3589 },
  Dhanmondi: { lat: 23.7465, lng: 90.3760 },
  Lalmatia: { lat: 23.7584, lng: 90.3717 },
  Shyamoli: { lat: 23.7744, lng: 90.3655 },
  Adabor: { lat: 23.7726, lng: 90.3522 },
  Mirpur: { lat: 23.8069, lng: 90.3686 },
  Farmgate: { lat: 23.7570, lng: 90.3902 },
  Tejgaon: { lat: 23.7600, lng: 90.4020 },
  Banani: { lat: 23.7937, lng: 90.4066 },
  Gulshan: { lat: 23.7809, lng: 90.4164 },
  Uttara: { lat: 23.8759, lng: 90.3795 },
  'Old Dhaka': { lat: 23.7104, lng: 90.4074 },
} satisfies Record<string, Coordinates>;

export type SearchArea = keyof typeof areaCenters;
export const searchAreas = Object.keys(areaCenters) as SearchArea[];
export const defaultArea: SearchArea = 'Mohammadpur';
export const searchRadiusKm = 1;

export function matchArea(value?: string) {
  return searchAreas.find(area => area.toLowerCase() === value?.trim().toLowerCase());
}

export function isCoordinates(value: unknown): value is Coordinates {
  if (!value || typeof value !== 'object') return false;
  const { lat, lng } = value as Coordinates;
  return Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lng) && Math.abs(lng) <= 180;
}

export function distanceKm(from: Coordinates, to: Coordinates) {
  const radians = Math.PI / 180;
  const lat = (to.lat - from.lat) * radians;
  const lng = (to.lng - from.lng) * radians;
  const fraction = Math.sin(lat / 2) ** 2 + Math.cos(from.lat * radians) * Math.cos(to.lat * radians) * Math.sin(lng / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(Math.min(1, fraction)));
}

export const shopLocations: Record<string, Coordinates> = {
  nabil: { lat: 23.7669, lng: 90.3602 },
  shapla: { lat: 23.7682, lng: 90.3634 },
  karim: { lat: 23.7638, lng: 90.3658 },
  bhaibhai: { lat: 23.7639, lng: 90.3556 },
};

export const extraNearbyShops = [
  { id: 'mohammadpur-bazaar', name: 'Green Basket Grocery', area: 'Mohammadpur', hours: '7 am - 10 pm', location: { lat: 23.7648, lng: 90.3571 } },
  { id: 'dhanmondi-pantry', name: 'Road Seven Pantry', area: 'Dhanmondi', hours: '8 am - 9 pm', location: { lat: 23.7448, lng: 90.3781 } },
  { id: 'mirpur-market', name: 'Pallabi Daily Market', area: 'Mirpur', hours: '7 am - 10 pm', location: { lat: 23.8081, lng: 90.3695 } },
  { id: 'uttara-produce', name: 'Sector Fresh Produce', area: 'Uttara', hours: '7 am - 9 pm', location: { lat: 23.8770, lng: 90.3784 } },
  { id: 'dhanmondi-corner', name: 'Lake Road Grocery', area: 'Dhanmondi', hours: '8 am - 10 pm', location: { lat: 23.7474, lng: 90.3762 } },
  { id: 'lalmatia-market', name: 'Block B Market', area: 'Lalmatia', hours: '8 am - 9 pm', location: { lat: 23.7594, lng: 90.3704 } },
];
