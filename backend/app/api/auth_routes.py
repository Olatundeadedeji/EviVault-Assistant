from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User
from app.auth import hash_password, verify_password, create_access_token, get_current_user
from app.schemas import UserRegister, UserLogin, TokenResponse, UserOut

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    """Register a new user account.

    Creates a user with a bcrypt-hashed password and returns a JWT token
    for immediate authentication.

    Args:
        payload: Registration data containing email, name, and password.
        db: The SQLAlchemy database session.

    Returns:
        A TokenResponse with the access token and user details.

    Raises:
        HTTPException: 400 if the email is already registered.
    """
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        email=payload.email,
        name=payload.name,
        hashed_password=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": user.id})
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    """Authenticate a user and issue a JWT token.

    Args:
        payload: Login credentials containing email and password.
        db: The SQLAlchemy database session.

    Returns:
        A TokenResponse with the access token and user details.

    Raises:
        HTTPException: 401 if the email or password is incorrect.
    """
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token({"sub": user.id})
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    """Return the currently authenticated user's profile.

    Args:
        user: The authenticated User instance (injected via dependency).

    Returns:
        A UserOut schema with the user's public profile data.
    """
    return UserOut.model_validate(user)
