from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from app.config import get_settings

settings = get_settings()

connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(settings.DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    """Provide a transactional database session as a FastAPI dependency.

    Yields:
        A SQLAlchemy Session instance. The session is automatically closed
        after the request completes.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """Create all database tables defined in the ORM models.

    Imports the models module to register them with SQLAlchemy's metadata,
    then issues CREATE TABLE statements for any tables that do not yet exist.
    """
    from app import models  # noqa: F401
    Base.metadata.create_all(bind=engine)
