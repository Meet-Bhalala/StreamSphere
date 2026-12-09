import React, { useContext, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Film, ImagePlus, Upload, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { AuthContext } from '../context/AuthContext';

function VideoUpload() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '' });
  const [videoFile, setVideoFile] = useState(null);
  const [thumbnail, setThumbnail] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!user) {
      const redirectTimer = window.setTimeout(() => navigate('/auth', { replace: true }), 0);
      return () => window.clearTimeout(redirectTimer);
    }
    return undefined;
  }, [navigate, user]);

  useEffect(() => {
    if (!thumbnail) {
      setThumbnailPreview('');
      return undefined;
    }

    const previewUrl = URL.createObjectURL(thumbnail);
    setThumbnailPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [thumbnail]);

  const handleFieldChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleThumbnailChange = (event) => {
    const file = event.target.files?.[0] || null;
    setThumbnail(file);
    setError('');
  };

  const handleVideoChange = (event) => {
    const file = event.target.files?.[0] || null;
    setVideoFile(file);
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!videoFile || !thumbnail) {
      setError('Choose both a video file and a thumbnail.');
      return;
    }

    if (!videoFile.type.startsWith('video/')) {
      setError('The video file must be a supported video format.');
      return;
    }

    if (!thumbnail.type.startsWith('image/')) {
      setError('The thumbnail must be an image file.');
      return;
    }

    if (videoFile.size > 500 * 1024 * 1024) {
      setError('Videos must be 500 MB or smaller.');
      return;
    }

    const data = new FormData();
    data.append('title', form.title.trim());
    data.append('description', form.description.trim());
    data.append('videoFile', videoFile);
    data.append('thumbnail', thumbnail);

    setUploading(true);
    setProgress(0);
    try {
      await api.post('/videos', data, {
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
          }
        },
      });
      setSuccess('Your video was published successfully.');
      setForm({ title: '', description: '' });
      setVideoFile(null);
      setThumbnail(null);
      setProgress(100);
      window.setTimeout(() => navigate('/user'), 900);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  if (!user) return null;

  return (
    <section className="min-h-screen bg-[#111111] px-4 py-8 text-left text-slate-200 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">Creator studio</p>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Publish a new video</h1>
          <p className="mt-2 max-w-2xl text-slate-400">Give your audience something worth watching.</p>
        </div>

        <form onSubmit={handleSubmit} className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="flex min-w-0 flex-col gap-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-left shadow-2xl shadow-black/10 sm:p-7">
            {error && <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200"><AlertCircle size={19} className="mt-0.5 shrink-0" />{error}</div>}
            {success && <div role="status" className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200"><CheckCircle2 size={19} className="mt-0.5 shrink-0" />{success}</div>}

            <label className="block w-full min-w-0">
              <span className="mb-2 block text-sm font-medium text-slate-200">Title</span>
              <input name="title" value={form.title} onChange={handleFieldChange} required maxLength={120} placeholder="Give your video a clear title" className="box-border w-full min-w-0 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-left text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500" />
            </label>

            <label className="block w-full min-w-0">
              <span className="mb-2 block text-sm font-medium text-slate-200">Description</span>
              <textarea name="description" value={form.description} onChange={handleFieldChange} required rows={6} maxLength={5000} placeholder="Tell viewers what this video is about" className="box-border w-full min-w-0 resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-left text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500" />
            </label>

            <FileDropzone label="Video file" hint="MP4, WebM, MOV or another supported video format" file={videoFile} accept="video/*" icon={<Film size={24} />} onChange={handleVideoChange} onClear={() => setVideoFile(null)} />
            <FileDropzone label="Thumbnail" hint="A landscape image works best" file={thumbnail} accept="image/*" icon={<ImagePlus size={24} />} onChange={handleThumbnailChange} onClear={() => setThumbnail(null)} />

            {uploading && <div className="space-y-2"><div className="flex justify-between text-sm text-slate-400"><span>Uploading...</span><span>{progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-blue-500 transition-[width] duration-200" style={{ width: `${progress}%` }} /></div></div>}

            <button type="submit" disabled={uploading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"><Upload size={19} />{uploading ? 'Publishing...' : 'Publish video'}</button>
          </div>

          <aside className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <h2 className="font-semibold text-white">Thumbnail preview</h2>
            <div className="mt-4 aspect-video overflow-hidden rounded-xl border border-dashed border-slate-700 bg-slate-950">
              {thumbnailPreview ? <img src={thumbnailPreview} alt="Selected thumbnail preview" className="h-full w-full object-cover" /> : <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-sm text-slate-500"><ImagePlus size={28} /><span>Your selected thumbnail will appear here</span></div>}
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-400">A strong thumbnail and a specific title help people understand your video at a glance.</p>
          </aside>
        </form>
      </div>
    </section>
  );
}

function FileDropzone({ label, hint, file, accept, icon, onChange, onClear }) {
  return (
    <div>
      <span className="mb-2 block text-sm font-medium text-slate-200">{label}</span>
      <div className="flex min-w-0 items-center gap-4 rounded-xl border border-dashed border-slate-700 bg-slate-950/70 p-4 transition hover:border-blue-500">
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">{icon}</span>
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-white">{file?.name || `Choose ${label.toLowerCase()}`}</span><span className="mt-1 block text-xs text-slate-500">{file ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : hint}</span></span>
        <input type="file" accept={accept} onChange={onChange} className="sr-only" />
        </label>
        {file && <button type="button" aria-label={`Remove ${label.toLowerCase()}`} onClick={onClear} className="rounded-full p-1 text-slate-400 hover:bg-slate-800 hover:text-white"><X size={18} /></button>}
      </div>
    </div>
  );
}

export default VideoUpload;
