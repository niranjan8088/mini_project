"""
PhishGuard Contextual AI Explainer Chat Service
Powers the interactive conversational assistant on scan results.

CONSTRAINTS:
- Strictly grounded in the scan's verified evidence.
- Never contradicts the ML verdict or invents security findings.
- Uses Gemini API when GEMINI_API_KEY is present (backend-only).
- Provides comprehensive, high-quality local deterministic responses when Gemini is offline.
"""

import json
import logging
from typing import Dict, Any, Optional

from .gemini_service import gemini_service

logger = logging.getLogger("phishguard.explainer_chat")


class ExplainerChatService:
    """Answers visitor questions about a specific scan using verified facts."""

    def answer_question(self, dossier: Dict[str, Any], user_message: str) -> Dict[str, Any]:
        """
        Answers a user's question using Gemini if available, or the local deterministic engine.
        """
        user_message_clean = user_message.strip()
        if not user_message_clean:
            return {
                "answer": "Please ask a question about this website or select one of the suggested prompts below.",
                "source": "LOCAL_ENGINE",
            }

        # Try Gemini API first if key exists
        gemini_answer = self._call_gemini(dossier, user_message_clean)
        if gemini_answer:
            return {
                "answer": gemini_answer,
                "source": "GEMINI_AI",
            }

        # Fallback to local deterministic grounded engine
        local_answer = self._local_grounded_answer(dossier, user_message_clean)
        return {
            "answer": local_answer,
            "source": "LOCAL_ENGINE",
        }

    def _call_gemini(self, dossier: Dict[str, Any], user_message: str) -> Optional[str]:
        if not gemini_service.is_available:
            return None

        identity = dossier.get("identity", {})
        what_why_how = dossier.get("what_why_how", {})
        evidence = dossier.get("evidence_explorer", [])
        top_evidence = [
            f"- {e.get('finding')}: {e.get('simple_explanation')} (Impact: {e.get('direction')})"
            for e in evidence[:6]
        ]

        facts_context = {
            "url": dossier.get("url"),
            "website_name": identity.get("website_name"),
            "category": identity.get("category"),
            "is_verified": identity.get("is_verified_brand"),
            "verdict": dossier.get("verdict"),
            "risk_score": dossier.get("risk_score"),
            "risk_level": dossier.get("risk_level"),
            "confidence": f"{round(float(dossier.get('confidence', 0.8)) * 100, 1)}%",
            "what_is_it": what_why_how.get("what", {}).get("summary"),
            "why_decision": what_why_how.get("why", {}).get("summary"),
            "key_evidence": top_evidence,
        }

        system_prompt = (
            "You are PhishGuard AI Explainer, an expert cybersecurity and web safety guide designed to help ordinary people. "
            "You are explaining a specific website scan. "
            "STRICT RULES:\n"
            "1. You MUST NEVER contradict the ML scan verdict or risk score provided in the facts.\n"
            "2. Never invent security findings, ownership data, or malware behavior not present in the facts.\n"
            "3. Explain in warm, clear, conversational English using everyday analogies.\n"
            "4. Keep your answer focused, reassuring, and concise (under 4 short paragraphs).\n"
            "5. If the website is safe, explain why without guaranteeing absolute immunity.\n"
            "6. If the website is suspicious or phishing, give immediate step-by-step guidance on what to avoid."
        )

        user_prompt = (
            f"VERIFIED SCAN FACTS:\n{json.dumps(facts_context, indent=2)}\n\n"
            f"USER QUESTION: \"{user_message}\"\n\n"
            f"Answer the user's question directly and helpfully based on the verified facts above:"
        )

        text, _ = gemini_service.call_gemini_prompt(
            f"{system_prompt}\n\n{user_prompt}",
            temperature=0.3,
            max_output_tokens=1024,
            timeout=15,
        )
        return text

    def _local_grounded_answer(self, dossier: Dict[str, Any], user_message: str) -> str:
        """
        Deterministic, grounded response engine.
        Answers all 8 standard user inquiries and general queries based on verified scan data.
        """
        q = user_message.lower()
        url = dossier.get("url", "the submitted URL")
        identity = dossier.get("identity", {})
        verdict = dossier.get("verdict", "Suspicious")
        risk_score = dossier.get("risk_score", 50)
        confidence = round(float(dossier.get("confidence", 0.8)) * 100, 1)
        what_why_how = dossier.get("what_why_how", {})
        evidence = dossier.get("evidence_explorer", [])

        website_name = identity.get("website_name", "Unknown Website")
        domain = identity.get("domain", url)
        category = identity.get("category", "General Website")
        is_verified = identity.get("is_verified_brand", False)
        impersonation = identity.get("impersonation", {})

        # 0. Conversational greetings / assistant identity
        q_stripped = q.strip(" ?!.")
        if any(p in q for p in ("ur name", "your name", "who are you", "what are you", "who r u")):
            return (
                f"I am PhishGuard AI Copilot, your explainable cybersecurity assistant. "
                f"Right now I am helping you analyze {url} ({verdict}, Risk Score: {risk_score}/100). "
                f"Ask me anything about this website or how PhishGuard scored it!"
            )
        if q_stripped in ("hi", "hello", "hey", "hii", "hlo", "yo"):
            return (
                f"Hello! I'm PhishGuard AI Copilot. I've reviewed {domain} "
                f"({verdict}, {risk_score}/100). What would you like to know about this website?"
            )
        if any(t in q for t in ("thank", "thanks", "thx")):
            return "You're welcome! Let me know if you want to inspect another detail or scan another URL."

        # 1. "What is this website?"
        if "what is this" in q or "what website" in q or "who owns" in q or "what does it do" in q:
            if is_verified:
                return (
                    f"**{website_name}** is a recognized, established platform in the **{category}** category.\n\n"
                    f"The submitted web address `{url}` belongs to the official domain `{domain}`. "
                    f"{identity.get('purpose', '')}"
                )
            elif impersonation.get("detected"):
                return (
                    f"This website (`{domain}`) is **NOT** an official website. "
                    f"It appears to be impersonating **{impersonation.get('target')}** by copying its brand name into an unverified web address.\n\n"
                    f"Treat this site with extreme caution — legitimate companies do not operate from unrelated domains like `{domain}`."
                )
            else:
                return (
                    f"The submitted address `{url}` points to `{domain}` ({category}).\n\n"
                    f"Its brand identity is currently **unverified** in PhishGuard's recognized platform catalog. "
                    f"You can optionally click **Inspect Website Information** above to safely preview its page title and metadata without visiting it."
                )

        # 2. "Why is it suspicious or safe?" / "Explain every warning one by one"
        if "every warning" in q or "one by one" in q or "list all" in q:
            risky_items = [e for e in evidence if e.get("direction") == "increases_risk"]
            safe_items = [e for e in evidence if e.get("direction") == "decreases_risk"]
            if risky_items:
                lines = [
                    f"Here is a breakdown of the **{len(risky_items)} risk signals** found on `{domain}`:\n"
                ]
                for i, item in enumerate(risky_items, 1):
                    lines.append(
                        f"**{i}. {item.get('finding')}** (Observed: `{item.get('observed_value')}`)\n"
                        f"   {item.get('simple_explanation')}"
                    )
                return "\n".join(lines)
            else:
                lines = [
                    f"No active phishing warnings were triggered on `{domain}`. Here are the **positive safety checks** that passed:\n"
                ]
                for i, item in enumerate(safe_items[:5], 1):
                    lines.append(f"**{i}. {item.get('finding')}** — {item.get('simple_explanation')}")
                return "\n".join(lines)

        if "why" in q or "suspicious" in q or "safe" in q or "flagged" in q:
            why_summary = what_why_how.get("why", {}).get("summary", "")
            top_items = evidence[:3]
            bullets = "\n".join([f"• **{e.get('finding')}:** {e.get('simple_explanation')}" for e in top_items])
            return f"{why_summary}\n\n**Key Signals:**\n{bullets}"

        # 3. "What does this risk score mean?"
        if "risk score" in q or "score mean" in q or "number" in q:
            return (
                f"The Risk Score for `{domain}` is **{risk_score}/100** (Confidence: **{confidence}%**).\n\n"
                f"• **0–30 (Safe):** Normal web patterns with no deceptive signs.\n"
                f"• **31–70 (Suspicious):** Mixed or unusual patterns requiring extra caution.\n"
                f"• **71–100 (Phishing):** Strong evidence of deception or impersonation.\n\n"
                f"At **{risk_score}/100**, PhishGuard classifies this URL as **{verdict}**."
            )

        # 4. "Can I safely open this website?"
        if "open" in q or "visit" in q or "click" in q or "can i" in q:
            if verdict == "Phishing":
                return (
                    f"**No — do not open or interact with `{url}`.**\n\n"
                    f"It scored **{risk_score}/100** and displays strong phishing characteristics. "
                    f"Opening it could expose you to fake login pages, credential theft, or malicious downloads."
                )
            elif verdict == "Suspicious":
                return (
                    f"**Proceed with high caution.** `{url}` scored **{risk_score}/100** (Suspicious).\n\n"
                    f"Avoid entering passwords, payment details, or personal information unless you independently verify the link through an official source."
                )
            else:
                return (
                    f"**Yes, `{url}` appears safe to visit with standard internet caution** (Risk Score: **{risk_score}/100**).\n\n"
                    f"Always confirm your browser displays the secure HTTPS padlock and that the address bar matches the exact domain you intended to visit."
                )

        # 5. "What is phishing?"
        if "what is phishing" in q:
            return (
                "**Phishing** is an online scam where attackers create fake websites, emails, or messages that pretend to be trusted companies "
                "(like banks, email providers, or popular services) to trick people into sharing passwords, credit card numbers, or personal details.\n\n"
                "They often use look-alike web addresses, urgent threats, or unencrypted links to deceive visitors."
            )

        # 6. "What should I do if I entered my password?"
        if "entered my password" in q or "password" in q or "clicked" in q or "credentials" in q:
            return (
                "If you believe you entered your password or personal details on a suspicious or fake website, take these steps **immediately**:\n\n"
                "1. **Close the tab immediately** and do not enter any further codes or information.\n"
                "2. **Change your password** right away on the official website (by typing the known real address yourself, never via links).\n"
                "3. **Enable Two-Factor Authentication (2FA)** on your account if it is not already enabled.\n"
                "4. **Change any reused passwords** on other accounts that shared the same password.\n"
                "5. **If you entered payment details**, contact your bank or card issuer immediately to freeze or replace the card."
            )

        # 7. "Explain this result in simple English"
        if "simple" in q or "english" in q or "plain" in q or "eli5" in q:
            what_simple = what_why_how.get("what", {}).get("summary", "")
            why_simple = what_why_how.get("why", {}).get("summary", "")
            next_simple = what_why_how.get("what_next", {}).get("primary_action", "")
            return f"**In Simple English:**\n\n{what_simple}\n\n{why_simple}\n\n**What to do:** {next_simple}"

        # Default fallback grounded in dossier
        return (
            f"Based on PhishGuard's verified scan of `{url}`:\n\n"
            f"• **Verdict:** {verdict} (Risk Score: **{risk_score}/100**, Confidence: **{confidence}%**)\n"
            f"• **Website Identity:** {website_name} ({category})\n"
            f"• **Summary:** {what_why_how.get('why', {}).get('summary', 'Analysis complete.')}\n\n"
            f"Try asking one of the quick questions below for a deeper breakdown."
        )

    def answer_general_question(
        self,
        question: str,
        history: Optional[list] = None,
        current_page: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        General PhishGuard AI Assistant Q&A across any page.
        Automatically detects if a URL is mentioned in the question and includes real ML scan context.
        """
        q_clean = question.strip()
        if not q_clean:
            return {
                "answer": "Ask me any question about phishing, website safety, or PhishGuard Nexus!",
                "source": "LOCAL_ENGINE",
                "model": "PhishGuard Local AI",
            }

        # Check if the user included a URL in their question
        import re
        url_match = re.search(r"https?://[^\s<>\"']+", q_clean)
        inline_scan_context = None
        if url_match:
            candidate_url = url_match.group(0).rstrip(".,);!?")
            try:
                from .url_validator import validate_url
                from .feature_extractor import extract_features
                from .ml_predictor import predictor
                from .identity_service import analyze_website_identity

                if not predictor.is_loaded:
                    predictor.load_models()
                valid_url = validate_url(candidate_url)
                feats = extract_features(valid_url)
                pred = predictor.predict(feats)
                ident = analyze_website_identity(valid_url)
                inline_scan_context = {
                    "url": valid_url,
                    "website_name": ident.get("website_name"),
                    "verification_status": ident.get("verification_status"),
                    "impersonation": ident.get("impersonation"),
                    "verdict": pred.get("verdict"),
                    "risk_score": pred.get("risk_score"),
                    "confidence": f"{round(float(pred.get('confidence', 0.8)) * 100, 1)}%",
                    "has_https": bool(feats.get("has_https", 0)),
                    "has_suspicious_tld": bool(feats.get("has_suspicious_tld", 0)),
                }
            except Exception:
                inline_scan_context = None

        if gemini_service.is_available:
            history_lines = []
            for item in (history or [])[-6:]:
                role = "User" if item.get("role") == "user" else "Assistant"
                history_lines.append(f"{role}: {item.get('text', '')}")
            history_block = "\n".join(history_lines)

            system_prompt = (
                "You are PhishGuard Nexus AI, a friendly, accurate cybersecurity and phishing-detection assistant.\n"
                "You help users understand websites, phishing tactics, URL safety, and how PhishGuard Nexus works "
                "(22 URL DNA features, 4-model ML ensemble: Random Forest, Gradient Boosting, Decision Tree, Logistic Regression, "
                "Exact Local Tree Path XAI, and SSRF-protected Safe Page Inspection).\n"
                "RULES:\n"
                "1. Give clear, concise, practical answers in plain English (2-4 short paragraphs or bullets).\n"
                "2. If LIVE_URL_SCAN_FACTS are provided below, base your safety verdict strictly on those facts—never contradict the ML verdict.\n"
                "3. Never invent scan numbers or ownership claims."
            )
            parts = [system_prompt]
            if current_page:
                parts.append(f"USER CURRENT PAGE: {current_page}")
            if inline_scan_context:
                parts.append(f"LIVE_URL_SCAN_FACTS:\n{json.dumps(inline_scan_context, indent=2)}")
            if history_block:
                parts.append(f"RECENT CONVERSATION:\n{history_block}")
            parts.append(f"USER QUESTION: {q_clean}\n\nReply helpfully:")

            text, _ = gemini_service.call_gemini_prompt(
                "\n\n".join(parts),
                temperature=0.3,
                max_output_tokens=1024,
                timeout=15,
            )
            if text:
                return {
                    "answer": text,
                    "source": "GEMINI_AI",
                    "model": gemini_service.active_model,
                }

        # Deterministic local fallback
        answer = self._local_general_answer(q_clean, inline_scan_context)
        return {
            "answer": answer,
            "source": "LOCAL_ENGINE",
            "model": "PhishGuard Local AI",
        }

    def _local_general_answer(self, question: str, scan_ctx: Optional[Dict[str, Any]] = None) -> str:
        q = question.lower()
        q_stripped = q.strip(" ?!.")
        if any(p in q for p in ("ur name", "your name", "who are you", "what are you", "who r u")):
            return (
                "I am **PhishGuard AI**, your cybersecurity and phishing-detection assistant. "
                "You can ask me about website safety, how our ML models work, or paste any URL for an instant check!"
            )
        if q_stripped in ("hi", "hello", "hey", "hii", "hlo", "yo"):
            return "Hello! I'm **PhishGuard AI**. Ask me any cybersecurity question or paste a URL to check its safety."
        if any(t in q for t in ("thank", "thanks", "thx")):
            return "You're welcome! Stay safe online and let me know if you need anything else."
        if scan_ctx:
            return (
                f"I ran an instant PhishGuard check on `{scan_ctx['url']}`:\n\n"
                f"• **Verdict:** {scan_ctx['verdict']} (Risk Score: **{scan_ctx['risk_score']}/100**, Confidence: **{scan_ctx['confidence']}**)\n"
                f"• **Website:** {scan_ctx['website_name']} ({scan_ctx['verification_status']})\n"
                f"• **HTTPS:** {'Enabled' if scan_ctx['has_https'] else 'Not detected'}\n\n"
                f"For the full XAI breakdown and Safe Page Inspection, run this URL in the **Scanner** page."
            )
        if "how" in q and ("work" in q or "detect" in q or "phishguard" in q or "model" in q):
            return (
                "**How PhishGuard Nexus Works:**\n\n"
                "1. **Zero-Network URL DNA (22 Features):** Extracts structure, protocol, entropy, and lexical signals in <5ms without contacting the target server.\n"
                "2. **4-Model ML Ensemble:** Combines Random Forest, Gradient Boosting, Decision Tree, and Logistic Regression into a calibrated 0–100 risk score.\n"
                "3. **Exact Tree Path XAI:** Explains exactly which URL traits pushed the risk up or down."
            )
        if "phishing" in q:
            return (
                "**Phishing** is a cyberattack where scammers impersonate trusted brands (banks, email, AI tools, delivery services) using fake links "
                "to steal passwords, OTPs, or payment details.\n\n"
                "**Quick checks:** Verify the exact root domain, look out for urgent threats, and scan unfamiliar links in PhishGuard before clicking."
            )
        if "https" in q or "ssl" in q or "padlock" in q:
            return (
                "**HTTPS** encrypts data between your browser and a website, but **HTTPS alone does not prove a site is safe**—many phishing sites also use free SSL certificates.\n\n"
                "Always check the **actual domain name** (e.g., `paypal.com` vs `paypal-verify.tk`), not just the padlock icon."
            )
        if "password" in q or "clicked" in q or "hacked" in q:
            return (
                "If you clicked a suspicious link or entered your password:\n"
                "1. Close the page immediately.\n"
                "2. Change your password directly on the official website.\n"
                "3. Turn on Two-Factor Authentication (2FA) and update any accounts sharing that password."
            )
        return (
            "I am **PhishGuard AI**. You can ask me:\n"
            "• How PhishGuard detects phishing URLs\n"
            "• What a risk score or XAI warning means\n"
            "• Safety advice if you clicked a suspicious link\n"
            "• Or paste any `https://...` URL here for an instant AI safety check!"
        )


explainer_chat = ExplainerChatService()
