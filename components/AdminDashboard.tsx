import React, { useState, useEffect } from 'react';
import { Plus, Users, Activity, FileText, Upload, RefreshCw, Bot } from 'lucide-react';
import { supabase } from '../services/supabase';
import { Job, UserRole, JobStatus, Profile, Report } from '../types';
import { Button } from './ui/Button';
import { StatusBadge } from './ui/StatusBadge';
import { analyzeJobProgress } from '../services/geminiService';

export const AdminDashboard: React.FC = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [workers, setWorkers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  
  // AI State
  const [analyzingJobId, setAnalyzingJobId] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<Record<string, any>>({});

  // Form State
  const [newJob, setNewJob] = useState({
    title: '',
    description: '',
    department: UserRole.CNC,
    priority: 'medium'
  });
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    if (!supabase) return;
    setLoading(true);
    
    // Fetch Jobs
    const { data: jobsData } = await supabase
      .from('jobs')
      .select('*')
      .order('created_at', { ascending: false });
      
    // Fetch Workers
    const { data: workersData } = await supabase
      .from('profiles')
      .select('*')
      .neq('role', 'admin');

    if (jobsData) setJobs(jobsData as Job[]);
    if (workersData) setWorkers(workersData as Profile[]);
    setLoading(false);
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    let fileUrl = null;

    if (file) {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const { data, error } = await supabase.storage
        .from('designs')
        .upload(fileName, file);
        
      if (!error && data) {
        fileUrl = data.path;
      }
    }

    const { error } = await supabase.from('jobs').insert({
      ...newJob,
      design_file_url: fileUrl,
      status: JobStatus.PENDING,
      created_by: (await supabase.auth.getUser()).data.user?.id
    });

    if (!error) {
      setShowCreateModal(false);
      setNewJob({ title: '', description: '', department: UserRole.CNC, priority: 'medium' });
      setFile(null);
      fetchData();
    }
  };

  const handleAiAnalysis = async (job: Job) => {
    if(!supabase) return;
    setAnalyzingJobId(job.id);
    
    // Fetch reports for this job to give context to AI
    const { data: reports } = await supabase
      .from('reports')
      .select('*, profiles(full_name)')
      .eq('job_id', job.id);

    const formattedReports = (reports || []).map((r: any) => ({
      ...r,
      worker_name: r.profiles?.full_name
    }));

    const insight = await analyzeJobProgress(job, formattedReports);
    
    if (insight) {
      setAiAnalysis(prev => ({ ...prev, [job.id]: insight }));
    }
    setAnalyzingJobId(null);
  };

  return (
    <div className="space-y-8">
      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-industrial-800 p-6 border border-industrial-700 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-industrial-400 text-sm font-medium uppercase">Active Jobs</p>
              <h3 className="text-3xl font-bold text-white mt-1">{jobs.filter(j => j.status === JobStatus.IN_PROGRESS).length}</h3>
            </div>
            <Activity className="text-blue-500 h-8 w-8" />
          </div>
        </div>
        <div className="bg-industrial-800 p-6 border border-industrial-700 shadow-lg">
           <div className="flex items-center justify-between">
            <div>
              <p className="text-industrial-400 text-sm font-medium uppercase">Total Workforce</p>
              <h3 className="text-3xl font-bold text-white mt-1">{workers.length}</h3>
            </div>
            <Users className="text-purple-500 h-8 w-8" />
          </div>
        </div>
        <div className="bg-industrial-800 p-6 border border-industrial-700 shadow-lg">
           <div className="flex items-center justify-between">
            <div>
              <p className="text-industrial-400 text-sm font-medium uppercase">Pending</p>
              <h3 className="text-3xl font-bold text-white mt-1">{jobs.filter(j => j.status === JobStatus.PENDING).length}</h3>
            </div>
            <FileText className="text-yellow-500 h-8 w-8" />
          </div>
        </div>
        <div className="bg-industrial-800 p-6 border border-industrial-700 shadow-lg">
           <div className="flex items-center justify-between">
            <div>
              <p className="text-industrial-400 text-sm font-medium uppercase">Completed</p>
              <h3 className="text-3xl font-bold text-white mt-1">{jobs.filter(j => j.status === JobStatus.COMPLETED).length}</h3>
            </div>
            <div className="text-green-500 font-mono text-xl">100%</div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Job Management */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white">Production Queue</h2>
            <div className="flex gap-2">
               <button onClick={fetchData} className="p-2 text-industrial-400 hover:text-white transition-colors">
                <RefreshCw className="h-5 w-5" />
              </button>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="h-4 w-4 mr-2" /> New Job
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            {jobs.map((job) => (
              <div key={job.id} className="bg-industrial-800 border border-industrial-700 p-4 transition-colors hover:border-industrial-600 group">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-lg text-white">{job.title}</h3>
                      <StatusBadge status={job.status} />
                      <span className="text-xs text-industrial-500 font-mono">{job.id.slice(0, 8)}</span>
                    </div>
                    <p className="text-sm text-industrial-400 mb-2">{job.description}</p>
                    <div className="flex items-center gap-3 text-xs text-industrial-500">
                      <span className="flex items-center"><Users className="h-3 w-3 mr-1" /> {job.department.toUpperCase()}</span>
                      <span>•</span>
                      <span>Progress: {job.progress}%</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button 
                      onClick={() => handleAiAnalysis(job)}
                      disabled={analyzingJobId === job.id}
                      className="text-xs flex items-center bg-indigo-900/50 text-indigo-300 border border-indigo-800 px-2 py-1 hover:bg-indigo-900 transition-colors"
                    >
                      <Bot className={`h-3 w-3 mr-1 ${analyzingJobId === job.id ? 'animate-spin' : ''}`} />
                      AI Insight
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-industrial-900 h-1.5 mt-3 overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-500 ${
                      job.status === JobStatus.BLOCKED ? 'bg-red-500' :
                      job.status === JobStatus.COMPLETED ? 'bg-green-500' : 
                      'bg-blue-500'
                    }`}
                    style={{ width: `${job.progress}%` }}
                  />
                </div>

                {/* AI Analysis Result */}
                {aiAnalysis[job.id] && (
                  <div className="mt-4 bg-industrial-900/80 border border-indigo-500/30 p-3 text-sm">
                    <div className="flex items-center justify-between mb-2">
                       <h4 className="text-indigo-400 font-mono text-xs uppercase font-bold flex items-center">
                         <Bot className="h-3 w-3 mr-1" /> Gemini Analysis
                       </h4>
                       <span className="text-xs font-mono text-industrial-400">Score: {aiAnalysis[job.id].efficiencyScore}/100</span>
                    </div>
                    <p className="text-gray-300 mb-2">{aiAnalysis[job.id].analysis}</p>
                    <ul className="list-disc list-inside text-gray-400 text-xs space-y-1">
                      {aiAnalysis[job.id].recommendations.map((rec: string, i: number) => (
                        <li key={i}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Worker Overview */}
        <div className="bg-industrial-800 border border-industrial-700 p-6 h-fit">
          <h3 className="text-lg font-bold text-white mb-4">Department Status</h3>
          <div className="space-y-4">
            {[UserRole.CNC, UserRole.LASER, UserRole.FABRICATION, UserRole.PVD].map(dept => {
              const activeCount = jobs.filter(j => j.department === dept && j.status === JobStatus.IN_PROGRESS).length;
              const pendingCount = jobs.filter(j => j.department === dept && j.status === JobStatus.PENDING).length;
              
              return (
                <div key={dept} className="bg-industrial-900/50 p-3 border-l-2 border-industrial-600">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-mono text-sm font-bold text-industrial-300 uppercase">{dept}</span>
                    <span className={`text-xs px-1.5 py-0.5 ${activeCount > 0 ? 'bg-green-900 text-green-400' : 'bg-industrial-800 text-industrial-500'}`}>
                      {activeCount > 0 ? 'ACTIVE' : 'IDLE'}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-industrial-500">
                    <span>{activeCount} Active</span>
                    <span>{pendingCount} Pending</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Create Job Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-industrial-800 border border-industrial-600 w-full max-w-lg shadow-2xl">
            <div className="p-4 border-b border-industrial-700 flex justify-between items-center">
              <h3 className="text-lg font-bold text-white">Initialize New Job</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-industrial-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleCreateJob} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-industrial-400 mb-1">Job Title</label>
                <input 
                  type="text" 
                  required
                  className="w-full bg-industrial-900 border border-industrial-700 text-white p-2 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  value={newJob.title}
                  onChange={(e) => setNewJob({...newJob, title: e.target.value})}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                   <label className="block text-sm font-medium text-industrial-400 mb-1">Department</label>
                    <select 
                      className="w-full bg-industrial-900 border border-industrial-700 text-white p-2 outline-none"
                      value={newJob.department}
                      onChange={(e) => setNewJob({...newJob, department: e.target.value as UserRole})}
                    >
                      <option value={UserRole.CNC}>CNC Machining</option>
                      <option value={UserRole.LASER}>Laser Cutting</option>
                      <option value={UserRole.FABRICATION}>Fabrication</option>
                      <option value={UserRole.PVD}>PVD Coating</option>
                    </select>
                </div>
                <div>
                   <label className="block text-sm font-medium text-industrial-400 mb-1">Priority</label>
                    <select 
                      className="w-full bg-industrial-900 border border-industrial-700 text-white p-2 outline-none"
                      value={newJob.priority}
                      onChange={(e) => setNewJob({...newJob, priority: e.target.value as any})}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-industrial-400 mb-1">Description</label>
                <textarea 
                  rows={3}
                  className="w-full bg-industrial-900 border border-industrial-700 text-white p-2 outline-none"
                  value={newJob.description}
                  onChange={(e) => setNewJob({...newJob, description: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-industrial-400 mb-1">Design File (DXF/PDF)</label>
                <div className="border-2 border-dashed border-industrial-700 p-4 text-center cursor-pointer hover:bg-industrial-700/50 transition-colors">
                  <input 
                    type="file" 
                    id="file-upload" 
                    className="hidden" 
                    onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                  />
                  <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                    <Upload className="h-6 w-6 text-industrial-500 mb-2" />
                    <span className="text-sm text-industrial-400">{file ? file.name : "Click to upload design file"}</span>
                  </label>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <Button type="button" variant="secondary" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                <Button type="submit">Initialize Job</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};