import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ThumbsUp, Share2, PlusCircle, Trash2, MoreVertical, UserCircle } from 'lucide-react';
import api, {
  getWatchLaterPlaylist,
  removeVideoFromWatchLater,
  saveVideoToWatchLater,
} from '../api';
import { AuthContext } from '../context/AuthContext';

const VideoPlayer = () => {
  const { id } = useParams();
  const [video, setVideo] = useState(null);
  const [recommendedVideos, setRecommendedVideos] = useState([]);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [commentPending, setCommentPending] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState(null);
  const [openCommentMenuId, setOpenCommentMenuId] = useState(null);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingContent, setEditingContent] = useState('');
  const [updatingCommentId, setUpdatingCommentId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [likesCount, setLikesCount] = useState(0);
  const [isVideoLiked, setIsVideoLiked] = useState(false);
  const [likedCommentIds, setLikedCommentIds] = useState(() => new Set());
  const [likePending, setLikePending] = useState(false);
  const [subscribersCount, setSubscribersCount] = useState(0);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscriptionPending, setSubscriptionPending] = useState(false);
  const [shareStatus, setShareStatus] = useState('');
  const [saveStatus, setSaveStatus] = useState('');
  const [savePending, setSavePending] = useState(false);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchVideoDetails = async () => {
      try {
        setLoading(true);
        // Fetch video details
        const videoRes = await api.get(`/videos/${id}`);
        const videoData = videoRes.data.data;
        setVideo(videoData);
        setLikesCount(Number(videoData.likesCount ?? 0));
        setSubscribersCount(videoData.owner?.subscribersCount || 0);

        if (user) {
          try {
            const [likedVideosResponse, likedCommentsResponse] = await Promise.all([
              api.get('/likes/videos'),
              api.get('/likes/comments'),
            ]);
            const likedVideos = likedVideosResponse.data.data?.videos || [];
            const likedComments = likedCommentsResponse.data.data?.comments || [];

            setIsVideoLiked(likedVideos.some((likedVideo) => likedVideo._id === videoData._id));
            setLikedCommentIds(new Set(likedComments.map((comment) => comment._id)));
          } catch (likesError) {
            console.error('Could not fetch liked items:', likesError);
            setIsVideoLiked(false);
            setLikedCommentIds(new Set());
          }
        } else {
          setIsVideoLiked(false);
          setLikedCommentIds(new Set());
        }

        try {
          const recommendationsResponse = await api.get('/videos', {
            params: { limit: 6, sortBy: 'createdAt', sortType: 'desc' },
          });
          const recommendations = recommendationsResponse.data.data || [];
          setRecommendedVideos(recommendations.filter((item) => item._id !== videoData._id).slice(0, 5));
        } catch (recommendationsError) {
          console.error('Could not fetch recommended videos:', recommendationsError);
          setRecommendedVideos([]);
        }

        if (user && videoData.owner?.username) {
          try {
            const channelResponse = await api.get(`/users/c/${videoData.owner.username}`);
            setSubscribersCount(channelResponse.data.data.subscribersCount || 0);
            setIsSubscribed(Boolean(channelResponse.data.data.isSubscribed));
          } catch (channelError) {
            console.error('Could not fetch channel details:', channelError);
          }
        }

        // Fetch comments for this video
        try {
          const commentsRes = await api.get(`/comments/${id}`);
          setComments(commentsRes.data.data.docs || commentsRes.data.data);
        } catch (commentErr) {
          console.error("Could not fetch comments:", commentErr);
        }
      } catch (err) {
        setError('Could not load the video. It might be private or deleted.');
      } finally {
        setLoading(false);
      }
    };

    fetchVideoDetails();
  }, [id, user]);

  useEffect(() => {
    let isCurrent = true;

    const checkSavedStatus = async () => {
      if (!user) {
        setSaveStatus('');
        return;
      }

      setSavePending(true);
      try {
        const watchLater = await getWatchLaterPlaylist(user._id);
        const isSaved = watchLater?.videos?.some((savedVideo) => savedVideo._id === id);
        if (isCurrent) setSaveStatus(isSaved ? 'Saved' : '');
      } catch (saveError) {
        if (isCurrent) {
          console.error('Failed to check Watch Later status:', saveError);
          setSaveStatus('');
        }
      } finally {
        if (isCurrent) setSavePending(false);
      }
    };

    checkSavedStatus();
    return () => {
      isCurrent = false;
    };
  }, [id, user]);

  const handleLike = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }

    if (likePending) return;

    setLikePending(true);
    try {
      const response = await api.post(`/likes/toggle/v/${id}`);
      const message = response.data.message?.toLowerCase() || '';
      const removed = message.includes('removed');
      setLikesCount((count) => removed ? Math.max(0, count - 1) : count + 1);
      setIsVideoLiked(!removed);
    } catch (likeError) {
      console.error('Failed to toggle video like:', likeError);
    } finally {
      setLikePending(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;

    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: video?.title || 'Watch this video on StreamSphere',
          text: video?.description || '',
          url: shareUrl,
        });
        setShareStatus('Shared');
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setShareStatus('Link copied');
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = shareUrl;
        textArea.setAttribute('readonly', '');
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.select();
        const copied = document.execCommand('copy');
        document.body.removeChild(textArea);

        if (!copied) {
          throw new Error('The browser could not copy the video link.');
        }

        setShareStatus('Link copied');
      }

      window.setTimeout(() => setShareStatus(''), 2000);
    } catch (shareError) {
      if (shareError.name !== 'AbortError') {
        console.error('Failed to share video:', shareError);
        setShareStatus('Unable to share');
        window.setTimeout(() => setShareStatus(''), 2000);
      }
    }
  };

  const handleSave = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }

    if (savePending) return;

    setSavePending(true);
    try {
      if (saveStatus === 'Saved') {
        await removeVideoFromWatchLater(user._id, id);
        setSaveStatus('');
      } else {
        await saveVideoToWatchLater(user._id, id);
        setSaveStatus('Saved');
      }
    } catch (saveError) {
      console.error('Failed to update Watch Later:', saveError);
      setSaveStatus('Unable to save');
      window.setTimeout(() => setSaveStatus(''), 2000);
    } finally {
      setSavePending(false);
    }
  };

  const handleSubscription = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }

    if (subscriptionPending || !video.owner?._id) return;

    setSubscriptionPending(true);
    try {
      await api.post(`/subscriptions/c/${video.owner._id}`);
      const channelResponse = await api.get(`/users/c/${video.owner.username}`);
      const channel = channelResponse.data.data;
      setSubscribersCount(Number(channel.subscribersCount || 0));
      setIsSubscribed(Boolean(channel.isSubscribed));
    } catch (subscriptionError) {
      console.error('Failed to toggle subscription:', subscriptionError);
    } finally {
      setSubscriptionPending(false);
    }
  };

  const handleAddComment = async (event) => {
    event.preventDefault();
    const content = newComment.trim();

    if (!user) {
      navigate('/auth');
      return;
    }

    if (!content || commentPending) return;

    setCommentPending(true);
    try {
      const response = await api.post(`/comments/${id}`, { content });
      setComments((currentComments) => [
        {
          ...response.data.data,
          comment: content,
          ownerId: user._id,
          username: user.username,
          avatar: user.avatar,
        },
        ...currentComments,
      ]);
      setNewComment('');
    } catch (commentError) {
      console.error('Failed to add comment:', commentError);
    } finally {
      setCommentPending(false);
    }
  };

  const handleCommentLike = async (commentId) => {
    if (!user) {
      navigate('/auth');
      return;
    }

    try {
      const response = await api.post(`/likes/toggle/c/${commentId}`);
      const message = response.data.message?.toLowerCase() || '';
      const removed = message.includes('removed');
      setLikedCommentIds((currentIds) => {
        const nextIds = new Set(currentIds);
        if (removed) {
          nextIds.delete(commentId);
        } else {
          nextIds.add(commentId);
        }
        return nextIds;
      });
      setComments((currentComments) => currentComments.map((comment) => {
        if (comment._id !== commentId) return comment;

        const currentLikes = comment.likes || 0;
        return {
          ...comment,
          likes: removed
            ? Math.max(0, currentLikes - 1)
            : currentLikes + 1,
        };
      }));
    } catch (likeError) {
      console.error('Failed to toggle comment like:', likeError);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!user || deletingCommentId) return;

    setDeletingCommentId(commentId);
    try {
      await api.delete(`/comments/c/${commentId}`);
      setComments((currentComments) => currentComments.filter((comment) => comment._id !== commentId));
    } catch (deleteError) {
      console.error('Failed to delete comment:', deleteError);
    } finally {
      setDeletingCommentId(null);
    }
  };

  const startEditingComment = (comment) => {
    setEditingCommentId(comment._id);
    setEditingContent(comment.comment || comment.content || '');
    setOpenCommentMenuId(null);
  };

  const handleUpdateComment = async (event, commentId) => {
    event.preventDefault();
    const updatedContent = editingContent.trim();
    if (!updatedContent || updatingCommentId) return;

    setUpdatingCommentId(commentId);
    try {
      await api.patch(`/comments/c/${commentId}`, { updatedContent });
      setComments((currentComments) => currentComments.map((comment) => (
        comment._id === commentId ? { ...comment, comment: updatedContent } : comment
      )));
      setEditingCommentId(null);
    } catch (updateError) {
      console.error('Failed to update comment:', updateError);
    } finally {
      setUpdatingCommentId(null);
    }
  };

  if (loading) return <div className="text-white text-center py-20 animate-pulse">Loading video...</div>;
  if (error) return <div className="text-red-400 text-center py-20">{error}</div>;
  if (!video) return <div className="text-white text-center py-20">Video not found.</div>;

  return (
    <div className="max-w-[1600px] mx-auto p-4 lg:p-6 bg-[#111111] min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        
        {/* Main Video Section */}
        <div className="flex-1">
          <div className="w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl">
            {/* HTML5 Video Player using Cloudinary Video URL */}
            <video 
              controls 
              autoPlay
              className="w-full h-full object-contain"
              poster={video.thumbnail}
            >
              <source src={video.videoFile} type="video/mp4" />
              Your browser does not support HTML video.
            </video>
          </div>
          
          <h1 className="text-xl md:text-2xl font-bold text-white mt-4 tracking-tight">
            {video.title}
          </h1>
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-3 pb-4 border-b border-slate-700">
            <div className="flex items-center gap-3 min-w-0">
              <Link to={`/channel/${video.owner?.username}`} className="flex min-w-0 items-center gap-3 no-underline!">
                <img
                  src={video.owner?.avatar || 'https://via.placeholder.com/100'}
                  alt="Channel avatar"
                  className="h-10 w-10 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-white hover:text-blue-400">{video.owner?.username}</h3>
                  <p className="text-xs text-slate-400">{subscribersCount} subscribers</p>
                </div>
              </Link>
              <button
                onClick={handleSubscription}
                disabled={subscriptionPending}
                className={`ml-1 box-border flex h-10 !rounded-full items-center self-center px-4 py-0 font-bold text-sm leading-none whitespace-nowrap transition-colors disabled:opacity-50 ${
                  isSubscribed
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-blue-600 text-white hover:bg-blue-500'
                }`}
                style={{ borderRadius: '9999px' }}
              >
                {isSubscribed ? 'Subscribed' : 'Subscribe'}
              </button>
            </div>
            
            <div className="flex items-center gap-2 shrink-0 overflow-x-auto pb-1 sm:pb-0">
              <button
                onClick={handleLike}
                disabled={likePending}
                className={`flex h-10 !rounded-full items-center gap-2 px-4 bg-slate-800 hover:bg-slate-700 text-sm font-medium transition-colors whitespace-nowrap disabled:opacity-50 ${
                  isVideoLiked ? 'text-blue-400' : 'text-white'
                }`}
                style={{ borderRadius: '9999px' }}
              >
                <ThumbsUp size={18} fill={isVideoLiked ? 'currentColor' : 'none'} /> {likesCount}
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="flex h-10 !rounded-full items-center gap-2 px-4 bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition-colors whitespace-nowrap"
                style={{ borderRadius: '9999px' }}
                aria-label="Share video"
              >
                <Share2 size={18} /> {shareStatus || 'Share'}
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={savePending || saveStatus === 'Unable to save'}
                className="flex h-10 !rounded-full items-center gap-2 px-4 bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60"
                style={{ borderRadius: '9999px' }}
                aria-label="Save video to Watch Later"
              >
                <PlusCircle size={18} /> {savePending ? 'Saving...' : saveStatus || 'Save'}
              </button>
            </div>
          </div>
          
          <div className="bg-slate-800 rounded-xl p-4 mt-4">
            <p className="text-white font-medium text-sm mb-2">{video.views} views • {new Date(video.createdAt).toLocaleDateString()}</p>
            <p className="text-slate-300 text-sm whitespace-pre-wrap">
              {video.description}
            </p>
          </div>

          {/* Comments Section */}
          <div className="mt-8 w-full max-w-3xl text-left">
            <h3 className="text-white font-bold text-lg mb-5">{comments.length} Comments</h3>
            <form onSubmit={handleAddComment} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 mb-8">
              {user ? (
                <img
                  src={user.avatar}
                  alt="Your avatar"
                  className="w-10 h-10 rounded-full object-cover shrink-0"
                />
              ) : (
                <UserCircle size={40} strokeWidth={1.5} className="text-slate-500 shrink-0" aria-label="Sign in to comment" />
              )}
              <input
                value={newComment}
                onChange={(event) => setNewComment(event.target.value)}
                placeholder={user ? 'Add a comment...' : 'Sign in to comment'}
                disabled={!user || commentPending}
                className="min-w-0 w-full h-10 bg-slate-800 text-white placeholder-slate-500 rounded-lg px-4 outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!user || !newComment.trim() || commentPending}
                className="h-10 bg-blue-600 text-white rounded-lg px-4 font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                Comment
              </button>
            </form>
            {comments.length === 0 && (
              <p className="text-slate-400 py-4">No comments yet. Be the first to comment.</p>
            )}
            <div className="space-y-6">
              {comments.map(comment => (
                <div key={comment._id} className="flex items-start gap-3 text-left">
                  <img src={comment.avatar || comment.owner?.avatar || 'https://via.placeholder.com/50'} alt="Commenter avatar" className="w-10 h-10 rounded-full object-cover shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-h-5">
                      <span className="font-semibold">{comment.username || comment.owner?.username || 'Unknown user'}</span>
                      <span className="text-slate-500">{new Date(comment.createdAt).toLocaleDateString()}</span>
                      {user && String(comment.ownerId) === String(user._id) && (
                        <div className="relative ml-auto">
                          <button
                            type="button"
                            onClick={() => setOpenCommentMenuId((menuId) => menuId === comment._id ? null : comment._id)}
                            className="p-1 text-slate-400 hover:text-white rounded-full hover:bg-slate-700 transition-colors"
                            title="Comment options"
                          >
                            <MoreVertical size={16} />
                          </button>
                          {openCommentMenuId === comment._id && (
                            <div className="absolute right-0 top-7 z-10 w-28 rounded-lg bg-slate-700 py-1 shadow-xl">
                              <button type="button" onClick={() => startEditingComment(comment)} className="flex w-full px-3 py-2 text-left text-xs text-white hover:bg-slate-600">
                                Edit
                              </button>
                              <button type="button" onClick={() => handleDeleteComment(comment._id)} disabled={deletingCommentId === comment._id} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-red-300 hover:bg-slate-600 disabled:opacity-50">
                                <Trash2 size={14} />
                                {deletingCommentId === comment._id ? 'Deleting...' : 'Delete'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    {editingCommentId === comment._id ? (
                      <form onSubmit={(event) => handleUpdateComment(event, comment._id)} className="mt-1 flex items-center gap-2">
                        <input
                          value={editingContent}
                          onChange={(event) => setEditingContent(event.target.value)}
                          autoFocus
                          className="min-w-0 flex-1 h-9 bg-slate-800 text-white rounded-lg px-3 outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button type="submit" disabled={!editingContent.trim() || updatingCommentId === comment._id} className="text-xs text-blue-400 hover:text-blue-300 disabled:opacity-50">
                          Save
                        </button>
                        <button type="button" onClick={() => setEditingCommentId(null)} className="text-xs text-slate-400 hover:text-white">
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <p className="text-white text-sm leading-6 wrap-break-word">{comment.comment || comment.content}</p>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCommentLike(comment._id)}
                      className={`mt-2 flex items-center gap-1 text-xs hover:text-blue-400 transition-colors ${
                        likedCommentIds.has(comment._id) ? 'text-blue-400' : 'text-slate-400'
                      }`}
                      title="Like comment"
                    >
                      <ThumbsUp size={14} fill={likedCommentIds.has(comment._id) ? 'currentColor' : 'none'} />
                      <span>{comment.likes || 0}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {/* Sidebar Recommended Videos */}
        <aside className="lg:w-[360px] lg:shrink-0">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold uppercase tracking-wide text-white">Up next</h3>
            <Link to="/" className="text-xs font-medium text-blue-400 no-underline! hover:text-blue-300">View all</Link>
          </div>
          {recommendedVideos.length > 0 ? (
            <div className="flex flex-col gap-2">
              {recommendedVideos.map((recommendedVideo) => (
                <Link
                  to={`/watch/${recommendedVideo._id}`}
                  key={recommendedVideo._id}
                  className="group grid min-w-0 grid-cols-[160px_minmax(0,1fr)] gap-3 rounded-xl p-1.5 no-underline! transition-colors hover:bg-slate-800/70"
                >
                  <div className="relative h-[90px] w-[160px] shrink-0 overflow-hidden rounded-lg bg-slate-800">
                    <img
                      src={recommendedVideo.thumbnail}
                      alt={recommendedVideo.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 text-[10px] text-white">
                      {Math.floor((recommendedVideo.duration || 0) / 60)}:{String(Math.floor((recommendedVideo.duration || 0) % 60)).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="min-w-0 self-start py-0.5">
                    <h4 className="line-clamp-2 text-[16px] font-semibold leading-5 text-white transition-colors group-hover:text-blue-400">
                      {recommendedVideo.title}
                    </h4>
                    <div className="mt-2 flex min-w-0 items-center gap-2 text-[13px] leading-4">
                      {recommendedVideo.owner?.avatar ? (
                        <img
                          src={recommendedVideo.owner.avatar}
                          alt={`${recommendedVideo.owner.username || 'Channel'} avatar`}
                          className="h-6 w-6 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <UserCircle size={24} strokeWidth={1.5} className="shrink-0 text-slate-500" aria-label="Channel avatar" />
                      )}
                      <p className="truncate text-slate-300">
                        {recommendedVideo.owner?.fullName || recommendedVideo.owner?.username || 'StreamSphere'}
                      </p>
                      <span className="shrink-0 text-slate-600">•</span>
                      <p className="shrink-0 text-slate-400">
                        {(recommendedVideo.views || 0).toLocaleString()} views
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-6 text-center text-sm text-slate-400">
              No more videos to show.
            </div>
          )}
        </aside>
        </div>
        
      </div>
  );
};

export default VideoPlayer;
