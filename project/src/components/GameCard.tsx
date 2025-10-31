import React from 'react';
import { ExternalLink } from 'lucide-react';
import { Game } from '../types';

interface GameCardProps {
  game: Game;
  onReport: (game: Game) => void;
}

const GameCard: React.FC<GameCardProps> = ({ game, onReport }) => {
  return (
    <div className="pixel-card p-3 group relative">
      <div className="aspect-video bg-black mb-2 overflow-hidden border border-gray-800">
        {game.thumbnail_url ? (
          <img
            src={game.thumbnail_url}
            alt={game.title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-red-600 text-xs">
            NO IMAGE
          </div>
        )}
      </div>

      <div className="space-y-2">
        <h3 className="text-xs text-red-500 leading-tight truncate">{game.title}</h3>

        {game.genres.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {game.genres.slice(0, 2).map((genre, idx) => (
              <span key={idx} className="text-[8px] bg-gray-800 px-1 py-0.5 text-gray-400">
                {genre}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          {game.is_demo && (
            <span className="text-[8px] bg-red-900 text-red-300 px-1 py-0.5 border border-red-700">
              DEMO
            </span>
          )}

          <div className="flex gap-1 ml-auto">
            {game.steam_url && (
              <a
                href={game.steam_url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-70 transition-opacity"
                title="Steam"
              >
                <img
                  src="https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Steam_icon_logo.svg/512px-Steam_icon_logo.svg.png?20220611141426"
                  alt="Steam"
                  className="w-4 h-4"
                />
              </a>
            )}

            {game.itch_url && (
              <a
                href={game.itch_url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-70 transition-opacity"
                title="itch.io"
              >
                <img
                  src="https://img.icons8.com/ios11/600/FA5252/itch-io.png"
                  alt="itch.io"
                  className="w-4 h-4"
                />
              </a>
            )}
          </div>
        </div>

        <button
          onClick={() => onReport(game)}
          className="text-[8px] text-gray-500 hover:text-red-500 transition-colors flex items-center gap-1"
        >
          <ExternalLink size={10} />
          REPORT
        </button>
      </div>
    </div>
  );
};

export default GameCard;
