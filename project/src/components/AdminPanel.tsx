import React, { useState, useEffect } from 'react';
import { LogOut, Plus, Trash2, Edit2, Check, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Game, Prize, GameSuggestion, GameReport, PrizeClaim } from '../types';
import ApiImport from './ApiImport';
import MusicManager from './MusicManager';

const AdminPanel: React.FC = () => {
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'games' | 'prizes' | 'suggestions' | 'reports' | 'music' | 'settings'>('games');
  const [games, setGames] = useState<Game[]>([]);
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [suggestions, setSuggestions] = useState<GameSuggestion[]>([]);
  const [reports, setReports] = useState<GameReport[]>([]);
  const [claims, setClaims] = useState<PrizeClaim[]>([]);
  const [editingGame, setEditingGame] = useState<Game | null>(null);
  const [showAddGame, setShowAddGame] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [gamesRes, prizesRes, suggestionsRes, reportsRes, claimsRes] = await Promise.all([
      supabase.from('games').select('*').order('created_at', { ascending: false }),
      supabase.from('prizes').select('*'),
      supabase.from('game_suggestions').select('*').order('created_at', { ascending: false }),
      supabase.from('game_reports').select('*, games(title)').order('created_at', { ascending: false }),
      supabase.from('prize_claims').select('*, prizes(prize_value)').order('claimed_at', { ascending: false }),
    ]);

    if (gamesRes.data) setGames(gamesRes.data);
    if (prizesRes.data) setPrizes(prizesRes.data);
    if (suggestionsRes.data) setSuggestions(suggestionsRes.data);
    if (reportsRes.data) setReports(reportsRes.data as any);
    if (claimsRes.data) setClaims(claimsRes.data as any);
  };

  const deleteGame = async (id: string) => {
    if (!confirm('Delete this game?')) return;
    await supabase.from('games').delete().eq('id', id);
    loadData();
  };

  const updateSuggestionStatus = async (id: string, status: string) => {
    await supabase.from('game_suggestions').update({ status }).eq('id', id);
    loadData();
  };

  const updateReportStatus = async (id: string, status: string) => {
    await supabase.from('game_reports').update({ status }).eq('id', id);
    loadData();
  };

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-xl text-red-500">ADMIN PANEL</h1>
          <button onClick={logout} className="pixel-button text-xs flex items-center gap-2">
            <LogOut size={12} />
            LOGOUT
          </button>
        </div>

        <div className="flex gap-2 mb-6 flex-wrap">
          {(['games', 'prizes', 'suggestions', 'reports', 'music', 'settings'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pixel-button text-[10px] ${activeTab === tab ? 'bg-red-700' : 'bg-gray-700'}`}
            >
              {tab.toUpperCase()}
            </button>
          ))}
        </div>

        {activeTab === 'games' && (
          <div>
            <div className="mb-4">
              <ApiImport onImportComplete={loadData} />
            </div>

            <div className="flex justify-between items-center mb-4">
              <h2 className="text-sm text-red-400">GAMES ({games.length})</h2>
              <button onClick={() => setShowAddGame(true)} className="pixel-button text-xs flex items-center gap-1">
                <Plus size={12} />
                ADD MANUAL
              </button>
            </div>

            {showAddGame && <GameForm onSave={() => { setShowAddGame(false); loadData(); }} onCancel={() => setShowAddGame(false)} />}

            <div className="space-y-2">
              {games.map((game) => (
                <div key={game.id} className="pixel-card p-3">
                  {editingGame?.id === game.id ? (
                    <GameForm game={game} onSave={() => { setEditingGame(null); loadData(); }} onCancel={() => setEditingGame(null)} />
                  ) : (
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-xs text-red-400">{game.title}</h3>
                        <p className="text-[8px] text-gray-400">Source: {game.source}</p>
                        <p className="text-[8px] text-gray-400">Genres: {game.genres.join(', ')}</p>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => setEditingGame(game)} className="text-gray-400 hover:text-red-500">
                          <Edit2 size={12} />
                        </button>
                        <button onClick={() => deleteGame(game.id)} className="text-gray-400 hover:text-red-500">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'prizes' && (
          <div>
            <h2 className="text-sm text-red-400 mb-4">PRIZES & CLAIMS</h2>
            <PrizeManager games={games} prizes={prizes} claims={claims} onUpdate={loadData} />
          </div>
        )}

        {activeTab === 'suggestions' && (
          <div>
            <h2 className="text-sm text-red-400 mb-4">SUGGESTIONS ({suggestions.filter(s => s.status === 'pending').length} PENDING)</h2>
            <div className="space-y-2">
              {suggestions.map((sug) => (
                <div key={sug.id} className="pixel-card p-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-xs text-red-400">{sug.game_name}</h3>
                      {sug.game_link && <p className="text-[8px] text-gray-400 break-all">{sug.game_link}</p>}
                      <p className="text-[8px] text-gray-400">Genres: {sug.genres.join(', ')}</p>
                      {sug.notes && <p className="text-[8px] text-gray-500 mt-1">{sug.notes}</p>}
                      <p className="text-[8px] text-yellow-500 mt-1">Status: {sug.status}</p>
                    </div>
                    {sug.status === 'pending' && (
                      <div className="flex gap-2">
                        <button onClick={() => updateSuggestionStatus(sug.id, 'approved')} className="text-green-500 hover:text-green-400">
                          <Check size={12} />
                        </button>
                        <button onClick={() => updateSuggestionStatus(sug.id, 'rejected')} className="text-red-500 hover:text-red-400">
                          <X size={12} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <div>
            <h2 className="text-sm text-red-400 mb-4">REPORTS ({reports.filter(r => r.status === 'pending').length} PENDING)</h2>
            <div className="space-y-2">
              {reports.map((report) => (
                <div key={report.id} className="pixel-card p-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-xs text-red-400">{(report as any).games?.title || 'Unknown Game'}</h3>
                      <p className="text-[8px] text-gray-400 mt-1">{report.report_reason}</p>
                      <p className="text-[8px] text-yellow-500 mt-1">Status: {report.status}</p>
                    </div>
                    {report.status === 'pending' && (
                      <div className="flex gap-2">
                        <button onClick={() => updateReportStatus(report.id, 'resolved')} className="text-green-500 hover:text-green-400">
                          <Check size={12} />
                        </button>
                        <button onClick={() => updateReportStatus(report.id, 'dismissed')} className="text-red-500 hover:text-red-400">
                          <X size={12} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'music' && <MusicManager />}

        {activeTab === 'settings' && (
          <div>
            <h2 className="text-sm text-red-400 mb-4">GENERAL SETTINGS</h2>
            <div className="pixel-card p-4">
              <p className="text-xs text-gray-400">
                Music and theme settings have been moved to the MUSIC tab.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const GameForm: React.FC<{ game?: Game; onSave: () => void; onCancel: () => void }> = ({ game, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    title: game?.title || '',
    thumbnail_url: game?.thumbnail_url || '',
    description: game?.description || '',
    genres: game?.genres.join(', ') || '',
    steam_url: game?.steam_url || '',
    itch_url: game?.itch_url || '',
    is_demo: game?.is_demo || false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const genresArray = formData.genres.split(',').map(g => g.trim()).filter(g => g);

    const data = {
      title: formData.title,
      thumbnail_url: formData.thumbnail_url || null,
      description: formData.description,
      genres: genresArray,
      steam_url: formData.steam_url || null,
      itch_url: formData.itch_url || null,
      is_demo: formData.is_demo,
    };

    if (game) {
      await supabase.from('games').update(data).eq('id', game.id);
    } else {
      await supabase.from('games').insert({ ...data, source: 'manual' });
    }

    onSave();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 bg-black p-3 border border-gray-800 mb-3">
      <input
        type="text"
        required
        placeholder="Title"
        className="pixel-input w-full"
        value={formData.title}
        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
      />
      <input
        type="text"
        placeholder="Thumbnail URL"
        className="pixel-input w-full"
        value={formData.thumbnail_url}
        onChange={(e) => setFormData({ ...formData, thumbnail_url: e.target.value })}
      />
      <input
        type="text"
        placeholder="Genres (comma separated)"
        className="pixel-input w-full"
        value={formData.genres}
        onChange={(e) => setFormData({ ...formData, genres: e.target.value })}
      />
      <input
        type="url"
        placeholder="Steam URL"
        className="pixel-input w-full"
        value={formData.steam_url}
        onChange={(e) => setFormData({ ...formData, steam_url: e.target.value })}
      />
      <input
        type="url"
        placeholder="itch.io URL"
        className="pixel-input w-full"
        value={formData.itch_url}
        onChange={(e) => setFormData({ ...formData, itch_url: e.target.value })}
      />
      <label className="flex items-center gap-2 text-[8px]">
        <input
          type="checkbox"
          checked={formData.is_demo}
          onChange={(e) => setFormData({ ...formData, is_demo: e.target.checked })}
        />
        IS DEMO
      </label>
      <div className="flex gap-2">
        <button type="submit" className="pixel-button text-xs flex-1">SAVE</button>
        <button type="button" onClick={onCancel} className="pixel-button text-xs flex-1 bg-gray-700">CANCEL</button>
      </div>
    </form>
  );
};

const PrizeManager: React.FC<{ games: Game[]; prizes: Prize[]; claims: PrizeClaim[]; onUpdate: () => void }> = ({ games, prizes, claims, onUpdate }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [formData, setFormData] = useState({
    game_id: '',
    prize_type: 'paypal' as 'paypal' | 'voucher' | 'other',
    prize_value: '',
    winning_probability: '1',
    is_grand_prize: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    await supabase.from('prizes').insert({
      game_id: formData.game_id,
      prize_type: formData.prize_type,
      prize_value: formData.prize_value,
      winning_probability: parseFloat(formData.winning_probability),
      is_grand_prize: formData.is_grand_prize,
    });

    setShowAdd(false);
    setFormData({ game_id: '', prize_type: 'paypal', prize_value: '', winning_probability: '1', is_grand_prize: false });
    onUpdate();
  };

  const deletePrize = async (id: string) => {
    if (!confirm('Delete prize?')) return;
    await supabase.from('prizes').delete().eq('id', id);
    onUpdate();
  };

  return (
    <div>
      <button onClick={() => setShowAdd(!showAdd)} className="pixel-button text-xs mb-4 flex items-center gap-1">
        <Plus size={12} />
        ADD PRIZE
      </button>

      {showAdd && (
        <form onSubmit={handleSubmit} className="pixel-card p-3 mb-4 space-y-3">
          <select required className="pixel-input w-full" value={formData.game_id} onChange={(e) => setFormData({ ...formData, game_id: e.target.value })}>
            <option value="">Select Game</option>
            {games.map((g) => (
              <option key={g.id} value={g.id}>{g.title}</option>
            ))}
          </select>
          <select className="pixel-input w-full" value={formData.prize_type} onChange={(e) => setFormData({ ...formData, prize_type: e.target.value as any })}>
            <option value="paypal">PayPal</option>
            <option value="voucher">Voucher/Code</option>
            <option value="other">Other</option>
          </select>
          <input
            type="text"
            required
            placeholder="Prize value/description"
            className="pixel-input w-full"
            value={formData.prize_value}
            onChange={(e) => setFormData({ ...formData, prize_value: e.target.value })}
          />
          <input
            type="number"
            step="0.01"
            min="0"
            max="100"
            required
            placeholder="Winning % (0-100)"
            className="pixel-input w-full"
            value={formData.winning_probability}
            onChange={(e) => setFormData({ ...formData, winning_probability: e.target.value })}
          />
          <label className="flex items-center gap-2 text-[8px]">
            <input
              type="checkbox"
              checked={formData.is_grand_prize}
              onChange={(e) => setFormData({ ...formData, is_grand_prize: e.target.checked })}
            />
            GRAND PRIZE
          </label>
          <button type="submit" className="pixel-button text-xs w-full">ADD</button>
        </form>
      )}

      <h3 className="text-xs text-gray-400 mb-2">ACTIVE PRIZES</h3>
      <div className="space-y-2 mb-6">
        {prizes.filter(p => !p.is_claimed).map((prize) => {
          const game = games.find(g => g.id === prize.game_id);
          return (
            <div key={prize.id} className="pixel-card p-3 flex justify-between items-start">
              <div>
                <h4 className="text-xs text-red-400">{game?.title || 'Unknown'}</h4>
                <p className="text-[8px] text-gray-400">Type: {prize.prize_type} | Value: {prize.prize_value}</p>
                <p className="text-[8px] text-yellow-400">Win %: {prize.winning_probability}</p>
                {prize.is_grand_prize && <span className="text-[8px] text-yellow-500">GRAND PRIZE</span>}
              </div>
              <button onClick={() => deletePrize(prize.id)} className="text-red-500 hover:text-red-400">
                <Trash2 size={12} />
              </button>
            </div>
          );
        })}
      </div>

      <h3 className="text-xs text-gray-400 mb-2">CLAIMED PRIZES ({claims.length})</h3>
      <div className="space-y-2">
        {claims.map((claim) => (
          <div key={claim.id} className="pixel-card p-3 bg-gray-950">
            <p className="text-[8px] text-gray-400">Winner: {claim.winner_name}</p>
            <p className="text-[8px] text-gray-500">Prize: {(claim as any).prizes?.prize_value || 'Unknown'}</p>
            <p className="text-[8px] text-gray-600">Claimed: {new Date(claim.claimed_at).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminPanel;
