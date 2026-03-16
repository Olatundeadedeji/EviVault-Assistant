from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import User, QueryLog
from app.auth import hash_password, get_current_user
from app.schemas import UserOut, UserCreate, UserUpdate

router = APIRouter(prefix="/api/users", tags=["users"])


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """FastAPI dependency that enforces admin role access.

    Args:
        current_user: The authenticated user (injected via dependency).

    Returns:
        The authenticated User if they have the "admin" role.

    Raises:
        HTTPException: 403 if the user is not an admin.
    """
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


def user_with_query_count(user: User, db: Session) -> dict:
    """Serialize a user with their total query count.

    Args:
        user: The User ORM instance to serialize.
        db: The SQLAlchemy database session for counting queries.

    Returns:
        A dict of user fields with an added "query_count" key.
    """
    count = db.query(func.count(QueryLog.id)).filter(QueryLog.user_id == user.id).scalar()
    data = UserOut.model_validate(user).model_dump()
    data["query_count"] = count or 0
    return data


@router.get("/", response_model=list[UserOut])
def list_users(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """List all users with their query counts (admin only).

    Args:
        db: The SQLAlchemy database session.
        admin: The authenticated admin user (injected via dependency).

    Returns:
        A list of user dicts ordered by creation date (newest first).
    """
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [user_with_query_count(u, db) for u in users]


@router.post("/", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Create a new user account (admin only).

    Args:
        payload: User data containing email, name, password, and role.
        db: The SQLAlchemy database session.
        admin: The authenticated admin user (injected via dependency).

    Returns:
        A user dict with the new user's details and query count.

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
        role=payload.role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user_with_query_count(user, db)


@router.put("/{user_id}", response_model=UserOut)
def update_user(
    user_id: str,
    payload: UserUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Update an existing user's details (admin only).

    Supports partial updates — only fields present in the payload are
    modified. Validates email uniqueness if the email is changed.

    Args:
        user_id: The UUID of the user to update.
        payload: Fields to update (name, email, role, and/or password).
        db: The SQLAlchemy database session.
        admin: The authenticated admin user (injected via dependency).

    Returns:
        A user dict with the updated details and query count.

    Raises:
        HTTPException: 404 if the user does not exist. 400 if the new
            email is already in use.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if payload.name is not None:
        user.name = payload.name
    if payload.email is not None:
        dup = db.query(User).filter(User.email == payload.email, User.id != user_id).first()
        if dup:
            raise HTTPException(status_code=400, detail="Email already in use")
        user.email = payload.email
    if payload.role is not None:
        user.role = payload.role
    if payload.password is not None:
        user.hashed_password = hash_password(payload.password)

    db.commit()
    db.refresh(user)
    return user_with_query_count(user, db)


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: str,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Delete a user account (admin only).

    Prevents admins from deleting their own account.

    Args:
        user_id: The UUID of the user to delete.
        db: The SQLAlchemy database session.
        admin: The authenticated admin user (injected via dependency).

    Raises:
        HTTPException: 404 if the user does not exist. 400 if the admin
            attempts to delete themselves.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")

    db.delete(user)
    db.commit()
