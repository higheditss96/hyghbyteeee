import React, { useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface SuggestGameModalProps {
  onClose: () => void;
}

const SuggestGameModal: React.FC<SuggestGameModalProps> = ({ onClose }) => {
  const [formData, setFormData] = useState({
    game_name: '',
    game_link: '',
    genres: '',
    notes: '',
    is_demo: false,
    has_steam: false,
    has_itch: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const genresArray = formData.genres
        .split(',')
        .map((g) => g.trim())
        .filter((g) => g.length > 0);

      const { error } = await supabase.from('game_suggestions').insert({
        game_name: formData.game_name,
        game_link: formData.game_link || null,
        genres: genresArray,
        notes: formData.notes,
        is_demo: formData.is_demo,
        has_steam: formData.has_steam,
        has_itch: formData.has_itch,
      });

      if (error) throw error;

      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      console.error('Error submitting suggestion:', err);
      alert('Failed to submit suggestion');
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="pixel-modal" onClick={onClose}>
        <div className="pixel-modal-content text-center" onClick={(e) => e.stopPropagation()}>
          <div className="text-green-500 text-sm mb-4">SUBMITTED!</div>
        </div>
      </div>
    );
  }

  return (
    <div className="pixel-modal" onClick={onClose}>
      <div className="pixel-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-sm text-red-500">SUGGEST GAME</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-red-500">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[8px] text-gray-400 mb-1">NAME*</label>
            <input
              type="text"
              required
              className="pixel-input w-full"
              value={formData.game_name}
              onChange={(e) => setFormData({ ...formData, game_name: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-[8px] text-gray-400 mb-1">LINK</label>
            <input
              type="url"
              className="pixel-input w-full"
              value={formData.game_link}
              onChange={(e) => setFormData({ ...formData, game_link: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-[8px] text-gray-400 mb-1">GENRES (COMMA SEP)</label>
            <input
              type="text"
              className="pixel-input w-full"
              placeholder="Horror, Survival, Indie"
              value={formData.genres}
              onChange={(e) => setFormData({ ...formData, genres: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-[8px] text-gray-400 mb-1">NOTES</label>
            <textarea
              className="pixel-input w-full resize-none"
              rows={3}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
          </div>

          <div className="flex flex-wrap gap-3 text-[8px]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_demo}
                onChange={(e) => setFormData({ ...formData, is_demo: e.target.checked })}
              />
              DEMO
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.has_steam}
                onChange={(e) => setFormData({ ...formData, has_steam: e.target.checked })}
              />
              STEAM
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.has_itch}
                onChange={(e) => setFormData({ ...formData, has_itch: e.target.checked })}
              />
              ITCH.IO
            </label>
          </div>

          <button type="submit" disabled={submitting} className="pixel-button w-full text-xs">
            {submitting ? 'SUBMITTING...' : 'SUBMIT'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default SuggestGameModal;
