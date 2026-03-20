export type PlaceType = 'eat' | 'drink' | 'work' | 'chill' | 'explore' | 'shop';

export type MoodTag = 'cozy' | 'adventurous' | 'social' | 'chill' | 'romantic' | 'energetic' | 'quiet';

export const PLACE_TYPES: { value: PlaceType; label: string; emoji: string }[] = [
  { value: 'eat', label: 'Eat', emoji: '🍽️' },
  { value: 'drink', label: 'Drink', emoji: '🍹' },
  { value: 'work', label: 'Work', emoji: '💻' },
  { value: 'chill', label: 'Chill', emoji: '😌' },
  { value: 'explore', label: 'Explore', emoji: '🧭' },
  { value: 'shop', label: 'Shop', emoji: '🛍️' },
];

export const MOOD_TAGS: { value: MoodTag; label: string; emoji: string }[] = [
  { value: 'cozy', label: 'Cozy', emoji: '🕯️' },
  { value: 'adventurous', label: 'Adventurous', emoji: '🌄' },
  { value: 'social', label: 'Social', emoji: '👥' },
  { value: 'chill', label: 'Chill', emoji: '🌊' },
  { value: 'romantic', label: 'Romantic', emoji: '💕' },
  { value: 'energetic', label: 'Energetic', emoji: '⚡' },
  { value: 'quiet', label: 'Quiet', emoji: '🤫' },
];

export const DISTANCE_PRESETS = [
  { value: 500, label: '500m' },
  { value: 1000, label: '1km' },
  { value: 5000, label: '5km' },
  { value: 15000, label: '15km' },
  { value: 30000, label: '30km' },
  { value: Infinity, label: 'Any' },
] as const;

export interface Place {
  id: string;
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  googleMapsUrl?: string;
  placeType: PlaceType;
  moodTags: MoodTag[];
  notes?: string;
  createdAt: number;
}

export interface PlaceList {
  id: string;
  name: string;
  sourceUrl?: string;
  places: Place[];
  createdAt: number;
  updatedAt: number;
}

export interface AppState {
  lists: PlaceList[];
  lastLocation?: { lat: number; lng: number };
}

export interface StorageSchema {
  version: 1;
  state: AppState;
}
