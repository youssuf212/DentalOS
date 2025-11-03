import React, { useState, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';

interface LoginPageProps {
  onSwitchToRegister: () => void;
}

const LoginPage: React.FC<LoginPageProps> = ({ onSwitchToRegister }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useContext(AuthContext);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
    } catch (err: any) {
      // The AuthContext now provides a user-friendly error message.
      setError(err.message || 'An unexpected error occurred. Please try again.');
      console.error("Login failed:", err);
    }
    setLoading(false);
  };

  return (
    <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-2xl shadow-xl animate-fadeInUp">
      <div className="text-center">
        <div className="w-16 h-16 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-lg shadow-md mx-auto mb-4"></div>
        <h1 className="text-3xl font-bold text-slate-800">Welcome to Dental OS</h1>
        <p className="text-slate-500 mt-2">Sign in to manage your clinic.</p>
      </div>
      <form className="space-y-6" onSubmit={handleSubmit}>
        {error && <div className="p-3 bg-red-100 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Username</label>
          <input 
            type="text" 
            value={username} 
            onChange={e => setUsername(e.target.value)} 
            className="w-full p-3 border border-slate-300 rounded-lg bg-slate-100 text-slate-800" 
            placeholder="e.g. admin"
            required 
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Password</label>
          <input 
            type="password" 
            value={password} 
            onChange={e => setPassword(e.target.value)} 
            className="w-full p-3 border border-slate-300 rounded-lg bg-slate-100 text-slate-800" 
            placeholder="••••••••••••"
            required 
          />
        </div>
        <div className="flex items-center justify-between">
            <div className="flex items-center">
               {/* Supabase handles session persistence, so "Remember me" is no longer needed */}
            </div>
        </div>
        <button 
          type="submit" 
          disabled={loading}
          className="w-full text-white font-bold py-3 px-4 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 transition-all duration-300 transform hover:scale-105 shadow-lg shadow-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
      <p className="text-center text-sm text-slate-500">
        Don't have an account?{' '}
        <button onClick={onSwitchToRegister} className="font-medium text-blue-600 hover:underline">
          Register here
        </button>
      </p>
    </div>
  );
};

export default LoginPage;