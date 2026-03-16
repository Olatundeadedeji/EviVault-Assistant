"""LLM answer generation using retrieved context."""
import os
from pathlib import Path
from openai import OpenAI
from app.config import get_settings

settings = get_settings()

SYSTEM_PROMPT_PATH = Path(__file__).resolve().parent.parent.parent.parent / "prompts" / "EviVault_Assistant_SYSTEM_PROMPT.md"


def load_system_prompt() -> str:
    """Load the system prompt from the prompts directory.

    Falls back to a default prompt if the file does not exist.

    Returns:
        The system prompt string for the LLM.
    """
    if SYSTEM_PROMPT_PATH.exists():
        return SYSTEM_PROMPT_PATH.read_text(encoding="utf-8")
    return (
        "You are a document intelligence assistant. Answer ONLY from the provided context. "
        "Cite your sources. If the context is insufficient, say so."
    )


def build_context_block(chunks: list[dict]) -> str:
    """Format retrieved chunks into a numbered context block for the LLM.

    Each chunk is labeled with its source filename, chunk index, and
    similarity score using [Source N] notation.

    Args:
        chunks: A list of chunk dicts containing "filename", "chunk_index",
            "similarity", and "content" keys.

    Returns:
        A formatted string with chunks separated by horizontal rules.
    """
    parts = []
    for i, chunk in enumerate(chunks, 1):
        parts.append(f"[Source {i}: {chunk['filename']} (chunk {chunk['chunk_index']}, similarity {chunk['similarity']})]\n{chunk['content']}")
    return "\n\n---\n\n".join(parts)


def generate_answer(question: str, chunks: list[dict]) -> dict:
    """Generate a grounded answer from retrieved document chunks.

    Builds a context block from the chunks, sends it to the OpenAI API
    (or falls back to extractive summarization), and calculates a
    confidence level based on the top similarity score.

    Args:
        question: The user's natural-language question.
        chunks: Retrieved document chunks sorted by similarity. Each dict
            contains "content", "filename", "chunk_index", and "similarity".

    Returns:
        A dict with keys:
            - "answer" (str): The generated response text.
            - "citations" (list[dict]): Source references with filename,
              chunk_index, similarity, and excerpt.
            - "grounded" (bool): Whether the answer is backed by evidence.
            - "confidence" (str): One of "high", "medium", "low",
              "insufficient", or "none".
    """
    if not chunks:
        return {
            "answer": "I don't have enough evidence in the uploaded documents to answer this question. Please try rephrasing or upload relevant documents.",
            "citations": [],
            "grounded": False,
            "confidence": "none",
        }

    avg_similarity = sum(c["similarity"] for c in chunks) / len(chunks)
    top_similarity = chunks[0]["similarity"] if chunks else 0

    if top_similarity < 0.35:
        return {
            "answer": "The available documents do not contain sufficient evidence to answer this question reliably. The closest matches were not relevant enough to provide a grounded response.",
            "citations": [{"filename": c["filename"], "chunk_index": c["chunk_index"], "similarity": c["similarity"]} for c in chunks[:3]],
            "grounded": False,
            "confidence": "insufficient",
        }

    context_block = build_context_block(chunks)
    system_prompt = load_system_prompt()

    user_message = f"""## Retrieved Evidence

{context_block}

## Question

{question}

Provide a grounded answer using ONLY the evidence above. Cite sources using [Source N] notation."""

    # Use OpenAI API if key is available, otherwise use extractive fallback
    if settings.OPENAI_API_KEY:
        try:
            client = OpenAI(api_key=settings.OPENAI_API_KEY, base_url=settings.OPENAI_BASE_URL)
            response = client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_message},
                ],
                temperature=0.1,
                max_tokens=1024,
            )
            answer_text = response.choices[0].message.content
        except Exception as e:
            answer_text = _extractive_fallback(question, chunks)
    else:
        answer_text = _extractive_fallback(question, chunks)

    confidence = "high" if top_similarity > 0.6 else "medium" if top_similarity > 0.4 else "low"

    citations = []
    seen = set()
    for c in chunks:
        key = (c["filename"], c["chunk_index"])
        if key not in seen:
            citations.append({
                "filename": c["filename"],
                "chunk_index": c["chunk_index"],
                "similarity": c["similarity"],
                "excerpt": c["content"][:200] + "..." if len(c["content"]) > 200 else c["content"],
            })
            seen.add(key)

    return {
        "answer": answer_text,
        "citations": citations,
        "grounded": True,
        "confidence": confidence,
    }


def _extractive_fallback(question: str, chunks: list[dict]) -> str:
    """Produce an extractive summary when no LLM API key is configured.

    Concatenates the top 3 chunk excerpts with source labels as a
    best-effort answer.

    Args:
        question: The user's question (unused but kept for interface
            consistency).
        chunks: Retrieved document chunks sorted by similarity.

    Returns:
        A markdown-formatted string with labeled chunk excerpts.
    """
    parts = [f"Based on the available documents, here is the relevant evidence:\n"]
    for i, chunk in enumerate(chunks[:3], 1):
        parts.append(f"**[Source {i}: {chunk['filename']}]**\n{chunk['content'][:300]}\n")
    parts.append("\n*Note: This is an extractive summary. Configure an LLM API key for generated answers.*")
    return "\n".join(parts)
