"""
PhishGuard Nexus — Gemini API Natural Language Security Explainer
Provides automatic natural-language enrichment for verified ML scan predictions.

Security & Integrity Constraints:
- GEMINI_API_KEY is read strictly from backend environment variables / .env.
- The key is NEVER logged, serialized into scan responses, or exposed to the client.
- Gemini is strictly an NLP enrichment layer — it does NOT perform classification
  and CANNOT override or invent ML risk scores or feature values.
- If GEMINI_API_KEY is absent or the API request fails, the core ML scanner continues
  uninterrupted with deterministic local AI/XAI synthesis.
"""

import os
import json
import time
import logging
from typing import Dict, Optional, Any, Tuple
import urllib.request
import urllib.error

from ..config import PROJECT_DIR

logger = logging.getLogger("phishguard.gemini")

DEFAULT_GEMINI_MODEL = "gemini-3-flash-preview"
FALLBACK_GEMINI_MODELS = (
    "gemini-3-flash-preview",
    "gemini-3.1-flash-lite-preview",
)


def _build_endpoint(model_name: str) -> str:
    return f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"


class GeminiExplainerService:
    """Encapsulates backend-only Gemini API integration for automatic threat explanations."""

    @property
    def active_model(self) -> str:
        return os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL).strip() or DEFAULT_GEMINI_MODEL

    @property
    def is_available(self) -> bool:
        """Check if Gemini API key is configured."""
        return bool(os.getenv("GEMINI_API_KEY", "").strip())

    def get_status(self) -> Dict[str, Any]:
        """Return safe AI integration status without exposing any secret key."""
        configured = self.is_available
        return {
            "gemini_configured": configured,
            "model": self.active_model,
            "mode": "GEMINI_AI" if configured else "LOCAL_ENGINE",
        }

    def call_gemini_prompt(
        self,
        prompt_text: str,
        temperature: float = 0.25,
        max_output_tokens: int = 300,
        timeout: int = 8,
    ) -> Tuple[Optional[str], Optional[str]]:
        """
        Send a prompt to Google Gemini API.
        Returns (response_text, error_message). Never logs or returns the API key.
        """
        key = os.getenv("GEMINI_API_KEY", "").strip()
        if not key:
            return None, "GEMINI_API_KEY is not configured."

        payload = {
            "contents": [{"parts": [{"text": prompt_text}]}],
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": max_output_tokens,
            },
        }
        req_data = json.dumps(payload).encode("utf-8")

        # Try configured model first, then at most 1 fallback model with fast timeout
        models_to_try = ([self.active_model] + [
            m for m in FALLBACK_GEMINI_MODELS if m != self.active_model
        ])[:2]
        last_error = None
        effective_timeout = min(timeout, 6)

        for model_name in models_to_try:
            try:
                req_url = f"{_build_endpoint(model_name)}?key={key}"
                req = urllib.request.Request(
                    req_url,
                    data=req_data,
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with urllib.request.urlopen(req, timeout=effective_timeout) as response:
                    if response.status == 200:
                        data = json.loads(response.read().decode("utf-8"))
                        candidates = data.get("candidates", [])
                        if candidates:
                            parts = candidates[0].get("content", {}).get("parts", [])
                            if parts:
                                text = parts[0].get("text", "").strip()
                                if text:
                                    return text, None
            except urllib.error.HTTPError as e:
                last_error = f"HTTP {e.code}: {e.reason}"
                logger.warning(f"Gemini API HTTP Error on {model_name}: {last_error}")
                if e.code in (400, 401, 403):
                    return None, last_error
            except Exception as e:
                last_error = str(e)
                logger.warning(f"Gemini API call failed gracefully on {model_name}: {e}")

        return None, last_error or "Gemini API returned an empty response."

    def configure_api_key(self, api_key: str, model: Optional[str] = None) -> Dict[str, Any]:
        """
        Save GEMINI_API_KEY (and optional model) to phishguard/.env and live environment,
        then verify connectivity with a lightweight test prompt.
        """
        clean_key = api_key.strip()
        if not clean_key:
            raise ValueError("API key cannot be empty.")

        clean_model = (model or self.active_model).strip() or DEFAULT_GEMINI_MODEL
        os.environ["GEMINI_API_KEY"] = clean_key
        os.environ["GEMINI_MODEL"] = clean_model

        # Persist to phishguard/.env
        env_path = os.path.join(PROJECT_DIR, ".env")
        self._upsert_env_vars(env_path, {"GEMINI_API_KEY": clean_key, "GEMINI_MODEL": clean_model})

        # Verify with a minimal live test call
        text, err = self.call_gemini_prompt("Reply with exactly: OK", temperature=0.0, max_output_tokens=10, timeout=8)
        return {
            "gemini_configured": True,
            "verified": bool(text),
            "model": clean_model,
            "mode": "GEMINI_AI" if text else "LOCAL_ENGINE",
            "message": "Gemini API key saved and verified successfully!" if text else f"Key saved, but verification failed: {err}",
        }

    def _upsert_env_vars(self, env_path: str, updates: Dict[str, str]) -> None:
        """Update or append key=value pairs in a .env file."""
        lines = []
        if os.path.isfile(env_path):
            with open(env_path, "r", encoding="utf-8") as f:
                lines = f.read().splitlines()

        remaining = dict(updates)
        new_lines = []
        for line in lines:
            stripped = line.strip()
            if stripped and not stripped.startswith("#") and "=" in stripped:
                k = stripped.split("=", 1)[0].strip()
                if k in remaining:
                    new_lines.append(f"{k}={remaining.pop(k)}")
                    continue
            new_lines.append(line)

        for k, v in remaining.items():
            new_lines.append(f"{k}={v}")

        with open(env_path, "w", encoding="utf-8") as f:
            f.write("\n".join(new_lines) + "\n")

    def generate_narrative(
        self,
        url: str,
        risk_score: int,
        verdict: str,
        risk_level: str,
        features: Dict[str, Any],
        top_reasons: list,
    ) -> str:
        """
        Generate a concise, human-readable security assessment narrative using Gemini.
        Falls back to deterministic local AI synthesis if API key is missing or call fails.
        """
        if self.is_available:
            key_signals = [r for r in top_reasons[:3]]
            facts = {
                "url": url,
                "risk_score": risk_score,
                "verdict": verdict,
                "risk_level": risk_level,
                "has_https": bool(features.get("has_https", 0)),
                "num_hyphens": int(features.get("num_hyphens", 0)),
                "has_ip_address": bool(features.get("has_ip_address", 0)),
                "has_suspicious_tld": bool(features.get("has_suspicious_tld", 0)),
                "url_entropy": round(float(features.get("url_entropy", 0)), 2),
                "key_signals": key_signals,
            }
            prompt = (
                "You are PhishGuard Nexus AI, an elite cybersecurity SOC analyst assistant. "
                "Your role is to summarize the verified ML scan findings for a human security analyst.\n"
                "CRITICAL CONSTRAINTS:\n"
                "1. You MUST NOT contradict the ML verdict or risk score provided.\n"
                "2. Never invent features or threat evidence that are not in the facts.\n"
                "3. Provide exactly 2 or 3 concise, highly professional sentences explaining why the URL "
                "received this risk score and what immediate action the analyst or user should take.\n"
                "4. Do not include markdown headers or bullet points; write clean, readable prose.\n\n"
                f"Verified Security Findings:\n{json.dumps(facts, indent=2)}"
            )
            text, _ = self.call_gemini_prompt(prompt, temperature=0.2, max_output_tokens=600, timeout=12)
            if text:
                return text

        return self._synthesize_local_narrative(url, risk_score, verdict, risk_level, features, top_reasons)

    def generate_auto_explanation(self, dossier: Dict[str, Any]) -> Dict[str, Any]:
        """
        Automatically generate a rich, plain-English AI explanation for an entire scan dossier.
        Uses Gemini API when configured, with automatic deterministic fallback.
        """
        identity = dossier.get("identity", {})
        what_why_how = dossier.get("what_why_how", {})
        evidence = dossier.get("evidence_explorer", [])

        local_summary = what_why_how.get("why", {}).get("summary") or what_why_how.get("what", {}).get("summary", "")
        local_advice = what_why_how.get("what_next", {}).get("primary_action", "")

        if self.is_available:
            facts = {
                "url": dossier.get("url"),
                "website_name": identity.get("website_name"),
                "category": identity.get("category"),
                "verification_status": identity.get("verification_status"),
                "impersonation_detected": identity.get("impersonation", {}).get("detected", False),
                "verdict": dossier.get("verdict"),
                "risk_score": dossier.get("risk_score"),
                "confidence": f"{round(float(dossier.get('confidence', 0.8)) * 100, 1)}%",
                "top_evidence": [
                    f"{e.get('finding')} ({e.get('direction')}): {e.get('simple_explanation')}"
                    for e in evidence[:5]
                ],
            }
            prompt = (
                "You are PhishGuard Auto-Explainer AI, helping everyday non-technical users understand a website safety scan.\n"
                "RULES:\n"
                "1. Never contradict the verdict or risk score.\n"
                "2. Never invent facts outside the JSON below.\n"
                "3. Return valid JSON ONLY with keys: 'headline', 'plain_english', 'safety_advice'.\n"
                "   - headline: 1 short sentence summarizing what the site is and its safety.\n"
                "   - plain_english: 2-3 simple sentences explaining why it got this score in everyday language.\n"
                "   - safety_advice: 1 clear sentence telling the user what to do next.\n\n"
                f"SCAN FACTS:\n{json.dumps(facts, indent=2)}"
            )
            text, _ = self.call_gemini_prompt(prompt, temperature=0.2, max_output_tokens=1024, timeout=15)
            if text:
                try:
                    cleaned = text.strip()
                    if cleaned.startswith("```"):
                        cleaned = cleaned.strip("`")
                        if cleaned.startswith("json"):
                            cleaned = cleaned[4:].strip()
                    parsed = json.loads(cleaned)
                    if all(k in parsed for k in ("headline", "plain_english", "safety_advice")):
                        return {
                            "headline": str(parsed["headline"]),
                            "plain_english": str(parsed["plain_english"]),
                            "safety_advice": str(parsed["safety_advice"]),
                            "source": "GEMINI_AI",
                            "model": self.active_model,
                        }
                except Exception:
                    if not text.lstrip().startswith("{"):
                        return {
                            "headline": f"{identity.get('website_name', 'Website')} — {dossier.get('verdict')} ({dossier.get('risk_score')}/100)",
                            "plain_english": text,
                            "safety_advice": local_advice,
                            "source": "GEMINI_AI",
                            "model": self.active_model,
                        }

        return {
            "headline": f"{identity.get('website_name', 'Website')} — {dossier.get('verdict')} ({dossier.get('risk_score')}/100)",
            "plain_english": local_summary,
            "safety_advice": local_advice,
            "source": "LOCAL_ENGINE",
            "model": "PhishGuard Deterministic XAI",
        }

    def _synthesize_local_narrative(
        self,
        url: str,
        risk_score: int,
        verdict: str,
        risk_level: str,
        features: Dict[str, Any],
        top_reasons: list,
    ) -> str:
        """
        Deterministic, grounded SOC analyst narrative synthesis.
        Guarantees that a clear, professional security briefing is always available
        even when offline or running without a Gemini API key.
        """
        has_https = bool(features.get("has_https", 0))
        has_ip = bool(features.get("has_ip_address", 0))
        entropy = round(float(features.get("url_entropy", 0.0)), 2)
        has_suspicious_tld = bool(features.get("has_suspicious_tld", 0))
        suspicious_kw = bool(features.get("has_suspicious_keywords", 0))

        from urllib.parse import urlparse
        try:
            parsed = urlparse(url)
            host = parsed.netloc or url
        except Exception:
            host = url

        reasons_text = f" Driven primarily by {top_reasons[0].lower()}." if top_reasons else ""

        if verdict == "Safe":
            protocol_desc = "valid HTTPS encryption" if has_https else "standard protocol formatting"
            return (
                f"PhishGuard AI evaluated {host} and confirmed legitimate architectural properties with {protocol_desc}. "
                f"With a low risk score of {risk_score}/100 and consistent lexical entropy ({entropy}), "
                f"the target exhibits standard structural characteristics with no deceptive credential-harvesting indicators detected."
            )
        elif verdict == "Suspicious":
            flags = []
            if not has_https:
                flags.append("absence of HTTPS")
            if has_suspicious_tld:
                flags.append("non-standard TLD registry")
            if suspicious_kw:
                flags.append("suspicious authentication keywords")
            if has_ip:
                flags.append("raw IP address destination")
            flag_str = ", ".join(flags) if flags else "elevated character entropy or atypical subdomain depth"
            return (
                f"PhishGuard AI flagged elevated risk markers on {host} (Risk Score: {risk_score}/100).{reasons_text} "
                f"Notable concerns include {flag_str}. Analysts and users should exercise caution and avoid submitting personal information or credentials."
            )
        else:  # Phishing
            return (
                f"PhishGuard AI identified critical phishing signals targeting {host} with a high risk score of {risk_score}/100.{reasons_text} "
                f"The URL exhibits structural patterns commonly observed in deceptive phishing campaigns. "
                f"Direct interaction is strongly discouraged; immediate containment and threat blocking are recommended."
            )


# Singleton instance
gemini_service = GeminiExplainerService()
