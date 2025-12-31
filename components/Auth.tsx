import React, { useState } from 'react';
import { supabase } from '../services/supabase';
import { Button } from './ui/Button';
import { Shield } from 'lucide-react';

export const Auth: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [message, setMessage] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    
    setLoading(true);
    setMessage('');

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ 
          email, 
          password,
          options: {
            data: {
              full_name: email.split('@')[0], // Default name
              role: 'cnc', // Default role for safety, admin changes later
              department: 'CNC'
            }
          }
        });
        if (error) throw error;
        setMessage('Check your email for the login link!');
      }
    } catch (error: any) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-industrial-900 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-900/10 rounded-full blur-[100px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-900/10 rounded-full blur-[100px]"></div>
      </div>

      <div className="w-full max-w-md bg-industrial-800 border border-industrial-700 p-8 shadow-2xl relative z-10">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded mx-auto mb-4 flex items-center justify-center">
            <Shield className="text-white h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-wider">BLACK <span className="text-industrial-400">ROCK</span></h1>
          <p className="text-industrial-500 text-sm mt-2">Evolution Factory OS</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-industrial-400 mb-1">Worker ID (Email)</label>
            <input 
              type="email" 
              required
              className="w-full bg-industrial-900 border border-industrial-700 text-white p-3 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              placeholder="id@blackrock.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-industrial-400 mb-1">Passcode</label>
            <input 
              type="password" 
              required
              className="w-full bg-industrial-900 border border-industrial-700 text-white p-3 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {message && (
            <div className={`p-3 text-sm ${message.includes('Check') ? 'text-green-400 bg-green-900/20' : 'text-red-400 bg-red-900/20'} border border-current`}>
              {message}
            </div>
          )}

          <Button type="submit" isLoading={loading} className="w-full py-3 text-lg">
            {isLogin ? 'Authenticate' : 'Register Request'}
          </Button>

          <div className="text-center mt-4">
             <button 
               type="button" 
               onClick={() => { setIsLogin(!isLogin); setMessage(''); }}
               className="text-sm text-industrial-500 hover:text-industrial-300 transition-colors"
             >
               {isLogin ? "Need access? Request ID" : "Already have ID? Login"}
             </button>
          </div>
        </form>
      </div>

      <div className="mt-8 text-center text-industrial-600 text-xs font-mono">
        SYSTEM V.4.0.1 // SECURE CONNECTION
      </div>
    </div>
  );
};