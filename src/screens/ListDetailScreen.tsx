import { useParams, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../store/context';
import { PlaceCard } from '../components/cards/PlaceCard';
import { ManualAdd } from '../components/import/ManualAdd';
import { TaggingFlow } from '../components/import/TaggingFlow';
import { BottomSheet } from '../components/layout/BottomSheet';

export function ListDetailScreen() {
  const { listId } = useParams<{ listId: string }>();
  const navigate = useNavigate();
  const { state, dispatch } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [showTagging, setShowTagging] = useState(false);

  const list = state.lists.find((l) => l.id === listId);
  if (!list) {
    return (
      <div className="p-5 text-center pt-20">
        <p className="text-text-secondary">List not found</p>
        <button onClick={() => navigate('/')} className="text-primary-600 text-sm mt-2">
          Go home
        </button>
      </div>
    );
  }

  const handleDelete = () => {
    if (confirm(`Delete "${list.name}" and all its places?`)) {
      dispatch({ type: 'DELETE_LIST', listId: list.id });
      navigate('/');
    }
  };

  const handleDeletePlace = (placeId: string) => {
    dispatch({ type: 'DELETE_PLACE', listId: list.id, placeId });
  };

  return (
    <div className="p-5">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={() => navigate('/')} className="text-primary-600 text-sm">
          ‹ Back
        </button>
        <h1 className="text-xl font-bold flex-1 truncate">{list.name}</h1>
        <button onClick={handleDelete} className="text-red-400 text-xs">
          Delete
        </button>
      </div>

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setShowAdd(true)}
          className="flex-1 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-medium"
        >
          + Add place
        </button>
        {list.places.length > 0 && (
          <button
            onClick={() => setShowTagging(true)}
            className="py-2.5 px-4 rounded-xl border border-border text-text-secondary text-sm"
          >
            Tag all
          </button>
        )}
      </div>

      {list.places.length === 0 ? (
        <div className="text-center py-12">
          <span className="text-4xl block mb-3">📍</span>
          <p className="text-sm text-text-secondary">No places yet — add your first spot!</p>
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence>
            {list.places.map((place) => (
              <motion.div
                key={place.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -100 }}
              >
                <div className="relative group">
                  <PlaceCard place={place} compact />
                  <button
                    onClick={() => handleDeletePlace(place.id)}
                    className="absolute top-2 right-2 text-xs text-red-400 opacity-60 active:opacity-100"
                  >
                    ✕
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <BottomSheet open={showAdd} onClose={() => setShowAdd(false)} title="Add a place">
        <ManualAdd
          onAdd={(place) => {
            dispatch({
              type: 'ADD_PLACE',
              listId: list.id,
              place: { ...place, lat: null, lng: null },
            });
            setShowAdd(false);
          }}
          onCancel={() => setShowAdd(false)}
        />
      </BottomSheet>

      {showTagging && (
        <div className="fixed inset-0 z-50 bg-surface">
          <TaggingFlow
            places={list.places}
            onUpdate={(placeId, placeType, moodTags) => {
              dispatch({
                type: 'UPDATE_PLACE',
                listId: list.id,
                placeId,
                updates: { placeType, moodTags },
              });
            }}
            onDone={() => setShowTagging(false)}
          />
        </div>
      )}
    </div>
  );
}
