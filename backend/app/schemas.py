from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


# Auth
class UserRegister(BaseModel):
    email: str
    name: str
    password: str


class UserLogin(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: str
    email: str
    name: str
    role: str
    created_at: datetime
    query_count: int = 0

    model_config = {"from_attributes": True}


class UserCreate(BaseModel):
    email: str
    name: str
    password: str
    role: str = "user"


class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    password: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# Documents
class DocumentOut(BaseModel):
    id: str
    filename: str
    title: str
    content_type: str
    chunk_count: int
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


# Q&A
class AskRequest(BaseModel):
    question: str


class Citation(BaseModel):
    filename: str
    chunk_index: int
    similarity: float
    excerpt: Optional[str] = None


class AskResponse(BaseModel):
    answer: str
    citations: list[Citation]
    grounded: bool
    confidence: str
