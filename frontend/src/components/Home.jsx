import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import api, { saveVideoToWatchLater } from '../api';
import { AuthContext } from '../context/AuthContext';

const Home = () => {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingVideoId, setSavingVideoId] = useState(null);
  const [searchParams] = useSearchParams();
  const query = searchParams.get('query') || '';
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const saveForLater = async (event, videoId) => {
    event.preventDefault();
    event.stopPropagation();

    if (!user) {
      navigate('/auth');
      return;
    }

    setSavingVideoId(videoId);
    try {
      await saveVideoToWatchLater(user._id, videoId);
    } catch (error) {
      console.error('Failed to save video:', error);
    } finally {
      setSavingVideoId(null);
    }
  };

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const response = await api.get('/videos', { params: query ? { query } : undefined });
        // Handle pagination response (docs array) or direct array
        const videoData = response.data.data.docs ? response.data.data.docs : response.data.data;
        setVideos(videoData);
      } catch (error) {
        console.error('Failed to fetch videos:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchVideos();
  }, [query]);

  return (
    <div className="p-6 bg-[#111111] min-h-screen">
      {/* Practical 3.III: Responsive text size using "vw" */}
      <h2 style={{ fontSize: 'max(1.5rem, 2vw)' }} className="font-bold text-white mb-6 tracking-tight">
        {query ? `Search results for "${query}"` : 'Recommended'}
      </h2>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
          {videos.length === 0 ? (
            <p className="text-slate-400">{query ? 'No videos matched your search.' : 'No videos found. Be the first to upload one!'}</p>
          ) : (
            videos.map((video) => (
              <div key={video._id} className="group cursor-pointer flex flex-col">
                <Link
                  to={`/watch/${video._id}`}
                  className="block no-underline!"
                >
                <div
                  draggable
                  onDragStart={(event) => {
                    event.stopPropagation();
                    event.dataTransfer.effectAllowed = 'copy';
                    event.dataTransfer.setData('text/plain', video._id);
                    event.dataTransfer.setData('watchLaterVideoId', video._id);
                  }}
                  className="relative w-full aspect-video rounded-xl overflow-hidden mb-3 cursor-grab active:cursor-grabbing"
                  title="Drag this video to Watch Later"
                >
                  <img
                    src={video.thumbnail}
                    alt={video.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded">
                    {Math.floor((video.duration || 0) / 60)}:{(Math.floor((video.duration || 0) % 60)).toString().padStart(2, '0')}
                  </div>
                </div>
                </Link>

                <div className="flex gap-3 px-1">
                  <img src={video.owner?.avatar || 'https://via.placeholder.com/100'} alt="Channel" className="w-9 h-9 rounded-full object-cover shrink-0" />
                  <div className="flex flex-col overflow-hidden">
                    <h3 className="text-white font-semibold text-sm line-clamp-2 leading-tight group-hover:text-blue-400 transition-colors">
                      {video.title}
                    </h3>
                    <span className="text-slate-400 text-sm mt-1">{video.owner?.username || 'Unknown'}</span>
                    <span className="text-slate-400 text-sm">{video.views || 0} views</span>
                  </div>
                  <button
                    type="button"
                    onClick={(event) => saveForLater(event, video._id)}
                    disabled={savingVideoId === video._id}
                    className="shrink-0 self-start p-2 text-slate-400 hover:text-blue-400 disabled:opacity-50"
                    title="Save to Watch Later"
                  >
                    <Bookmark size={20} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default Home;
