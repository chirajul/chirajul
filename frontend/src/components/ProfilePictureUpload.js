import React, { useState, useRef } from 'react';
import { Camera, Upload, X, Check, User } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ProfilePictureUpload = ({ user, onUpdate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [croppedImage, setCroppedImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef();

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        alert('Image size should be less than 5MB');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        setSelectedImage(event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const cropImage = (imageDataURL) => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        // Set canvas size to square (200x200)
        canvas.width = 200;
        canvas.height = 200;
        
        // Calculate crop dimensions to get square from center
        const size = Math.min(img.width, img.height);
        const startX = (img.width - size) / 2;
        const startY = (img.height - size) / 2;
        
        // Draw cropped image
        ctx.drawImage(
          img,
          startX, startY, size, size,  // Source rectangle
          0, 0, 200, 200                // Destination rectangle
        );
        
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      
      img.src = imageDataURL;
    });
  };

  const handleImageProcess = async () => {
    if (!selectedImage) return;
    
    try {
      const croppedDataURL = await cropImage(selectedImage);
      setCroppedImage(croppedDataURL);
    } catch (error) {
      console.error('Error processing image:', error);
      alert('Error processing image');
    }
  };

  const handleUpload = async () => {
    if (!croppedImage) return;

    setUploading(true);
    try {
      const response = await fetch(`${API}/me/profile-picture`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          profile_picture: croppedImage
        })
      });

      if (response.ok) {
        const updatedUser = await response.json();
        onUpdate(updatedUser);
        setIsOpen(false);
        setSelectedImage(null);
        setCroppedImage(null);
        alert('Profile picture updated successfully!');
      } else {
        throw new Error('Failed to update profile picture');
      }
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      alert('Failed to update profile picture');
    } finally {
      setUploading(false);
    }
  };

  const ProfileAvatar = ({ src, size = "w-10 h-10", showCamera = false }) => (
    <div className={`${size} relative group`}>
      {src ? (
        <img
          src={src}
          alt="Profile"
          className={`${size} rounded-full object-cover border-2 border-pink-200`}
        />
      ) : (
        <div className={`${size} bg-gradient-to-r from-pink-400 to-purple-400 rounded-full flex items-center justify-center text-white font-medium`}>
          <User className="w-1/2 h-1/2" />
        </div>
      )}
      
      {showCamera && (
        <button
          onClick={() => setIsOpen(true)}
          className="absolute -bottom-1 -right-1 bg-pink-500 text-white rounded-full p-1 shadow-lg hover:bg-pink-600 transition-colors"
        >
          <Camera className="w-4 h-4" />
        </button>
      )}
    </div>
  );

  return (
    <>
      <ProfileAvatar src={user.profile_picture} showCamera={true} />

      {/* Upload Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="romantic-card rounded-2xl p-6 max-w-md w-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-pink-700">Update Profile Picture</h3>
              <button
                onClick={() => {
                  setIsOpen(false);
                  setSelectedImage(null);
                  setCroppedImage(null);
                }}
                className="text-pink-400 hover:text-pink-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {!selectedImage ? (
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  
                  <button
                    onClick={() => fileInputRef.current.click()}
                    className="w-full border-2 border-dashed border-pink-300 rounded-lg p-8 text-center hover:border-pink-400 transition-colors"
                  >
                    <Upload className="w-8 h-8 text-pink-400 mx-auto mb-2" />
                    <p className="text-pink-600 font-medium">Choose Profile Picture</p>
                    <p className="text-sm text-pink-500 mt-1">PNG, JPG up to 5MB</p>
                  </button>
                </div>
              ) : !croppedImage ? (
                <div>
                  <div className="text-center mb-4">
                    <img
                      src={selectedImage}
                      alt="Selected"
                      className="max-w-full max-h-48 mx-auto rounded-lg"
                    />
                  </div>
                  
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setSelectedImage(null)}
                      className="flex-1 px-4 py-2 border border-pink-300 text-pink-600 rounded-lg hover:bg-pink-50 transition-colors"
                    >
                      Choose Different
                    </button>
                    <button
                      onClick={handleImageProcess}
                      className="flex-1 romantic-button px-4 py-2 text-white rounded-lg"
                    >
                      Crop & Continue
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-center mb-4">
                    <img
                      src={croppedImage}
                      alt="Cropped"
                      className="w-32 h-32 mx-auto rounded-full object-cover border-2 border-pink-200"
                    />
                    <p className="text-sm text-pink-600 mt-2">Perfect! Ready to upload</p>
                  </div>
                  
                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        setSelectedImage(null);
                        setCroppedImage(null);
                      }}
                      className="flex-1 px-4 py-2 border border-pink-300 text-pink-600 rounded-lg hover:bg-pink-50 transition-colors"
                    >
                      Start Over
                    </button>
                    <button
                      onClick={handleUpload}
                      disabled={uploading}
                      className="flex-1 romantic-button px-4 py-2 text-white rounded-lg disabled:opacity-50 flex items-center justify-center space-x-2"
                    >
                      {uploading ? (
                        <div className="romantic-spinner w-4 h-4"></div>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Upload</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ProfilePictureUpload;