import React, { useState, useEffect, useContext } from 'react';
import { Trash2, PlayCircle, GripVertical, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api';
import { AuthContext } from '../context/AuthContext';

const WatchLater = () => {
  const [videos, setVideos] = useState([]);
  const [playlist, setPlaylist] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useContext(AuthContext);

  useEffect(() => {
    const fetchWatchLater = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const playlistsResponse = await api.get(`/playlist/user/${user._id}`);
        const watchLater = playlistsResponse.data.data.find(
          (item) => item.name.toLowerCase() === 'watch later'
        );

        if (watchLater) {
          const playlistResponse = await api.get(`/playlist/${watchLater._id}`);
          setPlaylist(watchLater);
          setVideos(playlistResponse.data.data.videos || []);
        }
      } catch (error) {
        console.error('Failed to fetch Watch Later playlist:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchWatchLater();
  }, [user]);

  const removeVideo = async (id) => {
    if (!playlist) return;

    try {
      await api.patch(`/playlist/remove/${id}/${playlist._id}`);
      setVideos((currentVideos) => currentVideos.filter((video) => video._id !== id));
    } catch (error) {
      console.error('Failed to remove video:', error);
    }
  };

  const handleDragStart = (event, id) => {
    event.stopPropagation();
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('videoId', id);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
  };

  const handleDrop = async (event, dropId) => {
    event.preventDefault();
    const dragId = event.dataTransfer.getData('videoId');
    if (!playlist || dragId === dropId) return;

    const dragIndex = videos.findIndex((video) => video._id === dragId);
    const dropIndex = videos.findIndex((video) => video._id === dropId);
    if (dragIndex < 0 || dropIndex < 0) return;

    const previousVideos = videos;
    const reorderedVideos = [...videos];
    const [draggedVideo] = reorderedVideos.splice(dragIndex, 1);
    reorderedVideos.splice(dropIndex, 0, draggedVideo);
    setVideos(reorderedVideos);

    try {
      await api.patch(`/playlist/reorder/${playlist._id}`, {
        videos: reorderedVideos.map((video) => video._id),
      });
    } catch (error) {
      setVideos(previousVideos);
      console.error('Failed to save playlist order:', error);
    }
  };

  return (
    <div className="w-full p-4 lg:p-8">
      <div className="flex items-center gap-3 mb-8 pb-4 border-b border-slate-800">
        <Clock className="text-blue-500" size={32} />
        <h2 className="text-3xl font-bold text-white tracking-tight">Watch Later</h2>
      </div>

      {!user ? (
        <p className="text-slate-400 text-center py-10 text-lg">Sign in to use Watch Later.</p>
      ) : loading ? (
        <p className="text-slate-400 text-center py-10 text-lg">Loading your saved videos...</p>
      ) : (
        <div className="space-y-3">
        {!playlist || videos.length === 0 ? (
          <p className="text-slate-400 text-center py-10 text-lg">Your Watch Later list is empty.</p>
        ) : (
          videos.map((video) => (
            <div 
              key={video._id}
              onDragOver={handleDragOver}
              onDrop={(event) => handleDrop(event, video._id)}
              className="group flex flex-col sm:flex-row items-center gap-4 p-3 bg-slate-800/50 hover:bg-slate-800 rounded-xl transition-all border border-transparent hover:border-slate-700"
            >
                <div
                  draggable
                  onDragStart={(event) => handleDragStart(event, video._id)}
                  className="text-slate-600 cursor-grab active:cursor-grabbing hidden sm:block px-2"
                  title="Drag to reorder"
                >
                  <GripVertical size={24} />
                </div>
                <Link to={`/watch/${video._id}`} className="relative w-full sm:w-48 aspect-video shrink-0 rounded-lg overflow-hidden no-underline!">
                <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" />
                <div className="absolute bottom-1 right-1 bg-black/80 text-white text-[10px] px-1 rounded">
                  {Math.floor((video.duration || 0) / 60)}:{Math.floor(video.duration || 0) % 60 < 10 ? '0' : ''}{Math.floor(video.duration || 0) % 60}
                </div>
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <PlayCircle size={32} className="text-white" />
                </div>
              </Link>
              
              <div className="flex-1 w-full flex flex-col justify-center sm:pr-4">
                <Link to={`/watch/${video._id}`} className="no-underline!">
                  <h3 className="text-white font-semibold text-base sm:text-lg line-clamp-2 hover:text-blue-400 transition-colors">
                    {video.title}
                  </h3>
                </Link>
                <p className="text-slate-400 text-sm mt-1">{video.owner?.username || 'Unknown'}</p>
              </div>
              
              <button 
                onClick={() => removeVideo(video._id)}
                className="p-3 text-slate-500 hover:text-red-400 hover:bg-slate-700/50 rounded-full transition-all w-full sm:w-auto flex justify-center"
                title="Remove from Watch Later"
              >
                <Trash2 size={20} />
              </button>
            </div>
          ))
        )}
        </div>
      )}
      {user && playlist && videos.length > 1 && (
        <p className="text-sm text-slate-500 mt-8 text-center">Drag and drop items to reorder them.</p>
      )}
    </div>
  );
};

export default WatchLater;
