import React, { useContext, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ImagePlus, Save } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api';
import { AuthContext } from '../context/AuthContext';

function UpdateVideo() {
  const { videoId } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '' });
  const [currentThumbnail, setCurrentThumbnail] = useState('');
  const [thumbnail, setThumbnail] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/auth', { replace: true });
      return;
    }

    const loadVideo = async () => {
      try {
        const response = await api.get(`/videos/${videoId}`);
        const video = response.data.data;

        if (video.owner?._id !== user._id) {
          setError('You can only edit videos on your channel.');
          return;
        }

        setForm({ title: video.title || '', description: video.description || '' });
        setCurrentThumbnail(video.thumbnail || '');
      } catch (requestError) {
        setError(requestError.response?.data?.message || 'Could not load this video.');
      } finally {
        setLoading(false);
      }
    };

    loadVideo();
  }, [navigate, user, videoId]);

  useEffect(() => {
    if (!thumbnail) {
      setThumbnailPreview('');
      return undefined;
    }

    const previewUrl = URL.createObjectURL(thumbnail);
    setThumbnailPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [thumbnail]);

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError('');
    setSuccess('');
  };

  const handleThumbnailChange = (event) => {
    const file = event.target.files?.[0] || null;
    setThumbnail(file);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const title = form.title.trim();
    const description = form.description.trim();

    if (!title || !description) {
      setError('Title and description are required.');
      return;
    }

    if (thumbnail && !thumbnail.type.startsWith('image/')) {
      setError('The thumbnail must be an image file.');
      return;
    }

    const data = new FormData();
    data.append('title', title);
    data.append('description', description);
    if (thumbnail) data.append('thumbnail', thumbnail);

    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.patch(`/videos/${videoId}`, data);
      setSuccess('Your video was updated successfully.');
      window.setTimeout(() => navigate('/user'), 900);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update this video.');
    } finally {
      setSaving(false);
    }
  };

  if (!user || loading) {
    return <div className="min-h-screen bg-[#111111] py-20 text-center text-slate-400">Loading video...</div>;
  }

  return (
    <section className="min-h-screen bg-[#111111] px-4 py-8 text-left text-slate-200 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">Creator studio</p>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Update video</h1>
          <p className="mt-2 text-slate-400">Keep your title, description, and thumbnail up to date.</p>
        </div>

        {error && <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200"><AlertCircle size={19} className="mt-0.5 shrink-0" />{error}</div>}
        {success && <div role="status" className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200"><CheckCircle2 size={19} className="mt-0.5 shrink-0" />{success}</div>}

        <form onSubmit={handleSubmit} className="grid gap-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-2xl shadow-black/10 sm:p-7 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="flex min-w-0 flex-col gap-6">
            <label>
              <span className="mb-2 block text-sm font-medium text-slate-200">Title</span>
              <input name="title" value={form.title} onChange={handleChange} required maxLength={120} className="box-border w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-blue-500" />
            </label>
            <label>
              <span className="mb-2 block text-sm font-medium text-slate-200">Description</span>
              <textarea name="description" value={form.description} onChange={handleChange} required rows={8} maxLength={5000} className="box-border w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-blue-500" />
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-700 bg-slate-950/70 p-4 hover:border-blue-500">
              <ImagePlus className="text-blue-400" size={24} />
              <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-white">{thumbnail?.name || 'Choose a new thumbnail'}</span><span className="text-xs text-slate-500">Optional · landscape image works best</span></span>
              <input type="file" accept="image/*" onChange={handleThumbnailChange} className="sr-only" />
            </label>
            <button type="submit" disabled={saving} className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"><Save size={19} />{saving ? 'Saving...' : 'Save changes'}</button>
          </div>

          <aside>
            <h2 className="font-semibold text-white">Thumbnail preview</h2>
            <div className="mt-4 aspect-video overflow-hidden rounded-xl border border-dashed border-slate-700 bg-slate-950">
              {(thumbnailPreview || currentThumbnail) && <img src={thumbnailPreview || currentThumbnail} alt="Video thumbnail preview" className="h-full w-full object-cover" />}
            </div>
          </aside>
        </form>
      </div>
    </section>
  );
}

export default UpdateVideo;
