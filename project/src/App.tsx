import React, { useState, useEffect } from 'react';
import { Dice1, Plus } from 'lucide-react';
import { supabase } from './lib/supabase';
import { Game } from './types';
import GameCard from './components/GameCard';
import RandomGame from './components/RandomGame';
import SuggestGameModal from './components/SuggestGameModal';
import ReportModal from './components/ReportModal';
import AmbientPlayer from './components/AmbientPlayer';
import AdminLogin from './components/AdminLogin';
import AdminPanel from './components/AdminPanel';
import { useAuth } from './context/AuthContext';

function HomePage() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [showRandom, setShowRandom] = useState(false);
  const [showSuggest, setShowSuggest] = useState(false);
  const [reportingGame, setReportingGame] = useState<Game | null>(null);

  useEffect(() => {
    loadGames();

    const subscription = supabase
      .channel('games_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'games' },
        () => {
          loadGames();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loadGames = async () => {
    const { data } = await supabase
      .from('games')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) {
      setGames(data);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen pb-20">
      <header className="border-b-4 border-red-900 bg-black py-6 px-4 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl md:text-3xl text-red-600 text-center mb-4 text-shadow-red">
            HIGHBYTE
          </h1>
          <p className="text-[8px] text-center text-gray-500 mb-4">
            PIXEL HORROR GAME DISCOVERY
          </p>

          <div className="flex justify-center gap-3 flex-wrap">
            <button
              onClick={() => setShowRandom(true)}
              className="pixel-button text-xs flex items-center gap-2"
              disabled={games.length === 0}
            >
              <Dice1 size={14} />
              RANDOM GAME
            </button>

            <button
              onClick={() => setShowSuggest(true)}
              className="pixel-button text-xs flex items-center gap-2 bg-gray-700"
            >
              <Plus size={14} />
              SUGGEST
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {loading ? (
          <div className="text-center text-red-500 text-sm">LOADING...</div>
        ) : games.length === 0 ? (
          <div className="text-center text-gray-500 text-xs">NO GAMES YET</div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {games.map((game) => (
              <GameCard key={game.id} game={game} onReport={setReportingGame} />
            ))}
          </div>
        )}
      </main>

      <footer className="fixed bottom-0 left-0 right-0 bg-black border-t-2 border-red-900 py-3 px-4 z-20">
        <p className="text-[8px] text-center text-gray-600">
          HIGHBYTE is an independent fan project and is not affiliated with Steam, itch.io, or any
          other platform.
        </p>
      </footer>

      <a
        href="https://i.imgur.com/6DOdtr4.png"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-20 left-4 z-40 hover:scale-105 transition-transform"
      >
        <img
          src="https://www.owlstown.com/assets/icons/bmc-yellow-button-941f96a1.png"
          alt="Buy Me a Coffee"
          className="w-32 h-auto"
        />
      </a>

      <AmbientPlayer />

      {showRandom && <RandomGame games={games} onClose={() => setShowRandom(false)} />}
      {showSuggest && <SuggestGameModal onClose={() => setShowSuggest(false)} />}
      {reportingGame && <ReportModal game={reportingGame} onClose={() => setReportingGame(null)} />}
    </div>
  );
}

function App() {
  const { isAdmin } = useAuth();
  const [isAdminRoute, setIsAdminRoute] = useState(false);

  useEffect(() => {
    const checkRoute = () => {
      setIsAdminRoute(window.location.pathname === '/admin');
    };

    checkRoute();
    window.addEventListener('popstate', checkRoute);
    return () => window.removeEventListener('popstate', checkRoute);
  }, []);

  if (isAdminRoute) {
    return isAdmin ? <AdminPanel /> : <AdminLogin />;
  }

  return <HomePage />;
}

export default App;
