import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Game, Prize } from '../types';
import { supabase } from '../lib/supabase';

interface RandomGameProps {
  games: Game[];
  onClose: () => void;
}

const RandomGame: React.FC<RandomGameProps> = ({ games, onClose }) => {
  const [stage, setStage] = useState<'idle' | 'opening' | 'revealed' | 'prize'>('idle');
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [prize, setPrize] = useState<Prize | null>(null);
  const [caseIndex, setCaseIndex] = useState(0);
  const [winnerName, setWinnerName] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [claiming, setClaiming] = useState(false);

  const startOpening = async () => {
    if (games.length === 0) return;

    setStage('opening');
    setCaseIndex(0);

    const openCases = async () => {
      for (let i = 0; i < 6; i++) {
        setCaseIndex(i);
        await new Promise((resolve) => setTimeout(resolve, 250));
      }

      const { data: availablePrizes } = await supabase
        .from('prizes')
        .select('*, game_id')
        .eq('is_claimed', false);

      let selectedPrize: Prize | null = null;
      let chosenGame: Game;

      if (availablePrizes && availablePrizes.length > 0) {
        const totalProbability = availablePrizes.reduce(
          (sum, p) => sum + Number(p.winning_probability),
          0
        );
        const random = Math.random() * totalProbability;
        let cumulative = 0;

        for (const p of availablePrizes) {
          cumulative += Number(p.winning_probability);
          if (random <= cumulative) {
            selectedPrize = p;
            break;
          }
        }

        if (selectedPrize) {
          const prizeGame = games.find((g) => g.id === selectedPrize!.game_id);
          if (prizeGame) {
            chosenGame = prizeGame;
            setPrize(selectedPrize);
          } else {
            chosenGame = games[Math.floor(Math.random() * games.length)];
          }
        } else {
          chosenGame = games[Math.floor(Math.random() * games.length)];
        }
      } else {
        chosenGame = games[Math.floor(Math.random() * games.length)];
      }

      setSelectedGame(chosenGame);

      if (selectedPrize) {
        setStage('prize');
      } else {
        setStage('revealed');
      }
    };

    openCases();
  };

  const handleClaimPrize = () => {
    if (!winnerName.trim()) {
      alert('Please enter your name');
      return;
    }
    setShowConfirm(true);
  };

  const confirmClaim = async () => {
    if (!prize || !winnerName.trim()) return;

    setClaiming(true);

    try {
      const { data: prizeCheck } = await supabase
        .from('prizes')
        .select('is_claimed')
        .eq('id', prize.id)
        .maybeSingle();

      if (!prizeCheck || prizeCheck.is_claimed) {
        alert('Prize already claimed!');
        onClose();
        return;
      }

      const { error: claimError } = await supabase.from('prize_claims').insert({
        prize_id: prize.id,
        winner_name: winnerName,
        claim_data: { claimed_at: new Date().toISOString() },
      });

      if (claimError) throw claimError;

      const { error: updateError } = await supabase
        .from('prizes')
        .update({ is_claimed: true })
        .eq('id', prize.id);

      if (updateError) throw updateError;

      alert('PRIZE CLAIMED! Check your email for details.');
      onClose();
    } catch (err) {
      console.error('Error claiming prize:', err);
      alert('Failed to claim prize');
    } finally {
      setClaiming(false);
      setShowConfirm(false);
    }
  };

  if (stage === 'idle') {
    return (
      <div className="pixel-modal" onClick={onClose}>
        <div className="pixel-modal-content text-center" onClick={(e) => e.stopPropagation()}>
          <h2 className="text-lg text-red-500 mb-6">READY?</h2>
          <button onClick={startOpening} className="pixel-button text-sm">
            OPEN CASES
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'opening') {
    return (
      <div className="pixel-modal">
        <div className="flex justify-center items-center gap-4 flex-wrap">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className={`case-opening-box w-20 h-20 flex items-center justify-center ${
                i === caseIndex ? 'crt-flicker' : ''
              } ${i < caseIndex ? 'opacity-30' : ''}`}
            >
              <div className="text-red-500 text-2xl">?</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (stage === 'prize' && selectedGame && prize) {
    return (
      <div className="pixel-modal" onClick={showConfirm ? undefined : onClose}>
        {prize.is_grand_prize && (
          <div className="money-rain">
            <iframe
              src="https://tenor.com/embed/12769046"
              width="100%"
              height="100%"
              frameBorder="0"
              allowFullScreen
              style={{ pointerEvents: 'none' }}
            />
          </div>
        )}

        <div className="pixel-modal-content" onClick={(e) => e.stopPropagation()}>
          {!showConfirm ? (
            <>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-sm text-red-500">YOU WON!</h2>
                <button onClick={onClose} className="text-gray-400 hover:text-red-500">
                  <X size={16} />
                </button>
              </div>

              <div className="bg-black border-2 border-red-600 p-4 mb-4">
                <img
                  src={selectedGame.thumbnail_url || ''}
                  alt={selectedGame.title}
                  className="w-full aspect-video object-cover mb-2"
                />
                <h3 className="text-xs text-red-400 mb-2">{selectedGame.title}</h3>
                <div className="text-[10px] text-yellow-400">
                  PRIZE: {prize.prize_value}
                  {prize.is_grand_prize && ' (GRAND PRIZE!)'}
                </div>
              </div>

              {prize.prize_type === 'paypal' && (
                <div className="mb-4">
                  <label className="block text-[8px] text-gray-400 mb-1">
                    PAYPAL EMAIL / NAME*
                  </label>
                  <input
                    type="text"
                    required
                    className="pixel-input w-full"
                    value={winnerName}
                    onChange={(e) => setWinnerName(e.target.value)}
                  />
                </div>
              )}

              {prize.prize_type === 'voucher' && (
                <div className="mb-4">
                  <label className="block text-[8px] text-gray-400 mb-1">YOUR NAME*</label>
                  <input
                    type="text"
                    required
                    className="pixel-input w-full"
                    value={winnerName}
                    onChange={(e) => setWinnerName(e.target.value)}
                  />
                </div>
              )}

              <button onClick={handleClaimPrize} className="pixel-button w-full text-xs">
                CLAIM PRIZE
              </button>
            </>
          ) : (
            <>
              <h2 className="text-sm text-red-500 mb-4">CONFIRM?</h2>
              <p className="text-[10px] text-gray-300 mb-4">
                Name: <span className="text-red-400">{winnerName}</span>
                <br />
                Are you sure?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={confirmClaim}
                  disabled={claiming}
                  className="pixel-button flex-1 text-xs"
                >
                  {claiming ? 'CLAIMING...' : 'CONFIRM'}
                </button>
                <button
                  onClick={() => setShowConfirm(false)}
                  disabled={claiming}
                  className="pixel-button flex-1 text-xs bg-gray-700"
                >
                  CANCEL
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  if (stage === 'revealed' && selectedGame) {
    return (
      <div className="pixel-modal" onClick={onClose}>
        <div className="pixel-modal-content" onClick={(e) => e.stopPropagation()}>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-sm text-red-500">RANDOM PICK</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-red-500">
              <X size={16} />
            </button>
          </div>

          <div className="bg-black border-2 border-red-600 p-4">
            <img
              src={selectedGame.thumbnail_url || ''}
              alt={selectedGame.title}
              className="w-full aspect-video object-cover mb-2"
            />
            <h3 className="text-xs text-red-400">{selectedGame.title}</h3>
            <div className="flex gap-2 mt-3">
              {selectedGame.steam_url && (
                <a href={selectedGame.steam_url} target="_blank" rel="noopener noreferrer">
                  <img
                    src="https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Steam_icon_logo.svg/512px-Steam_icon_logo.svg.png?20220611141426"
                    alt="Steam"
                    className="w-6 h-6"
                  />
                </a>
              )}
              {selectedGame.itch_url && (
                <a href={selectedGame.itch_url} target="_blank" rel="noopener noreferrer">
                  <img
                    src="https://img.icons8.com/ios11/600/FA5252/itch-io.png"
                    alt="itch.io"
                    className="w-6 h-6"
                  />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default RandomGame;
