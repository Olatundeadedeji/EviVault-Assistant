import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, Document
from app.auth import get_current_user
from app.schemas import DocumentOut
from app.config import get_settings
from app.services.ingestion import ingest_document

settings = get_settings()
router = APIRouter(prefix="/api/documents", tags=["documents"])


@router.post("/upload", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Upload a document and trigger the ingestion pipeline.

    Saves the file to disk, creates a Document record, and synchronously
    runs text extraction, chunking, embedding, and ChromaDB storage.

    Args:
        file: The uploaded file (PDF, TXT, MD, or DOCX).
        db: The SQLAlchemy database session.
        user: The authenticated user who owns the document.

    Returns:
        A DocumentOut schema with the document metadata and status.

    Raises:
        HTTPException: 400 if the file type is unsupported.
    """
    allowed_types = {
        "application/pdf": ".pdf",
        "text/plain": ".txt",
        "text/markdown": ".md",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
    }

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".pdf", ".txt", ".md", ".docx"]:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")

    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    file_id = str(uuid.uuid4())
    save_path = os.path.join(settings.UPLOAD_DIR, f"{file_id}{ext}")

    with open(save_path, "wb") as f:
        content = file.file.read()
        f.write(content)

    doc = Document(
        filename=file.filename,
        title=os.path.splitext(file.filename)[0].replace("_", " ").replace("-", " ").title(),
        content_type=file.content_type or "text/plain",
        file_path=save_path,
        owner_id=user.id,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    # Ingest synchronously for MVP
    try:
        ingest_document(db, doc, save_path)
    except Exception:
        doc.status = "failed"
        db.commit()

    db.refresh(doc)
    return DocumentOut.model_validate(doc)


@router.get("/", response_model=list[DocumentOut])
def list_documents(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """List all documents owned by the authenticated user.

    Args:
        db: The SQLAlchemy database session.
        user: The authenticated user whose documents to retrieve.

    Returns:
        A list of DocumentOut schemas ordered by creation date (newest first).
    """
    docs = db.query(Document).filter(Document.owner_id == user.id).order_by(Document.created_at.desc()).all()
    return [DocumentOut.model_validate(d) for d in docs]


@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    doc_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Delete a document, its ChromaDB vectors, and the uploaded file.

    Args:
        doc_id: The UUID of the document to delete.
        db: The SQLAlchemy database session.
        user: The authenticated user (must own the document).

    Raises:
        HTTPException: 404 if the document does not exist or is not owned
            by the user.
    """
    doc = db.query(Document).filter(Document.id == doc_id, Document.owner_id == user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    # Remove from ChromaDB
    try:
        from app.services.vectorstore import get_collection
        collection = get_collection()
        chunk_ids = [c.chroma_id for c in doc.chunks if c.chroma_id]
        if chunk_ids:
            collection.delete(ids=chunk_ids)
    except Exception:
        pass

    # Remove file
    if os.path.exists(doc.file_path):
        os.remove(doc.file_path)

    db.delete(doc)
    db.commit()
