import React, { useState } from 'react';
import { useSwipeable } from 'react-swipeable';
import { Reply, X, Edit2, Check, MoreVertical } from 'lucide-react';

const MessageBubble = ({ message, isOwn, user, onReply, formatMessageTime, onEdit }) => {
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
        <p className="text-sm">{message.content}</p>
        
        {/* Timestamp */}
        <p className={`text-xs mt-1 ${isOwn ? 'text-pink-100' : 'text-pink-400'}`}>
          {formatMessageTime(message.timestamp)}
        </p>
      </div>
    </div>
  );
};

export default MessageBubble;