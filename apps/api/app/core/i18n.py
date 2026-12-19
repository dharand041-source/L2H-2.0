"""
Multilingual locale validation and dynamic-content localization helpers for FastAPI.
Supports English ('en'), Telugu ('te'), and Hindi ('hi') with safe English fallback.
"""

from __future__ import annotations

from typing import Dict, Optional

SUPPORTED_LOCALES = ("en", "te", "hi")
DEFAULT_LOCALE = "en"


def normalize_locale(value: Optional[str]) -> str:
    """Validate and normalize a locale header or query/body value to en | te | hi."""
    if not value or not isinstance(value, str):
        return DEFAULT_LOCALE
    # Handle standard Accept-Language strings like "te-IN,te;q=0.9,en;q=0.8"
    first_token = value.split(",")[0].strip().lower()
    lang = first_token.split(";")[0].split("-")[0].split("_")[0].strip()
    return lang if lang in SUPPORTED_LOCALES else DEFAULT_LOCALE


def resolve_request_locale(
    explicit_locale: Optional[str] = None,
    x_l2h_locale: Optional[str] = None,
    accept_language: Optional[str] = None,
) -> str:
    """Resolve locale priority: explicit payload/query -> X-L2H-Locale -> Accept-Language -> 'en'."""
    if explicit_locale:
        norm = normalize_locale(explicit_locale)
        if explicit_locale.strip().lower().split("-")[0] in SUPPORTED_LOCALES:
            return norm
    if x_l2h_locale:
        norm = normalize_locale(x_l2h_locale)
        if x_l2h_locale.strip().lower().split("-")[0] in SUPPORTED_LOCALES:
            return norm
    if accept_language:
        return normalize_locale(accept_language)
    return DEFAULT_LOCALE


def get_ai_language_instruction(locale: Optional[str]) -> str:
    """Return strict LLM output-language instruction preserving JSON/API schemas."""
    loc = normalize_locale(locale)
    if loc == "te":
        return (
            "Respond entirely in Telugu (తెలుగు). Preserve technical terminology where necessary. "
            "Return structured output using the existing API response schema."
        )
    if loc == "hi":
        return (
            "Respond entirely in Hindi (हिन्दी). Preserve technical terminology where necessary. "
            "Return structured output using the existing API response schema."
        )
    return (
        "Respond entirely in English. Preserve technical terminology where necessary. "
        "Return structured output using the existing API response schema."
    )


LOCALIZED_MESSAGES: Dict[str, Dict[str, str]] = {
    "en": {
        "coach_unconfigured": "No AI provider key (GEMINI_API_KEY) is configured on the FastAPI server.",
        "gap_action": "Complete structured study and verified practice in {skill} to reach {level}.",
        "maintain_action": "Maintain {skill} proficiency ({level}) with applied projects.",
        "eligibility_notes": "Matched {matched} of {total} stated skills.",
        "interview_disclaimer": "AI interview evaluation is an educational preparatory tool and does not guarantee employment outcomes.",
        "mock_report": "Deterministic test adapter output (not a live AI evaluation).",
        "mock_strength_1": "Clear explanation of core principles",
        "mock_strength_2": "Concrete examples given",
        "mock_improve_1": "Could mention trade-offs of chosen approach",
        "learn_reason_weak": "Recommended from coding challenge(s): {titles}",
        "learn_reason_gap": "Matches unconfirmed/missing skill '{skill}' for {role}",
        "learn_reason_aligned": "Aligned with {role} career pathway",
        "interview_fb_strong": "Clear explanation with concrete technical terms.",
        "interview_fb_weak": "Add specific edge cases, trade-offs, complexity/metrics, or a concrete example.",
        "interview_strength": "Strong answer on {prompt}...",
        "interview_weak": "Needs deeper concrete examples for: {prompt}...",
        "interview_rec_weak": "Practice failed R1 coding topics in Learning Hub to turn unverified claims into verified evidence.",
        "interview_rec_strong": "Proceed to Job Matching to compare your verified profile against live openings.",
        "interview_summary": "Completed {count} interview question(s) with average score {score}/100.",
        "job_match_insufficient": "Skill requirements were not itemized cleanly by this posting; review the original listing directly.",
        "job_match_summary": "Estimated compatibility {total}%: matched {matched}/{required} required skills ({verified} verified via R1 challenges). {notes}",
        "job_match_default_notes": "Education and role alignment evaluated.",
        "next_r2_title": "Start With Resume & Skill Extraction",
        "next_r2_cta": "Open Resume Studio",
        "next_r1_title": "Prove Practical Skills in Coding Challenges",
        "next_r1_cta": "Start Role Challenge #1",
        "next_lh_title": "Bridge Skill Gaps & Challenge Weaknesses in Learning Hub",
        "next_lh_cta": "Open Learning Hub",
        "next_int_title": "Practice Role-Specific Interview Questions",
        "next_int_cta": "Launch Interview Simulator",
        "next_job_title": "Review Matched Jobs & Save Target Opportunities",
        "next_job_cta": "Open Job Matching",
        "next_app_title": "Track Submitted Applications & Upcoming Interviews",
        "next_app_cta": "Open Application Tracker",
    },
    "te": {
        "coach_unconfigured": "FastAPI సర్వర్‌లో AI ప్రొవైడర్ కీ (GEMINI_API_KEY) కాన్ఫిగర్ చేయబడలేదు.",
        "gap_action": "{level} స్థాయిని చేరుకోవడానికి {skill}లో క్రమబద్ధమైన అధ్యయనం మరియు ప్రాక్టీస్ పూర్తి చేయండి.",
        "maintain_action": "అప్లైడ్ ప్రాజెక్టులతో {skill} నైపుణ్యాన్ని ({level}) కొనసాగించండి.",
        "eligibility_notes": "పేర్కొన్న {total} నైపుణ్యాలలో {matched} సరిపోలాయి.",
        "interview_disclaimer": "AI ఇంటర్వ్యూ మూల్యాంకనం కేవలం విద్యా తయారీ సాధనం మాత్రమే మరియు ఉద్యోగ హామీ ఇవ్వదు.",
        "mock_report": "డిటర్మినిస్టిక్ టెస్ట్ అడాప్టర్ అవుట్‌పుట్ (లైవ్ AI మూల్యాంకనం కాదు).",
        "mock_strength_1": "ప్రధాన సూత్రాలను స్పష్టంగా వివరించారు",
        "mock_strength_2": "నిర్దిష్ట ఉదాహరణలు ఇచ్చారు",
        "mock_improve_1": "ఎంచుకున్న విధానం యొక్క లాభనష్టాలను (trade-offs) ప్రస్తావించవచ్చు",
        "learn_reason_weak": "కోడింగ్ సవాళ్ల నుండి సిఫార్సు చేయబడింది: {titles}",
        "learn_reason_gap": "{role} కోసం ధృవీకరించని/లేని నైపుణ్యం '{skill}'కి సరిపోతుంది",
        "learn_reason_aligned": "{role} కెరీర్ మార్గానికి అనుగుణంగా ఉంది",
        "interview_fb_strong": "ఖచ్చితమైన సాంకేతిక పదాలతో స్పష్టమైన వివరణ.",
        "interview_fb_weak": "నిర్దిష్ట ఎడ్జ్ కేసులు, trade-offs, కాంప్లెక్సిటీ/మెట్రిక్స్ లేదా స్పష్టమైన ఉదాహరణను జోడించండి.",
        "interview_strength": "{prompt}... పై బలమైన సమాధానం",
        "interview_weak": "మరిన్ని నిర్దిష్ట ఉదాహరణలు అవసరం: {prompt}...",
        "interview_rec_weak": "ధృవీకరించని నైపుణ్యాలను నిజమైన ఆధారాలుగా మార్చడానికి లెర్నింగ్ హబ్‌లో R1 కోడింగ్ అంశాలను ప్రాక్టీస్ చేయండి.",
        "interview_rec_strong": "ప్రత్యక్ష ఉద్యోగ అవకాశాలతో మీ ధృవీకరించబడిన ప్రొఫైల్‌ను పోల్చడానికి జాబ్ మ్యాచింగ్‌కు వెళ్ళండి.",
        "interview_summary": "{count} ఇంటర్వ్యూ ప్రశ్న(లు) సగటు స్కోర్ {score}/100తో పూర్తయ్యాయి.",
        "job_match_insufficient": "ఈ పోస్టింగ్‌లో నైపుణ్య అవసరాలు స్పష్టంగా లేవు; అసలు లిస్టింగ్‌ను నేరుగా సమీక్షించండి.",
        "job_match_summary": "అంచనా అనుకూలత {total}%: అవసరమైన {required} నైపుణ్యాలలో {matched} సరిపోలాయి ({verified} R1 సవాళ్ల ద్వారా ధృవీకరించబడినవి). {notes}",
        "job_match_default_notes": "విద్య మరియు పాత్ర సమన్వయం మూల్యాంకనం చేయబడింది.",
        "next_r2_title": "రెజ్యూమ్ & నైపుణ్య సంగ్రహణతో ప్రారంభించండి",
        "next_r2_cta": "రెజ్యూమ్ స్టూడియో తెరవండి",
        "next_r1_title": "కోడింగ్ సవాళ్లలో ఆచరణాత్మక నైపుణ్యాలను నిరూపించండి",
        "next_r1_cta": "రోల్ సవాల్ #1 ప్రారంభించండి",
        "next_lh_title": "లెర్నింగ్ హబ్‌లో నైపుణ్య అంతరాలను పూడ్చండి",
        "next_lh_cta": "లెర్నింగ్ హబ్ తెరవండి",
        "next_int_title": "పాత్ర-నిర్దిష్ట ఇంటర్వ్యూ ప్రశ్నలను ప్రాక్టీస్ చేయండి",
        "next_int_cta": "ఇంటర్వ్యూ సిమ్యులేటర్ ప్రారంభించండి",
        "next_job_title": "సరిపోలిన ఉద్యోగాలను సమీక్షించి అవకాశాలను సేవ్ చేయండి",
        "next_job_cta": "జాబ్ మ్యాచింగ్ తెరవండి",
        "next_app_title": "సమర్పించిన దరఖాస్తులు & రాబోయే ఇంటర్వ్యూలను ట్రాక్ చేయండి",
        "next_app_cta": "అప్లికేషన్ ట్రాకర్ తెరవండి",
    },
    "hi": {
        "coach_unconfigured": "FastAPI सर्वर पर कोई AI प्रदाता कुंजी (GEMINI_API_KEY) कॉन्फ़िगर नहीं है।",
        "gap_action": "{level} स्तर तक पहुँचने के लिए {skill} में संरचित अध्ययन और सत्यापित अभ्यास पूरा करें।",
        "maintain_action": "व्यावहारिक प्रोजेक्ट्स के साथ {skill} दक्षता ({level}) बनाए रखें।",
        "eligibility_notes": "उल्लिखित {total} कौशलों में से {matched} मेल खाए।",
        "interview_disclaimer": "AI इंटरव्यू मूल्यांकन केवल शैक्षिक तैयारी के लिए है और रोजगार की गारंटी नहीं देता।",
        "mock_report": "डिटरमिनिस्टिक टेस्ट अडैप्टर आउटपुट (लाइव AI मूल्यांकन नहीं)।",
        "mock_strength_1": "मूल सिद्धांतों की स्पष्ट व्याख्या",
        "mock_strength_2": "ठोस उदाहरण दिए गए",
        "mock_improve_1": "चुने गए दृष्टिकोण के व्यापार-बंद (trade-offs) का उल्लेख किया जा सकता है",
        "learn_reason_weak": "कोडिंग चैलेंज से अनुशंसित: {titles}",
        "learn_reason_gap": "{role} के लिए असत्यापित/छूटे कौशल '{skill}' से मेल खाता है",
        "learn_reason_aligned": "{role} करियर पथ के अनुरूप",
        "interview_fb_strong": "ठोस तकनीकी शब्दों के साथ स्पष्ट व्याख्या।",
        "interview_fb_weak": "विशिष्ट एज केस, trade-offs, जटिलता/मेट्रिक्स या एक ठोस उदाहरण जोड़ें।",
        "interview_strength": "{prompt}... पर मजबूत उत्तर",
        "interview_weak": "अधिक ठोस उदाहरणों की आवश्यकता है: {prompt}...",
        "interview_rec_weak": "असत्यापित दावों को सत्यापित साक्ष्य में बदलने के लिए लर्निंग हब में असफल R1 कोडिंग विषयों का अभ्यास करें।",
        "interview_rec_strong": "लाइव रिक्तियों से अपनी सत्यापित प्रोफ़ाइल की तुलना करने के लिए जॉब मैचिंग पर जाएँ।",
        "interview_summary": "{count} साक्षात्कार प्रश्न औसत स्कोर {score}/100 के साथ पूरे किए गए।",
        "job_match_insufficient": "इस पोस्टिंग में कौशल आवश्यकताओं को स्पष्ट रूप से सूचीबद्ध नहीं किया गया था; मूल लिस्टिंग की सीधे समीक्षा करें।",
        "job_match_summary": "अनुमानित अनुकूलता {total}%: आवश्यक {required} कौशलों में से {matched} मेल खाए ({verified} R1 चैलेंज द्वारा सत्यापित)। {notes}",
        "job_match_default_notes": "शिक्षा और भूमिका संरेखण का मूल्यांकन किया गया।",
        "next_r2_title": "रिज़्यूमे और कौशल निष्कर्षण से शुरुआत करें",
        "next_r2_cta": "रिज़्यूमे स्टूडियो खोलें",
        "next_r1_title": "कोडिंग चैलेंज में व्यावहारिक कौशल साबित करें",
        "next_r1_cta": "भूमिका चैलेंज #1 शुरू करें",
        "next_lh_title": "लर्निंग हब में कौशल अंतर और कमजोरियों को दूर करें",
        "next_lh_cta": "लर्निंग हब खोलें",
        "next_int_title": "भूमिका-विशिष्ट साक्षात्कार प्रश्नों का अभ्यास करें",
        "next_int_cta": "साक्षात्कार सिम्युलेटर शुरू करें",
        "next_job_title": "मेल खाने वाली नौकरियों की समीक्षा करें और अवसर सहेजें",
        "next_job_cta": "जॉब मैचिंग खोलें",
        "next_app_title": "सबमिट किए गए आवेदनों और आगामी साक्षात्कारों को ट्रैक करें",
        "next_app_cta": "आवेदन ट्रैकर खोलें",
    },
}


def t_backend(key: str, locale: Optional[str] = None, **kwargs: object) -> str:
    loc = normalize_locale(locale)
    template = LOCALIZED_MESSAGES.get(loc, LOCALIZED_MESSAGES["en"]).get(
        key, LOCALIZED_MESSAGES["en"].get(key, key)
    )
    try:
        return template.format(**kwargs)
    except Exception:
        return template
