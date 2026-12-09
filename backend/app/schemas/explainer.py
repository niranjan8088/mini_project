"""
PhishGuard Pydantic Schemas for AI Explainer Request & Response Validation
"""

from pydantic import BaseModel, field_validator
from typing import Optional, List, Dict, Any


class ExplainerAnalyzeRequest(BaseModel):
    url: Optional[str] = None
    scan_id: Optional[int] = None

    @field_validator("url")
    @classmethod
    def validate_url(cls, v):
        if v is not None:
            v = v.strip()
            if not v:
                raise ValueError("URL cannot be empty")
            if len(v) > 2048:
                raise ValueError("URL too long (max 2048 characters)")
        return v


class ExplainerChatRequest(BaseModel):
    message: str
    url: Optional[str] = None
    scan_id: Optional[int] = None

    @field_validator("message")
    @classmethod
    def validate_message(cls, v):
        v = v.strip()
        if not v:
            raise ValueError("Message cannot be empty")
        if len(v) > 1000:
            raise ValueError("Message too long (max 1000 characters)")
        return v


class ExplainerChatResponse(BaseModel):
    scan_id: Optional[int] = None
    question: str
    answer: str
    source: str  # "GEMINI_AI" | "LOCAL_ENGINE"


class ExplainerInspectRequest(BaseModel):
    scan_id: Optional[int] = None
    url: Optional[str] = None


class GeminiConfigRequest(BaseModel):
    gemini_api_key: str
    model: Optional[str] = None

    @field_validator("gemini_api_key")
    @classmethod
    def validate_api_key(cls, v):
        v = v.strip()
        if not v:
            raise ValueError("Gemini API key cannot be empty")
        if len(v) > 256:
            raise ValueError("API key is too long")
        return v


class ChatHistoryItem(BaseModel):
    role: str  # "user" | "assistant"
    text: str


class GeneralAiAskRequest(BaseModel):
    question: str
    history: Optional[List[ChatHistoryItem]] = []
    current_page: Optional[str] = None

    @field_validator("question")
    @classmethod
    def validate_question(cls, v):
        v = v.strip()
        if not v:
            raise ValueError("Question cannot be empty")
        if len(v) > 1500:
            raise ValueError("Question too long (max 1500 characters)")
        return v


class GeneralAiAskResponse(BaseModel):
    question: str
    answer: str
    source: str
    model: Optional[str] = None


class ExplainerInspectResponse(BaseModel):
    inspection_mode: str
    content_inspected: bool
    status: str
    status_code: Optional[int] = None
    final_url: Optional[str] = None
    resolved_ip: Optional[str] = None
    page_title: Optional[str] = None
    meta_description: Optional[str] = None
    favicon_url: Optional[str] = None
    page_language: Optional[str] = None
    forms_count: Optional[int] = 0
    has_password_field: Optional[bool] = False
    has_payment_field: Optional[bool] = False
    has_personal_info_field: Optional[bool] = False
    external_form_action: Optional[bool] = False
    internal_links_count: Optional[int] = 0
    external_links_count: Optional[int] = 0
    visible_text_preview: Optional[str] = None
    threat_indicators: Optional[List[str]] = []
    message: Optional[str] = None
    security_perimeter: Optional[Dict[str, Any]] = None

