"""Seed script: creates a demo user and ingests sample documents from seed_data/."""
import os
import sys
import shutil

# Add parent to path so we can import app
sys.path.insert(0, os.path.dirname(__file__))

from app.config import get_settings
from app.database import SessionLocal, init_db
from app.models import User, Document
from app.auth import hash_password
from app.services.ingestion import ingest_document

settings = get_settings()
SEED_DIR = os.path.join(os.path.dirname(__file__), "..", "seed_data")


def seed():
    init_db()
    db = SessionLocal()

    # Create demo user
    existing = db.query(User).filter(User.email == "researcher@ola.ai").first()
    if existing:
        print(f"Demo user already exists: {existing.email}")
        user = existing
    else:
        user = User(
            email="researcher@ola.ai",
            name="Olatunde Adedeji",
            hashed_password=hash_password("admin123"),
            role="admin",
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        print(f"Created demo user: {user.email} / admin123")

    # Create additional team members
    team_members = [
        {"email": "amina@ola.ai", "name": "Amina Bello", "password": "admin123", "role": "researcher"},
        {"email": "chen.wei@ola.ai", "name": "Chen Wei", "password": "admin123", "role": "researcher"},
    ]
    for member in team_members:
        exists = db.query(User).filter(User.email == member["email"]).first()
        if exists:
            print(f"Team member already exists: {exists.email}")
        else:
            u = User(
                email=member["email"],
                name=member["name"],
                hashed_password=hash_password(member["password"]),
                role=member["role"],
            )
            db.add(u)
            db.commit()
            print(f"Created team member: {member['email']}")

    # Ingest seed documents
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

    for filename in sorted(os.listdir(SEED_DIR)):
        if not filename.endswith((".txt", ".md", ".pdf")):
            continue

        # Check if already ingested
        existing_doc = db.query(Document).filter(
            Document.filename == filename,
            Document.owner_id == user.id,
        ).first()
        if existing_doc:
            print(f"  Skipping (already ingested): {filename}")
            continue

        src = os.path.join(SEED_DIR, filename)
        dest = os.path.join(settings.UPLOAD_DIR, filename)
        shutil.copy2(src, dest)

        title = os.path.splitext(filename)[0].replace("_", " ").replace("-", " ").title()
        doc = Document(
            filename=filename,
            title=title,
            content_type="text/plain",
            file_path=dest,
            owner_id=user.id,
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)

        print(f"  Ingesting: {filename}...")
        try:
            ingest_document(db, doc, dest)
            print(f"    -> {doc.chunk_count} chunks indexed")
        except Exception as e:
            print(f"    -> FAILED: {e}")

    db.close()
    print("\nSeed complete!")
    print("Login credentials: researcher@ola.ai / admin123")


if __name__ == "__main__":
    seed()
