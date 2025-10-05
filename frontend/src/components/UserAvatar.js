import React from 'react';
import { User, Users } from 'lucide-react';

const UserAvatar = ({ user, size = "w-10 h-10", isGroup = false }) => {
  if (isGroup) {
    return (
      <div className={`${size} bg-gradient-to-r from-pink-400 to-purple-400 rounded-full flex items-center justify-center text-white font-medium`}>
        <Users className="w-1/2 h-1/2" />
      </div>
    );
  }

  if (user?.profile_picture) {
    return (
      <img
        src={user.profile_picture}
        alt={user.username}
        className={`${size} rounded-full object-cover border-2 border-pink-200`}
      />
    );
  }

  return (
    <div className={`${size} bg-gradient-to-r from-pink-400 to-purple-400 rounded-full flex items-center justify-center text-white font-medium`}>
      {user?.username ? user.username[0].toUpperCase() : <User className="w-1/2 h-1/2" />}
    </div>
  );
};

export default UserAvatar;