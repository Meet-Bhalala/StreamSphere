import axios from 'axios';

const api = axios.create({
  baseURL: 'https://streamsphere-jc94.onrender.com/api/v1',
  withCredentials: true, // Necessary to send and receive JWT cookies
});

api.interceptors.request.use((config) => {
  const accessToken = localStorage.getItem('accessToken');
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

export default api;

export const getWatchLaterPlaylist = async (userId) => {
  const playlistsResponse = await api.get(`/playlist/user/${userId}`);
  const watchLater = playlistsResponse.data.data.find(
    (playlist) => playlist.name.toLowerCase() === 'watch later'
  );

  if (!watchLater) return null;

  const playlistResponse = await api.get(`/playlist/${watchLater._id}`);
  return playlistResponse.data.data;
};

export const saveVideoToWatchLater = async (userId, videoId) => {
  let watchLater = await getWatchLaterPlaylist(userId);

  if (!watchLater) {
    const createResponse = await api.post('/playlist', {
      name: 'Watch Later',
      description: 'Videos saved to watch later',
    });
    watchLater = createResponse.data.data;
  }

  await api.patch(`/playlist/add/${videoId}/${watchLater._id}`);
};

export const removeVideoFromWatchLater = async (userId, videoId) => {
  const watchLater = await getWatchLaterPlaylist(userId);
  if (!watchLater) return;

  await api.patch(`/playlist/remove/${videoId}/${watchLater._id}`);
};
