"""
AI Communication Assistant Service
-----------------------------------
Integrates with Gemini / OpenAI when API keys are configured in environment variables.
When no API key is configured or the external API is unreachable, uses a transparent
deterministic rule-based NLP fallback and explicitly reports `mode: "rule_based_fallback"`
so fake AI API responses are never presented as real API calls.
"""

import os
import re
from typing import Dict, List
import httpx
from ..config import GEMINI_API_KEY, OPENAI_API_KEY


EMOTION_TEMPLATES: Dict[str, str] = {
    "happy": "I am feeling very happy and grateful right now!",
    "sad": "I am feeling a bit sad today. Could you please spend some time with me?",
    "angry": "I am feeling frustrated and upset. Please give me a moment to calm down.",
    "excited": "I am really excited about this! Thank you for sharing this with me.",
    "tired": "I am feeling very tired and need some rest.",
    "scared": "I feel scared and uncomfortable. Please stay close and help me.",
    "confused": "I am confused and did not understand that. Could you please explain it simply?",
    "worried": "I am feeling worried. Can we talk about this calmly?",
    "sick": "I am not feeling well and may need medical attention or rest.",
}

KEYWORD_SENTENCE_RULES: Dict[str, str] = {
    "hungry,food": "I am hungry. I would like some food, please.",
    "water,please,give": "Please give me some water.",
    "water,thirsty": "I am thirsty. Could I please have a glass of water?",
    "help,need": "I need help right now. Could you please assist me?",
    "doctor,pain": "I am in pain and need to see a doctor.",
    "medicine,time": "It is time for me to take my medicine.",
    "bathroom,need": "Excuse me, I need to use the bathroom.",
    "home,go": "I would like to go home now.",
    "tired,sleep": "I am feeling tired and would like to rest.",
    "thank,you": "Thank you so much for your help and patience.",
}


def _rule_based_keywords_to_sentence(keywords: str) -> str:
    tokens = [t.strip().lower() for t in re.split(r"[+,;\s]+", keywords) if t.strip()]
    if not tokens:
        return "Hello, I would like to communicate with you."

    token_set = set(tokens)
    for key_combo, sentence in KEYWORD_SENTENCE_RULES.items():
        req = set(key_combo.split(","))
        if req.issubset(token_set):
            return sentence

    # Construct grammatical sentence from common tokens
    if "water" in token_set:
        return "Please give me some water." if "please" in token_set or "give" in token_set else "I would like some water, please."
    if "food" in token_set or "hungry" in token_set:
        return "I am hungry. I would like some food."
    if "help" in token_set:
        return "Please help me."
    if "sorry" in token_set:
        return "I am sorry."
    if "thank" in token_set or "thanks" in token_set:
        return "Thank you very much."
    if "pain" in token_set or "sick" in token_set or "doctor" in token_set:
        return "I am not feeling well and need medical assistance."

    joined = " ".join(tokens)
    return f"I would like to say: {joined.capitalize()}."


def _rule_based_grammar(text: str) -> str:
    cleaned = re.sub(r"\s+", " ", text.strip())
    if not cleaned:
        return ""
    replacements = [
        (r"\bi is\b", "I am"),
        (r"\bi wants\b", "I want"),
        (r"\bi needs\b", "I need"),
        (r"\bwant water\b", "I would like some water"),
        (r"\bgive water\b", "Please give me some water"),
        (r"\bi hungry\b", "I am hungry"),
        (r"\bi thirsty\b", "I am thirsty"),
        (r"\bi tired\b", "I am tired"),
    ]
    result = cleaned
    for pattern, repl in replacements:
        result = re.sub(pattern, repl, result, flags=re.IGNORECASE)
    result = result[0].upper() + result[1:]
    if result[-1] not in ".!?":
        result += "."
    return result


def _rule_based_simplify(text: str) -> str:
    cleaned = re.sub(r"\s+", " ", text.strip())
    if not cleaned:
        return ""
    # Replace complex phrases with plain, accessible equivalents
    simplifications = {
        "require immediate assistance": "need help now",
        "utilize": "use",
        "currently experiencing": "feeling",
        "would you be able to": "can you",
        "at your earliest convenience": "soon",
        "medical attention": "a doctor",
        "beverage": "drink",
    }
    res = cleaned
    for k, v in simplifications.items():
        res = re.sub(k, v, res, flags=re.IGNORECASE)
    return res[0].upper() + res[1:]


def _rule_based_suggestions(context: str) -> List[str]:
    ctx = context.lower()
    if any(w in ctx for w in ["food", "eat", "hungry", "lunch", "dinner"]):
        return [
            "I am hungry. Could I have something to eat?",
            "Yes, I would like that meal, thank you.",
            "No thank you, I am full.",
        ]
    if any(w in ctx for w in ["doctor", "pain", "sick", "hospital", "medicine"]):
        return [
            "I am feeling unwell and need medical help.",
            "Please call my family or caregiver.",
            "I need to take my medicine now.",
        ]
    if any(w in ctx for w in ["water", "drink", "thirsty"]):
        return [
            "Please give me some water.",
            "I would like a warm drink, please.",
            "Thank you, that is enough.",
        ]
    return [
        "Hello! How are you doing today?",
        "Could you please speak a little slower?",
        "Thank you for understanding me.",
        "I use SpeakEase AI to communicate.",
    ]


async def run_ai_task(task: str, keywords: str = "", text: str = "", emotion: str = "", context: str = "", language: str = "en") -> Dict:
    prompt_map = {
        "keywords_to_sentence": f"Convert these communication keywords into one polite, clear, natural complete sentence in language '{language}': {keywords}",
        "grammar": f"Correct the grammar of this sentence while keeping it simple and respectful: {text}",
        "simplify": f"Simplify this sentence so it is very easy to understand: {text}",
        "suggestions": f"Provide 3 short, helpful reply suggestions for a non-verbal person in this context: {context or text}",
        "emotion": f"Write one empathetic, clear sentence expressing the emotion '{emotion}' for a non-verbal communicator.",
    }
    user_prompt = prompt_map.get(task, f"Assist with communication text: {text or keywords}")

    # 1. Try Gemini API if configured
    if GEMINI_API_KEY:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={GEMINI_API_KEY}"
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.post(url, json={"contents": [{"parts": [{"text": user_prompt}]}]})
                if resp.status_code == 200:
                    data = resp.json()
                    output_text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
                    return {
                        "mode": "ai_api",
                        "provider": "Google Gemini API",
                        "result": output_text,
                        "suggestions": [line.lstrip("-•12345. ").strip() for line in output_text.splitlines() if line.strip()][:4]
                        if task == "suggestions"
                        else [],
                    }
        except Exception:
            pass

    # 2. Try OpenAI API if configured
    if OPENAI_API_KEY:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {OPENAI_API_KEY}"},
                    json={
                        "model": "gpt-4o-mini",
                        "messages": [{"role": "user", "content": user_prompt}],
                        "max_tokens": 150,
                    },
                )
                if resp.status_code == 200:
                    data = resp.json()
                    output_text = data["choices"][0]["message"]["content"].strip()
                    return {
                        "mode": "ai_api",
                        "provider": "OpenAI API",
                        "result": output_text,
                        "suggestions": [line.lstrip("-•12345. ").strip() for line in output_text.splitlines() if line.strip()][:4]
                        if task == "suggestions"
                        else [],
                    }
        except Exception:
            pass

    # 3. Transparent Rule-Based Fallback (never pretends to be an external AI API)
    if task == "keywords_to_sentence":
        res = _rule_based_keywords_to_sentence(keywords or text)
    elif task == "grammar":
        res = _rule_based_grammar(text or keywords)
    elif task == "simplify":
        res = _rule_based_simplify(text or keywords)
    elif task == "emotion":
        res = EMOTION_TEMPLATES.get((emotion or "").lower(), "I would like to share how I am feeling right now.")
    elif task == "suggestions":
        sugs = _rule_based_suggestions(context or text or keywords)
        return {
            "mode": "rule_based_fallback",
            "provider": "SpeakEase Local Rule Engine (No external AI key configured)",
            "result": sugs[0],
            "suggestions": sugs,
        }
    else:
        res = _rule_based_grammar(text or keywords)

    return {
        "mode": "rule_based_fallback",
        "provider": "SpeakEase Local Rule Engine (No external AI key configured)",
        "result": res,
        "suggestions": _rule_based_suggestions(res),
    }
