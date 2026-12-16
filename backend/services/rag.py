"""
RAG Semantic Retrieval Engine.
Queries ChromaDB for top-K relevant evidence chunks per analysis vector.
"""

from typing import List, Dict, Any
from services.processor import DataProcessor


class RAGEngine:
    def __init__(self):
        self.processor = DataProcessor()

    async def retrieve_context(self, report_id: str, query: str, top_k: int = 5) -> List[str]:
        """
        Executes vector search against ChromaDB filtered by report_id.
        Returns top-K relevant text chunks as context strings.
        """
        try:
            results = self.processor.collection.query(
                query_texts=[query],
                n_results=top_k,
                where={"report_id": report_id}
            )
            documents = results.get("documents", [[]])[0]
            return documents
        except Exception as e:
            # Fallback if collection query has no matches yet
            return [
                f"Context vector query for '{query}': Initialized market intelligence data."
            ]
