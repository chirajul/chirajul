import React, { useState, useEffect, useRef } from 'react';
import { Search, Heart, Users, Send, LogOut, MessageCircle, Bell, User, X, Paperclip, Phone, Video } from 'lucide-react';
import { requestNotificationPermission, showChatNotification } from '../utils/notifications';
import ProfilePictureUpload from './ProfilePictureUpload';
import UserAvatar from './UserAvatar';
import MessageBubble from './MessageBubble';
import OnlineStatus from './OnlineStatus';
import MediaUpload from './MediaUpload';
import CallInterface from './CallInterface';
import LiveDateTime from './LiveDateTime';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ChatDashboard = ({ user, onLogout }) => {
  const [currentUser, setCurrentUser] = useState(user);
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [replyTo, setReplyTo] = useState(null);
  const [showMediaUpload, setShowMediaUpload] = useState(false);
  const [showCallInterface, setShowCallInterface] = useState(false);
  const [callType, setCallType] = useState('audio');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Real-time time updates
  useEffect(() => {
    const timeUpdateInterval = setInterval(() => {
      // Force re-render to update relative time stamps
      setMessages(prevMessages => [...prevMessages]);
    }, 60000); // Update every minute

    return () => clearInterval(timeUpdateInterval);
  }, []);

  // Load chats on component mount and request notification permission
  useEffect(() => {
    loadChats();
    requestNotificationPermission();
    updateOnlineStatus();
    
    // Update online status every 5 minutes
    const statusInterval = setInterval(updateOnlineStatus, 5 * 60 * 1000);
    
    return () => clearInterval(statusInterval);
  }, []);

  const updateOnlineStatus = async () => {
    try {
      await fetch(`${API}/me/online-status`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
    } catch (error) {
      console.error('Error updating online status:', error);
    }
  };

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

  // WebSocket connection for real-time messaging
  useEffect(() => {
    const connectWebSocket = () => {
      try {
        const wsUrl = BACKEND_URL.replace('https://', 'wss://').replace('http://', 'ws://');
        const ws = new WebSocket(`${wsUrl}/ws/${user.id}`);
        
        ws.onopen = () => {
          console.log('WebSocket connected');
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'new_message') {
              const message = data.data;
              
              // Add message to current chat if it matches
              if (selectedChat && message.chat_id === selectedChat.id) {
                setMessages(prev => [...prev, message]);
              } else {
                // Show notification for messages in other chats
                const senderName = message.sender_username || 'Someone';
                showChatNotification(
                  senderName, 
                  message.content,
                  () => {
                    // Focus the window when notification is clicked
                    window.focus();
                  }
                );
                setNotificationCount(prev => prev + 1);
              }
              
              // Refresh chat list
              loadChats();
            }
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        };

        ws.onclose = () => {
          console.log('WebSocket disconnected, attempting to reconnect...');
          // Reconnect after 3 seconds
          setTimeout(connectWebSocket, 3000);
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
        };

        return ws;
      } catch (error) {
        console.error('Failed to create WebSocket connection:', error);
        return null;
      }
    };

    const ws = connectWebSocket();
    
    return () => {
      if (ws) {
        ws.close();
      }
    };
  }, [user.id, selectedChat, BACKEND_URL]);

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

  const handleReply = (message) => {
    setReplyTo(message);
  };

  const cancelReply = () => {
    setReplyTo(null);
  };

  const handleEditMessage = async (messageId, newContent) => {
    try {
      const response = await fetch(`${API}/messages/${messageId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ content: newContent })
      });

      if (response.ok) {
        // Update message in local state
        setMessages(prev => 
          prev.map(msg => 
            msg.id === messageId 
              ? { ...msg, content: newContent, is_edited: true }
              : msg
          )
        );
      }
    } catch (error) {
      console.error('Error editing message:', error);
    }
  };

  const handleSendMedia = async (file, caption) => {
    if (!selectedChat) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('chat_id', selectedChat.id);
    if (caption) formData.append('caption', caption);

    try {
      const response = await fetch(`${API}/messages/media`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData
      });

      if (response.ok) {
        const message = await response.json();
        setMessages(prev => [...prev, {
          ...message,
          sender_username: currentUser.username
        }]);
        loadChats();
      }
    } catch (error) {
      console.error('Error sending media:', error);
      throw error;
    }
  };

  const startCall = (type) => {
    setCallType(type);
    setShowCallInterface(true);
  };

  const handleUnsendMessage = async (messageId) => {
    try {
      const response = await fetch(`${API}/messages/${messageId}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });

      if (response.ok) {
        // Remove message from local state
        setMessages(prev => prev.filter(msg => msg.id !== messageId));
        loadChats(); // Refresh chat list
      }
    } catch (error) {
      console.error('Error unsending message:', error);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChat) return;

    const messageText = newMessage.trim();
    setNewMessage('');
    setLoading(true);

    try {
      const messageData = {
        chat_id: selectedChat.id,
        content: messageText
      };

      // Add reply information if replying to a message
      if (replyTo) {
        messageData.reply_to = {
          id: replyTo.id,
          content: replyTo.content,
          sender_username: replyTo.sender_username
        };
      }

      const response = await fetch(`${API}/messages`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(messageData)
      });

      if (response.ok) {
        const message = await response.json();
        setMessages(prev => [...prev, {
          ...message,
          sender_username: user.username,
          reply_to: replyTo
        }]);
        loadChats(); // Refresh chat list to update last message
        setReplyTo(null); // Clear reply after sending
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setNewMessage(messageText); // Restore message on error
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (timestamp) => {
    const now = new Date();
    const messageTime = new Date(timestamp);
    
    // Check if it's today
    const isToday = now.toDateString() === messageTime.toDateString();
    if (isToday) {
      return messageTime.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      });
    }
    
    // Check if it's yesterday
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = yesterday.toDateString() === messageTime.toDateString();
    if (isYesterday) {
      return 'Yesterday';
    }
    
    // Check if it's this week (within 7 days)
    const daysDiff = Math.floor((now - messageTime) / (1000 * 60 * 60 * 24));
    if (daysDiff < 7) {
      return messageTime.toLocaleDateString('en-US', { weekday: 'short' });
    }
    
    // For older messages, show date
    return messageTime.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const formatMessageTime = (timestamp) => {
    const messageTime = new Date(timestamp);
    return messageTime.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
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
              <div>
                <h1 className="text-white font-bold text-lg">LoveChat</h1>
                <LiveDateTime className="text-white/80 text-xs" />
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="relative">
                <Bell className="w-5 h-5 text-white" />
                {notificationCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {notificationCount > 9 ? '9+' : notificationCount}
                  </span>
                )}
              </div>
              <button
                onClick={() => window.location.href = '/profile'}
                className="text-white text-sm hover:text-pink-200 transition-colors"
              >
                {currentUser.username}
              </button>
              <ProfilePictureUpload 
                user={currentUser} 
                onUpdate={setCurrentUser}
              />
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
          <button
            onClick={() => window.location.href = '/search'}
            className="romantic-input w-full pl-10 pr-4 py-2 text-sm text-left text-pink-400 hover:text-pink-600 transition-colors relative"
          >
            <Search className="absolute left-3 top-2.5 w-4 h-4" />
            Search for someone special...
          </button>
          {/* Search button redirects to dedicated search page */}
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
                  setNotificationCount(0); // Clear notifications when viewing chat
                }}
                className={`w-full p-4 text-left hover:bg-pink-50 flex items-center space-x-3 border-b border-pink-50 transition-colors ${
                  selectedChat?.id === chat.id ? 'bg-pink-50 border-l-4 border-l-pink-500' : ''
                }`}
              >
                <UserAvatar 
                  user={chat.type === 'group' ? null : { username: chat.display_name, profile_picture: chat.participant_profile_picture }}
                  isGroup={chat.type === 'group'}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <p className="font-medium text-gray-800 truncate">{chat.display_name}</p>
                      {chat.type === 'individual' && (
                        <div className={`w-2 h-2 rounded-full ${chat.is_online ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                      )}
                    </div>
                    {chat.last_message_at && (
                      <span className="text-xs text-pink-400">
                        {formatTime(chat.last_message_at)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    {chat.last_message && (
                      <p className="text-sm text-pink-600/70 truncate">{chat.last_message}</p>
                    )}
                    {chat.type === 'individual' && (
                      <span className="text-xs text-gray-500">
                        {chat.is_online ? 'Online' : `Last seen ${formatTime(chat.last_seen)}`}
                      </span>
                    )}
                  </div>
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
                <UserAvatar 
                  user={selectedChat.type === 'group' ? null : { username: selectedChat.display_name, profile_picture: selectedChat.participant_profile_picture }}
                  isGroup={selectedChat.type === 'group'}
                />
                <div className="flex-1">
                  <h2 className="font-medium text-gray-800">{selectedChat.display_name}</h2>
                  {selectedChat.type === 'group' ? (
                    <p className="text-sm text-pink-600/70">
                      {selectedChat.participants.length} members
                    </p>
                  ) : (
                    <OnlineStatus 
                      user={selectedChat.participant_data} 
                      size="small" 
                    />
                  )}
                </div>
                
                {/* Call Buttons */}
                {selectedChat.type === 'individual' && (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => startCall('audio')}
                      className="p-2 hover:bg-pink-50 rounded-full transition-colors text-pink-600"
                      title="Audio Call"
                    >
                      <Phone className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => startCall('video')}
                      className="p-2 hover:bg-pink-50 rounded-full transition-colors text-pink-600"
                      title="Video Call"
                    >
                      <Video className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message, index) => {
                const isOwn = message.sender_id === user.id;
                return (
                  <div key={message.id} data-testid={`message-${index}`}>
                    <MessageBubble
                      message={message}
                      isOwn={isOwn}
                      user={user}
                      onReply={handleReply}
                      onEdit={handleEditMessage}
                      onUnsend={handleUnsendMessage}
                      formatMessageTime={formatMessageTime}
                    />
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="border-t border-pink-100 bg-white">
              {/* Reply Preview */}
              {replyTo && (
                <div className="px-4 py-2 bg-pink-50 border-b border-pink-100">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-pink-600 font-medium">
                        Replying to {replyTo.sender_username}
                      </div>
                      <div className="text-sm text-pink-800 truncate">
                        {replyTo.content}
                      </div>
                    </div>
                    <button
                      onClick={cancelReply}
                      className="text-pink-400 hover:text-pink-600 ml-2"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
              
              <div className="p-4">
                <form onSubmit={sendMessage} className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowMediaUpload(true)}
                    className="p-2 hover:bg-pink-50 rounded-full transition-colors text-pink-600"
                    title="Send Photo/Video"
                  >
                    <Paperclip className="w-5 h-5" />
                  </button>
                  
                  <input
                    data-testid="message-input"
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder={replyTo ? "Reply to this message..." : "Type a loving message..."}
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

      {/* Media Upload Modal */}
      {showMediaUpload && (
        <MediaUpload
          onSendMedia={handleSendMedia}
          onClose={() => setShowMediaUpload(false)}
        />
      )}

      {/* Call Interface */}
      {showCallInterface && (
        <CallInterface
          isOpen={showCallInterface}
          callType={callType}
          recipientName={selectedChat?.display_name || 'Unknown'}
          onEndCall={() => setShowCallInterface(false)}
          onAccept={() => console.log('Call accepted')}
          onDecline={() => setShowCallInterface(false)}
        />
      )}
    </div>
  );
};

export default ChatDashboard;