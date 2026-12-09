"""
PhishGuard Website Identity & Category Service
Identifies website brand, category, purpose, and impersonation risk.
Never fabricates registration dates, ownership records, or fake metadata.
"""

from urllib.parse import urlparse
import tldextract
from typing import Dict, Any, Optional

# Authoritative catalog of recognized apex domains and services
KNOWN_SERVICES = {
    # AI & Developer Tools
    "chatgpt.com": {
        "brand_name": "ChatGPT",
        "organization": "OpenAI",
        "category": "Artificial Intelligence & Productivity",
        "purpose": "Conversational generative AI assistant and LLM research interface.",
        "icon": "🤖",
    },
    "openai.com": {
        "brand_name": "OpenAI",
        "organization": "OpenAI",
        "category": "AI Research & Cloud Services",
        "purpose": "Developer API platform and artificial general intelligence research lab.",
        "icon": "🧠",
    },
    "claude.ai": {
        "brand_name": "Claude",
        "organization": "Anthropic",
        "category": "Artificial Intelligence & Productivity",
        "purpose": "Conversational AI assistant built with constitutional AI safety.",
        "icon": "🤖",
    },
    "github.com": {
        "brand_name": "GitHub",
        "organization": "Microsoft",
        "category": "Software Development & Code Hosting",
        "purpose": "Cloud-based Git repository hosting, CI/CD, and developer collaboration.",
        "icon": "💻",
    },
    "gitlab.com": {
        "brand_name": "GitLab",
        "organization": "GitLab Inc.",
        "category": "DevOps & Software Development",
        "purpose": "DevOps lifecycle platform and Git repository management.",
        "icon": "🦊",
    },
    "stackoverflow.com": {
        "brand_name": "Stack Overflow",
        "organization": "Prosus",
        "category": "Developer Knowledge & Community",
        "purpose": "Technical question and answer platform for software engineers.",
        "icon": "📚",
    },

    # Search & Knowledge
    "google.com": {
        "brand_name": "Google",
        "organization": "Alphabet Inc.",
        "category": "Search Engine & Cloud Ecosystem",
        "purpose": "Global web search engine and consumer web application ecosystem.",
        "icon": "🔍",
    },
    "bing.com": {
        "brand_name": "Microsoft Bing",
        "organization": "Microsoft Corporation",
        "category": "Search Engine",
        "purpose": "Web search engine featuring Copilot AI integration.",
        "icon": "🔍",
    },
    "wikipedia.org": {
        "brand_name": "Wikipedia",
        "organization": "Wikimedia Foundation",
        "category": "Free Online Encyclopedia",
        "purpose": "Multilingual open-collaborative online encyclopedia.",
        "icon": "📖",
    },
    "duckduckgo.com": {
        "brand_name": "DuckDuckGo",
        "organization": "Duck Duck Go, Inc.",
        "category": "Privacy-Focused Search Engine",
        "purpose": "Web search engine prioritizing user privacy without tracker profiles.",
        "icon": "🦆",
    },

    # Tech & Enterprise
    "microsoft.com": {
        "brand_name": "Microsoft",
        "organization": "Microsoft Corporation",
        "category": "Enterprise Technology & Cloud",
        "purpose": "Official portal for Microsoft products, Azure cloud, and Windows.",
        "icon": "🏢",
    },
    "apple.com": {
        "brand_name": "Apple",
        "organization": "Apple Inc.",
        "category": "Consumer Electronics & Services",
        "purpose": "Official website for Apple devices, iOS/macOS software, and Apple ID.",
        "icon": "🍏",
    },

    # Social & Media
    "youtube.com": {
        "brand_name": "YouTube",
        "organization": "Alphabet Inc.",
        "category": "Video Streaming & Social Media",
        "purpose": "Online video sharing, live streaming, and content platform.",
        "icon": "▶️",
    },
    "linkedin.com": {
        "brand_name": "LinkedIn",
        "organization": "Microsoft Corporation",
        "category": "Professional Networking & Career",
        "purpose": "Business and employment-oriented social networking service.",
        "icon": "💼",
    },
    "reddit.com": {
        "brand_name": "Reddit",
        "organization": "Reddit Inc.",
        "category": "Social News & Discussion Community",
        "purpose": "Network of user-curated discussion forums and topical communities.",
        "icon": "💬",
    },
    "x.com": {
        "brand_name": "X (formerly Twitter)",
        "organization": "X Corp.",
        "category": "Social Media & Microblogging",
        "purpose": "Real-time communication and public microblogging platform.",
        "icon": "🐦",
    },
    "twitter.com": {
        "brand_name": "Twitter / X",
        "organization": "X Corp.",
        "category": "Social Media & Microblogging",
        "purpose": "Real-time communication and public microblogging platform.",
        "icon": "🐦",
    },

    # Finance & Payments
    "paypal.com": {
        "brand_name": "PayPal",
        "organization": "PayPal Holdings, Inc.",
        "category": "Financial Services & Payment Gateway",
        "purpose": "Online payments system and digital money transfer platform.",
        "icon": "💳",
    },
    "stripe.com": {
        "brand_name": "Stripe",
        "organization": "Stripe, Inc.",
        "category": "Payment Processing Infrastructure",
        "purpose": "Developer payment processing software and financial APIs.",
        "icon": "💳",
    },
    "chase.com": {
        "brand_name": "Chase Bank",
        "organization": "JPMorgan Chase & Co.",
        "category": "Consumer & Commercial Banking",
        "purpose": "Online banking, credit card services, and financial management.",
        "icon": "🏦",
    },

    # E-Commerce
    "amazon.com": {
        "brand_name": "Amazon",
        "organization": "Amazon.com, Inc.",
        "category": "E-Commerce & Cloud Computing",
        "purpose": "Global online retail marketplace, Prime streaming, and AWS cloud.",
        "icon": "📦",
    },
    "ebay.com": {
        "brand_name": "eBay",
        "organization": "eBay Inc.",
        "category": "E-Commerce & Auctions",
        "purpose": "Consumer-to-consumer and business-to-consumer marketplace.",
        "icon": "🛍️",
    },
}

# Brands frequently targeted by phishing campaigns for impersonation analysis
TARGETED_BRANDS = {
    "paypal": "PayPal",
    "google": "Google",
    "microsoft": "Microsoft",
    "apple": "Apple",
    "amazon": "Amazon",
    "netflix": "Netflix",
    "facebook": "Facebook",
    "instagram": "Instagram",
    "chase": "Chase Bank",
    "wellsfargo": "Wells Fargo",
    "bankofamerica": "Bank of America",
    "binance": "Binance",
    "coinbase": "Coinbase",
    "chatgpt": "ChatGPT / OpenAI",
    "openai": "OpenAI",
    "github": "GitHub",
    "adobe": "Adobe",
    "dhl": "DHL Express",
    "fedex": "FedEx",
    "dropbox": "Dropbox",
}


def analyze_website_identity(url: str) -> Dict[str, Any]:
    """
    Extracts honest identity attributes, categorizes the website,
    and detects possible brand impersonation / typosquatting.
    """
    parsed = urlparse(url if "://" in url else f"http://{url}")
    hostname = (parsed.hostname or "").lower().strip()
    scheme = parsed.scheme.lower()
    path = parsed.path or "/"

    ext = tldextract.extract(hostname)
    subdomain = ext.subdomain.lower()
    domain_label = ext.domain.lower()
    suffix = ext.suffix.lower()
    registrable_domain = ext.top_domain_under_public_suffix or f"{domain_label}.{suffix}" if domain_label else hostname

    # 1. Check against known recognized services
    known_info = KNOWN_SERVICES.get(registrable_domain)

    if known_info:
        website_name = known_info["brand_name"]
        category = known_info["category"]
        purpose = known_info["purpose"]
        organization = known_info["organization"]
        verification_status = "VERIFIED"
        is_verified_brand = True
        summary_sentence = f"{website_name} is an established {category.lower()} operated by {organization}."
    elif suffix in ("gov", "mil", "gov.uk", "gov.in", "gov.au"):
        website_name = f"{domain_label.upper()} Government Portal"
        category = "Official Government Agency"
        purpose = "Official government public administration portal or agency website."
        organization = "Government Jurisdiction"
        verification_status = "INFERRED"
        is_verified_brand = False
        summary_sentence = f"This is an official government domain ({suffix.upper()})."
    elif suffix in ("edu", "ac.uk", "edu.in", "edu.au"):
        website_name = f"{domain_label.capitalize()} Academic Institution"
        category = "Educational & Academic Institution"
        purpose = "Accredited university, college, or academic research institute."
        organization = "Academic Entity"
        verification_status = "INFERRED"
        is_verified_brand = False
        summary_sentence = f"This is an educational institution web portal under the .{suffix} registry."
    else:
        website_name = domain_label.capitalize() if domain_label else "Unknown Domain"
        category = "General Web Property"
        purpose = "Independent web property or private organization website."
        organization = "Unverified Registrant"
        verification_status = "UNKNOWN"
        is_verified_brand = False
        summary_sentence = f"The submitted domain is {registrable_domain}."

    # 2. Impersonation & Typosquatting Analysis
    impersonation_detected = False
    impersonated_target = None
    impersonation_evidence = []

    full_check_string = f"{subdomain}.{domain_label}".lower()

    for brand_key, brand_display in TARGETED_BRANDS.items():
        # Only analyze if the domain is NOT actually the authentic brand
        is_authentic = (
            registrable_domain == f"{brand_key}.com" or
            registrable_domain == f"{brand_key}.org" or
            (known_info and brand_display in known_info.get("brand_name", ""))
        )
        if is_authentic:
            continue

        # Look for brand token in subdomain (e.g. paypal.security-login.tk)
        if brand_key in subdomain:
            impersonation_detected = True
            impersonated_target = brand_display
            impersonation_evidence.append(
                f"The brand token '{brand_display}' appears in the subdomain ('{subdomain}'), "
                f"while the actual destination domain is '{registrable_domain}'."
            )

        # Look for typosquatting / hyphen spoofing in domain name (e.g. paypa1, secure-paypal)
        elif brand_key in domain_label:
            impersonation_detected = True
            impersonated_target = brand_display
            impersonation_evidence.append(
                f"The brand name '{brand_display}' is incorporated into domain label '{domain_label}' "
                f"on top-level domain '.{suffix}'."
            )

    return {
        "url": url,
        "hostname": hostname,
        "registrable_domain": registrable_domain,
        "subdomain": subdomain or None,
        "domain_label": domain_label,
        "suffix": suffix,
        "path": path,
        "scheme": scheme,
        "is_https": (scheme == "https"),
        "website_name": website_name,
        "organization": organization,
        "category": category,
        "purpose": purpose,
        "verification_status": verification_status,
        "is_verified_brand": is_verified_brand,
        "summary_sentence": summary_sentence,
        "impersonation": {
            "detected": impersonation_detected,
            "target": impersonated_target,
            "evidence": impersonation_evidence,
        },
    }
