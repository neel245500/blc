import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { Auth } from './components/Auth';
import { AdminDashboard } from './components/AdminDashboard';
import { WorkerDashboard } from './components/WorkerDashboard';
import { SetupGuide } from './components/SetupGuide';
import { supabase, isSupabaseConfigured } from './services/supabase';
import { Profile } from './types';
import { Copy } from 'lucide-react';

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Check Config
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    // 2. Check Session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      else setLoading(false);
    });

    // 3. Listen for changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId: string) => {
    if (!supabase) return;
    
    // In a real app, you'd handle errors here. 
    // If table doesn't exist, this might fail, which is handled by the SetupGuide check implicitly if data is null/error
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching profile:', error);
      // If we have a session but no profile, it might be a new user or a setup issue
      // For this demo, we might want to let them fallback or stay loading?
      // We'll just stop loading.
    }
    
    setProfile(data as Profile);
    setLoading(false);
  };

  const handleLogout = async () => {
    if (supabase) await supabase.auth.signOut();
  };

  const copySQL = () => {
     // Re-using the schema from SetupGuide logically, but simply alerting here or logging
     // Since we don't import the constant, we just advise the user.
     alert("Please run the SQL schema provided in components/SetupGuide.tsx in your Supabase SQL Editor.");
  };

  if (!isSupabaseConfigured) {
    return <SetupGuide />;
  }

  if (loading) {
    return (
      <div className="h-screen w-screen bg-industrial-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!session) {
    return <Auth />;
  }

  // If logged in but no profile found (maybe RLS issue or first login hasn't created profile trigger yet)
  if (session && !profile) {
     return (
       <div className="h-screen bg-industrial-900 flex flex-col items-center justify-center text-white p-4">
         <div className="text-xl mb-4">Profile not found.</div>
         <p className="text-gray-400 mb-4">Please contact admin to set up your worker profile role.</p>
         
         <div className="mt-4 p-6 bg-industrial-800 border border-industrial-700 rounded-lg max-w-md text-center">
            <h3 className="text-yellow-500 font-bold mb-2">Developer Note</h3>
            <p className="text-sm text-gray-400 mb-4">
              If this is a fresh installation, you likely need to run the Database Setup SQL to create tables and triggers.
            </p>
             <button 
              onClick={() => {
                // Temporary hack to show the SetupGuide content if needed, 
                // but usually the user should just look at the file.
                // We'll just provide a helpful message.
                console.log("Check components/SetupGuide.tsx for SQL");
                alert("Check components/SetupGuide.tsx for the SQL Schema required.");
              }}
              className="flex items-center justify-center gap-2 w-full py-2 bg-industrial-700 hover:bg-industrial-600 text-white text-sm rounded transition-colors"
            >
              <Copy className="w-4 h-4" /> View Setup Instructions
            </button>
         </div>

         <button onClick={handleLogout} className="text-blue-400 hover:underline mt-8">Sign Out</button>
       </div>
     )
  }

  return (
    <Layout profile={profile} onLogout={handleLogout}>
      {profile?.role === 'admin' ? (
        <AdminDashboard />
      ) : (
        <WorkerDashboard profile={profile!} />
      )}
    </Layout>
  );
}