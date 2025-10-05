import React, { useState, useEffect } from 'react';
import { Search, ArrowLeft, Heart, MessageCircle, Users, UserPlus, UserMinus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import UserAvatar from './UserAvatar';
import OnlineStatus from './OnlineStatus';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const SearchPage = ({ user }) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);

  useEffect(() => {
    // Load recent searches from localStorage
    const recent = JSON.parse(localStorage.getItem('recentSearches') || '[]');
    setRecentSearches(recent);
  }, []);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  };

  const searchUsers = async (query) => {
    if (query.length < 1) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API}/users/search?q=${encodeURIComponent(query)}`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const users = await response.json();
        setSearchResults(users);
      }
    } catch (error) {
      console.error('Error searching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    searchUsers(query);
  };

  const addToRecentSearches = (searchUser) => {
    const recent = JSON.parse(localStorage.getItem('recentSearches') || '[]');
    const filtered = recent.filter(u => u.id !== searchUser.id);
    const newRecent = [searchUser, ...filtered].slice(0, 10); // Keep only 10 recent searches
    localStorage.setItem('recentSearches', JSON.stringify(newRecent));
    setRecentSearches(newRecent);
  };

  const clearRecentSearches = () => {
    localStorage.removeItem('recentSearches');
    setRecentSearches([]);
  };

  const startChat = async (targetUser) => {
    addToRecentSearches(targetUser);
    
    try {
      const response = await fetch(`${API}/chats`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          type: 'individual',
          participants: [user.id, targetUser.id]
        })
      });
      
      if (response.ok) {
        // Navigate back to chat with this user
        navigate('/chat', { state: { selectedUserId: targetUser.id } });
      }
    } catch (error) {
      console.error('Error starting chat:', error);
    }
  };

  const toggleFollow = async (targetUser) => {
    try {
      const endpoint = targetUser.is_following ? 'unfollow' : 'follow';
      const response = await fetch(`${API}/users/${targetUser.id}/${endpoint}`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      
      if (response.ok) {
        // Update the user in search results
        setSearchResults(prev => 
          prev.map(u => 
            u.id === targetUser.id 
              ? { 
                  ...u, 
                  is_following: !u.is_following,
                  followers_count: u.is_following ? u.followers_count - 1 : u.followers_count + 1
                }
              : u
          )
        );
        
        // Update recent searches if exists
        setRecentSearches(prev =>
          prev.map(u =>
            u.id === targetUser.id
              ? {
                  ...u,
                  is_following: !u.is_following,
                  followers_count: u.is_following ? u.followers_count - 1 : u.followers_count + 1
                }
              : u
          )
        );
      }
    } catch (error) {
      console.error('Error toggling follow:', error);
    }
  };

  const UserCard = ({ searchUser, isRecent = false }) => (
    <div className="flex items-center justify-between p-4 hover:bg-pink-50 transition-colors rounded-lg border border-pink-100 romantic-card">
      <div className="flex items-center space-x-4">
        <UserAvatar 
          user={searchUser} 
          size="w-12 h-12" 
        />
        <div>
          <button
            onClick={() => window.location.href = `/profile/${searchUser.id}`}
            className="text-left w-full"
          >
            <h3 className="font-semibold text-gray-800 hover:text-pink-600 transition-colors">{searchUser.username}</h3>
            {isRecent ? (
              <p className="text-sm text-pink-600/70">Recent search • Tap to view profile</p>
            ) : (
              <div className="space-y-1">
                <p className="text-sm text-pink-600/70">
                  {searchUser.followers_count || 0} followers • {searchUser.following_count || 0} following
                </p>
                <OnlineStatus user={searchUser} size="small" />
                <p className="text-xs text-pink-500">Tap to view full profile</p>
              </div>
            )}
          </button>
        </div>
      </div>
      
      <div className="flex items-center space-x-2">
        {!isRecent && (
          <button
            onClick={() => toggleFollow(searchUser)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors flex items-center space-x-2 ${
              searchUser.is_following
                ? 'bg-pink-100 text-pink-700 hover:bg-pink-200'
                : 'bg-pink-500 text-white hover:bg-pink-600'
            }`}
          >
            {searchUser.is_following ? (
              <>
                <UserMinus className="w-3 h-3" />
                <span>Unfollow</span>
              </>
            ) : (
              <>
                <UserPlus className="w-3 h-3" />
                <span>Follow</span>
              </>
            )}
          </button>
        )}
        
        <button
          onClick={() => startChat(searchUser)}
          className="romantic-button px-3 py-1.5 text-white rounded-full flex items-center space-x-2 hover:scale-105 transition-transform text-sm"
        >
          <MessageCircle className="w-3 h-3" />
          <span>Message</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen romantic-gradient">
      {/* Header */}
      <div className="bg-white border-b border-pink-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/chat')}
              className="p-2 hover:bg-pink-50 rounded-full transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-pink-600" />
            </button>
            
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 w-5 h-5 text-pink-400" />
              <input
                type="text"
                placeholder="Search for someone special..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="romantic-input w-full pl-10 pr-4 py-3 text-gray-800 placeholder-pink-300"
                autoFocus
              />
              {loading && (
                <div className="absolute right-3 top-3">
                  <div className="romantic-spinner w-5 h-5"></div>
                </div>
              )}
            </div>
            
            <Heart className="w-6 h-6 text-pink-500 heart-beat" fill="currentColor" />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        {searchQuery.length === 0 ? (
          /* No Search Query - Show Recent Searches */
          <div className="space-y-6">
            {recentSearches.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-pink-700">Recent Searches</h2>
                  <button
                    onClick={clearRecentSearches}
                    className="text-sm text-pink-500 hover:text-pink-700 transition-colors"
                  >
                    Clear All
                  </button>
                </div>
                <div className="space-y-3">
                  {recentSearches.map((recentUser) => (
                    <UserCard key={recentUser.id} searchUser={recentUser} isRecent={true} />
                  ))}
                </div>
              </div>
            )}

            {/* Welcome Message */}
            <div className="text-center py-12">
              <div className="mb-6">
                <Heart className="w-16 h-16 text-pink-300 mx-auto mb-4 heart-beat" />
                <Users className="w-12 h-12 text-pink-200 mx-auto" />
              </div>
              <h2 className="text-2xl font-bold romantic-text-primary mb-2">
                Find Your Special Someone
              </h2>
              <p className="text-pink-600/70 mb-4">
                Search for people by their username and start meaningful conversations
              </p>
              <div className="text-pink-400 text-sm space-y-1">
                <p>💕 Discover new connections</p>
                <p>💖 Start romantic conversations</p>
                <p>💝 Build lasting relationships</p>
              </div>
            </div>
          </div>
        ) : searchResults.length === 0 && !loading ? (
          /* No Results */
          <div className="text-center py-12">
            <Search className="w-16 h-16 text-pink-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-pink-600 mb-2">No users found</h2>
            <p className="text-pink-500/70">
              No one matches "{searchQuery}". Try a different username.
            </p>
          </div>
        ) : (
          /* Search Results */
          <div className="space-y-6">
            <div className="flex items-center space-x-2 mb-4">
              <Search className="w-5 h-5 text-pink-500" />
              <h2 className="text-lg font-semibold text-pink-700">
                Search Results for "{searchQuery}"
              </h2>
              <span className="text-sm text-pink-500 bg-pink-50 px-2 py-1 rounded-full">
                {searchResults.length} {searchResults.length === 1 ? 'person' : 'people'} found
              </span>
            </div>
            
            <div className="space-y-3">
              {searchResults.map((searchUser) => (
                <UserCard key={searchUser.id} searchUser={searchUser} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchPage;