"""ChromaDB vector store and embedding utilities."""
import chromadb
from sentence_transformers import SentenceTransformer
from app.config import get_settings

settings = get_settings()

_client = None
_model = None


def get_chroma_client():
    """Return a persistent ChromaDB client instance (lazy-initialized singleton).

    Returns:
        A chromadb.PersistentClient connected to the configured persist
        directory.
    """
    global _client
    if _client is None:
        _client = chromadb.PersistentClient(path=settings.CHROMA_PERSIST_DIR)
    return _client


def get_collection():
    """Get or create the "evivault_chunks" ChromaDB collection.

    Uses cosine distance as the similarity metric for HNSW indexing.

    Returns:
        A chromadb Collection instance.
    """
    client = get_chroma_client()
    return client.get_or_create_collection(
        name="evivault_chunks",
        metadata={"hnsw:space": "cosine"},
    )


def get_embedding_model():
    """Load the sentence-transformers embedding model (lazy-initialized singleton).

    Returns:
        A SentenceTransformer model instance configured from settings.
    """
    global _model
    if _model is None:
        _model = SentenceTransformer(settings.EMBEDDING_MODEL)
    return _model


def get_embedding_function():
    """Create an embedding function that encodes texts into normalized vectors.

    Returns:
        A callable that accepts a list of strings and returns a list of
        float vectors (L2-normalized).
    """
    model = get_embedding_model()

    def embed(texts: list[str]) -> list[list[float]]:
        return model.encode(texts, normalize_embeddings=True).tolist()

    return embed
