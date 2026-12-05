import { supabase } from './supabase';

export interface SharedNote {
  id: string;
  title: string;
  description: string;
  semester: number;
  branch: string;
  subject: string;
  tags: string[];
  upvotes: number;
  downloads: number;
  status: 'pending' | 'approved' | 'rejected';
  user_name: string;
  created_at: string;
  file_path?: string;
}

export type NewNote = Pick<SharedNote, 'title' | 'description' | 'semester' | 'branch' | 'subject' | 'tags' | 'status'>;

const BUCKET = 'study-materials';

// Row Level Security decides which rows come back for the signed-in user
export const fetchNotes = async (): Promise<SharedNote[]> => {
  const { data, error } = await supabase
    .from('library_notes')
    .select('*, profiles(full_name)')
    .neq('status', 'rejected')
    .order('created_at', { ascending: false });
  if (error) throw error;

  return (data || []).map((n: any) => ({
    id: n.id,
    title: n.title,
    description: n.description,
    semester: n.semester,
    branch: n.branch,
    subject: n.subject || '',
    tags: n.tags || [],
    upvotes: n.upvotes_count,
    downloads: n.downloads_count,
    status: n.status,
    user_name: n.profiles?.full_name || 'Unknown',
    created_at: String(n.created_at).split('T')[0],
    file_path: n.file_path,
  }));
};

export const publishNote = async (userId: string, note: NewNote, file: File) => {
  const safeName = file.name.replace(/[^\w.-]+/g, '_');
  const filePath = `library/${userId}/${Date.now()}_${safeName}`;

  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(filePath, file);
  if (uploadError) throw uploadError;

  const { error } = await supabase.from('library_notes').insert({ ...note, user_id: userId, file_path: filePath });
  if (error) {
    await supabase.storage.from(BUCKET).remove([filePath]);
    throw error;
  }
};

export const openNoteFile = async (filePath: string) => {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(filePath, 60, { download: true });
  if (error) throw error;
  const link = document.createElement('a');
  link.href = data.signedUrl;
  document.body.appendChild(link);
  link.click();
  link.remove();
};

export const reviewNote = async (id: string, status: 'approved' | 'rejected') => {
  // select() so that an update blocked by access rules is reported instead of silently ignored
  const { data, error } = await supabase.from('library_notes').update({ status }).eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('You are not allowed to review this note.');
};

export const upvoteNote = async (id: string) => {
  const { error } = await supabase.rpc('upvote_note', { target: id });
  if (error) throw error;
};

export const countDownload = async (id: string) => {
  const { error } = await supabase.rpc('count_download', { target: id });
  if (error) throw error;
};
