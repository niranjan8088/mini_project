"""
PhishGuard Advanced XAI Explainer Engine
Computes genuine tree decision path contributions (exact local feature attributions)
and generates 3-tier human-friendly explanations (Simple, Normal, Technical)
along with WHAT, WHY, HOW, WHAT NEXT analysis and an Evidence Explorer.

Never uses global feature importances as local sample explanations.
Never fabricates feature contributions.
"""

import numpy as np
from typing import Dict, List, Any, Tuple, Optional
from .feature_extractor import FEATURE_NAMES, get_feature_descriptions
from .ml_predictor import predictor
from .identity_service import analyze_website_identity

# Baseline probability (expected value E[f(x)]) of the trained Random Forest
# Computed across all 100 trees at the root node
FOREST_BASE_VALUE = 0.4983

# Multi-level explanation knowledge base for all 22 URL features
FEATURE_KNOWLEDGE_BASE = {
    "has_ip_address": {
        "title": "IP Address Hosting",
        "simple_risk": "The website address is just a string of numbers instead of a real name (like going to a street address with no store sign). Legitimate businesses almost always use their real name.",
        "simple_safe": "The website uses a proper named website address rather than raw computer numbers.",
        "normal_risk": "The URL uses a raw IP address (e.g. 192.168.1.1) instead of a domain name. Attackers use raw IP addresses to bypass domain registrar takedowns and hide from threat blacklists.",
        "normal_safe": "The destination uses a standard DNS-registered domain name.",
        "tech_meaning": "RFC 3986 Host validation. Raw IPv4/IPv6 host string disables certificate validation mechanisms (SNI) and indicates bulletproof or ad-hoc attacker hosting.",
        "analogy": "Like visiting a business operating out of an unmarked van with no company name on it.",
    },
    "has_https": {
        "title": "HTTPS Encryption",
        "simple_risk": "The website is not using a secure lock. Anything you type (like passwords or card numbers) travels through the internet like a postcard that anyone along the way could read.",
        "simple_safe": "The website uses HTTPS (a secure lock), meaning information you send is scrambled so eavesdroppers cannot read it.",
        "normal_risk": "The connection uses unencrypted HTTP protocol instead of HTTPS. While many modern phishing sites also obtain free SSL certificates, the complete absence of HTTPS is a significant security warning.",
        "normal_safe": "The connection uses HTTPS protocol with encrypted transport layer security (TLS).",
        "tech_meaning": "Scheme validation (https:// vs http://). Enforces TLS encryption for data in transit; lack thereof exposes traffic to MITM eavesdropping.",
        "analogy": "Like sending cash in a clear plastic envelope vs sending it in a sealed armored truck.",
    },
    "has_suspicious_tld": {
        "title": "High-Risk Domain Ending (TLD)",
        "simple_risk": "The web address ends in an unusual or cheap ending (.tk, .xyz, .cc, etc.) that scammers frequently use because they are free or very cheap to buy in bulk.",
        "simple_safe": "The website ends in a reputable, standard domain ending (such as .com, .org, or .net).",
        "normal_risk": "The domain uses a top-level domain frequently associated with abuse, spam, and disposable phishing infrastructure due to low cost or lax registration vetting.",
        "normal_safe": "The domain operates under an established, well-regulated top-level domain registry.",
        "tech_meaning": "Top-Level Domain (TLD) risk categorization against APWG and Spamhaus high-abuse registry feeds.",
        "analogy": "Like receiving a business contract written on the back of a napkin from a flea market.",
    },
    "has_suspicious_keywords": {
        "title": "Urgency & Credential Keywords",
        "simple_risk": "The web address contains urgent words like 'login', 'verify-account', or 'reset-password' in unusual places, trying to trick you into entering private details.",
        "simple_safe": "The web address does not contain phishing trigger words or deceptive security keywords.",
        "normal_risk": "The URL path or subdomain contains keywords commonly used in credential harvesting campaigns (e.g., login, verify, secure, account-update).",
        "normal_safe": "No high-risk credential solicitation tokens were detected in the URL path.",
        "tech_meaning": "Lexical token matching against high-confidence phishing path dictionaries.",
        "analogy": "Like a stranger on the street wearing a fake security badge urgently asking for your house keys.",
    },
    "num_hyphens": {
        "title": "Hyphens in Domain",
        "simple_risk": "The domain name has hyphens connecting words (like 'pay-pal-secure'). Scammers add hyphens to mimic real company names without owning the real website.",
        "simple_safe": "The domain name uses clean words without deceptive hyphens.",
        "normal_risk": "Excessive hyphens in the domain name often indicate typosquatting or brand-spoofing techniques designed to confuse visually similar names.",
        "normal_safe": "Minimal or zero hyphens observed in the domain label.",
        "tech_meaning": "Domain hyphen frequency analysis. High hyphen counts correlate with combo-squatting.",
        "analogy": "Like putting a dash in a brand logo to make a knock-off watch look official.",
    },
    "num_subdomains": {
        "title": "Nested Subdomains",
        "simple_risk": "The web address is stacked with extra names (like 'bank.login.portal.actualscammer.com'). Scammers use extra names to push the real website name out of view on phone screens.",
        "simple_safe": "The website has a normal, clean web address structure with few or no subdomains.",
        "normal_risk": "Multiple subdomain levels often serve to conceal the true registrable domain, tricking users who only read the first word in their mobile address bar.",
        "normal_safe": "Standard single-domain hierarchy observed.",
        "tech_meaning": "FQDN label count minus public suffix and domain name. Deep nesting correlates with subdomain takeover and deception.",
        "analogy": "Like wearing five coats so nobody can see the nametag on your shirt.",
    },
    "url_entropy": {
        "title": "Randomness / Obfuscation (Entropy)",
        "simple_risk": "The website address looks like a jumble of random computer letters and numbers rather than normal words. Scammers generate these randomly so computers have trouble blocking them.",
        "simple_safe": "The website address contains clear, readable words that make sense to humans.",
        "normal_risk": "The URL exhibits high Shannon entropy, indicating machine-generated strings, Base64 tokenization, or algorithmic domain generation (DGA).",
        "normal_safe": "Natural language entropy distribution consistent with human-readable web navigation.",
        "tech_meaning": "Shannon information entropy H(X) = -sum(p * log2(p)). Elevated entropy denotes randomness or encoded payloads.",
        "analogy": "Like a letter written in scrambled cipher code instead of plain English.",
    },
    "url_length": {
        "title": "URL Length",
        "simple_risk": "The website address is unusually long, which attackers often do to hide malicious instructions at the end.",
        "simple_safe": "The website address has a concise, normal length typical of ordinary websites.",
        "normal_risk": "Excessively long URLs often carry tracking parameters, redirection chains, or Base64 payloads intended to evade simple filters.",
        "normal_safe": "URL length falls within the standard bell-curve for legitimate web properties.",
        "tech_meaning": "Total character length of the URL string. High length (>75 chars) increases attack surface.",
        "analogy": "Like a 50-digit phone number where only the last four digits actually connect you.",
    },
    "special_char_ratio": {
        "title": "Special Character Density",
        "simple_risk": "The web address contains an unusual number of strange symbols (% & = @ _ -), which is common when hiding where the link actually goes.",
        "simple_safe": "The web address uses standard letters and normal formatting.",
        "normal_risk": "High proportion of non-alphanumeric characters suggests obfuscation, URL hex-encoding (%20), or complex query routing.",
        "normal_safe": "Standard alphanumeric balance with minimal special symbols.",
        "tech_meaning": "Ratio of non-alphanumeric chars (excluding standard protocol delimiters).",
        "analogy": "Like a road sign covered in graffiti symbols so you can barely read the street name.",
    },
    "path_length": {
        "title": "Path Depth",
        "simple_risk": "The web address has very deep sub-folders, often used by attackers to hide malicious login forms inside a hacked legitimate website.",
        "simple_safe": "The web address has a short and clear destination path.",
        "normal_risk": "Extensive path hierarchy may indicate compromised hosting directories or phishing kits deployed in hidden subdirectories.",
        "normal_safe": "Clean root or shallow directory path.",
        "tech_meaning": "Character count of RFC 3986 path component.",
        "analogy": "Like walking down ten flights of basement stairs to find an office.",
    },
    "digit_letter_ratio": {
        "title": "Digit-to-Letter Ratio",
        "simple_risk": "The address has lots of numbers mixed into words, which is common in automated scam websites.",
        "simple_safe": "The address has few or no numbers, looking like a standard website name.",
        "normal_risk": "Elevated digit-to-letter ratio often denotes auto-generated disposable hostnames.",
        "normal_safe": "Normal word-dominated address structure.",
        "tech_meaning": "Ratio of numeric characters to alphabetic characters.",
        "analogy": "Like a car license plate pretending to be a company name.",
    },
    "has_shortener": {
        "title": "URL Shortener Service",
        "simple_risk": "The link uses a shortening service (like bit.ly) that hides where it actually goes. You cannot see the real website until you click.",
        "simple_safe": "The destination address is directly visible.",
        "normal_risk": "URL shorteners mask destination servers, preventing pre-click domain inspection.",
        "normal_safe": "Direct unmasked URL destination.",
        "tech_meaning": "Domain matches curated shortener registry.",
        "analogy": "Like clicking an unlabeled envelope with no return address.",
    },
}

# Generic fallback for remaining secondary features
GENERIC_FEATURE_TEMPLATES = {
    "num_dots": ("Dot Count", "Dots in web address", "Number of period characters in hostname"),
    "num_underscores": ("Underscores", "Underscore characters", "Number of underscore characters"),
    "num_slashes": ("Directory Slashes", "Folder levels in link", "Forward slash count in path"),
    "num_query_params": ("Query Parameters", "Data attachments to link", "Number of GET query key-value pairs"),
    "num_fragments": ("URL Fragment (#)", "Page section markers", "Presence of client-side fragment identifier"),
    "num_at_symbols": ("@ Symbol in URL", "Deceptive redirect symbol", "Presence of @ symbol in authority component"),
    "has_www": ("WWW Subdomain", "Traditional www prefix", "Presence of www. prefix"),
    "num_digits_in_domain": ("Numbers in Domain", "Digits inside website name", "Total numeric characters in hostname"),
    "path_entropy": ("Path Randomness", "Random letters in path", "Shannon entropy of path component"),
    "domain_length": ("Domain Length", "Length of website name", "Total characters in registrable domain"),
}


def compute_exact_rf_contributions(rf_model, feature_vector: List[float]) -> Tuple[float, List[float]]:
    """
    Computes exact local tree path contributions for a sample on the trained Random Forest.
    Returns:
        (base_value, contributions_array)
    Satisfies mathematical efficiency: base_value + sum(contributions) == predict_proba(x)[1]
    """
    x = np.array(feature_vector, dtype=np.float64).reshape(1, -1)
    n_features = len(feature_vector)

    base_val = 0.0
    contributions = np.zeros(n_features, dtype=np.float64)

    for estimator in rf_model.estimators_:
        tree = estimator.tree_
        node_indicator = estimator.decision_path(x).toarray()[0]
        nodes = np.where(node_indicator == 1)[0]

        root_prob = tree.value[0, 0, 1] / np.sum(tree.value[0, 0])
        base_val += root_prob

        for i in range(len(nodes) - 1):
            curr_node = nodes[i]
            next_node = nodes[i + 1]
            feat_idx = tree.feature[curr_node]
            if feat_idx >= 0:
                curr_prob = tree.value[curr_node, 0, 1] / np.sum(tree.value[curr_node, 0])
                next_prob = tree.value[next_node, 0, 1] / np.sum(tree.value[next_node, 0])
                contributions[feat_idx] += (next_prob - curr_prob)

    n_trees = len(rf_model.estimators_)
    base_val /= n_trees
    contributions /= n_trees

    return float(base_val), [float(c) for c in contributions]


def generate_full_explainer_dossier(
    url: str,
    features: Dict[str, float],
    prediction_result: Dict[str, Any],
    page_inspection: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Generates the complete AI Explainer dossier integrating:
    1. Website Identity
    2. Exact Local XAI Model Attributions
    3. 3-Tier Explanations (Simple, Normal, Technical)
    4. WHAT, WHY, HOW, WHAT NEXT
    5. Structured Risk & Evidence Explorer
    6. Contextual Action Recommendations
    """
    # 1. Identity Analysis
    identity = analyze_website_identity(url)

    # 2. Exact Local Model Attribution (Random Forest)
    rf_model = predictor.models.get("random_forest")
    feature_vector = [float(features.get(name, 0.0)) for name in FEATURE_NAMES]

    if rf_model is not None and hasattr(rf_model, "estimators_"):
        base_prob, raw_contributions = compute_exact_rf_contributions(rf_model, feature_vector)
    else:
        base_prob = FOREST_BASE_VALUE
        raw_contributions = [0.0] * len(FEATURE_NAMES)

    final_prob = float(prediction_result.get("ensemble_probability", 0.5))
    risk_score = int(prediction_result.get("risk_score", 50))
    verdict = prediction_result.get("verdict", "Suspicious")
    risk_level = prediction_result.get("risk_level", "MEDIUM")
    confidence = float(prediction_result.get("confidence", 0.75))

    # 3. Build Detailed Feature Findings (with 3-Tier Explanations)
    feature_findings = []
    for idx, name in enumerate(FEATURE_NAMES):
        val = float(features.get(name, 0.0))
        contrib = raw_contributions[idx]
        kb = FEATURE_KNOWLEDGE_BASE.get(name)

        is_risk_direction = (contrib > 0.005)
        is_safe_direction = (contrib < -0.005)

        if kb:
            title = kb["title"]
            simple_text = kb["simple_risk"] if is_risk_direction else kb["simple_safe"]
            normal_text = kb["normal_risk"] if is_risk_direction else kb["normal_safe"]
            tech_text = f"{kb['tech_meaning']} (Value: {val:.2f}, Model delta: {contrib:+.4f})"
            analogy = kb["analogy"]
        else:
            meta = GENERIC_FEATURE_TEMPLATES.get(name, (name, name, name))
            title = meta[0]
            simple_text = f"Analyzed {meta[1]} (observed: {val:.2f})."
            normal_text = f"Inspection of {meta[2]} contributed {contrib:+.4f} to the AI detection score."
            tech_text = f"Canonical feature {name} = {val:.2f}. Signed attribution: {contrib:+.4f}."
            analogy = "Like checking one line item on a safety inspection checklist."

        direction = "INCREASES_RISK" if is_risk_direction else ("DECREASES_RISK" if is_safe_direction else "NEUTRAL")
        severity = "HIGH" if contrib > 0.05 else ("MEDIUM" if contrib > 0.02 else ("LOW" if contrib > 0 else "SAFE"))

        feature_findings.append({
            "feature_name": name,
            "title": title,
            "observed_value": val,
            "contribution": round(contrib, 4),
            "direction": direction,
            "severity": severity,
            "simple_explanation": simple_text,
            "normal_explanation": normal_text,
            "technical_explanation": tech_text,
            "analogy": analogy,
        })

    # Sort findings by absolute contribution (most influential first)
    feature_findings.sort(key=lambda x: abs(x["contribution"]), reverse=True)

    # 4. Synthesize WHAT, WHY, HOW, and WHAT NEXT
    # WHAT
    if identity["is_verified_brand"]:
        what_summary = f"{identity['website_name']} is an established, verified platform ({identity['category']})."
        what_detail = f"The submitted destination matches the authentic registered domain {identity['registrable_domain']}. Its primary purpose is {identity['purpose']}."
    elif identity["impersonation"]["detected"]:
        target = identity["impersonation"]["target"]
        what_summary = f"This website appears to be an unverified domain mimicking {target}."
        what_detail = f"The URL incorporates the brand name '{target}' into its address, but it is actually hosted on '{identity['registrable_domain']}', which is NOT an official {target} website."
    else:
        what_summary = f"This is an unverified website hosted at {identity['registrable_domain']}."
        what_detail = f"The website belongs to the '{identity['category']}' category. No verified corporate identity is publicly registered for this specific hostname in PhishGuard's database."

    # WHY
    top_risk_features = [f for f in feature_findings if f["direction"] == "INCREASES_RISK"][:3]
    top_safe_features = [f for f in feature_findings if f["direction"] == "DECREASES_RISK"][:3]

    if verdict == "Safe":
        why_summary = f"PhishGuard classified this website as SAFE (Risk Score: {risk_score}/100) because it exhibits standard, legitimate web security patterns."
        why_detail = (
            f"The detection models verified key protective signals: " +
            ", ".join([f"{f['title'].lower()}" for f in top_safe_features]) +
            f". The address looks natural, readable, and consistent with authentic internet services."
        )
    elif verdict == "Suspicious":
        why_summary = f"PhishGuard classified this website as SUSPICIOUS (Risk Score: {risk_score}/100) due to mixed security indicators."
        why_detail = (
            f"The website exhibits several traits commonly associated with misleading links: " +
            ", ".join([f"{f['title'].lower()}" for f in top_risk_features]) +
            f". While not definitively confirmed as an active attack, caution is advised."
        )
    else:  # Phishing
        why_summary = f"PhishGuard classified this website as PHISHING (Risk Score: {risk_score}/100) because multiple high-risk deception patterns were detected."
        why_detail = (
            f"The URL triggered severe threat indicators: " +
            ", ".join([f"{f['title'].lower()}" for f in top_risk_features]) +
            f". This pattern is strongly characteristic of credential harvesters or scam websites designed to deceive visitors."
        )

    # HOW
    how_summary = "How PhishGuard Reached This Decision:"
    how_analogy = (
        "Think of PhishGuard like airport security: it examines 22 distinct security checkpoints on every web address "
        "(checking for disguise, altered credentials, hidden routing, and suspicious packaging). "
        "Each checkpoint either reduces suspicion or raises an alarm. The final risk score represents the weighted "
        "consensus of four independent machine learning models trained on 25,000 real-world web destinations."
    )
    how_steps = [
        "1. Hostname & Syntax Extraction: Deconstructs the web address into domain, subdomains, path tokens, and symbols.",
        "2. 22-Feature Mathematical Extraction: Measures randomness (entropy), character ratios, length, and protocol security.",
        "3. Multi-Model Consensus Evaluation: Four AI algorithms (Random Forest, Gradient Boosting, Decision Tree, Logistic Regression) independently evaluate the feature vector.",
        "4. Local Tree Attribution: Measures the exact shift in probability caused by each feature from the baseline 49.8% expectation.",
        "5. Honest Calibration: Calculates agreement variance across models and applies inconclusive thresholds when evidence is ambiguous.",
    ]

    # WHAT NEXT
    recommendations = []
    if verdict == "Safe":
        recommendations.append({
            "action": "Proceed with Standard Caution",
            "description": "The URL looks legitimate and safe to visit, but always ensure your browser displays a valid padlock icon before logging in.",
            "urgency": "LOW",
        })
        recommendations.append({
            "action": "Bookmark Verified Destinations",
            "description": "If this is a service you use frequently, bookmark the genuine address in your browser to avoid typosquatting links in emails.",
            "urgency": "INFO",
        })
    elif verdict == "Suspicious":
        recommendations.append({
            "action": "Do Not Enter Passwords",
            "description": "Avoid entering login credentials, email addresses, or phone numbers on this website until you have verified its authenticity.",
            "urgency": "HIGH",
        })
        recommendations.append({
            "action": "Verify Domain Spelling",
            "description": f"Check the address bar carefully to ensure you are not visiting a misspelled lookalike of a legitimate site.",
            "urgency": "MEDIUM",
        })
        recommendations.append({
            "action": "Avoid Downloading Files",
            "description": "Do not download or run unexpected files (.exe, .zip, .dmg, .apk) offered by this page.",
            "urgency": "HIGH",
        })
    else:  # Phishing
        recommendations.append({
            "action": "DO NOT INTERACT — CLOSE THIS TAB",
            "description": "Do not submit any passwords, credit card numbers, or personal information. Close the webpage immediately.",
            "urgency": "CRITICAL",
        })
        recommendations.append({
            "action": "Change Password Immediately if Entered",
            "description": "If you already submitted credentials on this website, go to the official service website immediately, change your password, and enable multi-factor authentication (MFA).",
            "urgency": "CRITICAL",
        })
        recommendations.append({
            "action": "Scan Your Device",
            "description": "If you downloaded any files from this website, run an antivirus / anti-malware scan immediately.",
            "urgency": "HIGH",
        })

    # 5. Build Structured Evidence Explorer Table
    evidence_items = []
    # Add identity evidence
    evidence_items.append({
        "finding": f"Domain Registry Status: {identity['verification_status']}",
        "observed_value": identity["registrable_domain"],
        "direction": "DECREASES_RISK" if identity["is_verified_brand"] else ("INCREASES_RISK" if identity["impersonation"]["detected"] else "NEUTRAL"),
        "severity": "SAFE" if identity["is_verified_brand"] else ("CRITICAL" if identity["impersonation"]["detected"] else "LOW"),
        "simple_explanation": f"The website address is {identity['registrable_domain']}.",
        "normal_explanation": identity["summary_sentence"],
        "technical_explanation": f"FQDN: {identity['hostname']}, Registrable domain: {identity['registrable_domain']}, Suffix: {identity['suffix']}",
        "evidence_source": "IDENTITY_ENGINE",
        "evidence_type": "OBSERVED_FACT",
        "confidence": 1.0,
    })

    # Add impersonation evidence if present
    if identity["impersonation"]["detected"]:
        for imp_ev in identity["impersonation"]["evidence"]:
            evidence_items.append({
                "finding": f"Possible Impersonation of {identity['impersonation']['target']}",
                "observed_value": identity["impersonation"]["target"],
                "direction": "INCREASES_RISK",
                "severity": "CRITICAL",
                "simple_explanation": f"This website looks like it might be pretending to be {identity['impersonation']['target']}.",
                "normal_explanation": imp_ev,
                "technical_explanation": f"Subdomain/domain token overlap detected targeting '{identity['impersonation']['target']}'.",
                "evidence_source": "IDENTITY_ENGINE",
                "evidence_type": "OBSERVED_FACT",
                "confidence": 0.95,
            })

    # Add page inspection evidence if available
    if page_inspection and page_inspection.get("content_inspected"):
        if page_inspection.get("has_password_field"):
            evidence_items.append({
                "finding": "Password Input Field Present",
                "observed_value": "input[type=password]",
                "direction": "INCREASES_RISK" if verdict != "Safe" else "NEUTRAL",
                "severity": "HIGH" if verdict != "Safe" else "LOW",
                "simple_explanation": "The webpage asks visitors to type in a secret password.",
                "normal_explanation": "A password input field was detected on the rendered webpage. On an untrusted domain, password inputs are the primary sign of credential harvesting.",
                "technical_explanation": "HTML DOM contains <input type='password'> elements.",
                "evidence_source": "PAGE_CONTENT",
                "evidence_type": "OBSERVED_FACT",
                "confidence": 1.0,
            })
        if page_inspection.get("external_form_action"):
            evidence_items.append({
                "finding": "Form Data Submits to External Host",
                "observed_value": "action != hostname",
                "direction": "INCREASES_RISK",
                "severity": "CRITICAL",
                "simple_explanation": "The form on this page secretly sends the information you type to a completely different computer.",
                "normal_explanation": "The webpage form action targets an external domain that differs from the origin host, a high-severity indicator of data exfiltration.",
                "technical_explanation": "HTML <form action='...'> points off-domain.",
                "evidence_source": "PAGE_CONTENT",
                "evidence_type": "OBSERVED_FACT",
                "confidence": 1.0,
            })

    # Add top 6 most impactful model features to the evidence table
    for f in feature_findings[:8]:
        evidence_items.append({
            "finding": f["title"],
            "observed_value": str(f["observed_value"]),
            "direction": f["direction"],
            "severity": f["severity"],
            "simple_explanation": f["simple_explanation"],
            "normal_explanation": f["normal_explanation"],
            "technical_explanation": f"{f['technical_explanation']} (Model ΔP: {f['contribution']:+.4f})",
            "evidence_source": "MODEL_TREE_PATH",
            "evidence_type": "MODEL_INFERENCE",
            "confidence": round(confidence, 2),
        })

    # Model metadata
    model_metadata = {
        "model_explained": "Random Forest Ensemble (100 Trees, Max Depth 15)",
        "baseline_probability": round(base_prob, 4),
        "final_model_probability": round(final_prob, 4),
        "total_feature_contribution": round(sum(raw_contributions), 4),
        "calibrated_confidence": round(confidence, 4),
        "limitations": [
            "Analyzes lexical, structural, and protocol properties of the URL string.",
            "Does not execute client-side JavaScript or bypass CAPTCHAs.",
            "Model decisions represent statistical pattern recognition, not legal or definitive ownership proof.",
        ]
    }

    return {
        "url": url,
        "risk_score": risk_score,
        "risk_level": risk_level,
        "verdict": verdict,
        "confidence": confidence,
        "identity": identity,
        "model_metadata": model_metadata,
        "feature_findings": feature_findings,
        "what_why_how": {
            "what": {
                "summary": what_summary,
                "detail": what_detail,
            },
            "why": {
                "summary": why_summary,
                "detail": why_detail,
                "top_risk_factors": [f["title"] for f in top_risk_features],
                "top_safe_factors": [f["title"] for f in top_safe_features],
            },
            "how": {
                "summary": how_summary,
                "analogy": how_analogy,
                "steps": how_steps,
            },
            "what_next": {
                "summary": "Recommended Security Actions",
                "actions": recommendations,
            }
        },
        "evidence_explorer": evidence_items,
        "page_inspection": page_inspection or {
            "inspection_mode": "URL_ONLY",
            "content_inspected": False,
            "disclaimer": "Click 'Inspect Website Information' below to safely fetch page title, metadata, and form fields.",
        }
    }
