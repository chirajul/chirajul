import React, { useState, useEffect } from 'react';
import { ArrowLeft, Users, Edit2, Heart, Settings, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import UserAvatar from './UserAvatar';
import ProfilePictureUpload from './ProfilePictureUpload';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ProfilePage = ({ user, onUserUpdate }) => {
  const navigate = useNavigate();
  const [profileData, setProfileData] = useState(user);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [newUsername, setNewUsername] = useState(user.username);
  const [loading, setLoading] = useState(false);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  };

  useEffect(() => {
    loadProfileData();
    loadFollowers();
    loadFollowing();
  }, []);

  const loadProfileData = async () => {
    try {
      const response = await fetch(`${API}/me`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const userData = await response.json();
        setProfileData(userData);
        onUserUpdate(userData);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const loadFollowers = async () => {
    try {
      const response = await fetch(`${API}/users/${user.id}/followers`, {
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
      const response = await fetch(`${API}/users/${user.id}/following`, {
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

  const updateUsername = async () => {
    if (newUsername.trim() === user.username || newUsername.trim().length < 3) {
      setIsEditingUsername(false);
      setNewUsername(user.username);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API}/me/username`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ username: newUsername.trim() })
      });

      if (response.ok) {
        const updatedUser = await response.json();
        setProfileData(updatedUser);
        onUserUpdate(updatedUser);
        setIsEditingUsername(false);
        alert('Username updated successfully!');
      } else {
        const errorData = await response.json();
        alert(errorData.detail || 'Failed to update username');
        setNewUsername(user.username);
      }
    } catch (error) {
      console.error('Error updating username:', error);
      alert('Failed to update username');
      setNewUsername(user.username);
    } finally {
      setLoading(false);
      setIsEditingUsername(false);
    }
  };

  const formatJoinDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric'
    });
  };

  return (
    <div className="min-h-screen romantic-gradient">
      {/* Header */}
      <div className="bg-white border-b border-pink-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate('/chat')}
              className="p-2 hover:bg-pink-50 rounded-full transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-pink-600" />
            </button>
            
            <h1 className="text-lg font-semibold text-pink-700">My Profile</h1>
            
            <Heart className="w-6 h-6 text-pink-500 heart-beat" fill="currentColor" />
          </div>
        </div>
      </div>

      {/* Profile Content */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Profile Header */}
        <div className="romantic-card rounded-2xl p-6 mb-6">
          <div className="flex items-start space-x-4">
            <div className="relative">
              <ProfilePictureUpload 
                user={profileData} 
                onUpdate={(updatedUser) => {
                  setProfileData(updatedUser);
                  onUserUpdate(updatedUser);
                }}
              />
            </div>
            
            <div className="flex-1">
              {/* Username */}
              <div className="flex items-center space-x-2 mb-2">
                {isEditingUsername ? (
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      className="romantic-input px-3 py-1 text-lg font-semibold"
                      onBlur={updateUsername}
                      onKeyPress={(e) => e.key === 'Enter' && updateUsername()}
                      disabled={loading}
                      autoFocus
                    />
                  </div>
                ) : (
                  <>
                    <h1 className="text-xl font-bold text-gray-800">{profileData.username}</h1>
                    <button
                      onClick={() => {
                        setIsEditingUsername(true);
                        setNewUsername(profileData.username);
                      }}
                      className="text-pink-500 hover:text-pink-600 transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
              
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
              
              {/* Join Date */}
              <div className="text-sm text-pink-600/70">
                <span>💕 Joined {formatJoinDate(profileData.created_at)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Followers Section */}
        {followers.length > 0 && (
          <div className="romantic-card rounded-2xl p-6 mb-6">
            <h2 className="text-lg font-semibold text-pink-700 mb-4 flex items-center">
              <Users className="w-5 h-5 mr-2" />
              Followers ({followers.length})
            </h2>
            <div className="space-y-3">
              {followers.map((follower) => (
                <div key={follower.id} className="flex items-center justify-between p-3 bg-pink-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <UserAvatar user={follower} size="w-10 h-10" />
                    <div>
                      <h3 className="font-medium text-gray-800">{follower.username}</h3>
                      <p className="text-sm text-pink-600/70">
                        Joined {formatJoinDate(follower.created_at)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Following Section */}
        {following.length > 0 && (
          <div className="romantic-card rounded-2xl p-6 mb-6">
            <h2 className="text-lg font-semibold text-pink-700 mb-4 flex items-center">
              <Heart className="w-5 h-5 mr-2" fill="currentColor" />
              Following ({following.length})
            </h2>
            <div className="space-y-3">
              {following.map((followedUser) => (
                <div key={followedUser.id} className="flex items-center justify-between p-3 bg-pink-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <UserAvatar user={followedUser} size="w-10 h-10" />
                    <div>
                      <h3 className="font-medium text-gray-800">{followedUser.username}</h3>
                      <p className="text-sm text-pink-600/70">
                        Joined {formatJoinDate(followedUser.created_at)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {followers.length === 0 && following.length === 0 && (
          <div className="text-center py-12">
            <User className="w-16 h-16 text-pink-300 mx-auto mb-4" />
            <h2 className="text-xl font-medium text-pink-600 mb-2">Start Your Love Journey</h2>
            <p className="text-pink-500/70 mb-4">
              Search for people and start building meaningful connections
            </p>
            <button
              onClick={() => navigate('/search')}
              className="romantic-button px-6 py-2 text-white rounded-full"
            >
              Find Someone Special
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;