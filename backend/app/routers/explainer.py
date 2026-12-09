"""
PhishGuard AI Website Explainer Router
Provides modular REST endpoints for Human-Friendly XAI, Safe Page Inspection, and Contextual AI Chat.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import json

from ..database import get_db
from ..models.scan import Scan
from ..schemas.explainer import (
    ExplainerAnalyzeRequest,
    ExplainerChatRequest,
    ExplainerChatResponse,
    ExplainerInspectRequest,
    ExplainerInspectResponse,
    GeminiConfigRequest,
    GeneralAiAskRequest,
    GeneralAiAskResponse,
)
from ..services.url_validator import validate_url, URLValidationError
from ..services.feature_extractor import extract_features
from ..services.ml_predictor import predictor
from ..services.xai_explainer import generate_full_explainer_dossier
from ..services.page_inspector import inspect_page_safely, inspect_url_only
from ..services.explainer_chat_service import explainer_chat
from ..services.gemini_service import gemini_service

router = APIRouter(prefix="/api/explainer", tags=["explainer"])


@router.get("/ai-status")
def get_ai_status():
    """Return current Google Gemini AI integration status (never exposes API keys)."""
    return gemini_service.get_status()


@router.post("/ai-config")
def configure_ai(request: GeminiConfigRequest):
    """Save and verify a Google Gemini API key in phishguard/.env and live backend memory."""
    try:
        return gemini_service.configure_api_key(request.gemini_api_key, request.model)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/ask", response_model=GeneralAiAskResponse)
def ask_ai_assistant(request: GeneralAiAskRequest):
    """
    Global AI Q&A endpoint: ask any cybersecurity, PhishGuard, or URL safety question
    and get a live Gemini-powered (or local fallback) reply back.
    """
    history_dicts = [{"role": h.role, "text": h.text} for h in (request.history or [])]
    result = explainer_chat.answer_general_question(
        question=request.question,
        history=history_dicts,
        current_page=request.current_page,
    )
    return {
        "question": request.question,
        "answer": result["answer"],
        "source": result["source"],
        "model": result.get("model"),
    }


@router.post("/analyze")
def analyze_explainer(request: ExplainerAnalyzeRequest, db: Session = Depends(get_db)):
    """
    Generate or retrieve a complete AI Website Explainer dossier.
    Accepts either a URL or a scan_id.
    """
    if not predictor.is_loaded:
        predictor.load_models()

    if request.scan_id:
        scan = db.query(Scan).filter(Scan.id == request.scan_id).first()
        if not scan:
            raise HTTPException(status_code=404, detail=f"Scan record #{request.scan_id} not found.")
        url = scan.url
        features = json.loads(scan.features)
        pred_result = {
            "risk_score": scan.risk_score,
            "verdict": scan.verdict,
            "confidence": scan.confidence,
            "ensemble_probability": scan.risk_score / 100.0,
            "model_predictions": json.loads(scan.model_predictions),
            "best_model_name": scan.best_model_name,
        }
    elif request.url:
        try:
            url = validate_url(request.url)
        except URLValidationError as e:
            raise HTTPException(status_code=400, detail=str(e))

        features = extract_features(url)
        pred_result = predictor.predict(features)
    else:
        raise HTTPException(status_code=400, detail="Must provide either 'url' or 'scan_id'.")

    # Generate complete dossier + automatic AI explanation
    dossier = generate_full_explainer_dossier(
        url=url,
        features=features,
        prediction_result=pred_result,
    )
    dossier["ai_auto_explanation"] = gemini_service.generate_auto_explanation(dossier)
    dossier["ai_status"] = gemini_service.get_status()
    if request.scan_id:
        dossier["scan_id"] = request.scan_id

    return dossier


@router.get("/{scan_id}")
def get_explainer_by_id(scan_id: int, db: Session = Depends(get_db)):
    """
    Retrieve the AI Website Explainer dossier for an existing scan record by ID.
    """
    if not predictor.is_loaded:
        predictor.load_models()

    scan = db.query(Scan).filter(Scan.id == scan_id).first()
    if not scan:
        raise HTTPException(status_code=404, detail=f"Scan record #{scan_id} not found.")

    features = json.loads(scan.features)
    pred_result = {
        "risk_score": scan.risk_score,
        "verdict": scan.verdict,
        "confidence": scan.confidence,
        "ensemble_probability": scan.risk_score / 100.0,
        "model_predictions": json.loads(scan.model_predictions),
        "best_model_name": scan.best_model_name,
    }

    dossier = generate_full_explainer_dossier(
        url=scan.url,
        features=features,
        prediction_result=pred_result,
    )
    dossier["ai_auto_explanation"] = gemini_service.generate_auto_explanation(dossier)
    dossier["ai_status"] = gemini_service.get_status()
    dossier["scan_id"] = scan.id
    dossier["created_at"] = scan.created_at.isoformat() if scan.created_at else ""
    return dossier


@router.post("/{scan_id}/inspect", response_model=ExplainerInspectResponse)
def inspect_website_page(scan_id: int, db: Session = Depends(get_db)):
    """
    Triggers Safe Page Inspection for a scan record.
    Protected by strict SSRF firewall, byte limits, and timeouts.
    Never executes JavaScript or submits credentials.
    """
    scan = db.query(Scan).filter(Scan.id == scan_id).first()
    if not scan:
        raise HTTPException(status_code=404, detail=f"Scan record #{scan_id} not found.")

    inspection_result = inspect_page_safely(scan.url)
    return inspection_result


@router.post("/inspect", response_model=ExplainerInspectResponse)
def inspect_page_direct(request: ExplainerInspectRequest, db: Session = Depends(get_db)):
    """
    Triggers Safe Page Inspection for a direct URL or scan_id.
    """
    if request.scan_id:
        scan = db.query(Scan).filter(Scan.id == request.scan_id).first()
        if not scan:
            raise HTTPException(status_code=404, detail=f"Scan record #{request.scan_id} not found.")
        target_url = scan.url
    elif request.url:
        try:
            target_url = validate_url(request.url)
        except URLValidationError as e:
            raise HTTPException(status_code=400, detail=str(e))
    else:
        raise HTTPException(status_code=400, detail="Must provide 'url' or 'scan_id'.")

    return inspect_page_safely(target_url)


@router.post("/{scan_id}/chat", response_model=ExplainerChatResponse)
def chat_about_scan(scan_id: int, request: ExplainerChatRequest, db: Session = Depends(get_db)):
    """
    Interactive contextual chat assistant answering questions about a specific scan.
    Grounds answers in verified scan facts using Gemini API or local rules engine.
    """
    if not predictor.is_loaded:
        predictor.load_models()

    scan = db.query(Scan).filter(Scan.id == scan_id).first()
    if not scan:
        raise HTTPException(status_code=404, detail=f"Scan record #{scan_id} not found.")

    features = json.loads(scan.features)
    pred_result = {
        "risk_score": scan.risk_score,
        "verdict": scan.verdict,
        "confidence": scan.confidence,
        "ensemble_probability": scan.risk_score / 100.0,
        "model_predictions": json.loads(scan.model_predictions),
        "best_model_name": scan.best_model_name,
    }

    dossier = generate_full_explainer_dossier(
        url=scan.url,
        features=features,
        prediction_result=pred_result,
    )

    answer_obj = explainer_chat.answer_question(dossier, request.message)
    return {
        "scan_id": scan.id,
        "question": request.message,
        "answer": answer_obj["answer"],
        "source": answer_obj["source"],
    }


@router.post("/chat", response_model=ExplainerChatResponse)
def chat_direct(request: ExplainerChatRequest, db: Session = Depends(get_db)):
    """
    Universal contextual chat assistant.
    Accepts either scan_id or url in the request payload.
    """
    if not predictor.is_loaded:
        predictor.load_models()

    if request.scan_id:
        scan = db.query(Scan).filter(Scan.id == request.scan_id).first()
        if not scan:
            raise HTTPException(status_code=404, detail=f"Scan record #{request.scan_id} not found.")
        url = scan.url
        features = json.loads(scan.features)
        pred_result = {
            "risk_score": scan.risk_score,
            "verdict": scan.verdict,
            "confidence": scan.confidence,
            "ensemble_probability": scan.risk_score / 100.0,
            "model_predictions": json.loads(scan.model_predictions),
            "best_model_name": scan.best_model_name,
        }
        effective_scan_id = scan.id
    elif request.url:
        try:
            url = validate_url(request.url)
        except URLValidationError as e:
            raise HTTPException(status_code=400, detail=str(e))
        features = extract_features(url)
        pred_result = predictor.predict(features)
        effective_scan_id = None
    else:
        raise HTTPException(status_code=400, detail="Must provide either 'scan_id' or 'url' in chat request.")

    dossier = generate_full_explainer_dossier(
        url=url,
        features=features,
        prediction_result=pred_result,
    )

    answer_obj = explainer_chat.answer_question(dossier, request.message)
    return {
        "scan_id": effective_scan_id,
        "question": request.message,
        "answer": answer_obj["answer"],
        "source": answer_obj["source"],
    }

