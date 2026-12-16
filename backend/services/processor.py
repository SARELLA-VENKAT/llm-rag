"""
Data Processor & ChromaDB Vector Store Service.
Handles chunking text, generating embeddings, and storing in local ChromaDB.
"""

import chromadb
from chromadb.config import Settings as ChromaSettings
from typing import List, Dict, Any
import hashlib
import os

from config import get_settings

settings = get_settings()


class DataProcessor:
    def __init__(self):
        # Initialize persistent ChromaDB client
        os.makedirs(settings.chromadb_path, exist_ok=True)
        self.client = chromadb.PersistentClient(path=settings.chromadb_path)
        self.collection = self.client.get_or_create_collection(
            name="feasibility_knowledge_base",
            metadata={"hnsw:space": "cosine"}
        )

    def chunk_text(self, text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
        """Splits long text into overlapping chunks for precise vector embedding."""
        words = text.split()
        if len(words) <= chunk_size:
            return [text]

        chunks = []
        i = 0
        while i < len(words):
            chunk = " ".join(words[i : i + chunk_size])
            chunks.append(chunk)
            i += chunk_size - overlap
        return chunks

    async def process_and_embed(self, report_id: str, knowledge_chunks: List[Dict[str, Any]]):
        """Chunk, embed, and index knowledge sources into ChromaDB."""
        documents = []
        metadatas = []
        ids = []

        for idx, item in enumerate(knowledge_chunks):
            content = item.get("content", "")
            chunks = self.chunk_text(content)
            for c_idx, chunk in enumerate(chunks):
                doc_id = f"{report_id}_{idx}_{c_idx}"
                documents.append(chunk)
                metadatas.append({
                    "report_id": report_id,
                    "title": item.get("title", ""),
                    "source_type": item.get("source_type", "general"),
                    "url": item.get("url", "")
                })
                ids.append(doc_id)

        if documents:
            try:
                self.collection.add(documents=documents, metadatas=metadatas, ids=ids)
            except Exception as exc:
                # Keep analysis usable if the local embedding runtime cannot initialize.
                import logging
                logging.getLogger(__name__).warning("Chroma embedding failed: %s", exc)
                return 0
        return len(documents)
