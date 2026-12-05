import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../services/supabase';
import { fetchNotes, openNoteFile, reviewNote } from '../../services/library';
import {
  ShieldAlert,
  CheckCircle,
  XCircle,
  UserCheck,
  FileText,
  Trash2,
  AlertTriangle,
  Search,
  BookOpen,
} from 'lucide-react';

interface LibraryNote {
  id: string;
  title: string;
  description: string;
  subject: string;
  status: 'pending' | 'approved' | 'rejected';
  user_name: string;
  file_path?: string;
}

interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'moderator' | 'admin';
  college: string;
}

const INITIAL_QUEUE: LibraryNote[] = [
  {
    id: 'n-new-1',
    title: 'Finite Automata & Regular Expressions Guide',
    description: 'Detailed drawings of DFA/NFA conversions with clean step-by-step state transition proofs.',
    subject: 'Compiler Design',
    status: 'pending',
    user_name: 'Rahul Varma',
  },
  {
    id: 'n-new-2',
    title: 'Computer Architecture Cache Mapping Notes',
    description: 'Summary formulas for Direct-Mapped, Set-Associative, and Fully-Associative caches.',
    subject: 'Computer Architecture',
    status: 'pending',
    user_name: 'Neha Mehta',
  },
];

const INITIAL_USERS: UserAccount[] = [
  { id: 'u-1', name: 'Varun Sharma', email: 'student@studyys.edu', role: 'student', college: 'IIT Delhi' },
  { id: 'u-2', name: 'Dr. Anita Roy', email: 'moderator@studyys.edu', role: 'moderator', college: 'BITS Pilani' },
  { id: 'u-3', name: 'Admin User', email: 'admin@studyys.edu', role: 'admin', college: 'Studyys Academic' },
];

export const ModeratorPanel: React.FC = () => {
  const { profile, isMock } = useAuth();
  const [queue, setQueue] = useState<LibraryNote[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [activeTab, setActiveTab] = useState<'queue' | 'users' | 'reports'>('queue');
  const [userSearch, setUserSearch] = useState('');

  useEffect(() => {
    if (!isMock) {
      supabase
        .from('profiles')
        .select('id, full_name, email, role, college')
        .order('created_at', { ascending: true })
        .then(({ data, error }) => {
          if (error) {
            alert(`Could not load users: ${error.message}`);
            return;
          }
          setUsers((data || []).map((u: any) => ({
            id: u.id,
            name: u.full_name,
            email: u.email,
            role: u.role,
            college: u.college || '-',
          })));
        });

      fetchNotes()
        .then((notes) => setQueue(notes.filter((n) => n.status === 'pending')))
        .catch((err) => alert(`Could not load the review queue: ${err.message}`));
      return;
    }

    // Demo mode: sample accounts
    setUsers(INITIAL_USERS);

    // Sync lists
    const storedLib = localStorage.getItem('studyys_library');
    if (storedLib) {
      const lib = JSON.parse(storedLib);
      // Filter pending ones + combine with custom initial queue
      const pendingLib = lib.filter((n: any) => n.status === 'pending');
      setQueue([...INITIAL_QUEUE, ...pendingLib]);
    } else {
      setQueue(INITIAL_QUEUE);
    }
  }, [isMock]);

  const reviewInDatabase = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await reviewNote(id, status);
      setQueue((current) => current.filter((n) => n.id !== id));
    } catch (err: any) {
      alert(`Review failed: ${err.message}`);
    }
  };

  const handleApprove = (id: string) => {
    if (!isMock) {
      reviewInDatabase(id, 'approved');
      return;
    }
    // Update local state
    setQueue(queue.filter((n) => n.id !== id));
    
    // Update in shared library storage if matches
    const storedLib = localStorage.getItem('studyys_library');
    if (storedLib) {
      const lib = JSON.parse(storedLib);
      const updated = lib.map((n: any) => n.id === id ? { ...n, status: 'approved' } : n);
      localStorage.setItem('studyys_library', JSON.stringify(updated));
    }
    alert('Document approved and published to the Shared Library.');
  };

  const handleReject = (id: string) => {
    if (!isMock) {
      reviewInDatabase(id, 'rejected');
      return;
    }
    setQueue(queue.filter((n) => n.id !== id));
    const storedLib = localStorage.getItem('studyys_library');
    if (storedLib) {
      const lib = JSON.parse(storedLib);
      const updated = lib.map((n: any) => n.id === id ? { ...n, status: 'rejected' } : n);
      localStorage.setItem('studyys_library', JSON.stringify(updated));
    }
    alert('Document rejected.');
  };

  const handleRoleChange = async (id: string, newRole: 'student' | 'moderator' | 'admin') => {
    if (!isMock) {
      const { error } = await supabase.rpc('set_user_role', { target: id, new_role: newRole });
      if (error) {
        alert(`Role change failed: ${error.message}`);
        return;
      }
    }
    const updated = users.map((u) => u.id === id ? { ...u, role: newRole } : u);
    setUsers(updated);
    alert(`User role updated to ${newRole}.`);
  };

  if (profile?.role !== 'moderator' && profile?.role !== 'admin') {
    return (
      <div className="py-16 text-center max-w-md mx-auto">
        <XCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Access Denied</h3>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
          Only registered Academic Moderators or System Administrators can access this console.
        </p>
      </div>
    );
  }

  const filteredUsers = users.filter((u) =>
    u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight flex items-center gap-2">
          <ShieldAlert className="w-7 h-7 text-amber-500" />
          <span>Moderator Panel</span>
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm">
          Review notes approvals queue, moderate flags, and manage academic accounts.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-850 gap-6 text-xs font-bold uppercase tracking-wider">
        <button
          onClick={() => setActiveTab('queue')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'queue' ? 'border-brand-500 text-brand-600 dark:text-brand-400' : 'border-transparent text-slate-400 dark:text-slate-550 hover:text-slate-600 dark:hover:text-slate-350'
          }`}
        >
          Review Queue ({queue.length})
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'users' ? 'border-brand-500 text-brand-600 dark:text-brand-400' : 'border-transparent text-slate-400 dark:text-slate-550 hover:text-slate-600 dark:hover:text-slate-350'
          }`}
        >
          Manage Users
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`pb-3 border-b-2 transition ${
            activeTab === 'reports' ? 'border-brand-500 text-brand-600 dark:text-brand-400' : 'border-transparent text-slate-400 dark:text-slate-550 hover:text-slate-600 dark:hover:text-slate-350'
          }`}
        >
          Reported Content (0)
        </button>
      </div>

      {/* Content */}
      {activeTab === 'queue' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm dark:bg-slate-900 dark:border-slate-800">
          {queue.length === 0 ? (
            <div className="py-16 text-center">
              <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-500 dark:text-slate-400">Queue is completely clear!</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">No new materials awaiting validation.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {queue.map((item) => (
                <div key={item.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-850/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] bg-blue-50 text-brand-600 font-bold px-2 py-0.5 rounded border border-blue-100 uppercase tracking-wider dark:bg-blue-950/20 dark:border-blue-900/50 dark:text-brand-400">
                        {item.subject}
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-550">Submitted by: <span className="font-semibold text-slate-600 dark:text-slate-300">{item.user_name}</span></span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-808 dark:text-slate-100 leading-normal">{item.title}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{item.description}</p>
                  </div>

                  <div className="flex gap-2 self-end md:self-auto">
                    {item.file_path && (
                      <button
                        onClick={() => openNoteFile(item.file_path!).catch((err) => alert(err.message))}
                        className="text-brand-600 text-[10px] font-bold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800"
                      >
                        Download PDF
                      </button>
                    )}
                    <button
                      onClick={() => handleReject(item.id)}
                      className="bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 text-red-600 text-[10px] font-bold px-3 py-1.5 rounded-lg transition dark:bg-slate-900 dark:hover:bg-red-950/20 dark:border-slate-800 dark:hover:border-red-900/50"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleApprove(item.id)}
                      className="bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg transition dark:bg-slate-800 dark:hover:bg-slate-750 dark:text-slate-100"
                    >
                      Approve & Publish
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4 dark:bg-slate-900 dark:border-slate-800">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Account Directory</h3>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                placeholder="Search user accounts..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 border border-slate-200 rounded-xl text-xs focus:outline-none dark:bg-slate-800 dark:border-slate-700 dark:text-slate-250 dark:focus:ring-brand-500/20"
              />
            </div>
          </div>

          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500 font-bold pb-2">
                  <th className="pb-3">Name</th>
                  <th className="pb-3">Email</th>
                  <th className="pb-3">College</th>
                  <th className="pb-3">Active Role</th>
                  <th className="pb-3 text-right">Assign Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/55 transition">
                    <td className="py-3 font-semibold text-slate-800 dark:text-slate-100">{user.name}</td>
                    <td className="py-3 text-slate-500 dark:text-slate-400">{user.email}</td>
                    <td className="py-3 text-slate-500 dark:text-slate-400">{user.college}</td>
                    <td className="py-3">
                      <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-full capitalize ${
                        user.role === 'admin' ? 'bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400' : user.role === 'moderator' ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400' : 'bg-blue-50 text-brand-700 dark:bg-blue-950/30 dark:text-brand-400'
                      }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <select
                        value={user.role}
                        disabled={!isMock && (profile?.role !== 'admin' || user.id === profile?.id)}
                        title="Only admins can change other users' roles"
                        onChange={(e) => handleRoleChange(user.id, e.target.value as any)}
                        className="disabled:opacity-50 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none dark:text-slate-200"
                      >
                        <option value="student">Student</option>
                        <option value="moderator">Moderator</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm text-center py-16 dark:bg-slate-900 dark:border-slate-800">
          <AlertTriangle className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">No flags reported</p>
          <p className="text-xs text-slate-400 dark:text-slate-550 mt-1">Excellent job keeping materials clean.</p>
        </div>
      )}
    </div>
  );
};
