"""Evaluate the RAG pipeline against the golden set.

Usage:
    cd backend
    python eval/run_eval.py [--api-url http://localhost:8002] [--email researcher@ola.ai] [--password admin123]
"""
import json
import argparse
import sys
import os
from pathlib import Path
from datetime import datetime

import httpx

GOLDEN_SET_PATH = Path(__file__).parent / "golden_set.json"


def load_golden_set() -> list[dict]:
    """Load the golden evaluation set from disk.

    Returns:
        A list of evaluation item dicts, each containing question,
        expected_grounded, category, and source_documents fields.
    """
    with open(GOLDEN_SET_PATH, "r") as f:
        return json.load(f)


def login(client: httpx.Client, email: str, password: str) -> str:
    """Authenticate against the API and return a JWT token.

    Args:
        client: The httpx client configured with the API base URL.
        email: The user's email address.
        password: The user's password.

    Returns:
        The JWT access token string.

    Raises:
        httpx.HTTPStatusError: If authentication fails.
    """
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    res.raise_for_status()
    return res.json()["access_token"]


def ask(client: httpx.Client, token: str, question: str) -> dict:
    """Send a question to the RAG pipeline and return the response.

    Args:
        client: The httpx client configured with the API base URL.
        token: The JWT access token for authorization.
        question: The natural-language question to ask.

    Returns:
        The API response dict with answer, citations, grounded, and
        confidence fields.

    Raises:
        httpx.HTTPStatusError: If the request fails.
    """
    res = client.post(
        "/api/ask",
        json={"question": question},
        headers={"Authorization": f"Bearer {token}"},
    )
    res.raise_for_status()
    return res.json()


def evaluate(api_url: str, email: str, password: str) -> None:
    """Run the full RAG evaluation against the golden set.

    Authenticates with the API, sends each golden set question, compares
    grounding correctness, calculates per-category accuracy, and saves
    detailed results to a timestamped JSON file.

    Args:
        api_url: The base URL of the EviVault API (e.g. "http://localhost:8002").
        email: The email address for API authentication.
        password: The password for API authentication.
    """
    golden_set = load_golden_set()
    client = httpx.Client(base_url=api_url, timeout=60.0)

    print(f"Connecting to {api_url}...")
    token = login(client, email, password)
    print(f"Authenticated as {email}\n")

    results = []
    correct_grounded = 0
    total_grounded_tests = 0
    correct_ungrounded = 0
    total_ungrounded_tests = 0
    total = len(golden_set)

    for i, item in enumerate(golden_set, 1):
        qid = item["id"]
        question = item["question"]
        expected_grounded = item["expected_grounded"]
        category = item["category"]

        print(f"[{i}/{total}] {qid} ({category}): {question[:60]}...")

        try:
            response = ask(client, token, question)
            actual_grounded = response["grounded"]
            confidence = response["confidence"]
            num_citations = len(response.get("citations", []))

            # Check grounding correctness
            grounding_match = actual_grounded == expected_grounded

            if expected_grounded:
                total_grounded_tests += 1
                if grounding_match:
                    correct_grounded += 1
            else:
                total_ungrounded_tests += 1
                if grounding_match:
                    correct_ungrounded += 1

            # Check if expected source documents appear in citations
            expected_docs = set(item.get("source_documents", []))
            cited_docs = set(c.get("filename", "") for c in response.get("citations", []))
            source_hit = bool(expected_docs & cited_docs) if expected_docs else True

            status = "PASS" if grounding_match else "FAIL"
            print(f"  {status} | grounded={actual_grounded} (expected={expected_grounded}) | confidence={confidence} | citations={num_citations} | source_hit={source_hit}")

            results.append({
                "id": qid,
                "category": category,
                "question": question,
                "expected_grounded": expected_grounded,
                "actual_grounded": actual_grounded,
                "grounding_match": grounding_match,
                "confidence": confidence,
                "num_citations": num_citations,
                "source_hit": source_hit,
                "answer_preview": response["answer"][:200],
            })

        except Exception as e:
            print(f"  ERROR: {e}")
            results.append({
                "id": qid,
                "category": category,
                "question": question,
                "error": str(e),
                "grounding_match": False,
            })

    client.close()

    # Summary
    print("\n" + "=" * 60)
    print("EVALUATION SUMMARY")
    print("=" * 60)

    total_correct = correct_grounded + correct_ungrounded
    total_tests = total_grounded_tests + total_ungrounded_tests

    print(f"Total questions:        {total}")
    print(f"Grounding accuracy:     {total_correct}/{total_tests} ({100*total_correct/max(total_tests,1):.1f}%)")
    print(f"  Grounded correct:     {correct_grounded}/{total_grounded_tests}")
    print(f"  Ungrounded correct:   {correct_ungrounded}/{total_ungrounded_tests}")

    # Per-category breakdown
    categories = {}
    for r in results:
        cat = r["category"]
        if cat not in categories:
            categories[cat] = {"total": 0, "correct": 0}
        categories[cat]["total"] += 1
        if r.get("grounding_match"):
            categories[cat]["correct"] += 1

    print(f"\nPer-category breakdown:")
    for cat, stats in sorted(categories.items()):
        pct = 100 * stats["correct"] / max(stats["total"], 1)
        print(f"  {cat:<25} {stats['correct']}/{stats['total']} ({pct:.0f}%)")

    # Source hit rate (for grounded questions only)
    grounded_results = [r for r in results if r.get("actual_grounded") and "source_hit" in r]
    source_hits = sum(1 for r in grounded_results if r["source_hit"])
    if grounded_results:
        print(f"\nSource document hit rate: {source_hits}/{len(grounded_results)} ({100*source_hits/len(grounded_results):.0f}%)")

    # Save results
    output_path = Path(__file__).parent / f"eval_results_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    with open(output_path, "w") as f:
        json.dump({
            "timestamp": datetime.now().isoformat(),
            "api_url": api_url,
            "total": total,
            "grounding_accuracy": f"{total_correct}/{total_tests}",
            "results": results,
        }, f, indent=2)
    print(f"\nDetailed results saved to: {output_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run EviVault RAG evaluation")
    parser.add_argument("--api-url", default="http://localhost:8002")
    parser.add_argument("--email", default="researcher@ola.ai")
    parser.add_argument("--password", default="admin123")
    args = parser.parse_args()

    evaluate(args.api_url, args.email, args.password)
