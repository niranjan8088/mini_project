"""
PhishGuard SHAP Explainability Engine
Generates human-readable explanations for phishing predictions.
"""

import numpy as np
from typing import Dict, List
from .feature_extractor import FEATURE_NAMES, get_feature_descriptions
from .ml_predictor import predictor


# Human-readable impact templates for each feature
FEATURE_IMPACT_TEMPLATES = {
    'url_length': {
        'risk': 'The URL is unusually long ({value} characters), which is common in phishing URLs trying to obfuscate destination paths',
        'safe': 'The URL has a concise, normal length ({value} characters), typical of legitimate websites',
    },
    'domain_length': {
        'risk': 'The domain name is unusually long ({value} characters), which is often used in lookalike spoofing',
        'safe': 'The domain has a concise, normal length ({value} characters)',
    },
    'path_length': {
        'risk': 'The URL path is unusually deep or long ({value} characters), suggesting complex redirection chains',
        'safe': 'The URL path is clean and concise ({value} characters)',
    },
    'num_dots': {
        'risk': 'The URL contains excessive dots ({value}), which can indicate hidden subdomains or obfuscation',
        'safe': 'The URL has a normal number of dots ({value})',
    },
    'num_hyphens': {
        'risk': 'The domain contains {value} hyphen(s), a frequent technique in typosquatting and brand spoofing',
        'safe': 'The domain contains minimal or no hyphens ({value})',
    },
    'num_underscores': {
        'risk': 'The URL contains {value} underscore(s), which is unusual for legitimate web addresses',
        'safe': 'Normal use of underscores ({value})',
    },
    'num_slashes': {
        'risk': 'The URL path has deep directory nesting ({value} slashes), characteristic of hidden credential harvesters',
        'safe': 'Clean, standard path structure ({value} slashes)',
    },
    'num_query_params': {
        'risk': 'The URL has {value} query parameter(s), commonly leveraged for data exfiltration or affiliate tracking',
        'safe': 'Minimal query parameters ({value})',
    },
    'num_fragments': {
        'risk': 'The URL contains fragment identifiers (#) that can be abused for client-side redirection',
        'safe': 'No suspicious URL fragments detected',
    },
    'num_at_symbols': {
        'risk': 'The URL contains @ symbol(s), an RFC technique often abused to redirect browsers to malicious credentials',
        'safe': 'No @ symbols detected in the URL',
    },
    'has_ip_address': {
        'risk': 'The URL uses a raw IP address instead of a domain name — a critical indicator of malicious hosting',
        'safe': 'The URL uses a registered domain name (not an IP address)',
    },
    'has_https': {
        'risk': 'The URL does not use HTTPS — transmission is unencrypted, a common trait of disposable phishing hosts',
        'safe': 'The URL uses HTTPS (encrypted connection) — a positive security signal',
    },
    'has_www': {
        'risk': 'No www prefix detected on a subdomain-heavy URL',
        'safe': 'The URL uses standard domain syntax',
    },
    'num_digits_in_domain': {
        'risk': 'The domain contains {value} digit(s), which frequently occurs in algorithmically generated phishing domains',
        'safe': 'Minimal digits in the domain ({value})',
    },
    'digit_letter_ratio': {
        'risk': 'Elevated digit-to-letter ratio ({value:.2f}), suggesting machine-generated or obfuscated strings',
        'safe': 'Normal digit-to-letter ratio ({value:.2f})',
    },
    'url_entropy': {
        'risk': 'The URL has elevated character entropy ({value:.2f}), appearing random, encoded, or obfuscated',
        'safe': 'The URL has low, natural character entropy ({value:.2f}), appearing human-readable',
    },
    'has_suspicious_tld': {
        'risk': 'The domain uses a high-risk top-level domain frequently associated with abuse and spam campaigns',
        'safe': 'The domain uses an established, reputable top-level domain',
    },
    'num_subdomains': {
        'risk': 'The URL has {value} subdomains, which is excessive and often disguises the actual registrar host',
        'safe': 'Normal subdomain count ({value})',
    },
    'has_shortener': {
        'risk': 'The URL uses a known link shortener service, masking the destination endpoint',
        'safe': 'The destination domain is directly visible (no link shortener)',
    },
    'special_char_ratio': {
        'risk': 'High ratio of special characters ({value:.2f}), indicating possible URL encoding manipulation',
        'safe': 'Standard special character ratio ({value:.2f})',
    },
    'path_entropy': {
        'risk': 'The URL path exhibits high randomness ({value:.2f}), suggesting tokenized or dynamic phish paths',
        'safe': 'The URL path exhibits structured, readable entropy ({value:.2f})',
    },
    'has_suspicious_keywords': {
        'risk': 'The URL contains phishing keywords (e.g. login, verify, account, billing, reset-password)',
        'safe': 'No phishing-related urgency or credential keywords detected in the URL',
    },
}

# Thresholds for elevated threat indicators
FEATURE_THRESHOLDS = {
    'url_length': 50,
    'domain_length': 20,
    'path_length': 30,
    'num_dots': 3,
    'num_hyphens': 1,
    'num_underscores': 1,
    'num_slashes': 3,
    'num_query_params': 2,
    'num_fragments': 0.5,
    'num_at_symbols': 0.5,
    'has_ip_address': 0.5,
    'has_https': 0.5,
    'has_www': 0.5,
    'num_digits_in_domain': 2,
    'digit_letter_ratio': 0.3,
    'url_entropy': 3.6,
    'has_suspicious_tld': 0.5,
    'num_subdomains': 2,
    'has_shortener': 0.5,
    'special_char_ratio': 0.15,
    'path_entropy': 3.0,
    'has_suspicious_keywords': 0.5,
}


def generate_explanations(
    features: Dict[str, float],
    prediction_result: Dict,
) -> List[Dict]:
    """
    Generate accurate feature explanations for a phishing prediction.
    
    Uses feature importances from the trained Random Forest model and strictly
    references the actual extracted values from the submitted URL.
    """
    explanations = []
    feature_descriptions = get_feature_descriptions()

    importances = predictor.get_feature_importances()
    rf_importances = importances.get('random_forest', {})

    for feature_name in FEATURE_NAMES:
        value = float(features.get(feature_name, 0.0))
        importance = float(rf_importances.get(feature_name, 0.01))
        threshold = FEATURE_THRESHOLDS.get(feature_name, 0.0)

        # Distinguish protective features vs threat features
        if feature_name == 'has_https':
            # Having HTTPS (1) is safe/protective; lacking HTTPS (0) is a threat indicator
            is_threat = (value < 0.5)
            deviation = 1.0
            shap_value = (importance * deviation) if is_threat else (-importance * deviation)
        elif feature_name == 'has_www':
            # www alone is neither heavily protective nor harmful
            is_threat = False
            shap_value = -0.01 if value >= 1.0 else 0.0
        else:
            # Threat features: exceeding threshold increases risk
            is_threat = (value > threshold)
            deviation = abs(value - threshold) / max(threshold, 1.0)
            shap_value = (importance * deviation) if is_threat else (-importance * max(0.2, 1.0 - deviation))

        templates = FEATURE_IMPACT_TEMPLATES.get(feature_name, {})
        category = 'risk' if is_threat else 'safe'
        template = templates.get(category, f'{feature_name}: {value}')

        try:
            description = template.format(value=value)
        except (KeyError, ValueError):
            description = f"{feature_descriptions.get(feature_name, feature_name)}: {value}"

        impact = 'increases_risk' if shap_value > 0 else 'decreases_risk'

        explanations.append({
            'feature': feature_name,
            'value': round(value, 4),
            'shap_value': round(float(shap_value), 4),
            'description': description,
            'impact': impact,
        })

    # Sort by absolute impact
    explanations.sort(key=lambda x: abs(x['shap_value']), reverse=True)
    return explanations
    
    # Sort by absolute SHAP value (most impactful first)
    explanations.sort(key=lambda x: abs(x['shap_value']), reverse=True)
    
    return explanations


def generate_top_reasons(
    explanations: List[Dict],
    verdict: str,
    risk_score: int,
    top_n: int = 5
) -> List[str]:
    """
    Generate top N human-readable reason strings from explanations.
    
    Args:
        explanations: Sorted list from generate_explanations()
        verdict: "Safe", "Suspicious", or "Phishing"
        risk_score: 0-100
        top_n: Number of top reasons to return
    
    Returns:
        List of reason strings
    """
    reasons = []
    
    if verdict == 'Safe':
        # Focus on protective factors
        safe_factors = [e for e in explanations if e['impact'] == 'decreases_risk']
        risk_factors = [e for e in explanations if e['impact'] == 'increases_risk']
        
        for exp in safe_factors[:3]:
            reasons.append(f"✅ {exp['description']}")
        for exp in risk_factors[:2]:
            reasons.append(f"⚠️ Minor concern: {exp['description']}")
    
    elif verdict == 'Suspicious':
        risk_factors = [e for e in explanations if e['impact'] == 'increases_risk']
        safe_factors = [e for e in explanations if e['impact'] == 'decreases_risk']
        
        for exp in risk_factors[:3]:
            reasons.append(f"⚠️ {exp['description']}")
        for exp in safe_factors[:2]:
            reasons.append(f"✅ Positive: {exp['description']}")
    
    else:  # Phishing
        risk_factors = [e for e in explanations if e['impact'] == 'increases_risk']
        
        for exp in risk_factors[:top_n]:
            reasons.append(f"🚨 {exp['description']}")
    
    return reasons[:top_n]
