import React from 'react';
import { AlertTriangle, Copy, Terminal } from 'lucide-react';

export const SetupGuide: React.FC = () => {
  const [copied, setCopied] = React.useState(false);

  const sqlSchema = `-- Run this in your Supabase SQL Editor

-- 1. Enum Types
create type user_role as enum ('admin', 'cnc', 'laser', 'fabrication', 'pvd');
create type job_status as enum ('pending', 'in_progress', 'completed', 'blocked');

-- 2. Profiles Table
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  full_name text,
  role user_role default 'cnc',
  department text,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 3. Jobs Table
create table public.jobs (
  id uuid default uuid_generate_v4() primary key,
  title text not null,
  description text,
  design_file_url text,
  department user_role not null,
  status job_status default 'pending',
  progress integer default 0,
  created_by uuid references public.profiles(id),
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 4. Reports Table
create table public.reports (
  id uuid default uuid_generate_v4() primary key,
  job_id uuid references public.jobs(id) on delete cascade,
  worker_id uuid references public.profiles(id),
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 5. Storage Bucket
insert into storage.buckets (id, name, public) 
values ('designs', 'designs', true)
on conflict (id) do nothing;

-- 6. RLS (Simple configuration for demo)
alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.reports enable row level security;

create policy "Public profiles" on profiles for select using (true);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);

create policy "Admins see all jobs" on jobs for all 
using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

create policy "Workers see assigned jobs" on jobs for select
using (department::text = (select role::text from profiles where id = auth.uid()));

create policy "Workers update assigned jobs" on jobs for update
using (department::text = (select role::text from profiles where id = auth.uid()));

create policy "Everyone can view reports" on reports for select using (true);
create policy "Workers create reports" on reports for insert with check (auth.uid() = worker_id);

-- 7. Trigger for new user creation
create or replace function public.handle_new_user() 
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role, department)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', (new.raw_user_meta_data->>'role')::user_role, new.raw_user_meta_data->>'department');
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Optional: Set first user as admin manually
-- update public.profiles set role = 'admin' where email = 'your-email@example.com';
`;

  const copySQL = () => {
    navigator.clipboard.writeText(sqlSchema);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-industrial-900 text-gray-300 p-8 flex flex-col items-center justify-center">
      <div className="max-w-4xl w-full bg-industrial-800 border border-industrial-700 p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-purple-600"></div>
        
        <div className="flex items-center gap-4 mb-6">
          <div className="p-3 bg-yellow-900/20 rounded-full border border-yellow-700/50">
            <AlertTriangle className="w-8 h-8 text-yellow-500" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">System Setup Required</h1>
        </div>

        <p className="mb-6 text-lg text-industrial-400">
          The application requires a Supabase backend to function properly. Please configure your environment variables and database schema.
        </p>

        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <Terminal className="w-5 h-5 text-blue-400" /> 
              1. Environment Variables
            </h3>
            <div className="bg-black/50 p-4 border border-industrial-700 font-mono text-sm text-green-400 mb-4">
              <p>NEXT_PUBLIC_SUPABASE_URL=your_url</p>
              <p>NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key</p>
              <p className="text-gray-500 mt-2"># Optional for AI Insights</p>
              <p>API_KEY=your_gemini_key</p>
            </div>
            <p className="text-sm text-gray-400">
              Create a Supabase project, get these keys from Project Settings > API, and add them to your environment configuration or <code className="text-blue-300">.env.local</code>.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <Terminal className="w-5 h-5 text-purple-400" />
              2. Database Schema
            </h3>
            <div className="relative">
              <div className="absolute top-2 right-2">
                 <button 
                  onClick={copySQL}
                  className="flex items-center gap-2 bg-industrial-700 hover:bg-industrial-600 px-3 py-1 text-xs text-white transition-colors border border-industrial-600"
                >
                  {copied ? 'Copied!' : <><Copy className="w-3 h-3" /> Copy SQL</>}
                </button>
              </div>
              <pre className="bg-black/50 p-4 border border-industrial-700 font-mono text-xs text-blue-300 h-64 overflow-y-auto">
                {sqlSchema}
              </pre>
            </div>
            <p className="text-sm text-gray-400 mt-2">
              Copy this SQL and run it in the SQL Editor of your Supabase dashboard to create the required tables and policies.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};