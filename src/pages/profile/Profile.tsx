import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../context/AuthContext';
import {
  User,
  GraduationCap,
  Building,
  BookOpen,
  Hash,
  Sparkles,
  Award,
  Save,
  CheckCircle,
  FileText,
  Clock,
  Mail,
} from 'lucide-react';

export const Profile: React.FC = () => {
  const { profile, updateProfile, isMock } = useAuth();
  const [stats, setStats] = useState({ uploads: 0, quizzes: 0, questions: 0, bestScore: 0, notes: 0 });
  
  // Form states
  const [name, setName] = useState(profile?.full_name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [college, setCollege] = useState(profile?.college || '');
  const [branch, setBranch] = useState(profile?.branch || '');
  const [semester, setSemester] = useState(profile?.semester || 1);
  
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;

    const loadStats = async () => {
      const read = (key: string) => JSON.parse(localStorage.getItem(key) || '[]');
      // Demo mode keeps the library in the browser
      const sampleIds = ['n-1', 'n-2', 'n-3'];
      const notes = read('studyys_library').filter(
        (n: any) => n.user_name === profile.full_name && !sampleIds.includes(n.id)
      ).length;

      if (isMock) {
        const attempts = read(`studyys_${profile.id}_quiz_attempts`);
        setStats({
          uploads: read(`studyys_${profile.id}_files`).length,
          quizzes: attempts.length,
          questions: Number(localStorage.getItem(`studyys_${profile.id}_questions`) || 0),
          bestScore: Math.max(0, ...attempts.map((a: any) => a.score)),
          notes,
        });
        return;
      }

      const [docs, attempts, questions, shared] = await Promise.all([
        supabase.from('documents').select('id', { count: 'exact', head: true }).eq('user_id', profile.id),
        supabase.from('quiz_attempts').select('score').eq('user_id', profile.id),
        supabase.from('questions').select('id', { count: 'exact', head: true }).eq('user_id', profile.id),
        supabase.from('library_notes').select('id', { count: 'exact', head: true }).eq('user_id', profile.id),
      ]);
      setStats({
        uploads: docs.count || 0,
        quizzes: attempts.data?.length || 0,
        questions: questions.count || 0,
        bestScore: Math.max(0, ...(attempts.data || []).map((a: any) => a.score)),
        notes: shared.count || 0,
      });
    };

    loadStats().catch((err) => console.error('Error loading profile stats:', err));
  }, [profile, isMock]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    try {
      await updateProfile({
        full_name: name,
        bio,
        college,
        branch,
        semester: Number(semester),
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      alert('Failed to update profile details.');
    } finally {
      setSaving(false);
    }
  };

  const badges = [
    { name: 'Alpha Reader', desc: 'Uploaded 5+ PDFs', earned: stats.uploads >= 5, icon: FileText, color: 'text-blue-500 bg-blue-50 border-blue-100 dark:bg-blue-950/20 dark:border-blue-900/50' },
    { name: 'Gemini Scholar', desc: 'Asked AI 20+ questions', earned: stats.questions >= 20, icon: Sparkles, color: 'text-purple-500 bg-purple-50 border-purple-100 dark:bg-purple-950/20 dark:border-purple-900/50' },
    { name: 'Test Master', desc: 'Scored 90%+ on any quiz', earned: stats.bestScore >= 90, icon: Award, color: 'text-amber-500 bg-amber-50 border-amber-100 dark:bg-amber-950/20 dark:border-amber-900/50' },
    { name: 'Tutor Assistant', desc: 'Shared notes in library', earned: stats.notes > 0, icon: GraduationCap, color: 'text-slate-400 bg-slate-50 border-slate-200 dark:bg-slate-900 dark:border-slate-800' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100 tracking-tight flex items-center gap-2">
          <User className="w-7 h-7 text-brand-500" />
          <span>My Profile & Settings</span>
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm">
          Customize your academic settings, view milestone achievements, and review study metrics.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column Profile Summary & Badges */}
        <div className="lg:col-span-1 space-y-6">
          {/* Card Summary */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center shadow-sm space-y-4 dark:bg-slate-900 dark:border-slate-800">
            <div className="relative inline-block">
              <img
                src={profile?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'}
                alt="avatar"
                className="w-24 h-24 rounded-full mx-auto object-cover border-2 border-brand-500"
              />
              <span className="absolute bottom-1 right-1 bg-emerald-500 border-2 border-white dark:border-slate-900 w-4 h-4 rounded-full"></span>
            </div>
            
            <div>
              <h3 className="text-lg font-black text-slate-800 dark:text-slate-100">{profile?.full_name}</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 capitalize font-semibold">{profile?.role} Account</p>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-450 leading-relaxed italic">
              "{profile?.bio || 'No status bio set. Edit profile details on the right.'}"
            </p>

            <div className="grid grid-cols-3 gap-2 border-t border-slate-100 dark:border-slate-800 pt-4 text-center">
              <div>
                <p className="text-sm font-black text-slate-800 dark:text-slate-100">{stats.uploads}</p>
                <p className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase mt-0.5">Uploads</p>
              </div>
              <div>
                <p className="text-sm font-black text-slate-800 dark:text-slate-100">{stats.quizzes}</p>
                <p className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase mt-0.5">Quizzes</p>
              </div>
              <div>
                <p className="text-sm font-black text-slate-800 dark:text-slate-100">{badges.filter((b) => b.earned).length}</p>
                <p className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase mt-0.5">Badges</p>
              </div>
            </div>
          </div>

          {/* Gamified Achievements Badges */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 dark:bg-slate-900 dark:border-slate-800">
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm flex items-center gap-1.5">
              <Award className="w-4.5 h-4.5 text-brand-500" /> Milestone Achievements
            </h3>
            
            <div className="space-y-3">
              {badges.map((badge) => {
                const Icon = badge.icon;
                return (
                  <div
                    key={badge.name}
                    className={`p-3 rounded-xl border flex items-center gap-3 transition ${
                      badge.earned ? 'bg-white border-slate-100 dark:bg-slate-850 dark:border-slate-800' : 'bg-slate-50/50 border-slate-200 opacity-60 dark:bg-slate-900/50 dark:border-slate-805'
                    }`}
                  >
                    <div className={`p-2 rounded-lg border ${badge.color} ${badge.earned ? '' : 'grayscale'}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">{badge.name}</h4>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">{badge.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column Profile Editor */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm dark:bg-slate-900 dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-6">
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Account Settings</h3>
              {success && (
                <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" /> Details saved successfully!
                </span>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 dark:focus:ring-brand-500/30"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                    <input
                      type="email"
                      value={profile?.email || ''}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed focus:outline-none dark:bg-slate-850 dark:border-slate-750 dark:text-slate-400"
                      disabled
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Academic Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell us about your courses, research interests, or academic focus..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 h-24 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200 dark:focus:ring-brand-500/30"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">College/University</label>
                  <div className="relative">
                    <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                    <input
                      type="text"
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Branch/Major</label>
                  <div className="relative">
                    <BookOpen className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                    <input
                      type="text"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Current Semester</label>
                  <div className="relative">
                    <Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                    <select
                      value={semester}
                      onChange={(e) => setSemester(Number(e.target.value))}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                        <option key={sem} value={sem}>
                          Semester {sem}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-6 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 px-6 rounded-xl flex items-center gap-1.5 shadow active:scale-95 transition disabled:opacity-50 dark:bg-slate-800 dark:hover:bg-slate-750"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
