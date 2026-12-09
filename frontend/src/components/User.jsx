import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Edit3, Eye, EyeOff, Heart, PlayCircle, Trash2, Users } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import cover from '../assets/cover1.avif';
import api from '../api';

const formatDuration = (duration = 0) => {
  const minutes = Math.floor(duration / 60);
  const seconds = Math.floor(duration % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
};

function User() {
  const { user } = useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [videos, setVideos] = useState([]);
  const [likedVideos, setLikedVideos] = useState([]);
  const [commentedVideos, setCommentedVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  useEffect(() => {
    const fetchChannel = async () => {
      if (!user) return;
      setLoading(true);
      try {
        const [statsResponse, videosResponse, likedVideosResponse, commentedVideosResponse] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/dashboard/videos'),
          api.get('/likes/videos'),
          api.get('/comments/user/videos'),
        ]);
        setStats(statsResponse.data.data);
        setVideos(videosResponse.data.data || []);
        setLikedVideos(likedVideosResponse.data.data?.videos || []);
        setCommentedVideos(commentedVideosResponse.data.data || []);
      } catch {
        setStats(null);
        setVideos([]);
        setLikedVideos([]);
        setCommentedVideos([]);
      } finally {
        setLoading(false);
      }
    };

    fetchChannel();
  }, [user]);

  const deleteVideo = async (videoId) => {
    if (!window.confirm('Delete this video permanently?')) return;
    setDeletingId(videoId);
    try {
      await api.delete(`/videos/${videoId}`);
      setVideos((currentVideos) => currentVideos.filter((video) => video._id !== videoId));
      setStats((currentStats) => currentStats ? { ...currentStats, totalVideos: Math.max(0, currentStats.totalVideos - 1) } : currentStats);
    } catch (error) {
      console.error('Failed to delete video:', error);
    } finally {
      setDeletingId(null);
    }
  };

  const togglePublishStatus = async (videoId) => {
    setTogglingId(videoId);
    try {
      const response = await api.patch(`/videos/toggle/publish/${videoId}`);
      const updatedVideo = response.data.data;
      setVideos((currentVideos) => currentVideos.map((video) => (
        video._id === videoId
          ? { ...video, isPublished: updatedVideo.isPublished }
          : video
      )));
    } catch (error) {
      console.error('Failed to toggle video publish status:', error);
    } finally {
      setTogglingId(null);
    }
  };

  const statCards = [
    { label: 'Videos', value: stats?.totalVideos || 0, icon: <BarChart3 size={20} /> },
    { label: 'Total views', value: stats?.totalViews || 0, icon: <Eye size={20} /> },
    { label: 'Likes', value: stats?.totalLikes || 0, icon: <Heart size={20} /> },
    { label: 'Subscribers', value: stats?.totalSubscribers || 0, icon: <Users size={20} /> },
  ];

  const renderVideoCards = (videoList, emptyMessage) => videoList.length === 0 ? (
    <div className="rounded-2xl border border-dashed border-slate-700 py-10 text-center text-slate-400">{emptyMessage}</div>
  ) : (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {videoList.map((item) => {
        const video = item.video || item;
        return (
          <Link key={video._id} to={`/watch/${video._id}`} className="group overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 no-underline!">
            <div className="relative aspect-video overflow-hidden">
              <img src={video.thumbnail} alt={video.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
              <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-xs text-white">{formatDuration(video.duration)}</span>
            </div>
            <div className="p-4">
              <h3 className="line-clamp-2 font-semibold text-white">{video.title}</h3>
              {item.latestComment && <p className="mt-2 line-clamp-2 text-sm text-slate-400">“{item.latestComment}”</p>}
              {item.commentCount && <p className="mt-2 text-xs text-blue-400">{item.commentCount} comments</p>}
            </div>
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#111111] text-slate-200">
      <section className="relative overflow-hidden border-b border-slate-800">
        <img src={user?.coverImage || cover} alt="Channel cover" className="h-56 w-full object-cover sm:h-72" />
        <div className="profile-banner-overlay absolute inset-x-0 top-0 h-56 sm:h-72" />
        <div className="relative mx-auto -mt-20 flex max-w-6xl items-end gap-5 px-5 pb-6 sm:-mt-24 sm:px-8">
          <img src={user?.avatar || cover} alt={user?.username || 'User avatar'} className="h-28 w-28 rounded-full border-4 border-[#111111] object-cover shadow-xl sm:h-36 sm:w-36" />
          <div className="min-w-0 pb-2">
            <p className="mb-1 text-sm font-medium uppercase tracking-[0.2em] text-blue-600">Your channel</p>
            <h1 className="channel-hero-text truncate text-2xl font-bold text-white sm:text-4xl">{user?.fullName || user?.username}</h1>
            <p className="channel-hero-text user-hero-contact truncate">@{user?.username} {user?.email ? `· ${user.email}` : ''}</p>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <div className="mb-9 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statCards.map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between text-blue-400"><span className="text-sm text-slate-400">{stat.label}</span>{stat.icon}</div>
              <p className="text-2xl font-bold text-white sm:text-3xl">{stat.value.toLocaleString()}</p>
            </div>
          ))}
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-2xl font-bold text-white">Your videos</h2></div>
          <div className="flex gap-3"><Link to="/update-user" className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 no-underline! hover:border-blue-500 hover:text-white">Edit profile</Link><Link to="/upload" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white no-underline! hover:bg-blue-500">Upload video</Link></div>
        </div>

        {loading ? <div className="py-16 text-center text-slate-400">Loading your channel...</div> : videos.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-700 py-16 text-center"><p className="text-lg font-semibold text-white">Your channel is ready for its first video.</p><p className="mt-2 text-slate-400">Upload something worth watching.</p></div> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((video) => <article key={video._id} className="group overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
            <Link to={`/watch/${video._id}`} className="relative block aspect-video overflow-hidden no-underline!"><img src={video.thumbnail} alt={video.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" /><span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-xs text-white">{formatDuration(video.duration)}</span><span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100"><PlayCircle size={42} className="text-white" /></span></Link>
            <div className="p-4"><h3 className="line-clamp-2 font-semibold text-white">{video.title}</h3><div className="mt-2 flex items-center gap-2 text-sm"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${video.isPublished ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>{video.isPublished ? 'Published' : 'Unpublished'}</span><span className="text-slate-400">{(video.views || 0).toLocaleString()} views</span></div><div className="mt-4 flex flex-wrap items-center gap-4"><button type="button" onClick={() => togglePublishStatus(video._id)} disabled={togglingId === video._id} aria-pressed={video.isPublished} className="flex items-center gap-2 text-sm text-slate-400 hover:text-blue-400 disabled:cursor-not-allowed disabled:opacity-50" title={video.isPublished ? 'Unpublish video' : 'Publish video'}>{video.isPublished ? <EyeOff size={16} /> : <Eye size={16} />}{togglingId === video._id ? 'Updating...' : video.isPublished ? 'Unpublish' : 'Publish'}</button><Link to={`/update-video/${video._id}`} className="flex items-center gap-2 text-sm text-slate-400 no-underline! hover:text-blue-400"><Edit3 size={16} />Edit video</Link><button type="button" onClick={() => deleteVideo(video._id)} disabled={deletingId === video._id || togglingId === video._id} className="flex items-center gap-2 text-sm text-slate-500 hover:text-red-400 disabled:opacity-50"><Trash2 size={16} />{deletingId === video._id ? 'Deleting...' : 'Delete'}</button></div></div>
          </article>)}
        </div>}

        <section className="mt-12">
          <div className="mb-5"><p className="text-sm font-medium uppercase tracking-[0.2em] text-blue-600">Your activity</p><h2 className="text-2xl font-bold text-white">Liked videos</h2></div>
          {renderVideoCards(likedVideos, 'Videos you like will appear here.')}
        </section>

        <section className="mt-12">
          <div className="mb-5"><h2 className="text-2xl font-bold text-white">Commented videos</h2></div>
          {renderVideoCards(commentedVideos, 'Videos you comment on will appear here.')}
        </section>
      </main>
    </div>
  );
}

export default User;
