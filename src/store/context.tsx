import { createContext, useContext, useReducer, useEffect, type ReactNode } from 'react';
import type { AppState, Place, PlaceList, PlaceType, MoodTag } from '../types';
import { createId } from '../lib/ids';
import { haversine } from '../lib/distance';

const STORAGE_KEY = 'sophies-choice-data';

const defaultState: AppState = {
  lists: [
    {
      id: 'kph-faves',
      name: 'Koh Phangan Faves',
      places: [
        {
          id: 'p1', name: 'Fisherman\'s Restaurant', address: 'Baan Tai, Koh Phangan',
          lat: 9.7137, lng: 100.0367, placeType: 'eat' as PlaceType, moodTags: ['cozy', 'romantic'] as MoodTag[],
          googleMapsUrl: 'https://maps.google.com/?q=9.7137,100.0367', createdAt: Date.now(),
        },
        {
          id: 'p2', name: 'Dots Coffee', address: 'Thong Sala, Koh Phangan',
          lat: 9.7310, lng: 99.9990, placeType: 'work' as PlaceType, moodTags: ['quiet', 'chill'] as MoodTag[],
          googleMapsUrl: 'https://maps.google.com/?q=9.7310,99.9990', createdAt: Date.now(),
        },
        {
          id: 'p3', name: 'Amsterdam Bar', address: 'Sri Thanu, Koh Phangan',
          lat: 9.7460, lng: 99.9650, placeType: 'drink' as PlaceType, moodTags: ['social', 'energetic'] as MoodTag[],
          googleMapsUrl: 'https://maps.google.com/?q=9.7460,99.9650', createdAt: Date.now(),
        },
        {
          id: 'p4', name: 'Bottle Beach', address: 'North Coast, Koh Phangan',
          lat: 9.7790, lng: 100.0220, placeType: 'chill' as PlaceType, moodTags: ['adventurous', 'quiet'] as MoodTag[],
          googleMapsUrl: 'https://maps.google.com/?q=9.7790,100.0220', createdAt: Date.now(),
        },
        {
          id: 'p5', name: 'Thong Sala Night Market', address: 'Thong Sala, Koh Phangan',
          lat: 9.7275, lng: 100.0015, placeType: 'eat' as PlaceType, moodTags: ['social', 'adventurous'] as MoodTag[],
          googleMapsUrl: 'https://maps.google.com/?q=9.7275,100.0015', createdAt: Date.now(),
        },
        {
          id: 'p6', name: 'Secret Beach', address: 'West Coast, Koh Phangan',
          lat: 9.7540, lng: 99.9550, placeType: 'chill' as PlaceType, moodTags: ['romantic', 'quiet'] as MoodTag[],
          googleMapsUrl: 'https://maps.google.com/?q=9.7540,99.9550', createdAt: Date.now(),
        },
        {
          id: 'p7', name: 'Guy\'s Bar', address: 'Haad Rin, Koh Phangan',
          lat: 9.6810, lng: 100.0630, placeType: 'drink' as PlaceType, moodTags: ['energetic', 'social'] as MoodTag[],
          googleMapsUrl: 'https://maps.google.com/?q=9.6810,100.0630', createdAt: Date.now(),
        },
        {
          id: 'p8', name: 'Phangan Explorer', address: 'Thong Sala, Koh Phangan',
          lat: 9.7295, lng: 99.9995, placeType: 'explore' as PlaceType, moodTags: ['adventurous', 'energetic'] as MoodTag[],
          googleMapsUrl: 'https://maps.google.com/?q=9.7295,99.9995', createdAt: Date.now(),
        },
        {
          id: 'p9', name: 'Bubba\'s Coffee', address: 'Chaloklum, Koh Phangan',
          lat: 9.7820, lng: 100.0110, placeType: 'work' as PlaceType, moodTags: ['cozy', 'quiet'] as MoodTag[],
          googleMapsUrl: 'https://maps.google.com/?q=9.7820,100.0110', createdAt: Date.now(),
        },
        {
          id: 'p10', name: 'Phantip Night Market', address: 'Thong Sala, Koh Phangan',
          lat: 9.7260, lng: 100.0020, placeType: 'shop' as PlaceType, moodTags: ['social', 'adventurous'] as MoodTag[],
          googleMapsUrl: 'https://maps.google.com/?q=9.7260,100.0020', createdAt: Date.now(),
        },
        {
          id: 'p11', name: 'Haad Yuan Beach', address: 'Southeast Coast, Koh Phangan',
          lat: 9.6870, lng: 100.0680, placeType: 'chill' as PlaceType, moodTags: ['adventurous', 'chill'] as MoodTag[],
          googleMapsUrl: 'https://maps.google.com/?q=9.6870,100.0680', createdAt: Date.now(),
        },
        {
          id: 'p12', name: 'The Fat Cat', address: 'Baan Tai, Koh Phangan',
          lat: 9.7080, lng: 100.0420, placeType: 'eat' as PlaceType, moodTags: ['cozy', 'social'] as MoodTag[],
          googleMapsUrl: 'https://maps.google.com/?q=9.7080,100.0420', createdAt: Date.now(),
        },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  ],
};

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    if (parsed.version === 1) return parsed.state;
    return defaultState;
  } catch {
    return defaultState;
  }
}

function saveState(state: AppState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, state }));
}

type Action =
  | { type: 'ADD_LIST'; name: string; sourceUrl?: string; places?: Place[] }
  | { type: 'DELETE_LIST'; listId: string }
  | { type: 'RENAME_LIST'; listId: string; name: string }
  | { type: 'ADD_PLACE'; listId: string; place: Omit<Place, 'id' | 'createdAt'> }
  | { type: 'UPDATE_PLACE'; listId: string; placeId: string; updates: Partial<Place> }
  | { type: 'DELETE_PLACE'; listId: string; placeId: string }
  | { type: 'SET_LOCATION'; lat: number; lng: number }
  | { type: 'IMPORT_PLACES'; listId: string; places: Omit<Place, 'id' | 'createdAt'>[] };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'ADD_LIST': {
      const now = Date.now();
      const newList: PlaceList = {
        id: createId(),
        name: action.name,
        sourceUrl: action.sourceUrl,
        places: action.places ?? [],
        createdAt: now,
        updatedAt: now,
      };
      return { ...state, lists: [...state.lists, newList] };
    }
    case 'DELETE_LIST':
      return { ...state, lists: state.lists.filter((l) => l.id !== action.listId) };
    case 'RENAME_LIST':
      return {
        ...state,
        lists: state.lists.map((l) =>
          l.id === action.listId ? { ...l, name: action.name, updatedAt: Date.now() } : l
        ),
      };
    case 'ADD_PLACE': {
      const place: Place = {
        ...action.place,
        id: createId(),
        createdAt: Date.now(),
      };
      return {
        ...state,
        lists: state.lists.map((l) =>
          l.id === action.listId
            ? { ...l, places: [...l.places, place], updatedAt: Date.now() }
            : l
        ),
      };
    }
    case 'UPDATE_PLACE':
      return {
        ...state,
        lists: state.lists.map((l) =>
          l.id === action.listId
            ? {
                ...l,
                places: l.places.map((p) =>
                  p.id === action.placeId ? { ...p, ...action.updates } : p
                ),
                updatedAt: Date.now(),
              }
            : l
        ),
      };
    case 'DELETE_PLACE':
      return {
        ...state,
        lists: state.lists.map((l) =>
          l.id === action.listId
            ? { ...l, places: l.places.filter((p) => p.id !== action.placeId), updatedAt: Date.now() }
            : l
        ),
      };
    case 'SET_LOCATION':
      return { ...state, lastLocation: { lat: action.lat, lng: action.lng } };
    case 'IMPORT_PLACES': {
      const now = Date.now();
      const newPlaces: Place[] = action.places.map((p) => ({
        ...p,
        id: createId(),
        createdAt: now,
      }));
      return {
        ...state,
        lists: state.lists.map((l) =>
          l.id === action.listId
            ? { ...l, places: [...l.places, ...newPlaces], updatedAt: now }
            : l
        ),
      };
    }
    default:
      return state;
  }
}

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  getAllPlaces: () => Place[];
  getFilteredPlaces: (opts: {
    listIds?: string[];
    placeTypes?: PlaceType[];
    moodTags?: MoodTag[];
    maxDistance?: number;
    userLat?: number;
    userLng?: number;
  }) => Place[];
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const getAllPlaces = () => state.lists.flatMap((l) => l.places);

  const getFilteredPlaces = (opts: {
    listIds?: string[];
    placeTypes?: PlaceType[];
    moodTags?: MoodTag[];
    maxDistance?: number;
    userLat?: number;
    userLng?: number;
  }) => {
    let places = opts.listIds?.length
      ? state.lists.filter((l) => opts.listIds!.includes(l.id)).flatMap((l) => l.places)
      : getAllPlaces();

    if (opts.placeTypes?.length) {
      places = places.filter((p) => opts.placeTypes!.includes(p.placeType));
    }
    if (opts.moodTags?.length) {
      places = places.filter((p) => p.moodTags.some((m) => opts.moodTags!.includes(m)));
    }
    if (opts.maxDistance && opts.maxDistance < Infinity && opts.userLat != null && opts.userLng != null) {
      places = places.filter((p) => {
        if (p.lat == null || p.lng == null) return false;
        return haversine(opts.userLat!, opts.userLng!, p.lat, p.lng) <= opts.maxDistance!;
      });
    }
    return places;
  };

  return (
    <AppContext.Provider value={{ state, dispatch, getAllPlaces, getFilteredPlaces }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
