import React, { useContext, useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../api';

function Subscriptions() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/auth', { replace: true });
      return;
    }

    const fetchSubscriptions = async () => {
      try {
        const response = await api.get(`/subscriptions/u/${user._id}`);
        setChannels(response.data.data || []);
      } catch (requestError) {
        console.error('Failed to load subscribed channels:', requestError);
        setError('Unable to load your subscribed channels. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchSubscriptions();
  }, [navigate, user]);

  if (!user) return null;

  return (
    <section className="min-h-screen bg-[#111111] px-5 py-8 text-slate-200 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">Your subscriptions</p>
          <h1 className="text-3xl font-bold text-white sm:text-4xl">Subscribed channels</h1>
          <p className="mt-2 text-slate-400">Channels you have chosen to follow.</p>
        </div>

        {loading && <div className="py-16 text-center text-slate-400">Loading your subscriptions...</div>}
        {!loading && error && <div role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-red-200">{error}</div>}
        {!loading && !error && channels.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-700 py-16 text-center">
            <Users className="mx-auto mb-3 text-slate-500" size={36} />
            <p className="text-lg font-semibold text-white">No subscribed channels yet.</p>
            <p className="mt-2 text-slate-400">Subscribe to a channel while watching a video and it will appear here.</p>
          </div>
        )}
        {!loading && !error && channels.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {channels.map((subscription) => {
              const channel = subscription.channel;
              if (!channel) return null;

              return (
                <Link to={`/channel/${channel.username}`} key={subscription._id || channel._id} className="flex items-center gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 no-underline! transition hover:border-blue-500">
                  <img src={channel.avatar} alt={`${channel.username} avatar`} className="h-16 w-16 shrink-0 rounded-full border border-slate-700 object-cover" />
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-semibold text-white">@{channel.username}</h2>
                    <p className="mt-1 text-sm text-slate-400">View channel</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default Subscriptions;
