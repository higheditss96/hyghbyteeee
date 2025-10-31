import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const AdminLogin: React.FC = () => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const success = await login(password);
    if (!success) {
      setError('INVALID PASSWORD');
      setPassword('');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="pixel-modal-content max-w-sm">
        <h1 className="text-lg text-red-500 mb-6 text-center">ADMIN LOGIN</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[8px] text-gray-400 mb-1">PASSWORD</label>
            <input
              type="password"
              required
              className="pixel-input w-full"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
          </div>

          {error && <div className="text-red-500 text-[10px] text-center">{error}</div>}

          <button type="submit" className="pixel-button w-full text-xs">
            LOGIN
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;
