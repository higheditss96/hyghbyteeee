import React, { useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Game } from '../types';

interface ReportModalProps {
  game: Game;
  onClose: () => void;
}

const ReportModal: React.FC<ReportModalProps> = ({ game, onClose }) => {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const { error } = await supabase.from('game_reports').insert({
        game_id: game.id,
        report_reason: reason,
      });

      if (error) throw error;

      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      console.error('Error submitting report:', err);
      alert('Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="pixel-modal" onClick={onClose}>
        <div className="pixel-modal-content text-center" onClick={(e) => e.stopPropagation()}>
          <div className="text-green-500 text-sm mb-4">REPORTED!</div>
        </div>
      </div>
    );
  }

  return (
    <div className="pixel-modal" onClick={onClose}>
      <div className="pixel-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-sm text-red-500">REPORT: {game.title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-red-500">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[8px] text-gray-400 mb-1">ISSUE*</label>
            <textarea
              required
              className="pixel-input w-full resize-none"
              rows={4}
              placeholder="Broken link, wrong info, etc."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          <button type="submit" disabled={submitting} className="pixel-button w-full text-xs">
            {submitting ? 'SUBMITTING...' : 'SUBMIT'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ReportModal;
