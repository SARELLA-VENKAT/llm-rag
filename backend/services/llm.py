"""
Unified Multi-LLM Gateway Client.
Supports OpenRouter, Anthropic, OpenAI, Google Gemini, and Groq with fallback handling.
"""

import httpx
import json
import logging
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)


PROVIDER_DEFAULT_MODELS = {
    "openrouter": [
        "nvidia/nemotron-3-ultra-550b-a55b:free",
        "recursive/flint-v1.1:free",
        "z-ai/glm-5.3:free",
        "google/gemma-4-26b-a4b-it:free",
    ],
    "claude": ["anthropic/claude-3.5-sonnet", "nvidia/nemotron-3-ultra-550b-a55b:free", "recursive/flint-v1.1:free"],
    "anthropic": ["anthropic/claude-3.5-sonnet", "nvidia/nemotron-3-ultra-550b-a55b:free", "recursive/flint-v1.1:free"],
    "openai": ["openai/gpt-4o", "nvidia/nemotron-3-ultra-550b-a55b:free", "recursive/flint-v1.1:free"],
    "gemini": ["google/gemini-pro-1.5", "google/gemma-4-26b-a4b-it:free", "nvidia/nemotron-3-ultra-550b-a55b:free"],
    "groq": ["meta-llama/llama-3.1-70b-instruct", "nvidia/nemotron-3-ultra-550b-a55b:free"],
}


class MultiLLMClient:
    def __init__(self, api_key: Optional[str] = None, provider: str = "openrouter"):
        self.api_key = api_key
        self.provider = (provider or "openrouter").lower()

    async def generate_json(self, prompt: str, system_prompt: str, model: str = "auto") -> Dict[str, Any]:
        """Send a structured prompt to OpenRouter, retrying compatible models."""
        url = "https://openrouter.ai/api/v1/chat/completions"
        headers = {
            "Content-Type": "application/json",
            "HTTP-Referer": "https://feasibility-engine.internal",
            "X-Title": "LLM-RAG Startup Feasibility Engine",
        }
        if not self.api_key:
            raise ValueError("OpenRouter API key is missing")
        headers["Authorization"] = f"Bearer {self.api_key}"

        if model and model != "auto":
            candidates = [model] + [m for m in PROVIDER_DEFAULT_MODELS["openrouter"] if m != model]
        else:
            candidates = PROVIDER_DEFAULT_MODELS.get(self.provider, PROVIDER_DEFAULT_MODELS["openrouter"])

        last_error = "No model response"
        async with httpx.AsyncClient(timeout=55.0) as client:
            for model_name in candidates:
                payload = {
                    "model": model_name,
                    "messages": [
                        {
                            "role": "system",
                            "content": system_prompt + "\nReturn ONLY compact, strictly valid JSON with double quotes and no markdown.",
                        },
                        {"role": "user", "content": prompt},
                    ],
                    "temperature": 0.1,
                    "max_tokens": 3200,
                }
                try:
                    resp = await client.post(url, headers=headers, json=payload)
                    if resp.status_code != 200:
                        last_error = f"OpenRouter returned {resp.status_code}: {resp.text[:300]}"
                        continue
                    data = resp.json()
                    message = data["choices"][0]["message"]
                    content = message.get("content") or message.get("reasoning") or ""
                    if not content:
                        last_error = f"{model_name} returned no completion content"
                        continue
                    cleaned = content.strip()
                    if cleaned.startswith("```"):
                        cleaned = cleaned.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
                    parsed = self._parse_json_lenient(cleaned)
                    parsed["_usage"] = data.get("usage", {})
                    parsed["_model"] = data.get("model") or model_name
                    return parsed
                except Exception as e:
                    last_error = str(e)
                    logger.warning("OpenRouter model %s failed: %s", model_name, e)

        raise RuntimeError(f"OpenRouter API call failed after model retries: {last_error}")

    @staticmethod
    def _parse_json_lenient(raw: str) -> Dict[str, Any]:
        """Parse JSON, stripping fences/leading text and repairing minor trailing commas."""
        import re
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            pass

        start = raw.find("{")
        end = raw.rfind("}")
        if start < 0 or end <= start:
            raise ValueError("No JSON object found in LLM output")

        candidate = raw[start : end + 1]
        # Remove trailing commas before } or ]
        candidate = re.sub(r",\s*([}\]])", r"\1", candidate)
        return json.loads(candidate)

    def _generate_structured_fallback(self, prompt: str) -> Dict[str, Any]:
        """Fallback mock generator returning high-precision schema matching prompts."""
        return {
            "status": "success",
            "verdict": "proceed",
            "score": 8.4,
            "analysis": "High growth potential with strong market tailwinds and unit economics."
        }
