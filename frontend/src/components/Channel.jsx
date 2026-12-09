import React, { useContext, useEffect, useState } from 'react';
import { Eye, PlayCircle, Users } from 'lucide-react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import cover from '../assets/cover1.avif';
import api from '../api';

const formatDuration = (duration = 0) => {
  const minutes = Math.floor(duration / 60);
  const seconds = Math.floor(duration % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
};

function Channel() {
  const { username } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [channel, setChannel] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [subscriptionPending, setSubscriptionPending] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/auth', { replace: true });
      return;
    }

    const fetchChannel = async () => {
      setLoading(true);
      setError('');
      try {
        const [profileResponse, videosResponse] = await Promise.all([
          api.get(`/users/c/${username}`),
          api.get(`/users/c/${username}/videos`),
        ]);
        setChannel(profileResponse.data.data);
        setVideos(videosResponse.data.data || []);
      } catch (requestError) {
        console.error('Failed to load channel:', requestError);
        setError(requestError.response?.data?.message || 'Unable to load this channel.');
      } finally {
        setLoading(false);
      }
    };

    fetchChannel();
  }, [navigate, user, username]);

  if (!user) return null;
  if (loading) return <div className="min-h-screen bg-[#111111] py-16 text-center text-slate-400">Loading channel...</div>;
  if (error) return <div className="min-h-screen bg-[#111111] px-5 py-16 text-center text-red-200">{error}</div>;

  const totalViews = videos.reduce((views, video) => views + (video.views || 0), 0);

  const handleSubscription = async () => {
    if (subscriptionPending || !channel?._id) return;

    setSubscriptionPending(true);
    try {
      await api.post(`/subscriptions/c/${channel._id}`);
      setChannel((currentChannel) => ({
        ...currentChannel,
        isSubscribed: !currentChannel.isSubscribed,
        subscribersCount: Math.max(0, (currentChannel.subscribersCount || 0) + (currentChannel.isSubscribed ? -1 : 1)),
      }));
    } catch (requestError) {
      console.error('Failed to toggle subscription:', requestError);
    } finally {
      setSubscriptionPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#111111] text-slate-200">
      <section className="relative overflow-hidden border-b border-slate-800">
        <img src={channel.coverImage || cover} alt={`${channel.username} channel cover`} className="h-56 w-full object-cover sm:h-72" />
        <div className="profile-banner-overlay absolute inset-x-0 top-0 h-56 sm:h-72" />
        <div className="relative mx-auto -mt-20 flex max-w-6xl items-center gap-5 px-5 pb-6 sm:-mt-24 sm:px-8">
          <div className="flex min-w-0 items-center gap-5">
            <img src={channel.avatar || cover} alt={`${channel.username} avatar`} className="h-28 w-28 shrink-0 rounded-full border-4 border-[#111111] object-cover shadow-xl sm:h-36 sm:w-36" />
            <div className="min-w-0">
              <p className="mb-1 text-sm font-medium uppercase tracking-[0.2em] text-blue-400">Channel</p>
              <h1 className="channel-hero-text truncate text-2xl font-bold text-white sm:text-4xl">{channel.fullName || channel.username}</h1>
              <p className="channel-hero-text channel-hero-contact truncate">@{channel.username} {channel.email ? `· ${channel.email}` : ''}</p>
            </div>
          </div>
          {channel._id !== user._id && <button type="button" onClick={handleSubscription} disabled={subscriptionPending} className={`flex h-10 !rounded-full items-center shrink-0 px-4 text-sm font-bold whitespace-nowrap transition-colors disabled:opacity-50 ${channel.isSubscribed ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-blue-600 text-white hover:bg-blue-500'}`} style={{ borderRadius: '9999px' }}>
            {subscriptionPending ? 'Updating...' : channel.isSubscribed ? 'Subscribed' : 'Subscribe'}
          </button>}
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <div className="mb-9 grid grid-cols-2 gap-3 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between text-blue-400"><span className="text-sm text-slate-400">Subscribers</span><Users size={20} /></div>
            <p className="text-2xl font-bold text-white sm:text-3xl">{(channel.subscribersCount || 0).toLocaleString()}</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between text-blue-400"><span className="text-sm text-slate-400">Videos</span><PlayCircle size={20} /></div>
            <p className="text-2xl font-bold text-white sm:text-3xl">{videos.length.toLocaleString()}</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between text-blue-400"><span className="text-sm text-slate-400">Total views</span><Eye size={20} /></div>
            <p className="text-2xl font-bold text-white sm:text-3xl">{totalViews.toLocaleString()}</p>
          </div>
        </div>

        <div className="mb-5">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-blue-400">Library</p>
          <h2 className="text-2xl font-bold text-white">Published videos</h2>
        </div>
        {videos.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-700 py-16 text-center text-slate-400">This channel has no published videos yet.</div> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((video) => <Link key={video._id} to={`/watch/${video._id}`} className="group overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 no-underline!">
            <div className="relative aspect-video overflow-hidden"><img src={video.thumbnail} alt={video.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" /><span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-xs text-white">{formatDuration(video.duration)}</span><span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100"><PlayCircle size={42} className="text-white" /></span></div>
            <div className="p-4"><h3 className="line-clamp-2 font-semibold text-white">{video.title}</h3><p className="mt-2 flex items-center gap-1 text-sm text-slate-400"><Eye size={15} />{(video.views || 0).toLocaleString()} views</p></div>
          </Link>)}
        </div>}
      </main>
    </div>
  );
}

export default Channel;
