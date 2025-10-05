from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, WebSocket, WebSocketDisconnect
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from jose import JWTError, jwt
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Set
import uuid
from datetime import datetime, timedelta
import json


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
SECRET_KEY = os.environ.get("SECRET_KEY", "your-secret-key-here-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30 * 24 * 60  # 30 days

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=12)
security = HTTPBearer()

# Create the main app without a prefix
app = FastAPI(title="Romantic Chat API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# WebSocket Connection Manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.user_rooms: Dict[str, Set[str]] = {}

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        if user_id not in self.user_rooms:
            self.user_rooms[user_id] = set()

    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        if user_id in self.user_rooms:
            del self.user_rooms[user_id]

    async def send_personal_message(self, message: str, user_id: str):
        if user_id in self.active_connections:
            websocket = self.active_connections[user_id]
            await websocket.send_text(message)

    async def broadcast_to_room(self, message: str, room_id: str, exclude_user: Optional[str] = None):
        # Get all users in this room
        chat = await db.chats.find_one({"id": room_id})
        if chat:
            for participant_id in chat['participants']:
                if participant_id != exclude_user and participant_id in self.active_connections:
                    websocket = self.active_connections[participant_id]
                    await websocket.send_text(message)

manager = ConnectionManager()

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: Optional[str] = None
    password_hash: str
    profile_picture: Optional[str] = None  # Base64 encoded image or URL
    followers: List[str] = Field(default_factory=list)  # List of user IDs following this user
    following: List[str] = Field(default_factory=list)  # List of user IDs this user follows
    is_online: bool = Field(default=False)
    last_seen: datetime = Field(default_factory=datetime.utcnow)
    created_at: datetime = Field(default_factory=datetime.utcnow)

class UserCreate(BaseModel):
    username: str
    email: Optional[str] = None
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: str
    username: str
    email: Optional[str] = None
    profile_picture: Optional[str] = None
    followers_count: int = 0
    following_count: int = 0
    is_following: Optional[bool] = None  # Whether current user follows this user
    is_online: Optional[bool] = None
    last_seen: datetime
    created_at: datetime

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class Chat(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: str  # 'individual' or 'group'
    participants: List[str]
    name: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    last_message: Optional[str] = None
    last_message_at: Optional[datetime] = None

class ChatCreate(BaseModel):
    type: str
    participants: List[str]
    name: Optional[str] = None

class ReplyTo(BaseModel):
    id: str
    content: str
    sender_username: str

class Message(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    chat_id: str
    sender_id: str
    content: str
    media_url: Optional[str] = None
    media_type: Optional[str] = None  # 'image' or 'video'
    is_edited: bool = Field(default=False)
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    status: str = "sent"  # sent, delivered, read
    reply_to: Optional[ReplyTo] = None

class MessageCreate(BaseModel):
    chat_id: str
    content: str
    reply_to: Optional[ReplyTo] = None

# Auth functions
def verify_password(plain_password, hashed_password):
    # Truncate password to 72 bytes for bcrypt
    if len(plain_password.encode('utf-8')) > 72:
        plain_password = plain_password.encode('utf-8')[:72].decode('utf-8', errors='ignore')
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    # Truncate password to 72 bytes for bcrypt
    if len(password.encode('utf-8')) > 72:
        password = password.encode('utf-8')[:72].decode('utf-8', errors='ignore')
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"id": user_id})
    if user is None:
        raise credentials_exception
    return User(**user)

# Health Check Route
@api_router.get("/")
async def root():
    return {"message": "LoveChat API is running", "status": "healthy"}

# Authentication Routes
@api_router.post("/register", response_model=Token)
async def register(user_data: UserCreate):
    # Check if username already exists
    existing_user = await db.users.find_one({"username": user_data.username})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already registered"
        )
    
    # Create user
    hashed_password = get_password_hash(user_data.password)
    user = User(
        username=user_data.username, 
        email=user_data.email,
        password_hash=hashed_password
    )
    await db.users.insert_one(user.dict())
    
    # Create access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.id}, expires_delta=access_token_expires
    )
    
    user_response = UserResponse(**user.dict())
    return {"access_token": access_token, "token_type": "bearer", "user": user_response}

@api_router.post("/login", response_model=Token)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"username": user_data.username})
    if not user or not verify_password(user_data.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Update last seen
    await db.users.update_one(
        {"id": user["id"]}, 
        {"$set": {"last_seen": datetime.utcnow()}}
    )
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["id"]}, expires_delta=access_token_expires
    )
    
    user_response = UserResponse(**user)
    return {"access_token": access_token, "token_type": "bearer", "user": user_response}

@api_router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserResponse(**current_user.dict())

class ProfilePictureUpdate(BaseModel):
    profile_picture: str  # Base64 encoded image

@api_router.put("/me/profile-picture", response_model=UserResponse)
async def update_profile_picture(
    profile_data: ProfilePictureUpdate,
    current_user: User = Depends(get_current_user)
):
    # Update user's profile picture
    await db.users.update_one(
        {"id": current_user.id},
        {"$set": {"profile_picture": profile_data.profile_picture}}
    )
    
    # Get updated user
    updated_user = await db.users.find_one({"id": current_user.id})
    user_response = UserResponse(**updated_user)
    user_response.followers_count = len(updated_user.get('followers', []))
    user_response.following_count = len(updated_user.get('following', []))
    return user_response

class UsernameUpdate(BaseModel):
    username: str

@api_router.put("/me/username", response_model=UserResponse)
async def update_username(
    username_data: UsernameUpdate,
    current_user: User = Depends(get_current_user)
):
    # Check if username is already taken
    existing_user = await db.users.find_one({
        "username": username_data.username,
        "id": {"$ne": current_user.id}
    })
    if existing_user:
        raise HTTPException(400, "Username already taken")
    
    # Update username
    await db.users.update_one(
        {"id": current_user.id},
        {"$set": {"username": username_data.username}}
    )
    
    # Get updated user
    updated_user = await db.users.find_one({"id": current_user.id})
    user_response = UserResponse(**updated_user)
    user_response.followers_count = len(updated_user.get('followers', []))
    user_response.following_count = len(updated_user.get('following', []))
    return user_response

@api_router.post("/me/online-status")
async def update_online_status(current_user: User = Depends(get_current_user)):
    # Update last seen and online status
    await db.users.update_one(
        {"id": current_user.id},
        {
            "$set": {
                "last_seen": datetime.utcnow(),
                "is_online": True
            }
        }
    )
    return {"message": "Online status updated"}

@api_router.post("/users/{user_id}/follow")
async def follow_user(user_id: str, current_user: User = Depends(get_current_user)):
    if user_id == current_user.id:
        raise HTTPException(400, "Cannot follow yourself")
    
    # Check if target user exists
    target_user = await db.users.find_one({"id": user_id})
    if not target_user:
        raise HTTPException(404, "User not found")
    
    # Add to following list if not already following
    if user_id not in current_user.following:
        await db.users.update_one(
            {"id": current_user.id},
            {"$addToSet": {"following": user_id}}
        )
        
        # Add to target user's followers list
        await db.users.update_one(
            {"id": user_id},
            {"$addToSet": {"followers": current_user.id}}
        )
    
    return {"message": "User followed successfully"}

@api_router.post("/users/{user_id}/unfollow")
async def unfollow_user(user_id: str, current_user: User = Depends(get_current_user)):
    if user_id == current_user.id:
        raise HTTPException(400, "Cannot unfollow yourself")
    
    # Remove from following list
    await db.users.update_one(
        {"id": current_user.id},
        {"$pull": {"following": user_id}}
    )
    
    # Remove from target user's followers list
    await db.users.update_one(
        {"id": user_id},
        {"$pull": {"followers": current_user.id}}
    )
    
    return {"message": "User unfollowed successfully"}

@api_router.get("/users/{user_id}/followers")
async def get_followers(user_id: str, current_user: User = Depends(get_current_user)):
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(404, "User not found")
    
    followers = await db.users.find({
        "id": {"$in": user.get('followers', [])}
    }).to_list(length=None)
    
    return [UserResponse(**follower) for follower in followers]

@api_router.get("/users/{user_id}/following")
async def get_following(user_id: str, current_user: User = Depends(get_current_user)):
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(404, "User not found")
    
    following = await db.users.find({
        "id": {"$in": user.get('following', [])}
    }).to_list(length=None)
    
    return [UserResponse(**following_user) for following_user in following]

# User Search Routes
@api_router.get("/users/search")
async def search_users(q: str, current_user: User = Depends(get_current_user)):
    if len(q) < 2:
        return []
    
    users = await db.users.find({
        "username": {"$regex": q, "$options": "i"},
        "id": {"$ne": current_user.id}
    }).limit(10).to_list(length=10)
    
    # Add follow status and counts for each user
    user_responses = []
    for user in users:
        user_response = UserResponse(**user)
        user_response.followers_count = len(user.get('followers', []))
        user_response.following_count = len(user.get('following', []))
        user_response.is_following = user['id'] in current_user.following
        user_response.is_online = user.get('is_online', False)
        user_responses.append(user_response)
    
    return user_responses

# Chat Routes
@api_router.post("/chats")
async def create_chat(chat_data: ChatCreate, current_user: User = Depends(get_current_user)):
    # Ensure current user is in participants
    if current_user.id not in chat_data.participants:
        chat_data.participants.append(current_user.id)
    
    # For individual chats, ensure only 2 participants
    if chat_data.type == "individual" and len(chat_data.participants) != 2:
        raise HTTPException(400, "Individual chats must have exactly 2 participants")
    
    # Check if individual chat already exists
    if chat_data.type == "individual":
        existing_chat = await db.chats.find_one({
            "type": "individual",
            "participants": {"$all": chat_data.participants}
        })
        if existing_chat:
            return Chat(**existing_chat)
    
    chat = Chat(**chat_data.dict())
    await db.chats.insert_one(chat.dict())
    return chat

@api_router.get("/chats")
async def get_chats(current_user: User = Depends(get_current_user)):
    chats = await db.chats.find({
        "participants": current_user.id
    }).sort("last_message_at", -1).to_list(length=None)
    
    # Add participant usernames for display
    chat_list = []
    for chat in chats:
        chat_obj = Chat(**chat)
        
        # Get participant usernames
        participant_users = await db.users.find({
            "id": {"$in": chat["participants"]}
        }).to_list(length=None)
        
        chat_dict = chat_obj.dict()
        chat_dict["participant_usernames"] = [u["username"] for u in participant_users if u["id"] != current_user.id]
        
        # For individual chats, use the other person's username
        if chat["type"] == "individual" and not chat.get("name"):
            other_participants = [u["username"] for u in participant_users if u["id"] != current_user.id]
            chat_dict["display_name"] = other_participants[0] if other_participants else "Unknown"
        else:
            chat_dict["display_name"] = chat.get("name", "Group Chat")
        
        chat_list.append(chat_dict)
    
    return chat_list

@api_router.get("/chats/{chat_id}/messages")
async def get_messages(chat_id: str, current_user: User = Depends(get_current_user)):
    # Verify user is participant
    chat = await db.chats.find_one({"id": chat_id, "participants": current_user.id})
    if not chat:
        raise HTTPException(404, "Chat not found")
    
    messages = await db.messages.find({
        "chat_id": chat_id
    }).sort("timestamp", 1).to_list(length=None)
    
    # Add sender usernames
    message_list = []
    for msg in messages:
        sender = await db.users.find_one({"id": msg["sender_id"]})
        msg_dict = Message(**msg).dict()
        msg_dict["sender_username"] = sender["username"] if sender else "Unknown"
        message_list.append(msg_dict)
    
    return message_list

@api_router.post("/messages")
async def send_message(message_data: MessageCreate, current_user: User = Depends(get_current_user)):
    # Verify user is participant
    chat = await db.chats.find_one({"id": message_data.chat_id, "participants": current_user.id})
    if not chat:
        raise HTTPException(404, "Chat not found")
    
    message = Message(
        chat_id=message_data.chat_id,
        sender_id=current_user.id,
        content=message_data.content,
        reply_to=message_data.reply_to
    )
    
    await db.messages.insert_one(message.dict())
    
    # Update chat last message
    await db.chats.update_one(
        {"id": message_data.chat_id},
        {
            "$set": {
                "last_message": message_data.content,
                "last_message_at": message.timestamp
            }
        }
    )
    
    # Broadcast to WebSocket users
    message_dict = message.dict()
    message_dict["sender_username"] = current_user.username
    # Convert datetime to string for JSON serialization
    message_dict["timestamp"] = message_dict["timestamp"].isoformat()
    await manager.broadcast_to_room(
        json.dumps({
            "type": "new_message",
            "data": message_dict
        }),
        message_data.chat_id,
        exclude_user=current_user.id
    )
    
    return message

@api_router.put("/messages/{message_id}")
async def edit_message(
    message_id: str,
    message_data: dict,
    current_user: User = Depends(get_current_user)
):
    # Find the message
    message = await db.messages.find_one({"id": message_id, "sender_id": current_user.id})
    if not message:
        raise HTTPException(404, "Message not found")
    
    # Update message content
    await db.messages.update_one(
        {"id": message_id},
        {
            "$set": {
                "content": message_data["content"],
                "is_edited": True
            }
        }
    )
    
    return {"message": "Message updated successfully"}

@api_router.delete("/messages/{message_id}")
async def delete_message(
    message_id: str,
    current_user: User = Depends(get_current_user)
):
    # Find the message
    message = await db.messages.find_one({"id": message_id, "sender_id": current_user.id})
    if not message:
        raise HTTPException(404, "Message not found")
    
    # Delete the message
    await db.messages.delete_one({"id": message_id})
    
    return {"message": "Message deleted successfully"}

# WebSocket Route
@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    await manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_text()
            # Handle incoming WebSocket messages if needed
    except WebSocketDisconnect:
        manager.disconnect(user_id)

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
