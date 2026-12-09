import React, { useState, useEffect } from 'react';
import { MapPin, Radio, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

const Trending = () => {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Practical 4.I: Implement Geolocation API
  const getLocation = () => {
    setLoading(true);
    setError(null);

    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });
        setLoading(false);
      },
      (err) => {
        setError('Unable to retrieve your location. Please enable location services to see local trending content.');
        setLoading(false);
      }
    );
  };

  // Automatically request on mount for a seamless experience
  useEffect(() => {
    getLocation();
  }, []);

  return (
    <div className="p-6 bg-[#111111] min-h-screen">
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <MapPin className="text-emerald-500" size={32} />
          <h2 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">Trending Near You</h2>
        </div>
        
        {location && (
          <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-slate-800 rounded-full border border-slate-700">
            <Radio size={16} className="text-emerald-400 animate-pulse" />
            <span className="text-sm font-medium text-slate-300">
              Live in your area ({location.latitude.toFixed(2)}, {location.longitude.toFixed(2)})
            </span>
          </div>
        )}
      </div>

      {loading && (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
        </div>
      )}

      {error && !loading && (
        <div className="text-center py-20 bg-slate-800/30 rounded-xl border border-slate-800">
          <MapPin className="text-slate-600 mx-auto mb-4" size={48} />
          <h3 className="text-xl text-white font-semibold mb-2">Location Required</h3>
          <p className="text-slate-400 max-w-md mx-auto mb-6">{error}</p>
          <button 
            onClick={getLocation}
            className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-full transition-colors"
          >
            Try Again
          </button>
        </div>
      )}

      {location && !loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Link to={`/watch/${i}`} key={i} className="bg-slate-800/40 rounded-xl border border-slate-800 overflow-hidden hover:border-emerald-500/50 transition-colors group no-underline!">
              <div className="relative aspect-video">
                <img 
                  src={`https://images.unsplash.com/photo-${1500000000000 + i * 100}?auto=format&fit=crop&w=600&q=80`} 
                  alt="Stream" 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-2 left-2 bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded flex items-center gap-1">
                  <Radio size={12} /> LIVE
                </div>
                <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs font-medium px-2 py-0.5 rounded flex items-center gap-1">
                  <Users size={12} /> {Math.floor(Math.random() * 5000) + 500} viewers
                </div>
              </div>
              <div className="p-4">
                <h3 className="text-white font-semibold line-clamp-2 leading-tight mb-2 group-hover:text-emerald-400 transition-colors">
                  Local City E-Sports Championship Finals
                </h3>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-indigo-500 shrink-0"></div>
                  <span className="text-sm text-slate-400">LocalGamer{i}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Trending;
