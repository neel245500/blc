import React from 'react';
import { LogOut, LayoutDashboard, Settings, User } from 'lucide-react';
import { Profile } from '../types';
import { supabase } from '../services/supabase';

interface LayoutProps {
  children: React.ReactNode;
  profile: Profile | null;
  onLogout: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, profile, onLogout }) => {
  return (
    <div className="flex h-screen bg-industrial-900 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-industrial-800 border-r border-industrial-700 flex flex-col hidden md:flex z-20">
        <div className="h-16 flex items-center px-6 border-b border-industrial-700">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded mr-3"></div>
          <span className="text-lg font-bold tracking-wider text-white">BLACK <span className="text-industrial-400">ROCK</span></span>
        </div>

        <div className="p-4">
          <div className="bg-industrial-900/50 p-3 border border-industrial-700 mb-6">
            <p className="text-xs text-industrial-500 uppercase font-bold mb-1">Current User</p>
            <p className="text-sm font-medium text-white truncate">{profile?.full_name}</p>
            <p className="text-xs text-industrial-400 mt-1 capitalize">{profile?.role?.replace('_', ' ')} Dept.</p>
          </div>

          <nav className="space-y-1">
            <a href="#" className="flex items-center px-3 py-2 text-white bg-industrial-700 border-l-2 border-blue-500 group">
              <LayoutDashboard className="mr-3 h-5 w-5 text-blue-400" />
              Dashboard
            </a>
            <a href="#" className="flex items-center px-3 py-2 text-industrial-400 hover:text-white hover:bg-industrial-700 group">
              <Settings className="mr-3 h-5 w-5 group-hover:text-white transition-colors" />
              Settings
            </a>
          </nav>
        </div>

        <div className="mt-auto p-4 border-t border-industrial-700">
          <button 
            onClick={onLogout}
            className="flex items-center w-full px-3 py-2 text-sm text-red-400 hover:bg-red-900/20 hover:text-red-300 transition-colors"
          >
            <LogOut className="mr-3 h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <header className="md:hidden flex items-center justify-between h-16 px-4 bg-industrial-800 border-b border-industrial-700">
          <span className="font-bold text-white">BLACK ROCK EVOLUTION</span>
          <button onClick={onLogout} className="p-2 text-industrial-400">
            <LogOut className="h-5 w-5" />
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 relative">
           {/* Grid Pattern Background */}
           <div className="absolute inset-0 pointer-events-none opacity-[0.03]" 
             style={{ 
               backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', 
               backgroundSize: '40px 40px' 
             }}>
           </div>
           
           <div className="relative z-10 max-w-7xl mx-auto">
             {children}
           </div>
        </main>
      </div>
    </div>
  );
};