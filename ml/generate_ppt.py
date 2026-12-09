"""
PhishGuard Nexus — Professional 10-Slide Presentation Generator
Generates an executive, 16:9 widescreen PowerPoint deck (.pptx)
detailing the PhishGuard Nexus platform, ML ensemble, XAI, and architecture.
"""

import os
import pptx
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE

OUTPUT_PATH = r"D:\mini project 5th sem\PhishGuard_Nexus_Presentation.pptx"
DOCS_COPY_PATH = r"D:\mini project 5th sem\phishguard\docs\PhishGuard_Nexus_Presentation.pptx"

# ─── Color Palette (Cyber Dark Theme) ───────────────────────────
C_BG_DARK = RGBColor(11, 15, 25)        # #0B0F19 (Deep Obsidian)
C_CARD_BG = RGBColor(22, 30, 49)        # #161E31 (Elevated Navy)
C_CARD_BORDER = RGBColor(48, 54, 75)    # Card border
C_CYAN = RGBColor(6, 182, 212)          # #06B6D4 (Accent Cyan)
C_BLUE = RGBColor(59, 130, 246)         # #3B82F6 (Electric Blue)
C_GREEN = RGBColor(16, 185, 129)        # #10B981 (Safe Green)
C_YELLOW = RGBColor(245, 158, 11)       # #F59E0B (Warning Yellow)
C_RED = RGBColor(239, 68, 68)           # #EF4444 (Critical Red)
C_PURPLE = RGBColor(139, 92, 246)       # #8B5CF6 (Purple Accent)
C_WHITE = RGBColor(248, 250, 252)       # #F8FAFC (Primary Text)
C_MUTED = RGBColor(148, 163, 184)       # #94A3B8 (Secondary Text)


def set_slide_background(slide, prs):
    """Fills slide background with dark theme color."""
    bg_shape = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, prs.slide_height
    )
    bg_shape.fill.solid()
    bg_shape.fill.fore_color.rgb = C_BG_DARK
    bg_shape.line.fill.background()
    return bg_shape


def add_slide_header(slide, title_text, category_text, slide_number):
    """Adds standard modern header and slide counter."""
    # Category tag
    cat_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(9.0), Inches(0.35))
    tf_c = cat_box.text_frame
    tf_c.word_wrap = True
    p_c = tf_c.paragraphs[0]
    p_c.text = category_text.upper()
    p_c.font.size = Pt(10)
    p_c.font.bold = True
    p_c.font.color.rgb = C_CYAN

    # Title
    t_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.7), Inches(10.5), Inches(0.7))
    tf_t = t_box.text_frame
    tf_t.word_wrap = True
    p_t = tf_t.paragraphs[0]
    p_t.text = title_text
    p_t.font.size = Pt(22)
    p_t.font.bold = True
    p_t.font.color.rgb = C_WHITE

    # Slide number badge
    num_box = slide.shapes.add_textbox(Inches(11.8), Inches(0.4), Inches(0.8), Inches(0.4))
    tf_n = num_box.text_frame
    p_n = tf_n.paragraphs[0]
    p_n.alignment = PP_ALIGN.RIGHT
    p_n.text = f"{slide_number:02d} / 10"
    p_n.font.size = Pt(11)
    p_n.font.bold = True
    p_n.font.color.rgb = C_MUTED


def add_card(slide, left, top, width, height, title, items, border_color=C_CYAN, title_color=C_CYAN):
    """Creates an elevated dark card container with bullet points."""
    # Card Background
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    card.fill.solid()
    card.fill.fore_color.rgb = C_CARD_BG
    card.line.color.rgb = border_color
    card.line.width = Pt(1.2)

    # Content
    tb = slide.shapes.add_textbox(left + Inches(0.2), top + Inches(0.18), width - Inches(0.4), height - Inches(0.35))
    tf = tb.text_frame
    tf.word_wrap = True

    # Card Title
    p0 = tf.paragraphs[0]
    p0.text = title
    p0.font.size = Pt(14)
    p0.font.bold = True
    p0.font.color.rgb = title_color
    p0.space_after = Pt(8)

    # Bullet items
    for item in items:
        p = tf.add_paragraph()
        p.text = item
        p.font.size = Pt(11)
        p.font.color.rgb = C_WHITE
        p.space_after = Pt(5)
        p.level = 0


def add_metric_box(slide, left, top, width, height, value, label, accent_color=C_CYAN):
    """Creates a metric highlight callout box."""
    box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
    box.fill.solid()
    box.fill.fore_color.rgb = C_CARD_BG
    box.line.color.rgb = accent_color
    box.line.width = Pt(1.5)

    tb = slide.shapes.add_textbox(left, top + Inches(0.12), width, height - Inches(0.2))
    tf = tb.text_frame
    tf.word_wrap = True

    p0 = tf.paragraphs[0]
    p0.alignment = PP_ALIGN.CENTER
    p0.text = value
    p0.font.size = Pt(20)
    p0.font.bold = True
    p0.font.color.rgb = accent_color

    p1 = tf.add_paragraph()
    p1.alignment = PP_ALIGN.CENTER
    p1.text = label
    p1.font.size = Pt(9.5)
    p1.font.bold = True
    p1.font.color.rgb = C_MUTED


def build_presentation():
    prs = pptx.Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    # ═════════════════════════════════════════════════════════════════════
    # SLIDE 1: Title Slide (Hero)
    # ═════════════════════════════════════════════════════════════════════
    s1 = prs.slides.add_slide(blank_layout)
    set_slide_background(s1, prs)

    # Project Pill Badge
    pill = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(1.2), Inches(3.8), Inches(0.4))
    pill.fill.solid()
    pill.fill.fore_color.rgb = RGBColor(16, 38, 58)
    pill.line.color.rgb = C_CYAN
    tf_p = pill.text_frame
    p = tf_p.paragraphs[0]
    p.text = "5TH SEMESTER MINI PROJECT | 2026"
    p.font.size = Pt(10)
    p.font.bold = True
    p.font.color.rgb = C_CYAN
    p.alignment = PP_ALIGN.CENTER

    # Main Title
    title_box = s1.shapes.add_textbox(Inches(0.8), Inches(1.75), Inches(11.5), Inches(1.3))
    tf_t = title_box.text_frame
    tf_t.word_wrap = True
    p_t = tf_t.paragraphs[0]
    p_t.text = "PHISHGUARD NEXUS"
    p_t.font.size = Pt(44)
    p_t.font.bold = True
    p_t.font.color.rgb = C_WHITE

    # Subtitle
    sub_box = s1.shapes.add_textbox(Inches(0.8), Inches(3.0), Inches(11.5), Inches(0.8))
    tf_s = sub_box.text_frame
    tf_s.word_wrap = True
    p_s = tf_s.paragraphs[0]
    p_s.text = "AI-Powered Phishing Website Detection & Explainable Cyber Threat Intelligence"
    p_s.font.size = Pt(18)
    p_s.font.bold = True
    p_s.font.color.rgb = C_CYAN

    # Description
    desc_box = s1.shapes.add_textbox(Inches(0.8), Inches(3.7), Inches(11.0), Inches(0.9))
    tf_d = desc_box.text_frame
    tf_d.word_wrap = True
    p_d = tf_d.paragraphs[0]
    p_d.text = (
        "An enterprise-grade, transparent cybersecurity platform that bridges high-accuracy "
        "machine learning ensembles with human-friendly Explainable AI (XAI), isolated safe page inspection, "
        "and contextual conversational threat intelligence."
    )
    p_d.font.size = Pt(13)
    p_d.font.color.rgb = C_MUTED

    # 4 Highlights Metrics
    add_metric_box(s1, Inches(0.8), Inches(5.1), Inches(2.7), Inches(1.4), "22 Features", "URL DNA Extraction (0ms Net)", C_CYAN)
    add_metric_box(s1, Inches(3.7), Inches(5.1), Inches(2.7), Inches(1.4), "4 ML Models", "Random Forest Ensemble", C_BLUE)
    add_metric_box(s1, Inches(6.6), Inches(5.1), Inches(2.7), Inches(1.4), "Exact XAI", "Tree Path Probability Shifts", C_PURPLE)
    add_metric_box(s1, Inches(9.5), Inches(5.1), Inches(3.0), Inches(1.4), "SSRF Firewall", "Safe Sandboxed Content Inspection", C_GREEN)

    # ═════════════════════════════════════════════════════════════════════
    # SLIDE 2: Problem Statement & Motivation
    # ═════════════════════════════════════════════════════════════════════
    s2 = prs.slides.add_slide(blank_layout)
    set_slide_background(s2, prs)
    add_slide_header(s2, "The Phishing Epidemic & Traditional Defense Failures", "Problem Statement & Motivation", 2)

    add_card(
        s2, Inches(0.8), Inches(1.6), Inches(3.7), Inches(5.2),
        "1. The Phishing Crisis",
        [
            "• Over 3.4 billion malicious emails dispatched daily across global infrastructure.",
            "• Cybercriminals leverage automated phishing kits and short-lived domains (<24h lifespan).",
            "• Targeted credential harvesting targets banking, enterprise SSO, and emerging AI tools (e.g. OpenAI, PayPal, Microsoft).",
            "• Financial losses exceed $10.3 billion annually worldwide."
        ],
        C_RED, C_RED
    )

    add_card(
        s2, Inches(4.8), Inches(1.6), Inches(3.7), Inches(5.2),
        "2. Legacy Defenses Flaws",
        [
            "• Static Blacklists (e.g. DNSBLs): Suffer 24-48h blindspots, failing completely against zero-day URLs.",
            "• Black-Box ML Models: Provide an opaque risk probability without justification, breeding analyst distrust.",
            "• False Positive Disaster: Naive heuristic models incorrectly flag trusted platforms (e.g. rating chatgpt.com as malicious).",
            "• Victim Confusion: Technical jargon confuses ordinary web users who need clear, actionable guidance."
        ],
        C_YELLOW, C_YELLOW
    )

    add_card(
        s2, Inches(8.8), Inches(1.6), Inches(3.7), Inches(5.2),
        "3. The PhishGuard Vision",
        [
            "• Zero-Reconnaissance Scanning: Inspects 22 syntactic and lexical signals with zero attacker notification.",
            "• Multi-Model Ensemble Consensus: Eliminates single-model blindspots with soft-voting calibrated risk scores.",
            "• Genuine Local XAI: Exact Random Forest decision tree path attributions satisfying local efficiency axioms.",
            "• Human-Friendly Guidance: Multi-tier explanations from Simple ELI5 to SOC Technical analysis."
        ],
        C_GREEN, C_GREEN
    )

    # ═════════════════════════════════════════════════════════════════════
    # SLIDE 3: System Architecture & Technology Stack
    # ═════════════════════════════════════════════════════════════════════
    s3 = prs.slides.add_slide(blank_layout)
    set_slide_background(s3, prs)
    add_slide_header(s3, "End-to-End Modern Architecture & Tech Stack", "System Architecture & Design", 3)

    add_card(
        s3, Inches(0.8), Inches(1.6), Inches(5.6), Inches(5.2),
        "Full-Stack Processing Pipeline",
        [
            "1. URL Validation: RFC compliance, normalization, length verification (<2048 chars).",
            "2. Feature Extractor: Computes 22 structural, protocol, and lexical features in <5ms.",
            "3. ML Inference Engine: Executes 4 trained classifiers in parallel via Joblib.",
            "4. Consensus Matrix: Aggregates probabilities via soft voting into a calibrated 0-100 score.",
            "5. Local Tree XAI: Calculates signed feature shifts ΔPf across 100 decision trees.",
            "6. Safe Page Inspector: Isolated sandbox fetches HTML metadata behind SSRF firewall.",
            "7. Contextual AI Copilot: Synthesizes plain-language briefings and grounded Q&A.",
            "8. SOC Case Management: Automatically creates audit trails and exportable reports."
        ],
        C_CYAN, C_CYAN
    )

    add_card(
        s3, Inches(6.8), Inches(1.6), Inches(5.7), Inches(2.45),
        "Frontend Engineering (React 18 & Vite)",
        [
            "• React 18, Vite Fast Refresh, React Router v6 SPA navigation.",
            "• Cyber Glassmorphism UI with Framer Motion fluid micro-interactions.",
            "• Reusable Component Architecture: Circular SVG gauge, SHAP waterfall cards, and radar DNA fingerprint visualizers."
        ],
        C_BLUE, C_BLUE
    )

    add_card(
        s3, Inches(6.8), Inches(4.35), Inches(5.7), Inches(2.45),
        "Backend & ML Services (FastAPI & Scikit-Learn)",
        [
            "• FastAPI (Python 3.11): Asynchronous REST endpoints, Pydantic v2 schemas.",
            "• SQLAlchemy 2.0 ORM with SQLite database for fast local persistence.",
            "• Scikit-Learn, Joblib, NumPy, and Shannon Entropy mathematics.",
            "• Gemini 1.5 Flash API + Deterministic Local Rule Engine fallback."
        ],
        C_PURPLE, C_PURPLE
    )

    # ═════════════════════════════════════════════════════════════════════
    # SLIDE 4: Feature Engineering — The 22 URL DNA Features
    # ═════════════════════════════════════════════════════════════════════
    s4 = prs.slides.add_slide(blank_layout)
    set_slide_background(s4, prs)
    add_slide_header(s4, "Zero-Network Feature Engineering: 22 URL DNA Signals", "Feature Extraction Engine", 4)

    add_card(
        s4, Inches(0.8), Inches(1.6), Inches(5.6), Inches(2.45),
        "1. URL Structure Dimensions (6 Features)",
        [
            "• url_length: Total URL character count (abnormal length >75).",
            "• domain_length: Registrable domain string length.",
            "• path_length: Deep subdirectory hierarchies favored by phishers.",
            "• subdomain_count: Excessive subdomains (>3) used for spoofing.",
            "• url_depth: Slash count representing directory depth.",
            "• query_param_count: Parameter tokens used for obfuscation."
        ],
        C_CYAN, C_CYAN
    )

    add_card(
        s4, Inches(6.8), Inches(1.6), Inches(5.7), Inches(2.45),
        "2. Security & Protocol Signals (6 Features)",
        [
            "• has_https: Verification of cryptographic SSL/TLS transport.",
            "• has_ip_address: Direct IPv4/IPv6 destination bypassing DNS.",
            "• has_port: Non-standard web ports (e.g. :8080, :4443).",
            "• is_shortened: Known link shorteners (bit.ly, tinyurl, t.co).",
            "• has_ssl_in_domain: Deceptive 'ssl-' or 'secure-' in host strings.",
            "• has_punycode: Internationalized domain spoofing (xn--)."
        ],
        C_BLUE, C_BLUE
    )

    add_card(
        s4, Inches(0.8), Inches(4.35), Inches(5.6), Inches(2.45),
        "3. Suspicious Threat Vectors (6 Features)",
        [
            "• has_suspicious_tld: High-abuse registries (.tk, .ml, .cf, .xyz, etc.).",
            "• has_suspicious_keywords: Auth terms ('login', 'verify', 'update').",
            "• double_slash_redirect: Embedded redirects ('//') in URL paths.",
            "• has_at_symbol: '@' sign routing browsers to secondary hosts.",
            "• has_hyphen_in_domain: Hyphens separating spoofed brand names.",
            "• url_entropy: Shannon character randomness metric (0.0 to 5.0+)."
        ],
        C_YELLOW, C_YELLOW
    )

    add_card(
        s4, Inches(6.8), Inches(4.35), Inches(5.7), Inches(2.45),
        "4. Lexical Ratios & Syntactic Tokens (4 Features)",
        [
            "• digit_ratio: Numerical characters divided by total length.",
            "• letter_ratio: Alphabetical characters divided by total length.",
            "• special_char_ratio: Punctuation density divided by total length.",
            "• num_digits_in_domain: Direct digit count inside hostname.",
            "★ Zero Network Dispatch: Features are extracted purely from the string without alerting attacker infrastructure."
        ],
        C_GREEN, C_GREEN
    )

    # ═════════════════════════════════════════════════════════════════════
    # SLIDE 5: Machine Learning Models & Ensemble Accuracy
    # ═════════════════════════════════════════════════════════════════════
    s5 = prs.slides.add_slide(blank_layout)
    set_slide_background(s5, prs)
    add_slide_header(s5, "Multi-Model Ensemble & Rigorous Dataset Retraining", "Machine Learning Pipeline", 5)

    add_card(
        s5, Inches(0.8), Inches(1.6), Inches(5.6), Inches(3.6),
        "Ensemble Machine Learning Architecture",
        [
            "• Random Forest (Best Model): 100 decision trees capturing non-linear interactions across high-dimensional feature spaces.",
            "• Gradient Boosting: Sequential residual boosting focusing on ambiguous boundary cases and low-entropy evasions.",
            "• Decision Tree: Transparent hierarchical rule paths providing fast deterministic baselines.",
            "• Logistic Regression: L2-regularized linear baseline verifying feature monotonicity and probability calibration.",
            "• Soft Voting Ensemble: Probabilistic weighted consensus eliminates individual model bias."
        ],
        C_CYAN, C_CYAN
    )

    add_card(
        s5, Inches(6.8), Inches(1.6), Inches(5.7), Inches(3.6),
        "Phase-2 Audit & Retraining Breakthrough",
        [
            "• Real-World Dataset: 25,000+ verified legitimate & phishing URLs.",
            "• Zero Data Leakage: Complete separation of training, validation, and test splits with duplicate domain deduplication.",
            "• Balanced Class Distribution: 50% legitimate domains, 50% verified phishing vectors.",
            "• Solved chatgpt.com Anomaly: Eliminated synthetic training bias that previously misclassified safe apex domains as phishing.",
            "• Calibrated 0–100 Risk Score: 0-30 (Safe), 31-70 (Suspicious), 71-100 (Phishing)."
        ],
        C_GREEN, C_GREEN
    )

    # Performance highlight banner
    add_metric_box(s5, Inches(0.8), Inches(5.45), Inches(2.7), Inches(1.4), ">99.8%", "Ensemble Precision", C_CYAN)
    add_metric_box(s5, Inches(3.7), Inches(5.45), Inches(2.7), Inches(1.4), "0.999", "ROC-AUC Score", C_BLUE)
    add_metric_box(s5, Inches(6.6), Inches(5.45), Inches(2.7), Inches(1.4), "<50 ms", "Live Inference Latency", C_PURPLE)
    add_metric_box(s5, Inches(9.5), Inches(5.45), Inches(3.0), Inches(1.4), "16 / 100", "chatgpt.com Verified Safe", C_GREEN)

    # ═════════════════════════════════════════════════════════════════════
    # SLIDE 6: Explainable AI (XAI) — Exact Tree Decision Path Attribution
    # ═════════════════════════════════════════════════════════════════════
    s6 = prs.slides.add_slide(blank_layout)
    set_slide_background(s6, prs)
    add_slide_header(s6, "Explainable AI (XAI): Exact Local Tree Decision Paths", "Explainable Threat Intelligence", 6)

    add_card(
        s6, Inches(0.8), Inches(1.6), Inches(5.6), Inches(5.2),
        "Exact Tree Path Feature Attribution",
        [
            "• The XAI Imperative: Security analysts and users reject black-box verdicts without verifiable evidence.",
            "• Genuine Local Attributions: PhishGuard never uses static global feature importances for local explanations.",
            "• Forest Expected Value Baseline: E[Y] = 0.4983 (calculated across all 100 trees at root nodes).",
            "• Local Accuracy Axiom: Sum of feature shifts exactly equals predicted probability minus base value:",
            "    ∑ ΔPf = P(URL is Phishing) - E[Y]",
            "• Signed Feature Shifts: Quantifies exact positive contributions (raising risk) and negative contributions (reducing risk).",
            "• Verified Determinism: Guaranteed mathematical consistency without sampling variance or random perturbations."
        ],
        C_PURPLE, C_PURPLE
    )

    add_card(
        s6, Inches(6.8), Inches(1.6), Inches(5.7), Inches(5.2),
        "3-Tier Human-Friendly Explanation Depth",
        [
            "• Level 1: Simple / ELI5 (Plain English & Everyday Analogies)",
            "    - Tailored for non-technical users and everyday citizens.",
            "    - Compares insecure HTTP to 'a house with no front door lock' and suspicious TLDs to 'unverified return addresses'.",
            "",
            "• Level 2: Normal (Clear Cybersecurity Reasoning)",
            "    - Balanced depth explaining what was checked, why it matters, and how attackers exploit this pattern.",
            "",
            "• Level 3: Technical (SOC Analyst & Incident Response)",
            "    - Dissects exact numerical feature values, observed thresholds, signed ΔPf probability shifts, and RFC protocol references."
        ],
        C_CYAN, C_CYAN
    )

    # ═════════════════════════════════════════════════════════════════════
    # SLIDE 7: AI Website Explainer & Isolated Page Content Inspector
    # ═════════════════════════════════════════════════════════════════════
    s7 = prs.slides.add_slide(blank_layout)
    set_slide_background(s7, prs)
    add_slide_header(s7, "Identity Dissection & SSRF-Protected Content Inspection", "AI Website Explainer Suite", 7)

    add_card(
        s7, Inches(0.8), Inches(1.6), Inches(5.6), Inches(5.2),
        "Website Identity & Impersonation Lens",
        [
            "• Verified Identity Catalog: Curated database of apex enterprise brands (OpenAI, Google, Microsoft, PayPal, Amazon, Apple).",
            "• 3 Verification Tiers: VERIFIED (authoritative domain), INFERRED (.gov / .edu registries), and UNKNOWN.",
            "• Typosquatting Detection: Identifies brand spoofing tokens in subdomains or paths (e.g. 'paypal-update.tk').",
            "• Public Suffix Dissection: Accurately separates root host, domain name, and generic/country top-level domains.",
            "• Fact Integrity: Never fabricates company owners, purpose, or registration dates without verified evidence."
        ],
        C_BLUE, C_BLUE
    )

    add_card(
        s7, Inches(6.8), Inches(1.6), Inches(5.7), Inches(5.2),
        "Safe Page Inspector (Isolated Sandbox)",
        [
            "• Two Clearly Separated Inspection Levels:",
            "    - Level A (URL-Only): Instant syntactic decomposition with zero network calls.",
            "    - Level B (Safe Content): Optional live page metadata retrieval inside a strictly restricted sandbox.",
            "• Strict SSRF Firewall Protection:",
            "    - Resolves DNS and inspects every resolved IP before connecting.",
            "    - Blocks 127.0.0.1 (loopback), RFC 1918 subnets (10.0.0.0/8, 192.168.0.0/16), and cloud metadata (169.254.169.254).",
            "• Safe Parsing: 512 KB payload cap, 4.0s timeout, max 3 redirect hops, pure Python HTML parser with zero JavaScript execution.",
            "• Threat Harvest: Safely detects login forms, password inputs, payment fields, and deceptive external form actions."
        ],
        C_GREEN, C_GREEN
    )

    # ═════════════════════════════════════════════════════════════════════
    # SLIDE 8: Interactive AI Copilot & Grounded Intelligence
    # ═════════════════════════════════════════════════════════════════════
    s8 = prs.slides.add_slide(blank_layout)
    set_slide_background(s8, prs)
    add_slide_header(s8, "Interactive AI Copilot & Grounded Conversational Q&A", "AI Copilot & Threat Dialogue", 8)

    add_card(
        s8, Inches(0.8), Inches(1.6), Inches(5.6), Inches(5.2),
        "Grounded Conversational AI Assistant",
        [
            "• Direct Scanner Integration: Embedded interactive chat assistant and modal copilot available on any scan report.",
            "• 8 One-Click Curated Security Queries:",
            "    1. What is this website?",
            "    2. Why is it suspicious or safe?",
            "    3. What does this risk score mean?",
            "    4. Can I safely open this website?",
            "    5. What is phishing?",
            "    6. What should I do if I entered my password?",
            "    7. Explain this result in simple English.",
            "    8. Explain every warning one by one.",
            "• Strictly Grounded: Never hallucinates findings; answers are tied directly to verified scan facts and ML outputs.",
            "• Dual Engine: Enriched by Gemini 1.5 Flash when available, with automatic local deterministic SOC engine fallback."
        ],
        C_CYAN, C_CYAN
    )

    add_card(
        s8, Inches(6.8), Inches(1.6), Inches(5.7), Inches(5.2),
        "Actionable Threat Intelligence & Recommendations",
        [
            "• Dynamic Recommendation Engine: Triggers tailored guidance based on detected features (e.g. credential safety, 2FA alerts, TLD warnings).",
            "• Evidence-Based Separation: Clearly labels findings as CONFIRMED FACT (e.g. HTTPS status, URL length) vs AI MODEL INFERENCE (e.g. entropy shift).",
            "• Incident Response Playbooks:",
            "    - Actionable checklists if the user has already visited the site or entered personal credentials.",
            "    - Step-by-step guidance for credential resetting, session invalidation, and SOC reporting.",
            "• Exportable Dossiers: One-click export of complete forensic analysis in JSON or formal PDF reports."
        ],
        C_PURPLE, C_PURPLE
    )

    # ═════════════════════════════════════════════════════════════════════
    # SLIDE 9: Complete Platform Modules & SOC Incident Management
    # ═════════════════════════════════════════════════════════════════════
    s9 = prs.slides.add_slide(blank_layout)
    set_slide_background(s9, prs)
    add_slide_header(s9, "Full-Featured Cyber Threat Intelligence Platform", "Platform Modules & Capabilities", 9)

    add_card(
        s9, Inches(0.8), Inches(1.6), Inches(3.7), Inches(5.2),
        "1. Live Scanner & Visual DNA",
        [
            "• Circular SVG animated risk gauge with color-coded risk bands.",
            "• Visual Scan Sequence tracking 5 verification stages in real-time.",
            "• Radar Threat Profile visualizing attack vectors (Syntax, Protocol, Deception).",
            "• URL DNA Fingerprint decoding character composition."
        ],
        C_CYAN, C_CYAN
    )

    add_card(
        s9, Inches(4.8), Inches(1.6), Inches(3.7), Inches(5.2),
        "2. SOC Incident Case Management",
        [
            "• Threat Cases Workflow: Convert any scan into an active incident (NEW, IN_PROGRESS, RESOLVED).",
            "• Severity Tiers: Low, Medium, High, and Critical triage classification.",
            "• Analyst Investigation Notebook: Structured evidence logging.",
            "• Enterprise Reporting: Generate PDF and JSON executive dossiers."
        ],
        C_BLUE, C_BLUE
    )

    add_card(
        s9, Inches(8.8), Inches(1.6), Inches(3.7), Inches(5.2),
        "3. Research Lab & Simulator",
        [
            "• URL Mutation Playground: Live token modifier showing instantaneous score changes.",
            "• AI Model Lab: Compare individual predictions across all 4 ML algorithms.",
            "• Research Lab Suite: 5-fold cross-validation, ROC/PR curves, and threshold tuning.",
            "• Robustness Stress-Testing: Character perturbations and evasion testing."
        ],
        C_GREEN, C_GREEN
    )

    # ═════════════════════════════════════════════════════════════════════
    # SLIDE 10: Conclusion, Project Impact & Future Roadmap
    # ═════════════════════════════════════════════════════════════════════
    s10 = prs.slides.add_slide(blank_layout)
    set_slide_background(s10, prs)
    add_slide_header(s10, "Summary of Achievements, Impact & Future Scope", "Conclusion & Future Work", 10)

    add_card(
        s10, Inches(0.8), Inches(1.6), Inches(5.6), Inches(3.6),
        "Key Project Achievements",
        [
            "• High Accuracy & Integrity: >99.8% precision with zero data leakage on 25k+ verified URLs.",
            "• Transparent XAI: Eliminated black-box skepticism via exact decision tree path attributions.",
            "• Privacy & Speed: Zero-reconnaissance URL extraction in <50ms with no attacker alerts.",
            "• Safe Sandboxing: Robust SSRF firewall protecting internal infrastructure from intranet pivoting.",
            "• Quality Assurance: 177 automated tests passing with clean production Vite bundle."
        ],
        C_GREEN, C_GREEN
    )

    add_card(
        s10, Inches(6.8), Inches(1.6), Inches(5.7), Inches(3.6),
        "Future Enhancements & Roadmap",
        [
            "• Browser Extension: Chrome/Firefox add-on for passive real-time background protection.",
            "• Live Threat Feed Sync: Automated synchronization with PhishTank, OpenPhish, and AbuseIPDB.",
            "• Computer Vision Integration: Screenshot perceptual hashing to detect visual brand clones.",
            "• Enterprise SIEM Connectors: Webhook forwarding to Splunk, Microsoft Sentinel, and Elastic SOC."
        ],
        C_BLUE, C_BLUE
    )

    # Project Impact Callout Banner
    summary_box = s10.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(5.45), Inches(11.7), Inches(1.4))
    summary_box.fill.solid()
    summary_box.fill.fore_color.rgb = RGBColor(16, 38, 58)
    summary_box.line.color.rgb = C_CYAN
    summary_box.line.width = Pt(1.5)

    tf_sum = summary_box.text_frame
    tf_sum.word_wrap = True
    p_s0 = tf_sum.paragraphs[0]
    p_s0.text = "PHISHGUARD NEXUS: DELIVERING TRUST, SPEED & EXPLAINABILITY IN CYBER DEFENSE"
    p_s0.font.size = Pt(13)
    p_s0.font.bold = True
    p_s0.font.color.rgb = C_CYAN

    p_s1 = tf_sum.add_paragraph()
    p_s1.text = (
        "PhishGuard Nexus successfully demonstrates that advanced artificial intelligence can defend against "
        "sophisticated modern phishing attacks without sacrificing interpretability, user privacy, or operational simplicity. "
        "The project stands as a fully functioning, production-ready solution for both ordinary web users and enterprise security teams."
    )
    p_s1.font.size = Pt(11)
    p_s1.font.color.rgb = C_WHITE

    # Save presentation
    prs.save(OUTPUT_PATH)
    print(f"Presentation saved to {OUTPUT_PATH}")

    # Copy to docs directory
    try:
        prs.save(DOCS_COPY_PATH)
        print(f"Presentation copy saved to {DOCS_COPY_PATH}")
    except Exception as e:
        print(f"Notice: Could not copy to docs: {e}")


if __name__ == "__main__":
    build_presentation()

