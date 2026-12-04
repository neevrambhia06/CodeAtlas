import logging
import os
import json
import time
import asyncio
from typing import Optional, Dict, Any
import httpx
from core.secret_redactor import redact_secrets
from core.logger import job_id_var

logger = logging.getLogger(__name__)

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
LLM_API_KEY = os.getenv("LLM_API_KEY")
EFFECTIVE_API_KEY = OPENROUTER_API_KEY or LLM_API_KEY

if not EFFECTIVE_API_KEY:
    raise RuntimeError(
        "CRITICAL: Neither OPENROUTER_API_KEY nor LLM_API_KEY is set. Halting startup."
    )

# Optional Gemini client initialization if Gemini key is available
_gemini_available = False
if LLM_API_KEY and not LLM_API_KEY.startswith("sk-or-"):
    try:
        import google.generativeai as genai

        genai.configure(api_key=LLM_API_KEY)
        _gemini_available = True
    except Exception as e:
        logger.warning(f"Could not initialize Google Generative AI client: {e}")

NEVER_GUESS_PROMPT = """
CRITICAL RULE (NEVER-GUESS): 
If no evidence is found for a pattern, you MUST NOT fabricate a finding.
You must return status='Insufficient-Evidence', confidence_score=0.0, and an empty evidence list.
Do not force a best-guess label.
"""


def _parse_json_response(raw_text: str) -> dict:
    """Parse JSON from LLM response text, stripping markdown code fences if present."""
    if not raw_text:
        raise ValueError("Empty response text from LLM")
    text = raw_text.strip()
    if text.startswith("```json"):
        text = text[7:]
    elif text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    return json.loads(text.strip())


class LLMProvider:

    @staticmethod
    async def _call_openrouter(full_prompt: str, job_id: str) -> dict:
        """
        Dispatch prompt to OpenRouter API enforcing Zero Data Retention (ZDR).
        Configured with provider: { data_collection: 'deny' } to prevent upstream logging or training.
        Logs strictly operational metadata (job ID, model name, token counts, latency).
        """
        start_time = time.perf_counter()
        api_key = os.getenv("OPENROUTER_API_KEY") or os.getenv("LLM_API_KEY")
        base_url = os.getenv("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1")
        model = os.getenv("OPENROUTER_MODEL", "google/gemini-2.0-flash-001")

        headers = {
            "Authorization": f"Bearer {api_key}",
            "HTTP-Referer": os.getenv(
                "OPENROUTER_HTTP_REFERER", "https://codeatlas.dev"
            ),
            "X-Title": os.getenv(
                "OPENROUTER_APP_TITLE", "CodeAtlas Architecture Reasoning"
            ),
            "Content-Type": "application/json",
        }

        # Privacy Contract: Zero Data Retention (ZDR) routing preferences
        payload = {
            "model": model,
            "messages": [
                {
                    "role": "user",
                    "content": full_prompt,
                }
            ],
            "temperature": 0.1,
            "provider": {
                "data_collection": "deny",  # Strict Zero Data Retention
            },
        }

        async with httpx.AsyncClient(timeout=35.0) as client:
            response = await client.post(
                f"{base_url.rstrip('/')}/chat/completions",
                headers=headers,
                json=payload,
            )

        latency_ms = round((time.perf_counter() - start_time) * 1000, 2)

        if response.status_code != 200:
            # Note: Never log prompt or source snippet in error logs
            logger.error(
                "OpenRouter API request failed",
                extra={
                    "job_id": job_id,
                    "model": model,
                    "status_code": response.status_code,
                    "latency_ms": latency_ms,
                    "operation": "LLM Reasoning Error",
                },
            )
            raise RuntimeError(f"OpenRouter returned HTTP {response.status_code}")

        res_json = response.json()
        usage = res_json.get("usage", {})
        prompt_tokens = usage.get("prompt_tokens", 0)
        completion_tokens = usage.get("completion_tokens", 0)
        total_tokens = usage.get("total_tokens", 0)
        actual_model = res_json.get("model", model)

        # PRIVACY GUARANTEE: Log only metadata, never source code or prompts
        logger.info(
            "OpenRouter LLM reasoning call completed",
            extra={
                "job_id": job_id,
                "model": actual_model,
                "prompt_tokens": prompt_tokens,
                "completion_tokens": completion_tokens,
                "total_tokens": total_tokens,
                "latency_ms": latency_ms,
                "zdr_enforced": True,
                "operation": "LLM Reasoning Metadata",
            },
        )

        choices = res_json.get("choices", [])
        if not choices:
            raise ValueError("OpenRouter response contained no choices")

        content = choices[0].get("message", {}).get("content", "")
        return _parse_json_response(content)

    @staticmethod
    async def _call_gemini_fallback(full_prompt: str, job_id: str) -> dict:
        """Fallback to Google Generative AI direct client if OpenRouter is unreachable."""
        import google.generativeai as genai

        start_time = time.perf_counter()
        loop = asyncio.get_running_loop()

        def run_sync():
            try:
                model = genai.GenerativeModel("gemini-flash-latest")
                return model.generate_content(full_prompt)
            except Exception as e:
                logger.warning(f"Failed with gemini-flash-latest: {type(e).__name__}")
                model = genai.GenerativeModel("gemini-pro-latest")
                return model.generate_content(full_prompt)

        response = await loop.run_in_executor(None, run_sync)
        latency_ms = round((time.perf_counter() - start_time) * 1000, 2)

        # Log metadata only
        logger.info(
            "Gemini fallback reasoning completed",
            extra={
                "job_id": job_id,
                "model": "gemini-flash-latest",
                "latency_ms": latency_ms,
                "operation": "LLM Reasoning Metadata",
            },
        )
        return _parse_json_response(getattr(response, "text", ""))

    @staticmethod
    async def _call_llm_internal(
        prompt: str, context: dict, schema_instructions: str = None
    ) -> dict:
        job_id = job_id_var.get() or "unknown_job"
        nodes = context.get("nodes", [])

        priority_types = {
            "MODULE",
            "SERVICE",
            "DATABASE",
            "ENTRY_POINT",
            "CAPABILITY",
            "FRAMEWORK",
            "ROUTE",
        }
        prioritized_nodes = [
            n
            for n in nodes
            if n.get("type") and str(n.get("type")).upper() in priority_types
        ]
        other_nodes = [
            n
            for n in nodes
            if not n.get("type") or str(n.get("type")).upper() not in priority_types
        ]
        limited_nodes = (prioritized_nodes + other_nodes)[:500]

        simplified_graph = {
            "nodes": [
                {
                    "id": n.get("id"),
                    "label": n.get("label", n.get("name")),
                    "type": n.get("type"),
                }
                for n in limited_nodes
            ],
            "edges": context.get("edges", []),
        }
        graph_json = json.dumps(simplified_graph)

        # Pre-LLM secret redaction: strip any leaked credentials before sending to LLM
        graph_json = redact_secrets(graph_json)

        default_schema = """
        {{
            "label": "String (e.g. E-Commerce, SaaS, CRM, Booking)",
            "confidence_score": 0.0,
            "reasoning_summary": "String",
            "evidence": [],
            "status": "Confirmed | Low-Confidence | Insufficient-Evidence"
        }}
        """

        active_schema = schema_instructions if schema_instructions else default_schema

        full_prompt = f"""
        {NEVER_GUESS_PROMPT}
        
        {prompt}
        
        Analyze this Knowledge Graph architecture and return ONLY valid JSON matching this exact schema:
        {active_schema}
        
        Do NOT wrap the response in ```json blocks. Return raw JSON.
        
        Knowledge Graph Data:
        {graph_json}
        """

        provider_preference = os.getenv("LLM_PROVIDER", "openrouter").lower()

        # Attempt OpenRouter first if provider preference is openrouter or OpenRouter key is set
        if (
            provider_preference == "openrouter"
            or os.getenv("OPENROUTER_API_KEY")
            or (LLM_API_KEY and LLM_API_KEY.startswith("sk-or-"))
        ):
            try:
                return await asyncio.wait_for(
                    LLMProvider._call_openrouter(full_prompt, job_id),
                    timeout=35.0,
                )
            except Exception as e:
                logger.warning(
                    f"OpenRouter ZDR call failed ({type(e).__name__}). Checking fallback.",
                    extra={"job_id": job_id, "operation": "OpenRouter Fallback Check"},
                )
                if not _gemini_available:
                    raise e

        # Fallback to direct Gemini if available
        if _gemini_available:
            return await asyncio.wait_for(
                LLMProvider._call_gemini_fallback(full_prompt, job_id),
                timeout=30.0,
            )

        raise RuntimeError(
            "No configured LLM provider could fulfill the reasoning request."
        )

    @staticmethod
    async def call_llm(
        prompt: str,
        context: dict,
        max_retries: int = 3,
        base_delay: float = 1.0,
        schema_instructions: str = None,
    ) -> dict:
        for attempt in range(max_retries):
            try:
                return await LLMProvider._call_llm_internal(
                    prompt, context, schema_instructions
                )
            except Exception as e:
                err_msg = str(e).lower()
                # If it's a 4xx error (e.g., context window exceeded), don't retry blindly
                if "400" in err_msg or "context" in err_msg or "too large" in err_msg:
                    logger.error(
                        f"LLM 4xx Error (Context Window / Invalid): {type(e).__name__}. Bypassing retries.",
                        extra={"job_id": job_id_var.get() or "unknown"},
                    )
                    return {
                        "category": "Analysis Skipped",
                        "label": "Unknown",
                        "confidence_score": 0.0,
                        "reasoning_summary": "AI reasoning temporarily unavailable. Showing evidence-based repository analysis.",
                        "evidence": [],
                        "status": "Insufficient-Evidence",
                    }

                logger.warning(
                    f"LLM call failed (attempt {attempt + 1}/{max_retries}): {type(e).__name__}"
                )
                if attempt == max_retries - 1:
                    logger.error(
                        "LLM Provider exhausted all retries. Returning fallback."
                    )
                    return {
                        "category": "Analysis Skipped",
                        "label": "Unknown",
                        "confidence_score": 0.0,
                        "reasoning_summary": "LLM_TIMEOUT: AI reasoning temporarily unavailable. Showing evidence-based repository analysis.",
                        "evidence": [],
                        "status": "Insufficient-Evidence",
                    }
                await asyncio.sleep(base_delay * (2**attempt))
