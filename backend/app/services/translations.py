"""
Verified Multilingual Support (English, Kannada, Hindi, Tamil, Telugu, Malayalam)
Note: Spoken-language translations are kept strictly separate from Indian Sign Language (ISL),
which has its own visual grammar and is not a word-for-word translation of English or regional languages.
"""

SUPPORTED_LANGUAGES = [
    {"code": "en", "name": "English", "speech_code": "en-IN", "native": "English"},
    {"code": "kn", "name": "Kannada", "speech_code": "kn-IN", "native": "ಕನ್ನಡ"},
    {"code": "hi", "name": "Hindi", "speech_code": "hi-IN", "native": "हिन्दी"},
    {"code": "ta", "name": "Tamil", "speech_code": "ta-IN", "native": "தமிழ்"},
    {"code": "te", "name": "Telugu", "speech_code": "te-IN", "native": "తెలుగు"},
    {"code": "ml", "name": "Malayalam", "speech_code": "ml-IN", "native": "മലയാളം"},
]

COMMON_PHRASE_TRANSLATIONS = {
    "Please give me water.": {
        "en": "Please give me water.",
        "kn": "ದಯವಿಟ್ಟು ನನಗೆ ನೀರು ಕೊಡಿ.",
        "hi": "कृपया मुझे पानी दीजिए।",
        "ta": "தயவுசெய்து எனக்குத் தண்ணீர் கொடுங்கள்.",
        "te": "దయచేసి నాకు నీళ్ళు ఇవ్వండి.",
        "ml": "ദയവായി എനിക്ക് വെള്ളം തരൂ.",
    },
    "I need immediate help.": {
        "en": "I need immediate help.",
        "kn": "ನನಗೆ ತಕ್ಷಣ ಸಹಾಯ ಬೇಕು.",
        "hi": "मुझे तुरंत मदद चाहिए।",
        "ta": "எனக்கு உடனடி உதவி தேவை.",
        "te": "నాకు తక్షణ సహాయం కావాలి.",
        "ml": "എനിക്ക് ഉടൻ സഹായം ആവശ്യമാണ്.",
    },
    "I am hungry.": {
        "en": "I am hungry.",
        "kn": "ನನಗೆ ಹಸಿವಾಗಿದೆ.",
        "hi": "मुझे भूख लगी है।",
        "ta": "எனக்குப் பசிக்கிறது.",
        "te": "నాకు ఆకలిగా ఉంది.",
        "ml": "എനിക്ക് വിശക്കുന്നു.",
    },
    "Thank you.": {
        "en": "Thank you.",
        "kn": "ಧನ್ಯವಾದಗಳು.",
        "hi": "धन्यवाद।",
        "ta": "நன்றி.",
        "te": "ధన్యవాదాలు.",
        "ml": "നന്ദി.",
    },
    "I cannot communicate verbally.": {
        "en": "I cannot communicate verbally.",
        "kn": "ನನಗೆ ಮಾತಿನ ಮೂಲಕ ಸಂವಹನ ಮಾಡಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ.",
        "hi": "मैं बोलकर संवाद नहीं कर सकता/सकती।",
        "ta": "என்னால் பேசி தொடர்பு கொள்ள முடியாது.",
        "te": "నేను మాట్లాడి సంభాషించలేను.",
        "ml": "എനിക്ക് സംസാരിച്ച് ആശയവിനിമയം നടത്താൻ കഴിയില്ല.",
    },
}
