import React, { useState, useEffect } from 'react';
import { ArrowLeft, Users, Heart, Settings, User, MessageCircle, UserPlus, UserMinus, Phone, Video } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import UserAvatar from './UserAvatar';
import OnlineStatus from './OnlineStatus';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const UserProfilePage = ({ currentUser }) => {
  const navigate = useNavigate();
  const { userId } = useParams();
  const [profileUser, setProfileUser] = useState(null);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  };

  useEffect(() => {
    if (userId) {
      loadUserProfile();
      loadFollowers();
      loadFollowing();
    }
  }, [userId]);

  const loadUserProfile = async () => {
    try {
      // Since we don't have individual user endpoint, we'll search
      const response = await fetch(`${API}/users/search?q=${userId}`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const users = await response.json();
        const user = users.find(u => u.id === userId);
        if (user) {
          setProfileUser(user);
          setIsFollowing(user.is_following || false);
        }
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadFollowers = async () => {
    try {
      const response = await fetch(`${API}/users/${userId}/followers`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const followersData = await response.json();
        setFollowers(followersData);
      }
    } catch (error) {
      console.error('Error loading followers:', error);
    }
  };

  const loadFollowing = async () => {
    try {
      const response = await fetch(`${API}/users/${userId}/following`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const followingData = await response.json();
        setFollowing(followingData);
      }
    } catch (error) {
      console.error('Error loading following:', error);
    }
  };

  const toggleFollow = async () => {
    try {
      const endpoint = isFollowing ? 'unfollow' : 'follow';
      const response = await fetch(`${API}/users/${userId}/${endpoint}`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      
      if (response.ok) {
        setIsFollowing(!isFollowing);
        // Reload followers count
        loadFollowers();
      }
    } catch (error) {
      console.error('Error toggling follow:', error);
    }
  };

  const startChat = async () => {
    try {
      const response = await fetch(`${API}/chats`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          type: 'individual',
          participants: [currentUser.id, userId]
        })
      });
      
      if (response.ok) {
        navigate('/chat');
      }
    } catch (error) {
      console.error('Error starting chat:', error);
    }
  };

  const formatJoinDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen romantic-gradient flex items-center justify-center">
        <div className="romantic-spinner w-8 h-8"></div>
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="min-h-screen romantic-gradient flex items-center justify-center">
        <div className="text-center">
          <User className="w-16 h-16 text-pink-300 mx-auto mb-4" />
          <h2 className="text-xl font-medium text-pink-600 mb-2">User Not Found</h2>
          <button
            onClick={() => navigate('/search')}
            className="romantic-button px-6 py-2 text-white rounded-full"
          >
            Back to Search
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen romantic-gradient">
      {/* Header */}
      <div className="bg-white border-b border-pink-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-pink-50 rounded-full transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-pink-600" />
            </button>
            
            <h1 className="text-lg font-semibold text-pink-700">{profileUser.username}</h1>
            
            <Heart className="w-6 h-6 text-pink-500 heart-beat" fill="currentColor" />
          </div>
        </div>
      </div>

      {/* Profile Content */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Profile Header */}
        <div className="romantic-card rounded-2xl p-6 mb-6">
          <div className="flex items-start space-x-4">
            <UserAvatar user={profileUser} size="w-20 h-20" />
            
            <div className="flex-1">
              <h1 className="text-xl font-bold text-gray-800 mb-2">{profileUser.username}</h1>
              
              {/* Stats */}
              <div className="flex items-center space-x-4 mb-3">
                <div className="text-center">
                  <div className="font-semibold text-pink-600">{followers.length}</div>
                  <div className="text-sm text-pink-500">Followers</div>
                </div>
                <div className="text-center">
                  <div className="font-semibold text-pink-600">{following.length}</div>
                  <div className="text-sm text-pink-500">Following</div>
                </div>
              </div>
              
              {/* Online Status */}
              <OnlineStatus user={profileUser} size="normal" />
              
              {/* Join Date */}
              <div className="text-sm text-pink-600/70 mt-2">
                <span>💕 Joined {formatJoinDate(profileUser.created_at)}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-2 mt-4">
            <button
              onClick={toggleFollow}
              className={`flex-1 px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center justify-center space-x-2 ${
                isFollowing
                  ? 'bg-pink-100 text-pink-700 hover:bg-pink-200'
                  : 'romantic-button text-white'
              }`}
            >
              {isFollowing ? (
                <>
                  <UserMinus className="w-4 h-4" />
                  <span>Unfollow</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Follow</span>
                </>
              )}
            </button>
            
            <button
              onClick={startChat}
              className="flex-1 romantic-button px-4 py-2 text-white rounded-full text-sm font-medium flex items-center justify-center space-x-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Message</span>
            </button>
            
            <button
              className="px-4 py-2 bg-green-500 text-white rounded-full hover:bg-green-600 transition-colors"
              title="Audio Call"
            >
              <Phone className="w-4 h-4" />
            </button>
            
            <button
              className="px-4 py-2 bg-blue-500 text-white rounded-full hover:bg-blue-600 transition-colors"
              title="Video Call"
            >
              <Video className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Followers Section */}
        {followers.length > 0 && (
          <div className="romantic-card rounded-2xl p-6 mb-6">
            <h2 className="text-lg font-semibold text-pink-700 mb-4 flex items-center">
              <Users className="w-5 h-5 mr-2" />
              Followers ({followers.length})
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {followers.slice(0, 6).map((follower) => (
                <div key={follower.id} className="flex items-center space-x-3 p-3 bg-pink-50 rounded-lg">
                  <UserAvatar user={follower} size="w-8 h-8" />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-medium text-gray-800 truncate text-sm">{follower.username}</h3>
                  </div>
                </div>
              ))}
            </div>
            {followers.length > 6 && (
              <p className="text-center text-pink-600 text-sm mt-3">
                +{followers.length - 6} more followers
              </p>
            )}
          </div>
        )}

        {/* Following Section */}
        {following.length > 0 && (
          <div className="romantic-card rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-pink-700 mb-4 flex items-center">
              <Heart className="w-5 h-5 mr-2" fill="currentColor" />
              Following ({following.length})
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {following.slice(0, 6).map((followedUser) => (
                <div key={followedUser.id} className="flex items-center space-x-3 p-3 bg-pink-50 rounded-lg">
                  <UserAvatar user={followedUser} size="w-8 h-8" />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-medium text-gray-800 truncate text-sm">{followedUser.username}</h3>
                  </div>
                </div>
              ))}
            </div>
            {following.length > 6 && (
              <p className="text-center text-pink-600 text-sm mt-3">
                +{following.length - 6} more following
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserProfilePage;