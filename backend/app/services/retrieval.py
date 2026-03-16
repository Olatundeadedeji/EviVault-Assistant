"""Retrieve relevant chunks from ChromaDB for a given query."""
from sqlalchemy.orm import Session
from app.models import Document, DocumentChunk
from app.services.vectorstore import get_collection, get_embedding_function


def retrieve_chunks(query: str, top_k: int = 5, user_id: str = None, db: Session = None) -> list[dict]:
    """Retrieve the most relevant document chunks for a user query.

    Embeds the query using sentence-transformers, performs a cosine similarity
    search against ChromaDB, and filters results to only include chunks from
    documents owned by the authenticated user with "ready" status.

    Args:
        query: The natural-language question to search for.
        top_k: Maximum number of chunks to retrieve. Defaults to 5.
        user_id: The authenticated user's ID, used to scope results to their
            documents. If None, no ownership filtering is applied.
        db: The SQLAlchemy database session for ownership verification.
            If None, no ownership filtering is applied.

    Returns:
        A list of dicts sorted by similarity (descending), each containing
        "chroma_id", "content", "document_id", "filename", "chunk_index",
        and "similarity" keys.
    """
    ef = get_embedding_function()
    query_embedding = ef([query])[0]
    collection = get_collection()

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=top_k,
        include=["documents", "metadatas", "distances"],
    )

    if not results["ids"][0]:
        return []

    chunks = []
    seen_docs = set()
    for i, chroma_id in enumerate(results["ids"][0]):
        meta = results["metadatas"][0][i]
        distance = results["distances"][0][i]
        # Cosine distance → similarity (chroma returns distance, lower = more similar)
        similarity = 1.0 - distance

        doc_id = meta.get("document_id", "")

        # If db provided, verify document belongs to user and is ready
        if db and user_id and doc_id:
            doc = db.query(Document).filter(
                Document.id == doc_id,
                Document.owner_id == user_id,
                Document.status == "ready",
            ).first()
            if doc is None:
                continue

        chunks.append({
            "chroma_id": chroma_id,
            "content": results["documents"][0][i],
            "document_id": doc_id,
            "filename": meta.get("filename", "unknown"),
            "chunk_index": meta.get("chunk_index", 0),
            "similarity": round(similarity, 4),
        })
        seen_docs.add(doc_id)

    # Sort by similarity descending
    chunks.sort(key=lambda c: c["similarity"], reverse=True)
    return chunks
