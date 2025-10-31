import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Volume2, VolumeX, SkipForward, SkipBack } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { MusicTrack, ThemeSettings } from '../types';

const AmbientPlayer: React.FC = () => {
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(70);
  const [isMuted, setIsMuted] = useState(false);
  const [theme, setTheme] = useState<ThemeSettings | null>(null);
  const [playbackMode, setPlaybackMode] = useState<'loop' | 'random' | 'sequential'>('sequential');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    loadData();

    const tracksSubscription = supabase
      .channel('tracks_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'music_tracks' }, loadData)
      .subscribe();

    const themeSubscription = supabase
      .channel('theme_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'theme_settings' }, loadTheme)
      .subscribe();

    return () => {
      tracksSubscription.unsubscribe();
      themeSubscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (tracks.length > 0 && currentTrackIndex < tracks.length) {
      loadTrack(tracks[currentTrackIndex]);
    }
  }, [currentTrackIndex, tracks]);

  const loadData = async () => {
    const [tracksRes, configRes] = await Promise.all([
      supabase.from('music_tracks').select('*').eq('is_active', true).order('order_index'),
      supabase.from('admin_config').select('*').eq('id', 1).maybeSingle(),
    ]);

    if (tracksRes.data) setTracks(tracksRes.data);
    if (configRes.data) {
      setVolume(configRes.data.default_volume || 70);
      setPlaybackMode(configRes.data.playback_mode || 'sequential');
    }

    await loadTheme();
  };

  const loadTheme = async () => {
    const { data } = await supabase.from('theme_settings').select('*').eq('id', 1).maybeSingle();
    if (data) setTheme(data);
  };

  const loadTrack = (track: MusicTrack) => {
    if (track.source_type === 'mp3' && audioRef.current) {
      audioRef.current.src = track.source_url;
      if (isPlaying) {
        audioRef.current.play().catch(console.error);
      }
    }
  };

  const togglePlay = () => {
    if (!tracks.length) return;

    const currentTrack = tracks[currentTrackIndex];

    if (currentTrack?.source_type === 'mp3' && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(console.error);
      }
    }

    setIsPlaying(!isPlaying);
  };

  const handleNext = () => {
    if (!tracks.length) return;

    let nextIndex;
    if (playbackMode === 'random') {
      nextIndex = Math.floor(Math.random() * tracks.length);
    } else if (playbackMode === 'loop') {
      nextIndex = (currentTrackIndex + 1) % tracks.length;
    } else {
      nextIndex = currentTrackIndex + 1;
      if (nextIndex >= tracks.length) {
        setIsPlaying(false);
        return;
      }
    }

    setCurrentTrackIndex(nextIndex);
  };

  const handlePrevious = () => {
    if (!tracks.length) return;

    const prevIndex = currentTrackIndex > 0 ? currentTrackIndex - 1 : tracks.length - 1;
    setCurrentTrackIndex(prevIndex);
  };

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume / 100;
    }
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
    }
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
      audioRef.current.muted = isMuted;
    }
  }, [volume, isMuted]);

  const currentTrack = tracks[currentTrackIndex];
  const themeClass = theme ? `theme-${theme.active_theme}` : '';

  if (!tracks.length) return null;

  return (
    <>
      <SeasonalEffects theme={theme?.active_theme || 'default'} />

      <div className={`fixed bottom-20 right-4 z-40 ${themeClass}`}>
        <div className="glass-player relative p-4 rounded-lg w-80 overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-3">
              {currentTrack?.thumbnail_url && (
                <img
                  src={currentTrack.thumbnail_url}
                  alt={currentTrack.title}
                  className="w-12 h-12 object-cover border border-gray-700 pixel-icon"
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="text-[10px] text-red-400 truncate">{currentTrack?.title || 'No Track'}</div>
                {currentTrack?.artist && (
                  <div className="text-[8px] text-gray-400 truncate">{currentTrack.artist}</div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 mb-3">
              <button
                onClick={handlePrevious}
                className="text-gray-400 hover:text-red-400 transition-colors pixel-icon"
                disabled={tracks.length <= 1}
              >
                <SkipBack size={14} />
              </button>

              <button
                onClick={togglePlay}
                className="bg-red-600 hover:bg-red-700 p-2 rounded transition-colors pixel-icon"
              >
                {isPlaying ? <Pause size={16} /> : <Play size={16} />}
              </button>

              <button
                onClick={handleNext}
                className="text-gray-400 hover:text-red-400 transition-colors pixel-icon"
                disabled={tracks.length <= 1}
              >
                <SkipForward size={14} />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button onClick={toggleMute} className="text-gray-400 hover:text-red-400 transition-colors pixel-icon">
                {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>

              <input
                type="range"
                min="0"
                max="100"
                value={volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="volume-slider flex-1"
              />

              <span className="text-[8px] text-gray-400 w-8">{volume}%</span>
            </div>

            <div className="text-[8px] text-gray-500 text-center mt-2">
              {playbackMode.toUpperCase()} | {currentTrackIndex + 1}/{tracks.length}
            </div>
          </div>

          <audio
            ref={audioRef}
            onEnded={handleNext}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />
        </div>
      </div>
    </>
  );
};

const SeasonalEffects: React.FC<{ theme: string }> = ({ theme }) => {
  if (theme === 'halloween') {
    return (
      <>
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="bat-animation"
            style={{
              top: `${20 + i * 30}%`,
              animationDelay: `${i * 5}s`,
            }}
          >
            🦇
          </div>
        ))}
      </>
    );
  }

  if (theme === 'christmas') {
    return (
      <>
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="snowflake"
            style={{
              left: `${Math.random() * 100}%`,
              animationDuration: `${5 + Math.random() * 10}s`,
              animationDelay: `${Math.random() * 5}s`,
            }}
          >
            ❄
          </div>
        ))}
      </>
    );
  }

  if (theme === 'easter') {
    return (
      <>
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="easter-egg"
            style={{
              left: `${10 + i * 20}%`,
              bottom: '100px',
              background: ['#ec4899', '#a78bfa', '#fbbf24', '#34d399'][i % 4],
              animationDelay: `${i * 0.3}s`,
            }}
          />
        ))}
      </>
    );
  }

  return null;
};

export default AmbientPlayer;
