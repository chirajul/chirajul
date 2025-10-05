import React, { useState, useRef } from 'react';
import { Camera, Image, Video, X, Send } from 'lucide-react';

const MediaUpload = ({ onSendMedia, onClose }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef();
  const videoRef = useRef();

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Check file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      alert('File size must be less than 10MB');
      return;
    }

    setSelectedFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onload = (event) => {
      setPreview(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async () => {
    if (!selectedFile) return;

    setLoading(true);
    try {
      await onSendMedia(selectedFile, caption);
      onClose();
    } catch (error) {
      console.error('Error sending media:', error);
      alert('Failed to send media');
    } finally {
      setLoading(false);
    }
  };

  const isVideo = selectedFile?.type.startsWith('video/');
  const isImage = selectedFile?.type.startsWith('image/');

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-pink-100">
          <h3 className="font-semibold text-pink-700">Send Media</h3>
          <button onClick={onClose} className="text-pink-400 hover:text-pink-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          {!selectedFile ? (
            /* File Selection */
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => {
                    fileInputRef.current.accept = "image/*";
                    fileInputRef.current.click();
                  }}
                  className="flex flex-col items-center p-6 border-2 border-dashed border-pink-300 rounded-lg hover:border-pink-400 transition-colors"
                >
                  <Image className="w-8 h-8 text-pink-500 mb-2" />
                  <span className="text-sm text-pink-600 font-medium">Photos</span>
                </button>
                
                <button
                  onClick={() => {
                    fileInputRef.current.accept = "video/*";
                    fileInputRef.current.click();
                  }}
                  className="flex flex-col items-center p-6 border-2 border-dashed border-pink-300 rounded-lg hover:border-pink-400 transition-colors"
                >
                  <Video className="w-8 h-8 text-pink-500 mb-2" />
                  <span className="text-sm text-pink-600 font-medium">Videos</span>
                </button>
              </div>
              
              <button
                onClick={() => {
                  fileInputRef.current.accept = "image/*";
                  fileInputRef.current.capture = "environment";
                  fileInputRef.current.click();
                }}
                className="w-full flex items-center justify-center space-x-2 p-3 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors"
              >
                <Camera className="w-5 h-5" />
                <span>Take Photo</span>
              </button>
            </div>
          ) : (
            /* Preview and Send */
            <div className="space-y-4">
              {/* Media Preview */}
              <div className="relative bg-gray-100 rounded-lg overflow-hidden">
                {isImage && (
                  <img
                    src={preview}
                    alt="Preview"
                    className="w-full max-h-64 object-contain"
                  />
                )}
                {isVideo && (
                  <video
                    ref={videoRef}
                    src={preview}
                    controls
                    className="w-full max-h-64"
                  />
                )}
                
                <button
                  onClick={() => {
                    setSelectedFile(null);
                    setPreview(null);
                    setCaption('');
                  }}
                  className="absolute top-2 right-2 bg-black bg-opacity-50 text-white rounded-full p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Caption */}
              <div>
                <input
                  type="text"
                  placeholder="Add a caption..."
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="romantic-input w-full px-3 py-2 text-sm"
                />
              </div>

              {/* Send Button */}
              <button
                onClick={handleSend}
                disabled={loading}
                className="romantic-button w-full py-3 text-white rounded-lg disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <div className="romantic-spinner"></div>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Send {isVideo ? 'Video' : 'Photo'}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MediaUpload;