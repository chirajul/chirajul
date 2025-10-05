import React, { useState } from 'react';
import { useSwipeable } from 'react-swipeable';
import { Reply, X, Edit2, Check, MoreVertical, Trash2 } from 'lucide-react';

const MessageBubble = ({ message, isOwn, user, onReply, formatMessageTime, onEdit, onUnsend }) => {
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [showReplyIcon, setShowReplyIcon] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(message.content);
  const [showMenu, setShowMenu] = useState(false);

  const handleEdit = () => {
    if (isEditing && editedContent.trim() !== message.content) {
      onEdit(message.id, editedContent.trim());
    }
    setIsEditing(!isEditing);
    setShowMenu(false);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setEditedContent(message.content);
    setShowMenu(false);
  };

  const handlers = useSwipeable({
    onSwiping: (eventData) => {
      if (!isOwn && eventData.dir === 'Right') {
        const offset = Math.min(eventData.deltaX * 0.5, 60);
        setSwipeOffset(offset);
        setShowReplyIcon(offset > 30);
      }
    },
    onSwipedRight: (eventData) => {
      if (!isOwn && eventData.deltaX > 60) {
        onReply(message);
      }
      setSwipeOffset(0);
      setShowReplyIcon(false);
    },
    onSwiped: () => {
      setSwipeOffset(0);
      setShowReplyIcon(false);
    },
    trackMouse: true,
    trackTouch: true
  });

  return (
    <div 
      {...handlers}
      className={`flex ${isOwn ? 'justify-end' : 'justify-start'} relative`}
    >
      {/* Reply Icon for swipe */}
      {!isOwn && showReplyIcon && (
        <div className="absolute left-2 top-1/2 transform -translate-y-1/2 text-pink-400">
          <Reply className="w-5 h-5" />
        </div>
      )}
      
      <div 
        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg transition-transform ${
          isOwn ? 'chat-bubble-sent' : 'chat-bubble-received'
        }`}
        style={{ 
          transform: `translateX(${swipeOffset}px)`,
          transition: swipeOffset === 0 ? 'transform 0.2s ease-out' : 'none'
        }}
      >
        {/* Reply to message indicator */}
        {message.reply_to && (
          <div className={`text-xs mb-2 p-2 rounded ${
            isOwn ? 'bg-pink-400 bg-opacity-20' : 'bg-pink-100'
          }`}>
            <div className="font-medium text-pink-700">Replying to:</div>
            <div className="truncate opacity-75">{message.reply_to.content}</div>
          </div>
        )}
        
        {/* Sender name for group chats */}
        {!isOwn && message.sender_username && (
          <p className="text-xs font-medium mb-1">{message.sender_username}</p>
        )}
        
        {/* Message content */}
        <div className="relative">
          {isEditing ? (
            <div className="space-y-2">
              <input
                type="text"
                value={editedContent}
                onChange={(e) => setEditedContent(e.target.value)}
                className="w-full bg-transparent border border-pink-300 rounded px-2 py-1 text-sm focus:outline-none focus:border-pink-500"
                onKeyPress={(e) => e.key === 'Enter' && handleEdit()}
                autoFocus
              />
              <div className="flex space-x-2">
                <button onClick={handleEdit} className="text-green-600 hover:text-green-700">
                  <Check className="w-4 h-4" />
                </button>
                <button onClick={cancelEdit} className="text-red-600 hover:text-red-700">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-start justify-between">
              <p className="text-sm pr-2">{message.content}</p>
              {isOwn && (
                <div className="relative">
                  <button
                    onClick={() => setShowMenu(!showMenu)}
                    className="text-pink-200 hover:text-white transition-colors"
                  >
                    <MoreVertical className="w-3 h-3" />
                  </button>
                  {showMenu && (
                    <div className="absolute right-0 top-5 bg-white rounded shadow-lg border py-1 z-10">
                      <button
                        onClick={() => {
                          setIsEditing(true);
                          setShowMenu(false);
                        }}
                        className="flex items-center space-x-2 px-3 py-1 hover:bg-pink-50 text-gray-700 w-full text-left"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span className="text-xs">Edit</span>
                      </button>
                      <button
                        onClick={() => {
                          onUnsend(message.id);
                          setShowMenu(false);
                        }}
                        className="flex items-center space-x-2 px-3 py-1 hover:bg-red-50 text-red-600 w-full text-left"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span className="text-xs">Unsend</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        
        {/* Timestamp */}
        <div className="flex items-center justify-between mt-1">
          <p className={`text-xs ${isOwn ? 'text-pink-100' : 'text-pink-400'}`}>
            {formatMessageTime(message.timestamp)}
            {message.is_edited && <span className="ml-1 opacity-75">(edited)</span>}
          </p>
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;