"""Document ingestion: parse, chunk, embed, store in ChromaDB."""
import os
import uuid
from typing import Optional
from sqlalchemy.orm import Session
from app.config import get_settings
from app.models import Document, DocumentChunk
from app.services.vectorstore import get_collection, get_embedding_function

settings = get_settings()


def extract_text(file_path: str, content_type: str) -> str:
    """Extract plain text from an uploaded file.

    Supports PDF, DOCX, and plain text formats. Falls back to reading
    the file as UTF-8 text for unsupported content types.

    Args:
        file_path: Absolute path to the uploaded file on disk.
        content_type: The MIME type of the file (e.g. "application/pdf").

    Returns:
        The extracted text content as a single string.
    """
    if content_type == "application/pdf" or file_path.endswith(".pdf"):
        from pypdf import PdfReader
        reader = PdfReader(file_path)
        return "\n\n".join(page.extract_text() or "" for page in reader.pages)
    elif file_path.endswith(".docx"):
        from docx import Document as DocxDocument
        doc = DocxDocument(file_path)
        return "\n\n".join(p.text for p in doc.paragraphs if p.text.strip())
    else:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()


def chunk_text(text: str, chunk_size: int = None, overlap: int = None) -> list[dict]:
    """Split text into overlapping chunks with sentence-boundary alignment.

    Attempts to break chunks at natural sentence boundaries (paragraph breaks,
    newlines, or sentence-ending punctuation) to preserve semantic coherence.

    Args:
        text: The full document text to split.
        chunk_size: Maximum character count per chunk. Defaults to
            settings.CHUNK_SIZE.
        overlap: Number of overlapping characters between consecutive chunks.
            Defaults to settings.CHUNK_OVERLAP.

    Returns:
        A list of dicts, each containing "content", "char_start", and
        "char_end" keys.
    """
    chunk_size = chunk_size or settings.CHUNK_SIZE
    overlap = overlap or settings.CHUNK_OVERLAP
    chunks = []
    start = 0
    while start < len(text):
        end = min(start + chunk_size, len(text))
        # Try to break at sentence boundary
        if end < len(text):
            for sep in ["\n\n", "\n", ". ", "! ", "? "]:
                last = text[start:end].rfind(sep)
                if last > chunk_size // 2:
                    end = start + last + len(sep)
                    break
        chunk_content = text[start:end].strip()
        if chunk_content:
            chunks.append({
                "content": chunk_content,
                "char_start": start,
                "char_end": end,
            })
        start = end - overlap if end < len(text) else end
    return chunks


def ingest_document(db: Session, document: Document, file_path: str) -> None:
    """Run the full document ingestion pipeline.

    Extracts text from the file, splits it into chunks, generates
    embeddings, stores vectors in ChromaDB, and saves chunk records to the
    database. Updates the document status to "ready" on success or "failed"
    on error.

    Args:
        db: The SQLAlchemy database session.
        document: The Document ORM instance to ingest.
        file_path: Absolute path to the uploaded file on disk.

    Raises:
        Exception: Re-raises any exception after marking the document as
            failed.
    """
    try:
        text = extract_text(file_path, document.content_type)
        if not text.strip():
            document.status = "failed"
            db.commit()
            return

        chunks = chunk_text(text)
        collection = get_collection()
        ef = get_embedding_function()

        chunk_texts = [c["content"] for c in chunks]
        embeddings = ef(chunk_texts)

        ids = []
        for i, chunk_data in enumerate(chunks):
            chroma_id = f"{document.id}_chunk_{i}"
            db_chunk = DocumentChunk(
                document_id=document.id,
                chunk_index=i,
                content=chunk_data["content"],
                char_start=chunk_data["char_start"],
                char_end=chunk_data["char_end"],
                chroma_id=chroma_id,
            )
            db.add(db_chunk)
            ids.append(chroma_id)

        collection.add(
            ids=ids,
            documents=chunk_texts,
            embeddings=embeddings,
            metadatas=[{"document_id": document.id, "chunk_index": i, "filename": document.filename} for i, _ in enumerate(chunks)],
        )

        document.chunk_count = len(chunks)
        document.status = "ready"
        db.commit()
    except Exception as e:
        document.status = "failed"
        db.commit()
        raise e
