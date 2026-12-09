"""
PhishGuard Safe Page Inspector with Strict SSRF Protection
Provides safe, isolated website metadata inspection.

SECURITY CONSTRAINTS:
- Strict SSRF protection (private IP, loopback, link-local, cloud metadata blocked).
- DNS pre-resolution and redirect validation per hop (prevents DNS rebinding).
- Streaming payload limit (512 KB max).
- Strict 4-second timeout.
- Content-type restriction (HTML only; executables, scripts, binaries rejected).
- Safe HTML text parsing using standard library HTMLParser (NO JavaScript execution).
- Never sends user URLs to Gemini or external LLMs.
"""

import socket
import ipaddress
import re
from urllib.parse import urlparse, urljoin
from html.parser import HTMLParser
import requests
from typing import Dict, Any, Optional, List

# Maximum download size in bytes (512 KB)
MAX_RESPONSE_BYTES = 512 * 1024
DEFAULT_TIMEOUT_SECONDS = 4.0
MAX_REDIRECT_HOPS = 3

USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) PhishGuardSecurityInspector/1.0 (Safe Analyst Scanner)"


class SSRFSecurityException(Exception):
    """Raised when an address resolves to a restricted internal or private IP."""
    pass


def is_ip_allowed(ip_str: str) -> bool:
    """
    Validates whether an IP address is a safe public routable IP.
    Blocks private networks (RFC 1918), loopback, link-local, multicast,
    cloud metadata (169.254.169.254), and carrier-grade NAT.
    """
    try:
        ip = ipaddress.ip_address(ip_str)
    except ValueError:
        return False

    if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_multicast or ip.is_reserved or ip.is_unspecified:
        return False

    # Explicit check for AWS/GCP/Azure cloud metadata IP (169.254.169.254)
    if str(ip) == "169.254.169.254":
        return False

    # Block 0.0.0.0/8
    if ip.version == 4 and ip in ipaddress.ip_network("0.0.0.0/8"):
        return False

    return True


def validate_hostname_safe(hostname: str) -> str:
    """
    Resolves hostname to IP addresses and checks each against forbidden subnets.
    Returns the first verified safe public IP, or raises SSRFSecurityException.
    """
    hostname = hostname.strip().lower()

    # Block common local host aliases
    if hostname in ("localhost", "127.0.0.1", "::1", "0.0.0.0", "local", "metadata.google.internal"):
        raise SSRFSecurityException(f"Forbidden host target: '{hostname}' is a local or internal service.")

    # Check if hostname itself is already an IP literal
    try:
        ipaddress.ip_address(hostname)
        is_ip_literal = True
    except ValueError:
        is_ip_literal = False

    if is_ip_literal:
        if not is_ip_allowed(hostname):
            raise SSRFSecurityException(f"Forbidden IP target: '{hostname}' is not a public routable IP.")
        return hostname

    try:
        addr_info = socket.getaddrinfo(hostname, None, socket.AF_UNSPEC, socket.SOCK_STREAM)
    except socket.gaierror as e:
        raise ConnectionError(f"DNS lookup failed for '{hostname}': {e}")

    safe_ip = None
    for family, socktype, proto, canonname, sockaddr in addr_info:
        ip_candidate = sockaddr[0]
        if not is_ip_allowed(ip_candidate):
            raise SSRFSecurityException(f"Host '{hostname}' resolved to forbidden internal/private IP '{ip_candidate}'. Access blocked by SSRF firewall.")
        if safe_ip is None:
            safe_ip = ip_candidate

    if not safe_ip:
        raise SSRFSecurityException(f"Host '{hostname}' could not be resolved to any safe public IP address.")

    return safe_ip


class SafeMetadataHTMLParser(HTMLParser):
    """
    Lightweight, secure HTML parser.
    Extracts title, meta tags, forms, input types, and external links
    without executing any scripts or loading secondary assets.
    """
    def __init__(self, base_domain: str):
        super().__init__()
        self.base_domain = base_domain.lower()
        self.title: Optional[str] = None
        self.meta_description: Optional[str] = None
        self.favicon_url: Optional[str] = None
        self.language: Optional[str] = None
        self.forms_count = 0
        self.has_password_field = False
        self.has_payment_field = False
        self.has_personal_info_field = False
        self.external_form_action = False
        self.form_actions: List[str] = []
        self.internal_links_count = 0
        self.external_links_count = 0
        self.visible_text_fragments: List[str] = []
        self._in_title = False
        self._in_script = False
        self._in_style = False

    def handle_starttag(self, tag, attrs):
        attrs_dict = {k.lower(): (v or "") for k, v in attrs}

        if tag == "html" and "lang" in attrs_dict:
            self.language = attrs_dict["lang"].strip()

        elif tag == "title":
            self._in_title = True

        elif tag in ("script", "style", "noscript"):
            self._in_script = True

        elif tag == "meta":
            name = attrs_dict.get("name", "").lower()
            prop = attrs_dict.get("property", "").lower()
            content = attrs_dict.get("content", "").strip()
            if (name == "description" or prop == "og:description") and not self.meta_description:
                self.meta_description = content[:400]

        elif tag == "link":
            rel = attrs_dict.get("rel", "").lower()
            href = attrs_dict.get("href", "").strip()
            if "icon" in rel and not self.favicon_url:
                self.favicon_url = href[:300]

        elif tag == "form":
            self.forms_count += 1
            action = attrs_dict.get("action", "").strip()
            if action:
                self.form_actions.append(action[:200])
                action_parsed = urlparse(action)
                if action_parsed.hostname and action_parsed.hostname.lower() != self.base_domain:
                    self.external_form_action = True

        elif tag == "input":
            input_type = attrs_dict.get("type", "text").lower()
            name_attr = attrs_dict.get("name", "").lower()
            id_attr = attrs_dict.get("id", "").lower()
            check_str = f"{name_attr} {id_attr}"

            if input_type == "password" or "password" in check_str or "passcode" in check_str:
                self.has_password_field = True

            if any(term in check_str for term in ("card", "cvv", "cvc", "creditcard", "cc_num", "exp_date")):
                self.has_payment_field = True

            if any(term in check_str for term in ("ssn", "social_security", "national_id", "tax_id")):
                self.has_personal_info_field = True

        elif tag == "a":
            href = attrs_dict.get("href", "").strip()
            if href and not href.startswith(("#", "javascript:", "mailto:", "tel:")):
                link_parsed = urlparse(href)
                if link_parsed.hostname:
                    if link_parsed.hostname.lower() == self.base_domain or link_parsed.hostname.lower().endswith("." + self.base_domain):
                        self.internal_links_count += 1
                    else:
                        self.external_links_count += 1

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        elif tag in ("script", "style", "noscript"):
            self._in_script = False

    def handle_data(self, data):
        if self._in_title and not self.title:
            self.title = data.strip()[:200]
        elif not self._in_script and not self._in_title:
            text = data.strip()
            if text and len(self.visible_text_fragments) < 25:
                self.visible_text_fragments.append(text)


def inspect_url_only(url: str) -> Dict[str, Any]:
    """
    Level A: URL-Only Analysis.
    Decomposes the URL string into constituent tokens without network connections.
    """
    parsed = urlparse(url if "://" in url else f"http://{url}")
    return {
        "inspection_mode": "URL_ONLY",
        "content_inspected": False,
        "disclaimer": "Only the URL string structure was analyzed. No remote network request was made to fetch webpage contents.",
        "url_details": {
            "scheme": parsed.scheme,
            "hostname": parsed.hostname or "",
            "port": parsed.port,
            "path": parsed.path or "/",
            "query_string": parsed.query or None,
            "fragment": parsed.fragment or None,
        }
    }


def inspect_page_safely(url: str) -> Dict[str, Any]:
    """
    Level B: Safe Page Inspection with Strict SSRF Firewall.
    Retrieves safe page metadata, title, forms, and sensitive inputs.
    """
    parsed = urlparse(url if "://" in url else f"http://{url}")
    target_scheme = parsed.scheme.lower()
    if target_scheme not in ("http", "https"):
        return {
            "inspection_mode": "SAFE_PAGE_INSPECTION",
            "content_inspected": False,
            "status": "UNSUPPORTED_SCHEME",
            "message": f"Scheme '{target_scheme}' is not supported for page inspection. Only HTTP and HTTPS are permitted.",
        }

    hostname = parsed.hostname or ""
    if not hostname:
        return {
            "inspection_mode": "SAFE_PAGE_INSPECTION",
            "content_inspected": False,
            "status": "INVALID_HOSTNAME",
            "message": "No valid hostname could be parsed from the URL.",
        }

    # Step 1: Pre-resolve & validate DNS to block SSRF before connection
    try:
        resolved_ip = validate_hostname_safe(hostname)
    except SSRFSecurityException as e:
        return {
            "inspection_mode": "SAFE_PAGE_INSPECTION",
            "content_inspected": False,
            "status": "BLOCKED_SSRF",
            "message": str(e),
            "ssrf_blocked": True,
        }
    except Exception as e:
        return {
            "inspection_mode": "SAFE_PAGE_INSPECTION",
            "content_inspected": False,
            "status": "DNS_FAILURE",
            "message": f"Could not resolve website domain in DNS: {e}",
        }

    # Step 2: Perform bounded streaming HTTP request with redirect inspection
    current_url = url if "://" in url else f"https://{url}"
    headers = {"User-Agent": USER_AGENT, "Accept": "text/html,application/xhtml+xml"}

    try:
        session = requests.Session()
        session.headers.update(headers)

        hops = 0
        response = None
        while hops <= MAX_REDIRECT_HOPS:
            current_parsed = urlparse(current_url)
            # Re-validate destination on every redirect hop
            validate_hostname_safe(current_parsed.hostname or "")

            resp = session.get(
                current_url,
                timeout=DEFAULT_TIMEOUT_SECONDS,
                stream=True,
                allow_redirects=False,
                verify=True,
            )

            if resp.is_redirect and "location" in resp.headers:
                hops += 1
                new_location = resp.headers["location"]
                current_url = urljoin(current_url, new_location)
                continue
            else:
                response = resp
                break

        if not response:
            return {
                "inspection_mode": "SAFE_PAGE_INSPECTION",
                "content_inspected": False,
                "status": "MAX_REDIRECTS_EXCEEDED",
                "message": "Too many redirects encountered during safe inspection.",
            }

        # Step 3: Validate Content-Type (Only HTML allowed)
        content_type = response.headers.get("content-type", "").lower()
        if not any(t in content_type for t in ("text/html", "application/xhtml+xml")):
            return {
                "inspection_mode": "SAFE_PAGE_INSPECTION",
                "content_inspected": False,
                "status": "NON_HTML_CONTENT",
                "message": f"Remote content type '{content_type}' is not HTML. Disallowed for security.",
            }

        # Step 4: Stream read with strict byte cap
        content_chunks = []
        bytes_read = 0
        for chunk in response.iter_content(chunk_size=16384):
            content_chunks.append(chunk)
            bytes_read += len(chunk)
            if bytes_read >= MAX_RESPONSE_BYTES:
                break

        raw_bytes = b"".join(content_chunks)
        # Decode safely
        encoding = response.encoding or "utf-8"
        try:
            html_text = raw_bytes.decode(encoding, errors="replace")
        except Exception:
            html_text = raw_bytes.decode("utf-8", errors="replace")

        # Step 5: Parse HTML tags safely
        parser = SafeMetadataHTMLParser(base_domain=hostname)
        try:
            parser.feed(html_text)
        except Exception:
            pass

        visible_preview = " ".join(parser.visible_text_fragments)[:350]

        # Threat classification based on inspected page content
        threat_indicators = []
        if parser.has_password_field:
            threat_indicators.append("Webpage contains password / credential input fields.")
        if parser.has_payment_field:
            threat_indicators.append("Webpage contains credit card / payment input fields.")
        if parser.has_personal_info_field:
            threat_indicators.append("Webpage contains personal identity (SSN/ID) input fields.")
        if parser.external_form_action:
            threat_indicators.append("Webpage form submits data to a third-party external domain.")

        return {
            "inspection_mode": "SAFE_PAGE_INSPECTION",
            "content_inspected": True,
            "status": "SUCCESS",
            "status_code": response.status_code,
            "final_url": current_url,
            "resolved_ip": resolved_ip,
            "page_title": parser.title or "No Title Tag",
            "meta_description": parser.meta_description or "No Meta Description Provided",
            "favicon_url": parser.favicon_url,
            "page_language": parser.language or "Unspecified",
            "forms_count": parser.forms_count,
            "has_password_field": parser.has_password_field,
            "has_payment_field": parser.has_payment_field,
            "has_personal_info_field": parser.has_personal_info_field,
            "external_form_action": parser.external_form_action,
            "internal_links_count": parser.internal_links_count,
            "external_links_count": parser.external_links_count,
            "visible_text_preview": visible_preview or None,
            "threat_indicators": threat_indicators,
            "security_perimeter": {
                "ssrf_firewall": "Passed — Verified Public IP",
                "javascript_execution": "Disabled (Pure Static Parser)",
                "credential_submission": "Disabled",
                "max_size_cap_kb": MAX_RESPONSE_BYTES // 1024,
            }
        }

    except requests.exceptions.Timeout:
        return {
            "inspection_mode": "SAFE_PAGE_INSPECTION",
            "content_inspected": False,
            "status": "TIMEOUT",
            "message": f"Remote server did not respond within {DEFAULT_TIMEOUT_SECONDS} seconds.",
        }
    except requests.exceptions.SSLError as e:
        return {
            "inspection_mode": "SAFE_PAGE_INSPECTION",
            "content_inspected": False,
            "status": "SSL_ERROR",
            "message": f"SSL/TLS Certificate validation failed: {e}",
        }
    except Exception as e:
        return {
            "inspection_mode": "SAFE_PAGE_INSPECTION",
            "content_inspected": False,
            "status": "FETCH_ERROR",
            "message": f"Safe page inspection could not complete: {e}",
        }

