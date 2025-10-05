import React, { useState, useRef, useEffect } from 'react';
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff, User } from 'lucide-react';

const CallInterface = ({ isOpen, callType, recipientName, onEndCall, onAccept, onDecline, isIncoming = false }) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(callType === 'video');
  const [callStatus, setCallStatus] = useState(isIncoming ? 'incoming' : 'calling');
  const [callDuration, setCallDuration] = useState(0);
  const localVideoRef = useRef();
  const remoteVideoRef = useRef();
  const callStartTime = useRef(null);

  useEffect(() => {
    let interval;
    if (callStatus === 'connected') {
      callStartTime.current = Date.now();
      interval = setInterval(() => {
        setCallDuration(Math.floor((Date.now() - callStartTime.current) / 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [callStatus]);

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAccept = () => {
    setCallStatus('connected');
    onAccept();
  };

  const handleEndCall = () => {
    setCallStatus('ended');
    onEndCall();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50">
      <div className="bg-gradient-to-b from-pink-900 to-purple-900 rounded-2xl p-6 max-w-md w-full mx-4 text-white">
        {/* Call Header */}
        <div className="text-center mb-8">
          <div className="w-24 h-24 bg-gradient-to-r from-pink-400 to-purple-400 rounded-full flex items-center justify-center mx-auto mb-4">
            <User className="w-12 h-12" />
          </div>
          
          <h2 className="text-xl font-semibold mb-2">{recipientName}</h2>
          
          <p className="text-pink-200 text-sm">
            {callStatus === 'incoming' && 'Incoming call...'}
            {callStatus === 'calling' && 'Calling...'}
            {callStatus === 'connected' && formatDuration(callDuration)}
            {callStatus === 'ended' && 'Call ended'}
          </p>
        </div>

        {/* Video Container (if video call) */}
        {callType === 'video' && callStatus === 'connected' && (
          <div className="relative mb-6 bg-black rounded-lg overflow-hidden h-64">
            {/* Remote Video */}
            <video
              ref={remoteVideoRef}
              className="w-full h-full object-cover"
              autoPlay
              playsInline
            />
            
            {/* Local Video (Picture in Picture) */}
            {isVideoOn && (
              <div className="absolute top-4 right-4 w-20 h-28 bg-gray-800 rounded-lg overflow-hidden">
                <video
                  ref={localVideoRef}
                  className="w-full h-full object-cover"
                  autoPlay
                  playsInline
                  muted
                />
              </div>
            )}
            
            {!isVideoOn && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                <VideoOff className="w-12 h-12 text-gray-400" />
              </div>
            )}
          </div>
        )}

        {/* Call Controls */}
        <div className="flex justify-center space-x-4">
          {callStatus === 'incoming' && (
            <>
              {/* Accept Call */}
              <button
                onClick={handleAccept}
                className="bg-green-500 hover:bg-green-600 rounded-full p-4 transition-colors"
              >
                {callType === 'video' ? (
                  <Video className="w-6 h-6" />
                ) : (
                  <Phone className="w-6 h-6" />
                )}
              </button>
              
              {/* Decline Call */}
              <button
                onClick={onDecline}
                className="bg-red-500 hover:bg-red-600 rounded-full p-4 transition-colors"
              >
                <PhoneOff className="w-6 h-6" />
              </button>
            </>
          )}

          {(callStatus === 'calling' || callStatus === 'connected') && (
            <>
              {/* Mute Toggle */}
              <button
                onClick={() => setIsMuted(!isMuted)}
                className={`rounded-full p-4 transition-colors ${
                  isMuted ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-600 hover:bg-gray-700'
                }`}
              >
                {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
              </button>

              {/* Video Toggle (if video call) */}
              {callType === 'video' && (
                <button
                  onClick={() => setIsVideoOn(!isVideoOn)}
                  className={`rounded-full p-4 transition-colors ${
                    !isVideoOn ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-600 hover:bg-gray-700'
                  }`}
                >
                  {isVideoOn ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
                </button>
              )}

              {/* End Call */}
              <button
                onClick={handleEndCall}
                className="bg-red-500 hover:bg-red-600 rounded-full p-4 transition-colors"
              >
                <PhoneOff className="w-6 h-6" />
              </button>
            </>
          )}
        </div>

        {/* Additional Info */}
        <div className="text-center mt-6 text-pink-200 text-xs">
          {callStatus === 'calling' && 'Connecting...'}
          {callStatus === 'connected' && `${callType} call in progress`}
        </div>
      </div>
    </div>
  );
};

export default CallInterface;