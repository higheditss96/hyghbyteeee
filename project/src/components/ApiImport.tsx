import React, { useState } from 'react';
import { Download } from 'lucide-react';

interface ApiImportProps {
  onImportComplete: () => void;
}

const ApiImport: React.FC<ApiImportProps> = ({ onImportComplete }) => {
  const [steamAppId, setSteamAppId] = useState('');
  const [itchLimit, setItchLimit] = useState('20');
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState('');

  const importFromSteam = async () => {
    if (!steamAppId.trim()) {
      setMessage('Enter Steam App ID');
      return;
    }

    setImporting(true);
    setMessage('Importing from Steam...');

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/import-steam-game`;
      const headers = {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      };

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ appId: steamAppId }),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage(`Success! Imported: ${result.game?.title}`);
        setSteamAppId('');
        onImportComplete();
      } else {
        setMessage(`Error: ${result.error}`);
      }
    } catch (err) {
      setMessage(`Error: ${err}`);
    } finally {
      setImporting(false);
    }
  };

  const importFromItch = async () => {
    setImporting(true);
    setMessage('Importing from itch.io...');

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/import-itch-games`;
      const headers = {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      };

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ limit: parseInt(itchLimit) }),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage(`Imported: ${result.imported}, Skipped: ${result.skipped}`);
        onImportComplete();
      } else {
        setMessage(`Error: ${result.error}`);
      }
    } catch (err) {
      setMessage(`Error: ${err}`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="pixel-card p-4 space-y-4">
      <h3 className="text-sm text-red-400 mb-4">API IMPORT</h3>

      <div>
        <label className="block text-[8px] text-gray-400 mb-1">STEAM APP ID</label>
        <div className="flex gap-2">
          <input
            type="text"
            className="pixel-input flex-1"
            placeholder="e.g., 413150"
            value={steamAppId}
            onChange={(e) => setSteamAppId(e.target.value)}
            disabled={importing}
          />
          <button
            onClick={importFromSteam}
            disabled={importing}
            className="pixel-button text-xs flex items-center gap-1"
          >
            <Download size={12} />
            IMPORT
          </button>
        </div>
      </div>

      <div>
        <label className="block text-[8px] text-gray-400 mb-1">ITCH.IO HORROR FEED</label>
        <div className="flex gap-2">
          <input
            type="number"
            className="pixel-input flex-1"
            placeholder="Limit"
            value={itchLimit}
            onChange={(e) => setItchLimit(e.target.value)}
            disabled={importing}
            min="1"
            max="100"
          />
          <button
            onClick={importFromItch}
            disabled={importing}
            className="pixel-button text-xs flex items-center gap-1"
          >
            <Download size={12} />
            IMPORT
          </button>
        </div>
      </div>

      {message && (
        <div className="text-[8px] text-yellow-400 mt-2">
          {message}
        </div>
      )}
    </div>
  );
};

export default ApiImport;
