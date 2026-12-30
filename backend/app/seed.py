import json
import re
from sqlalchemy.orm import Session
from .auth import hash_password
from .config import (
    FIRST_ADMIN_EMAIL,
    FIRST_ADMIN_FULL_NAME,
    FIRST_ADMIN_PASSWORD,
    FIRST_ADMIN_USERNAME,
)
from .models import (
    Category,
    CommunicationCard,
    SignLanguageResource,
    User,
    UserProfile,
    VoiceSetting,
)


def _derive_username(email: str, requested: str) -> str:
    if requested:
        return requested
    return re.sub(r"[^a-zA-Z0-9_-]", "", email.split("@")[0]).lower() or "admin"


def seed_database(db: Session) -> None:
    # 1. Bootstrap first Admin account ONLY from environment variables (never hardcoded)
    if FIRST_ADMIN_EMAIL and FIRST_ADMIN_PASSWORD:
        existing_admin = db.query(User).filter(User.email == FIRST_ADMIN_EMAIL).first()
        if not existing_admin:
            admin_username = _derive_username(FIRST_ADMIN_EMAIL, FIRST_ADMIN_USERNAME)
            # Ensure username uniqueness
            base = admin_username
            idx = 1
            while db.query(User).filter(User.username == admin_username).first():
                admin_username = f"{base}_{idx}"
                idx += 1

            admin = User(
                email=FIRST_ADMIN_EMAIL,
                username=admin_username,
                password_hash=hash_password(FIRST_ADMIN_PASSWORD),
                role="admin",
                is_active=True,
            )
            db.add(admin)
            db.flush()
            db.add(
                UserProfile(
                    user_id=admin.id,
                    full_name=FIRST_ADMIN_FULL_NAME or "SpeakEase Administrator",
                    preferred_language="en",
                )
            )
            db.add(VoiceSetting(user_id=admin.id))

    # 2. Seed 10 Required Picture Communication Categories
    if db.query(Category).count() == 0:
        categories_data = [
            ("Food and Drinks", "food-drinks", "Utensils", "from-orange-500 to-amber-500", "Meals, snacks, and beverages", 1),
            ("Water", "water", "Droplets", "from-cyan-500 to-blue-500", "Hydration and water requests", 2),
            ("Family", "family", "Users", "from-pink-500 to-rose-500", "Parents, siblings, and relatives", 3),
            ("Friends", "friends", "HeartHandshake", "from-purple-500 to-indigo-500", "Friends and classmates", 4),
            ("Emotions", "emotions", "Smile", "from-yellow-500 to-orange-500", "Feelings and mood expressions", 5),
            ("Medical Needs", "medical", "Stethoscope", "from-red-500 to-pink-500", "Pain, medicine, and doctor requests", 6),
            ("Education", "education", "GraduationCap", "from-indigo-500 to-blue-500", "School, college, and study needs", 7),
            ("Travel", "travel", "MapPin", "from-emerald-500 to-teal-500", "Transport and directions", 8),
            ("Daily Activities", "daily", "Sun", "from-sky-500 to-indigo-500", "Routine actions and polite words", 9),
            ("Emergency", "emergency", "AlertTriangle", "from-red-600 to-rose-600", "Urgent help and SOS phrases", 10),
        ]
        cat_map = {}
        for name, slug, icon, color, desc, order in categories_data:
            cat = Category(name=name, slug=slug, icon=icon, color=color, description=desc, sort_order=order)
            db.add(cat)
            db.flush()
            cat_map[slug] = cat.id

        cards_data = [
            ("food-drinks", "Food", "food", "I would like some food.", "🍛", {"kn": "ಆಹಾರ", "hi": "खाना", "ta": "உணவு", "te": "ఆహారం", "ml": "ഭക്ഷണം"}),
            ("food-drinks", "Hungry", "hungry", "I am hungry.", "😋", {"kn": "ಹಸಿವು", "hi": "भूख", "ta": "பசி", "te": "ఆకలి", "ml": "വിശപ്പ്"}),
            ("food-drinks", "Tea / Coffee", "tea", "I would like tea or coffee.", "☕", {"kn": "ಚಹಾ / ಕಾಫಿ", "hi": "चाय / कॉफी", "ta": "தேநீர்", "te": "టీ / కాఫీ", "ml": "ചായ"}),
            ("food-drinks", "Breakfast", "breakfast", "I want breakfast.", "🥞", {"kn": "ತಿಂಡಿ", "hi": "नाश्ता", "ta": "காலை உணவு", "te": "అల్పాహారం", "ml": "പ്രഭാതഭക്ഷണം"}),
            ("water", "Water", "water", "Please give me water.", "💧", {"kn": "ನೀರು", "hi": "पानी", "ta": "தண்ணீர்", "te": "నీళ్ళు", "ml": "വെള്ളം"}),
            ("water", "Thirsty", "thirsty", "I am thirsty.", "🥤", {"kn": "ಬಾಯಾರಿಕೆ", "hi": "प्यास", "ta": "தாகம்", "te": "దాహం", "ml": "ദാഹം"}),
            ("water", "Warm Water", "warm water", "Please give me warm water.", "🫖", {"kn": "ಬಿಸಿ ನೀರು", "hi": "गर्म पानी", "ta": "சுடுதண்ணீர்", "te": "వేడి నీళ్ళు", "ml": "ചൂടുവെള്ളം"}),
            ("family", "Mother", "mother", "Please call my mother.", "👩", {"kn": "ಅಮ್ಮ", "hi": "माँ", "ta": "அம்மா", "te": "అమ్మ", "ml": "അമ്മ"}),
            ("family", "Father", "father", "Please call my father.", "👨", {"kn": "ಅಪ್ಪ", "hi": "पापा", "ta": "அப்பா", "te": "నాన్న", "ml": "അച്ഛൻ"}),
            ("family", "Home", "home", "I want to go home.", "🏠", {"kn": "ಮನೆ", "hi": "घर", "ta": "வீடு", "te": "ఇల్లు", "ml": "വീട്"}),
            ("friends", "Friend", "friend", "This is my friend.", "🧑‍🤝‍🧑", {"kn": "ಸ್ನೇಹಿತ", "hi": "दोस्त", "ta": "நண்பர்", "te": "స్నేహితుడు", "ml": "സുഹൃത്ത്"}),
            ("friends", "Play / Hangout", "play", "Let us spend time together.", "🎮", {"kn": "ಆಟ", "hi": "खेलना", "ta": "விளையாடு", "te": "ఆట", "ml": "കളിക്കുക"}),
            ("emotions", "Happy", "happy", "I am feeling happy.", "😊", {"kn": "ಸಂತೋಷ", "hi": "खुश", "ta": "மகிழ்ச்சி", "te": "సంతోషం", "ml": "സന്തോഷം"}),
            ("emotions", "Sad", "sad", "I am feeling sad.", "😢", {"kn": "ದುಃಖ", "hi": "उदास", "ta": "வருத்தம்", "te": "బాధ", "ml": "സങ്കടം"}),
            ("emotions", "Tired", "tired", "I am feeling tired.", "😴", {"kn": "ಆಯಾಸ", "hi": "थकान", "ta": "சோர்வு", "te": "అలసట", "ml": "ക്ഷീണം"}),
            ("medical", "Doctor", "doctor", "I need to see a doctor.", "👨‍⚕️", {"kn": "ವೈದ್ಯರು", "hi": "डॉक्टर", "ta": "மருத்துவர்", "te": "డాక్టర్", "ml": "ഡോക്ടർ"}),
            ("medical", "Medicine", "medicine", "I need my medicine.", "💊", {"kn": "ಔಷಧಿ", "hi": "दवाई", "ta": "மருந்து", "te": "మందు", "ml": "മരുന്ന്"}),
            ("medical", "Pain", "pain", "I am in pain.", "🤕", {"kn": "ನೋವು", "hi": "दर्द", "ta": "வலி", "te": "నొప్పి", "ml": "വേദന"}),
            ("education", "Book / Notes", "book", "I need my book or notes.", "📚", {"kn": "ಪುಸ್ತಕ", "hi": "किताब", "ta": "புத்தகம்", "te": "పుస్తకం", "ml": "പുസ്തകം"}),
            ("education", "Teacher", "teacher", "Please ask the teacher.", "👩‍🏫", {"kn": "ಶಿಕ್ಷಕರು", "hi": "शिक्षक", "ta": "ஆசிரியர்", "te": "గురువు", "ml": "അധ്യാപകൻ"}),
            ("education", "Understand", "understand", "I understand.", "💡", {"kn": "ಅರ್ಥವಾಯಿತು", "hi": "समझ गया", "ta": "புரிகிறது", "te": "అర్థమైంది", "ml": "മനസ്സിലായി"}),
            ("travel", "Bus / Cab", "bus", "I need a bus or cab.", "🚌", {"kn": "ಬಸ್", "hi": "बस", "ta": "பேருந்து", "te": "బస్సు", "ml": "ബസ്"}),
            ("travel", "Where", "where", "Where are we going?", "🧭", {"kn": "ಎಲ್ಲಿ", "hi": "कहाँ", "ta": "எங்கே", "te": "ఎక్కడ", "ml": "എവിടെ"}),
            ("daily", "Please", "please", "Please.", "🙏", {"kn": "ದಯವಿಟ್ಟು", "hi": "कृपया", "ta": "தயவுசெய்து", "te": "దయచేసి", "ml": "ദയവായി"}),
            ("daily", "Give", "give", "Please give me.", "🤲", {"kn": "ಕೊಡಿ", "hi": "दीजिए", "ta": "கொடுங்கள்", "te": "ఇవ్వండి", "ml": "തരൂ"}),
            ("daily", "Thank You", "thank you", "Thank you very much.", "💐", {"kn": "ಧನ್ಯವಾದಗಳು", "hi": "धन्यवाद", "ta": "நன்றி", "te": "ధన్యవాదాలు", "ml": "നന്ദി"}),
            ("daily", "Yes", "yes", "Yes.", "✅", {"kn": "ಹೌದು", "hi": "हाँ", "ta": "ஆம்", "te": "అవును", "ml": "അതെ"}),
            ("daily", "No", "no", "No.", "❌", {"kn": "ಇಲ್ಲ", "hi": "नहीं", "ta": "இல்லை", "te": "కాదు", "ml": "അല്ല"}),
            ("daily", "Bathroom", "bathroom", "I need to use the bathroom.", "🚻", {"kn": "ಶೌಚಾಲಯ", "hi": "शौचालय", "ta": "கழிப்பறை", "te": "బాత్రూమ్", "ml": "ടോയ്ലറ്റ്"}),
            ("emergency", "Help", "help", "I need immediate help!", "🆘", {"kn": "ಸಹಾಯ", "hi": "मदद", "ta": "உதவி", "te": "సహాయం", "ml": "സഹాయం"}),
            ("emergency", "Call Family", "call family", "Please call my family.", "📞", {"kn": "ಕುಟುಂಬಕ್ಕೆ ಕರೆ ಮಾಡಿ", "hi": "परिवार को कॉल करें", "ta": "குடும்பத்தை அழையுங்கள்", "te": "కుటుంబానికి కాల్ చేయండి", "ml": "കുടുംബത്തെ വിളിക്കൂ"}),
        ]
        for slug, label, token, tmpl, emoji, trans in cards_data:
            db.add(
                CommunicationCard(
                    category_id=cat_map[slug],
                    label=label,
                    word_token=token,
                    sentence_template=tmpl,
                    emoji_or_icon=emoji,
                    translations_json=json.dumps(trans, ensure_ascii=False),
                )
            )

    # 3. Seed Verified Indian Sign Language (ISL) Resources with Attribution
    if db.query(SignLanguageResource).count() == 0:
        isl_resources = [
            ("Hello / Namaste", "phrase", "two-handed", "Press both palms together gently at chest or chin level with fingers pointing upward (traditional Namaste greeting).", "namaste", "ISLRTC Official Dictionary", "https://islrtc.nic.in/isl-dictionary/", True),
            ("Thank You", "phrase", "one-handed", "Place your flat open palm near your chin and move it forward smoothly toward the listener.", "open", "ISLRTC Official Dictionary", "https://islrtc.nic.in/isl-dictionary/", True),
            ("Water", "word", "one-handed", "Extend index, middle, and ring fingers (3-finger shape) and tap gently near the chin/mouth.", "three_fingers", "ISLRTC Official Dictionary", "https://islrtc.nic.in/isl-dictionary/", True),
            ("Help", "word", "two-handed", "Place one closed fist upright on top of the open flat palm of your other hand and lift slightly.", "fist_on_palm", "ISLRTC Official Dictionary", "https://islrtc.nic.in/isl-dictionary/", True),
            ("Yes", "word", "one-handed", "Form a closed fist and nod your hand downward at the wrist.", "fist", "ISLRTC Official Dictionary", "https://islrtc.nic.in/isl-dictionary/", True),
            ("No", "word", "one-handed", "Extend index and middle fingers and snap/bring them together against the thumb.", "two_pinch", "ISLRTC Official Dictionary", "https://islrtc.nic.in/isl-dictionary/", True),
            ("Stop", "word", "one-handed", "Hold your open flat hand upright facing forward with fingers extended.", "open", "ISLRTC Official Dictionary", "https://islrtc.nic.in/isl-dictionary/", True),
            ("Good", "word", "one-handed", "Extend your thumb upward while curling the other four fingers into the palm.", "thumbs_up", "ISLRTC Official Dictionary", "https://islrtc.nic.in/isl-dictionary/", True),
            ("Call", "word", "one-handed", "Extend your thumb and pinky finger outward near your ear/cheek like a telephone.", "call", "ISLRTC Official Dictionary", "https://islrtc.nic.in/isl-dictionary/", True),
            ("I / Me", "word", "one-handed", "Point your extended index finger gently toward the center of your chest.", "point", "ISLRTC Official Dictionary", "https://islrtc.nic.in/isl-dictionary/", True),
            ("Food", "word", "one-handed", "Bring fingertips together and tap near your mouth twice.", "pinch_mouth", "AI4Bharat INCLUDE Dataset", "https://zenodo.org/records/4010759", False),
            ("Please", "word", "one-handed", "Place your flat palm on your chest and move it in a gentle circular motion.", "open_chest", "ISLRTC Official Dictionary", "https://islrtc.nic.in/isl-dictionary/", False),
            ("A", "alphabet", "two-handed", "ISL two-handed letter A: touch the tip of your dominant index finger to the thumb tip of your non-dominant hand.", "two_hand_a", "ISLRTC Online Basic ISL Course", "https://islrtc.nic.in/online-basic-isl-course-in-self-learning-mode/", False),
            ("B", "alphabet", "two-handed", "ISL two-handed letter B: form curved circles with both hands' thumb and index fingers and touch them side by side.", "two_hand_b", "ISLRTC Online Basic ISL Course", "https://islrtc.nic.in/online-basic-isl-course-in-self-learning-mode/", False),
            ("C", "alphabet", "one-handed", "ISL single-handed letter C: curve your thumb and fingers into the shape of the letter C.", "c_shape", "ISLRTC Online Basic ISL Course", "https://islrtc.nic.in/online-basic-isl-course-in-self-learning-mode/", True),
            ("L", "alphabet", "one-handed", "ISL single-handed letter L: extend your index finger straight up and your thumb out at 90 degrees.", "l_shape", "ISLRTC Online Basic ISL Course", "https://islrtc.nic.in/online-basic-isl-course-in-self-learning-mode/", True),
            ("O", "alphabet", "one-handed", "ISL single-handed letter O: bring all fingertips to touch your thumb tip to form an O.", "o_shape", "ISLRTC Online Basic ISL Course", "https://islrtc.nic.in/online-basic-isl-course-in-self-learning-mode/", True),
            ("U", "alphabet", "one-handed", "ISL single-handed letter U: extend index and middle fingers straight up together.", "u_shape", "ISLRTC Online Basic ISL Course", "https://islrtc.nic.in/online-basic-isl-course-in-self-learning-mode/", True),
            ("V", "alphabet", "one-handed", "ISL single-handed letter V: extend index and middle fingers in a V shape.", "v_shape", "ISLRTC Online Basic ISL Course", "https://islrtc.nic.in/online-basic-isl-course-in-self-learning-mode/", True),
            ("W", "alphabet", "two-handed", "ISL two-handed letter W: interlock fingers of both hands pointing upward at an angle.", "w_shape", "ISLRTC Online Basic ISL Course", "https://islrtc.nic.in/online-basic-isl-course-in-self-learning-mode/", True),
        ]
        for word, rtype, handed, instr, shape, sname, surl, live in isl_resources:
            db.add(
                SignLanguageResource(
                    word_or_letter=word,
                    resource_type=rtype,
                    handedness=handed,
                    instructions=instr,
                    hand_shape_code=shape,
                    source_name=sname,
                    source_url=surl,
                    is_supported_live=live,
                )
            )

    db.commit()
