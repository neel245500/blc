import React, { useState, useEffect } from 'react';
import { Download, CheckSquare, AlertTriangle, Play, FileText } from 'lucide-react';
import { supabase, getFileUrl } from '../services/supabase';
import { Job, JobStatus, Profile, Report } from '../types';
import { Button } from './ui/Button';
import { StatusBadge } from './ui/StatusBadge';

interface WorkerDashboardProps {
  profile: Profile;
}

export const WorkerDashboard: React.FC<WorkerDashboardProps> = ({ profile }) => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [reportNote, setReportNote] = useState('');
  const [reports, setReports] = useState<Report[]>([]);

  useEffect(() => {
    fetchJobs();
  }, [profile.department]);

  const fetchJobs = async () => {
    if (!supabase) return;
    const { data } = await supabase
      .from('jobs')
      .select('*')
      .eq('department', profile.role) // Workers only see their dept jobs
      .order('priority', { ascending: false }); // High priority first
    
    if (data) setJobs(data as Job[]);
  };

  const handleStatusUpdate = async (jobId: string, status: JobStatus, progress: number) => {
    if (!supabase) return;
    
    // Optimistic update
    setJobs(jobs.map(j => j.id === jobId ? { ...j, status, progress } : j));
    if (selectedJob?.id === jobId) setSelectedJob({ ...selectedJob, status, progress });

    await supabase
      .from('jobs')
      .update({ status, progress })
      .eq('id', jobId);
  };

  const fetchReports = async (jobId: string) => {
    if (!supabase) return;
    const { data } = await supabase
      .from('reports')
      .select('*, profiles(full_name)')
      .eq('job_id', jobId)
      .order('created_at', { ascending: false });

    if (data) {
      setReports(data.map((r: any) => ({...r, worker_name: r.profiles?.full_name})));
    }
  };

  const handleSelectJob = (job: Job) => {
    setSelectedJob(job);
    fetchReports(job.id);
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !selectedJob || !reportNote.trim()) return;

    const { error } = await supabase.from('reports').insert({
      job_id: selectedJob.id,
      worker_id: profile.id,
      notes: reportNote
    });

    if (!error) {
      setReportNote('');
      fetchReports(selectedJob.id);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-[calc(100vh-8rem)]">
      {/* Job List */}
      <div className="lg:col-span-1 bg-industrial-800 border border-industrial-700 flex flex-col">
        <div className="p-4 border-b border-industrial-700 bg-industrial-900/50">
          <h2 className="text-lg font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
            Assigned Jobs
          </h2>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {jobs.length === 0 && (
             <div className="text-center p-8 text-industrial-500">
               No jobs assigned to {profile.department} currently.
             </div>
          )}
          {jobs.map((job) => (
            <div 
              key={job.id} 
              onClick={() => handleSelectJob(job)}
              className={`p-4 border cursor-pointer transition-all ${
                selectedJob?.id === job.id 
                  ? 'bg-industrial-700 border-blue-500 shadow-[inset_4px_0_0_0_#3b82f6]' 
                  : 'bg-industrial-900 border-industrial-700 hover:border-industrial-500'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-medium text-white">{job.title}</h4>
                {job.priority === 'high' && <span className="text-xs text-red-400 font-bold border border-red-900 bg-red-900/20 px-1">URGENT</span>}
              </div>
              <div className="flex justify-between items-center text-xs text-industrial-400">
                <StatusBadge status={job.status} />
                <span>{job.progress}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Workspace Area */}
      <div className="lg:col-span-2 bg-industrial-800 border border-industrial-700 flex flex-col relative">
        {selectedJob ? (
          <>
            <div className="p-6 border-b border-industrial-700 bg-industrial-900/30 flex justify-between items-start">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-2xl font-bold text-white">{selectedJob.title}</h2>
                  <StatusBadge status={selectedJob.status} />
                </div>
                <p className="text-industrial-400 max-w-xl">{selectedJob.description}</p>
              </div>
              
              {selectedJob.design_file_url && (
                <a 
                  href={getFileUrl(selectedJob.design_file_url)}
                  target="_blank" 
                  rel="noreferrer"
                  className="flex items-center gap-2 bg-industrial-700 hover:bg-industrial-600 px-4 py-2 text-white text-sm border border-industrial-600 transition-colors"
                >
                  <Download className="h-4 w-4" />
                  Blueprint
                </a>
              )}
            </div>

            <div className="p-6 flex-1 overflow-y-auto">
               {/* Controls */}
               <div className="mb-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="bg-industrial-900/50 p-4 border border-industrial-700">
                    <h3 className="text-sm font-bold text-industrial-400 uppercase mb-4">Status Control</h3>
                    <div className="flex flex-wrap gap-2">
                      <Button 
                        variant="secondary" 
                        disabled={selectedJob.status === JobStatus.IN_PROGRESS}
                        onClick={() => handleStatusUpdate(selectedJob.id, JobStatus.IN_PROGRESS, 10)}
                        className="text-xs"
                      >
                        <Play className="h-3 w-3 mr-1" /> Start
                      </Button>
                      <Button 
                        variant="danger" 
                        onClick={() => handleStatusUpdate(selectedJob.id, JobStatus.BLOCKED, selectedJob.progress)}
                        className="text-xs"
                      >
                        <AlertTriangle className="h-3 w-3 mr-1" /> Block
                      </Button>
                      <Button 
                        variant="primary" 
                        onClick={() => handleStatusUpdate(selectedJob.id, JobStatus.COMPLETED, 100)}
                        className="text-xs"
                      >
                        <CheckSquare className="h-3 w-3 mr-1" /> Complete
                      </Button>
                    </div>
                    
                    <div className="mt-4">
                       <label className="text-xs text-industrial-500 block mb-1">Progress (%)</label>
                       <input 
                         type="range" 
                         min="0" max="100" 
                         value={selectedJob.progress}
                         onChange={(e) => handleStatusUpdate(selectedJob.id, selectedJob.status, parseInt(e.target.value))}
                         className="w-full h-2 bg-industrial-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                       />
                       <div className="flex justify-between text-xs text-industrial-500 mt-1">
                         <span>0%</span>
                         <span>{selectedJob.progress}%</span>
                         <span>100%</span>
                       </div>
                    </div>
                 </div>

                 {/* Reporting */}
                 <div className="flex flex-col h-full">
                    <h3 className="text-sm font-bold text-industrial-400 uppercase mb-2">Work Reports</h3>
                    <div className="flex-1 bg-industrial-900 border border-industrial-700 p-2 overflow-y-auto max-h-48 mb-2 space-y-2">
                       {reports.map(report => (
                         <div key={report.id} className="text-xs p-2 bg-industrial-800 border-l-2 border-industrial-600">
                            <div className="flex justify-between text-industrial-500 mb-1">
                              <span>{report.worker_name}</span>
                              <span>{new Date(report.created_at).toLocaleTimeString()}</span>
                            </div>
                            <p className="text-gray-300">{report.notes}</p>
                         </div>
                       ))}
                       {reports.length === 0 && <p className="text-xs text-industrial-600 text-center py-4">No reports filed yet.</p>}
                    </div>
                    <form onSubmit={submitReport} className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="Log work status or issues..."
                        className="flex-1 bg-industrial-900 border border-industrial-700 text-sm text-white px-3 py-2 outline-none focus:border-blue-500"
                        value={reportNote}
                        onChange={(e) => setReportNote(e.target.value)}
                      />
                      <Button type="submit" variant="secondary" className="px-3">
                         <FileText className="h-4 w-4" />
                      </Button>
                    </form>
                 </div>
               </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-industrial-600">
            <div className="w-16 h-16 border-2 border-industrial-700 rounded-full flex items-center justify-center mb-4">
              <Download className="h-8 w-8" />
            </div>
            <p>Select a job from the queue to begin operation.</p>
          </div>
        )}
      </div>
    </div>
  );
};