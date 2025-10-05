import React from 'react';

const OnlineStatus = ({ user, size = "small" }) => {
  if (!user) return null;

  const getLastSeenText = (lastSeen) => {
    const now = new Date();
    const lastSeenDate = new Date(lastSeen);
    const diffMinutes = Math.floor((now - lastSeenDate) / (1000 * 60));
    
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return lastSeenDate.toLocaleDateString();
  };

  const isOnline = user.is_online;
  const statusText = isOnline ? 'Online' : `Last seen ${getLastSeenText(user.last_seen)}`;
  
  if (size === "small") {
    return (
      <div className="flex items-center space-x-1">
        <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-gray-400'}`}></div>
        <span className={`text-xs ${isOnline ? 'text-green-600' : 'text-gray-500'}`}>
          {statusText}
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2">
      <div className={`w-3 h-3 rounded-full ${isOnline ? 'bg-green-500' : 'bg-gray-400'}`}></div>
      <span className={`text-sm ${isOnline ? 'text-green-600' : 'text-gray-500'}`}>
        {statusText}
      </span>
    </div>
  );
};

export default OnlineStatus;