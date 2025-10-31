import React, { useState, useEffect } from 'react';
import { Plus, Trash2, MoveUp, MoveDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { MusicTrack, ThemeSettings } from '../types';

const MusicManager: React.FC = () => {
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [theme, setTheme] = useState<ThemeSettings | null>(null);
  const [showAddTrack, setShowAddTrack] = useState(false);
  const [playbackMode, setPlaybackMode] = useState<'loop' | 'random' | 'sequential'>('sequential');
  const [defaultVolume, setDefaultVolume] = useState(70);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [tracksRes, themeRes, configRes] = await Promise.all([
      supabase.from('music_tracks').select('*').order('order_index'),
      supabase.from('theme_settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('admin_config').select('*').eq('id', 1).maybeSingle(),
    ]);

    if (tracksRes.data) setTracks(tracksRes.data);
    if (themeRes.data) setTheme(themeRes.data);
    if (configRes.data) {
      setPlaybackMode(configRes.data.playback_mode || 'sequential');
      setDefaultVolume(configRes.data.default_volume || 70);
    }
  };

  const deleteTrack = async (id: string) => {
    if (!confirm('Delete this track?')) return;
    await supabase.from('music_tracks').delete().eq('id', id);
    loadData();
  };

  const moveTrack = async (index: number, direction: 'up' | 'down') => {
    const newTracks = [...tracks];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= newTracks.length) return;

    [newTracks[index], newTracks[targetIndex]] = [newTracks[targetIndex], newTracks[index]];

    for (let i = 0; i < newTracks.length; i++) {
      await supabase.from('music_tracks').update({ order_index: i }).eq('id', newTracks[i].id);
    }

    loadData();
  };

  const toggleTrackActive = async (id: string, isActive: boolean) => {
    await supabase.from('music_tracks').update({ is_active: !isActive }).eq('id', id);
    loadData();
  };

  const updateTheme = async (newTheme: string) => {
    await supabase.from('theme_settings').update({ active_theme: newTheme }).eq('id', 1);
    loadData();
  };

  const savePlaybackSettings = async () => {
    await supabase.from('admin_config').update({
      playback_mode: playbackMode,
      default_volume: defaultVolume,
    }).eq('id', 1);
    alert('Settings saved!');
  };

  return (
    <div className="space-y-6">
      <div className="pixel-card p-4">
        <h3 className="text-sm text-red-400 mb-4">THEME SETTINGS</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          {(['default', 'halloween', 'christmas', 'easter', 'custom'] as const).map((t) => (
            <button
              key={t}
              onClick={() => updateTheme(t)}
              className={`pixel-button text-[10px] ${theme?.active_theme === t ? 'bg-red-700' : 'bg-gray-700'}`}
            >
              {t.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="pixel-card p-4">
        <h3 className="text-sm text-red-400 mb-4">PLAYBACK SETTINGS</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-[8px] text-gray-400 mb-1">PLAYBACK MODE</label>
            <select
              value={playbackMode}
              onChange={(e) => setPlaybackMode(e.target.value as any)}
              className="pixel-input w-full"
            >
              <option value="sequential">Sequential</option>
              <option value="loop">Loop</option>
              <option value="random">Random</option>
            </select>
          </div>
          <div>
            <label className="block text-[8px] text-gray-400 mb-1">DEFAULT VOLUME ({defaultVolume}%)</label>
            <input
              type="range"
              min="0"
              max="100"
              value={defaultVolume}
              onChange={(e) => setDefaultVolume(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <button onClick={savePlaybackSettings} className="pixel-button text-xs w-full">
            SAVE SETTINGS
          </button>
        </div>
      </div>

      <div className="pixel-card p-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm text-red-400">MUSIC TRACKS ({tracks.length})</h3>
          <button
            onClick={() => setShowAddTrack(true)}
            className="pixel-button text-xs flex items-center gap-1"
          >
            <Plus size={12} />
            ADD TRACK
          </button>
        </div>

        {showAddTrack && (
          <TrackForm
            onSave={() => {
              setShowAddTrack(false);
              loadData();
            }}
            onCancel={() => setShowAddTrack(false)}
            nextOrderIndex={tracks.length}
          />
        )}

        <div className="space-y-2">
          {tracks.map((track, index) => (
            <div
              key={track.id}
              className={`pixel-card p-3 ${!track.is_active ? 'opacity-50' : ''}`}
            >
              <div className="flex items-start gap-2">
                <div className="flex flex-col gap-1">
                  <button
                    onClick={() => moveTrack(index, 'up')}
                    disabled={index === 0}
                    className="text-gray-400 hover:text-red-500 disabled:opacity-30"
                  >
                    <MoveUp size={12} />
                  </button>
                  <button
                    onClick={() => moveTrack(index, 'down')}
                    disabled={index === tracks.length - 1}
                    className="text-gray-400 hover:text-red-500 disabled:opacity-30"
                  >
                    <MoveDown size={12} />
                  </button>
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    {track.thumbnail_url && (
                      <img src={track.thumbnail_url} alt={track.title} className="w-8 h-8 object-cover" />
                    )}
                    <div>
                      <h4 className="text-xs text-red-400">{track.title}</h4>
                      {track.artist && <p className="text-[8px] text-gray-400">{track.artist}</p>}
                      <p className="text-[8px] text-gray-500">
                        {track.source_type.toUpperCase()} | Order: {track.order_index}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => toggleTrackActive(track.id, track.is_active)}
                    className={`text-xs px-2 py-1 ${track.is_active ? 'bg-green-700' : 'bg-gray-700'}`}
                  >
                    {track.is_active ? 'ON' : 'OFF'}
                  </button>
                  <button onClick={() => deleteTrack(track.id)} className="text-red-500 hover:text-red-400">
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const TrackForm: React.FC<{
  onSave: () => void;
  onCancel: () => void;
  nextOrderIndex: number;
}> = ({ onSave, onCancel, nextOrderIndex }) => {
  const [formData, setFormData] = useState({
    title: '',
    artist: '',
    source_type: 'mp3' as 'youtube' | 'mp3' | 'playlist',
    source_url: '',
    thumbnail_url: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    await supabase.from('music_tracks').insert({
      ...formData,
      order_index: nextOrderIndex,
      is_active: true,
    });

    onSave();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 bg-black p-3 border border-gray-800 mb-3">
      <input
        type="text"
        required
        placeholder="Track Title"
        className="pixel-input w-full"
        value={formData.title}
        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
      />
      <input
        type="text"
        placeholder="Artist (optional)"
        className="pixel-input w-full"
        value={formData.artist}
        onChange={(e) => setFormData({ ...formData, artist: e.target.value })}
      />
      <select
        className="pixel-input w-full"
        value={formData.source_type}
        onChange={(e) => setFormData({ ...formData, source_type: e.target.value as any })}
      >
        <option value="mp3">MP3 URL</option>
        <option value="youtube">YouTube</option>
        <option value="playlist">YouTube Playlist</option>
      </select>
      <input
        type="url"
        required
        placeholder="Source URL"
        className="pixel-input w-full"
        value={formData.source_url}
        onChange={(e) => setFormData({ ...formData, source_url: e.target.value })}
      />
      <input
        type="url"
        placeholder="Thumbnail URL (optional)"
        className="pixel-input w-full"
        value={formData.thumbnail_url}
        onChange={(e) => setFormData({ ...formData, thumbnail_url: e.target.value })}
      />
      <div className="flex gap-2">
        <button type="submit" className="pixel-button text-xs flex-1">
          ADD
        </button>
        <button type="button" onClick={onCancel} className="pixel-button text-xs flex-1 bg-gray-700">
          CANCEL
        </button>
      </div>
    </form>
  );
};

export default MusicManager;
