import React, { useState, useEffect, useRef } from 'react';
import { Search, Heart, Users, Send, LogOut, MessageCircle } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ChatDashboard = ({ user, onLogout }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load chats on component mount
  useEffect(() => {
    loadChats();
  }, []);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  };

  const loadChats = async () => {
    try {
      const response = await fetch(`${API}/chats`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const chatList = await response.json();
        setChats(chatList);
      }
    } catch (error) {
      console.error('Error loading chats:', error);
    }
  };

  const searchUsers = async (query) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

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
    }
  };

  const startChat = async (targetUser) => {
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
        const chat = await response.json();
        setSelectedChat({
          ...chat,
          display_name: targetUser.username,
          participant_usernames: [targetUser.username]
        });
        loadMessages(chat.id);
        loadChats();
        setSearchQuery('');
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Error starting chat:', error);
    }
  };

  const loadMessages = async (chatId) => {
    try {
      const response = await fetch(`${API}/chats/${chatId}/messages`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const messageList = await response.json();
        setMessages(messageList);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChat) return;

    const messageText = newMessage.trim();
    setNewMessage('');
    setLoading(true);

    try {
      const response = await fetch(`${API}/messages`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          chat_id: selectedChat.id,
          content: messageText
        })
      });

      if (response.ok) {
        const message = await response.json();
        setMessages(prev => [...prev, {
          ...message,
          sender_username: user.username
        }]);
        loadChats(); // Refresh chat list to update last message
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setNewMessage(messageText); // Restore message on error
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="h-screen flex bg-gradient-to-br from-pink-50 to-purple-50">
      {/* Sidebar */}
      <div className="w-1/3 bg-white border-r border-pink-100 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-pink-100 bg-gradient-to-r from-pink-500 to-purple-500">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Heart className="w-6 h-6 text-white" fill="currentColor" />
              <h1 className="text-white font-bold text-lg">LoveChat</h1>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-white text-sm">{user.username}</span>
              <button
                data-testid="logout-button"
                onClick={onLogout}
                className="text-white hover:text-pink-200 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-pink-400" />
            <input
              data-testid="search-input"
              type="text"
              placeholder="Search for someone special..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                searchUsers(e.target.value);
              }}
              className="romantic-input w-full pl-10 pr-4 py-2 text-sm"
            />
          </div>
          
          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="mt-2 bg-white rounded-lg border border-pink-100 shadow-lg">
              {searchResults.map((searchUser) => (
                <button
                  key={searchUser.id}
                  data-testid={`search-result-${searchUser.username}`}
                  onClick={() => startChat(searchUser)}
                  className="w-full p-3 text-left hover:bg-pink-50 flex items-center space-x-3 border-b border-pink-50 last:border-b-0"
                >
                  <div className="w-8 h-8 bg-gradient-to-r from-pink-400 to-purple-400 rounded-full flex items-center justify-center text-white text-sm font-medium">
                    {searchUser.username[0].toUpperCase()}
                  </div>
                  <span className="text-gray-800">{searchUser.username}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto">
          <div className="px-4 py-2">
            <h2 className="text-sm font-medium text-pink-600 mb-2">Your Conversations</h2>
          </div>
          
          {chats.length === 0 ? (
            <div className="text-center py-8 text-pink-400">
              <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No conversations yet</p>
              <p className="text-xs">Search for someone to start chatting!</p>
            </div>
          ) : (
            chats.map((chat) => (
              <button
                key={chat.id}
                data-testid={`chat-item-${chat.display_name}`}
                onClick={() => {
                  setSelectedChat(chat);
                  loadMessages(chat.id);
                }}
                className={`w-full p-4 text-left hover:bg-pink-50 flex items-center space-x-3 border-b border-pink-50 transition-colors ${
                  selectedChat?.id === chat.id ? 'bg-pink-50 border-l-4 border-l-pink-500' : ''
                }`}
              >
                <div className="w-10 h-10 bg-gradient-to-r from-pink-400 to-purple-400 rounded-full flex items-center justify-center text-white font-medium">
                  {chat.type === 'group' ? (
                    <Users className="w-5 h-5" />
                  ) : (
                    chat.display_name[0].toUpperCase()
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-gray-800 truncate">{chat.display_name}</p>
                    {chat.last_message_at && (
                      <span className="text-xs text-pink-400">
                        {formatTime(chat.last_message_at)}
                      </span>
                    )}
                  </div>
                  {chat.last_message && (
                    <p className="text-sm text-pink-600/70 truncate">{chat.last_message}</p>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedChat ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-pink-100 bg-white">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-pink-400 to-purple-400 rounded-full flex items-center justify-center text-white font-medium">
                  {selectedChat.type === 'group' ? (
                    <Users className="w-5 h-5" />
                  ) : (
                    selectedChat.display_name[0].toUpperCase()
                  )}
                </div>
                <div>
                  <h2 className="font-medium text-gray-800">{selectedChat.display_name}</h2>
                  <p className="text-sm text-pink-600/70">
                    {selectedChat.type === 'group' 
                      ? `${selectedChat.participants.length} members`
                      : 'Online'
                    }
                  </p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message, index) => {
                const isOwn = message.sender_id === user.id;
                return (
                  <div
                    key={message.id}
                    data-testid={`message-${index}`}
                    className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                      isOwn ? 'chat-bubble-sent' : 'chat-bubble-received'
                    }`}>
                      {!isOwn && selectedChat.type === 'group' && (
                        <p className="text-xs font-medium mb-1">{message.sender_username}</p>
                      )}
                      <p className="text-sm">{message.content}</p>
                      <p className={`text-xs mt-1 ${isOwn ? 'text-pink-100' : 'text-pink-400'}`}>
                        {formatTime(message.timestamp)}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-pink-100 bg-white">
              <form onSubmit={sendMessage} className="flex space-x-2">
                <input
                  data-testid="message-input"
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a loving message..."
                  className="romantic-input flex-1 px-4 py-2 text-sm"
                  disabled={loading}
                />
                <button
                  data-testid="send-message-button"
                  type="submit"
                  disabled={loading || !newMessage.trim()}
                  className="romantic-button px-4 py-2 text-white rounded-full disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {loading ? (
                    <div className="romantic-spinner"></div>
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </form>
            </div>
          </>
        ) : (
          /* Empty State */
          <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-pink-50 to-purple-50">
            <div className="text-center">
              <Heart className="w-16 h-16 text-pink-300 mx-auto mb-4 heart-beat" />
              <h2 className="text-xl font-medium text-pink-600 mb-2">Welcome to LoveChat</h2>
              <p className="text-pink-500/70 mb-4">Select a conversation or search for someone special to start chatting</p>
              <div className="text-pink-400 text-sm">
                💕 Share your feelings 💖 Connect with love 💕
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatDashboard;