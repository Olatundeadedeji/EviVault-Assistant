from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, QueryLog
from app.auth import get_current_user
from app.schemas import AskRequest, AskResponse
from app.services.retrieval import retrieve_chunks
from app.services.generation import generate_answer

router = APIRouter(prefix="/api", tags=["ask"])


@router.post("/ask", response_model=AskResponse)
def ask_question(
    payload: AskRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Answer a natural-language question using the RAG pipeline.

    Retrieves relevant document chunks via vector search, generates a
    grounded answer using the LLM (or extractive fallback), and logs the
    query for analytics.

    Args:
        payload: The request body containing the user's question.
        db: The SQLAlchemy database session.
        user: The authenticated user making the query.

    Returns:
        An AskResponse with the answer, citations, grounded flag, and
        confidence level.
    """
    chunks = retrieve_chunks(
        query=payload.question,
        top_k=5,
        user_id=user.id,
        db=db,
    )

    result = generate_answer(payload.question, chunks)

    # Log the query
    log = QueryLog(
        user_id=user.id,
        question=payload.question,
        answer=result["answer"][:2000],
        grounded=result["grounded"],
        confidence=result["confidence"],
        retrieved_chunks=len(chunks),
    )
    db.add(log)
    db.commit()

    return AskResponse(**result)
