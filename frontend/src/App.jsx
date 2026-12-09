import React, { useState, useContext, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import Home from './components/Home';
import VideoPlayer from './components/VideoPlayer';
import Auth from './components/Auth';
import WatchLater from './components/WatchLater';
import Trending from './components/Trending';
import { AuthContext } from './context/AuthContext';
import { saveVideoToWatchLater } from './api';
import User from './components/User'
import {
  Video, Menu, Search, UserCircle,
  Home as HomeIcon, MapPin, Clock, LogOut, Users, Sun, Moon
} from 'lucide-react';
import VideoUpload from './components/VideoUpload';
import UpdateUser from './components/UpdateUser';
import UpdateVideo from './components/UpdateVideo';
import Subscriptions from './components/Subscriptions';
import Channel from './components/Channel';

const Navbar = ({ toggleSidebar, isLightTheme, toggleTheme }) => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [search, setSearch] = useState(new URLSearchParams(location.search).get('query') || '');

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/?query=${encodeURIComponent(query)}` : '/');
  };

  return (
    <nav className="bg-[#111111] h-16 sticky top-0 z-50 flex items-center justify-between px-4 border-b border-slate-800">
      <div className="flex items-center gap-4">
        <button 
          onClick={toggleSidebar} 
          className="text-slate-300 hover:text-white p-1 rounded-full hover:bg-slate-800 transition-colors"
        >
          <Menu size={24} />
        </button>
        <Link to="/" className="flex items-center gap-2 no-underline!">
          <Video className="text-blue-500" size={28} />
          <span className="text-xl font-bold text-white tracking-tight hidden sm:block">StreamSphere</span>
        </Link>
      </div>

      <form onSubmit={handleSearch} className="flex-1 max-w-2xl px-4 hidden md:block">
        <div className="flex items-center bg-[#1e293b] rounded-full overflow-hidden border border-slate-700 focus-within:border-blue-500">
          <input 
            type="text" 
            placeholder="Search" 
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="flex-1 bg-transparent text-white px-4 py-2 focus:outline-none"
          />
          <button type="submit" aria-label="Search videos" className="bg-slate-700 px-5 py-2 hover:bg-slate-600 transition-colors">
            <Search size={20} className="text-slate-300" />
          </button>
        </div>
      </form>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={toggleTheme}
          className="theme-toggle text-slate-300 hover:text-white p-1 rounded-full hover:bg-slate-800 transition-colors"
          aria-label={isLightTheme ? 'Switch to dark theme' : 'Switch to light theme'}
          title={isLightTheme ? 'Switch to dark theme' : 'Switch to light theme'}
        >
          {isLightTheme ? <Moon size={20} /> : <Sun size={20} />}
        </button>
        {user ? (
          <div className="flex items-center gap-4">
            <Link to='/user'><img src={user.avatar} alt="Avatar" className="w-8 h-8 rounded-full object-cover border border-slate-600" /></Link>
            <button onClick={handleLogout} className="text-slate-400 hover:text-red-400 transition-colors" title="Logout">
              <LogOut size={20} />
            </button>
          </div>
        ) : (
          <Link to="/auth" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-3 sm:px-4 py-1.5 rounded-full text-sm font-semibold transition-colors border border-blue-500 no-underline!">
            <UserCircle size={20} />
            <span className="hidden sm:inline">Sign In</span>
          </Link>
        )}
      </div>
    </nav>
  );
};

const Sidebar = ({ isOpen }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [watchLaterDragActive, setWatchLaterDragActive] = useState(false);
  const [savingDrop, setSavingDrop] = useState(false);
  const currentPath = location.pathname;

  const links = [
    { name: 'Home', path: '/', icon: <HomeIcon size={22} /> },
    { name: 'Watch Later', path: '/watch-later', icon: <Clock size={22} /> },
    { name: 'Subscriptions', path: '/subscriptions', icon: <Users size={22} /> },
  ];

  const handleWatchLaterDragOver = (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    setWatchLaterDragActive(true);
  };

  const handleWatchLaterDrop = async (event) => {
    event.preventDefault();
    setWatchLaterDragActive(false);
    const videoId = event.dataTransfer.getData('watchLaterVideoId') || event.dataTransfer.getData('text/plain');
    if (!videoId) return;

    if (!user) {
      navigate('/auth');
      return;
    }

    setSavingDrop(true);
    try {
      await saveVideoToWatchLater(user._id, videoId);
      navigate('/watch-later');
    } catch (error) {
      console.error('Failed to drop video into Watch Later:', error);
    } finally {
      setSavingDrop(false);
    }
  };

  return (
    <aside className={`${isOpen ? 'w-64' : 'w-20'} hidden sm:flex flex-col bg-[#111111] h-[calc(100vh-64px)] sticky top-16 border-r border-slate-800 transition-all duration-300 overflow-y-auto`}>
      <div className="p-3 flex flex-col gap-1">
        {links.map((link) => (
          <div
            key={link.path} 
            onDragOver={link.path === '/watch-later' ? handleWatchLaterDragOver : undefined}
            onDragLeave={link.path === '/watch-later' ? () => setWatchLaterDragActive(false) : undefined}
            onDrop={link.path === '/watch-later' ? handleWatchLaterDrop : undefined}
            className={`flex items-center gap-4 px-3 py-3 rounded-lg transition-colors ${
              currentPath === link.path || (link.path === '/watch-later' && watchLaterDragActive)
                ? 'bg-slate-800 text-white' 
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
            }`}
            title={link.path === '/watch-later' && savingDrop ? 'Saving video...' : (!isOpen ? link.name : "")}
          >
            <Link to={link.path} className="flex items-center gap-4 flex-1 min-w-0 no-underline!">
              <div className="shrink-0">{link.icon}</div>
              {isOpen && <span className="font-medium truncate">{link.name}</span>}
            </Link>
          </div>
        ))}
      </div>
    </aside>
  );
};

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(()=>{
    const saved=localStorage.getItem('sideBar');
    if(saved===null) return true;
    return saved=='true';
  });
  const [isLightTheme, setIsLightTheme] = useState(() => localStorage.getItem('theme') === 'light');
  useEffect(()=>{
    localStorage.setItem('sideBar',sidebarOpen)
  },[sidebarOpen])
  useEffect(()=>{
    localStorage.setItem('theme', isLightTheme ? 'light' : 'dark');
  },[isLightTheme])

  return (
    <Router>
      <div className={`app-shell min-h-screen bg-[#111111] text-slate-200 flex flex-col ${isLightTheme ? 'theme-light' : ''}`}>
        <Navbar
          toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          isLightTheme={isLightTheme}
          toggleTheme={() => setIsLightTheme((current) => !current)}
        />
        
        <div className="flex flex-1">
          <Sidebar isOpen={sidebarOpen} />
          
          <main className="flex-1 w-full overflow-x-hidden">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/watch/:id" element={<VideoPlayer />} />
              <Route path="/trending" element={<Trending />} />
              <Route path="/watch-later" element={<WatchLater />} />
              <Route path="/subscriptions" element={<Subscriptions />} />
              <Route path="/channel/:username" element={<Channel />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/user" element={<User />} />
              <Route path="/upload" element={<VideoUpload />} />
              <Route path="/update-user" element={<UpdateUser />} />
              <Route path="/update-video/:videoId" element={<UpdateVideo />} />
            </Routes>
          </main>
        </div>
      </div>
    </Router>
  );
}

export default App;
