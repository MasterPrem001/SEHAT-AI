import os
from dotenv import load_dotenv
from neo4j import GraphDatabase

load_dotenv()

URI = os.getenv("NEO4J_URI")
USER = os.getenv("NEO4J_USER")
PASSWORD = os.getenv("NEO4J_PASSWORD")

# Schema overview
# ─────────────────────────────────────────────────────────────────────────────
# Node types:
#   Condition, Symptom, OTCMedicine, Medicine, Specialist, BookReference, Warning, EmergencyAction
#
# Relationships:
#   (Symptom)-[:INDICATES]->(Condition)
#   (Condition)-[:TREATED_BY]->(OTCMedicine)         supportive / symptom-relief only
#   (Condition)-[:PRESCRIBED_WITH]->(Medicine)       standard prescription medicines (medium urgency)
#   (Condition)-[:REFERS_TO]->(Specialist)           medium/high urgency
#   (Condition)-[:SOURCED_FROM]->(BookReference)     Oxford Handbook citations
#   (Condition)-[:HAS_WARNING]->(Warning)            clinical warnings
#   (Condition)-[:REQUIRES_ACTION]->(EmergencyAction) high urgency — triggers call_108 in frontend
#
# Condition properties:
#   name, description, urgency, book_source (str), warning (str)
# ─────────────────────────────────────────────────────────────────────────────

# ── Legacy CONDITIONS (unchanged from original) ───────────────────────────────
CONDITIONS = [
    {
        "name": "Fever",
        "description": "Elevated body temperature above 38°C (100.4°F), often a sign of infection or inflammation.",
        "urgency": "medium",
        "symptoms": ["high temperature", "chills", "sweating", "headache", "muscle aches", "fatigue", "loss of appetite"],
        "medicines": ["Paracetamol (500mg)", "Ibuprofen (400mg)"],
        "specialist": "General Physician",
    },
    {
        "name": "Dengue",
        "description": "A mosquito-borne viral infection causing severe flu-like illness, spread by Aedes mosquitoes.",
        "urgency": "high",
        "symptoms": ["sudden high fever", "severe headache", "pain behind eyes", "joint pain", "muscle pain", "skin rash", "nausea", "vomiting"],
        "medicines": [],
        "specialist": "Infectious Disease Specialist",
    },
    {
        "name": "Malaria",
        "description": "A life-threatening disease caused by Plasmodium parasites transmitted through infected Anopheles mosquitoes.",
        "urgency": "high",
        "symptoms": ["cyclic fever", "chills", "sweating", "headache", "nausea", "vomiting", "muscle pain", "fatigue", "anemia"],
        "medicines": [],
        "specialist": "Infectious Disease Specialist",
    },
    {
        "name": "Typhoid",
        "description": "A bacterial infection caused by Salmonella typhi, spread through contaminated food and water.",
        "urgency": "high",
        "symptoms": ["prolonged fever", "weakness", "stomach pain", "headache", "diarrhea or constipation", "rose-colored spots on chest", "loss of appetite"],
        "medicines": [],
        "specialist": "Infectious Disease Specialist",
    },
    {
        "name": "Pneumonia",
        "description": "An infection that inflames air sacs in one or both lungs, which may fill with fluid or pus.",
        "urgency": "high",
        "symptoms": ["chest pain when breathing", "cough with phlegm", "fever", "chills", "shortness of breath", "fatigue", "nausea", "confusion in elderly"],
        "medicines": [],
        "specialist": "Pulmonologist",
    },
    {
        "name": "Appendicitis",
        "description": "Inflammation of the appendix requiring urgent surgical evaluation. Pain typically starts near the navel and shifts to lower right abdomen.",
        "urgency": "high",
        "symptoms": ["sudden pain around navel migrating to lower right abdomen", "nausea", "vomiting", "loss of appetite", "low-grade fever", "inability to pass gas"],
        "medicines": [],
        "specialist": "General Surgeon",
    },
    {
        "name": "Migraine",
        "description": "A neurological condition characterized by intense, debilitating headaches often accompanied by sensory disturbances.",
        "urgency": "medium",
        "symptoms": ["severe pulsing headache", "nausea", "vomiting", "sensitivity to light", "sensitivity to sound", "visual aura", "dizziness"],
        "medicines": ["Ibuprofen (400mg)", "Paracetamol (500mg)", "Naproxen (250mg)"],
        "specialist": "Neurologist",
    },
    {
        "name": "Hypertension",
        "description": "A chronic condition where blood pressure in the arteries is persistently elevated, increasing risk of heart disease and stroke.",
        "urgency": "medium",
        "symptoms": ["often asymptomatic", "headache", "dizziness", "blurred vision", "chest pain", "shortness of breath", "nosebleeds in severe cases"],
        "medicines": [],
        "specialist": "Cardiologist",
    },
    {
        "name": "Asthma",
        "description": "A chronic respiratory condition where airways narrow, swell, and produce extra mucus, causing breathing difficulty.",
        "urgency": "medium",
        "symptoms": ["shortness of breath", "chest tightness", "wheezing", "coughing (especially at night)", "difficulty breathing during exercise"],
        "medicines": ["Salbutamol inhaler (if prescribed)", "Montelukast (if prescribed)"],
        "specialist": "Pulmonologist",
    },
    {
        "name": "Chest Pain",
        "description": "Pain or discomfort in the chest that can stem from cardiac, pulmonary, gastrointestinal, or musculoskeletal causes.",
        "urgency": "high",
        "symptoms": ["pressure or squeezing in chest", "pain radiating to arm or jaw", "shortness of breath", "sweating", "nausea", "dizziness", "palpitations"],
        "medicines": [],
        "specialist": "Cardiologist",
    },
    {
        "name": "Jaundice",
        "description": "A condition causing yellowing of the skin and eyes due to elevated bilirubin levels in the blood.",
        "urgency": "high",
        "symptoms": ["yellow skin", "yellow eyes", "dark urine", "pale stools", "fatigue", "itching", "abdominal pain"],
        "medicines": [],
        "specialist": "Gastroenterologist",
    },
    {
        "name": "Diarrhea",
        "description": "Frequent passage of loose or watery stools, often caused by infections, food intolerances, or bowel conditions.",
        "urgency": "medium",
        "symptoms": ["loose watery stools", "abdominal cramps", "nausea", "vomiting", "fever", "urgency to defecate", "bloating"],
        "medicines": ["ORS (oral rehydration salts)", "Loperamide (2mg)", "Zinc supplements"],
        "specialist": "General Physician",
    },
    {
        "name": "Anemia",
        "description": "A condition where the blood lacks enough healthy red blood cells or hemoglobin to carry adequate oxygen to tissues.",
        "urgency": "medium",
        "symptoms": ["fatigue", "weakness", "pale or yellowish skin", "shortness of breath", "dizziness", "cold hands and feet", "chest pain", "headache", "irregular heartbeat"],
        "medicines": ["Ferrous sulfate (325mg)", "Folic acid (5mg)", "Vitamin B12 (1000mcg)"],
        "specialist": "Hematologist",
    },
    {
        "name": "Urinary Tract Infection",
        "description": "A bacterial infection affecting any part of the urinary system — kidneys, bladder, or urethra.",
        "urgency": "medium",
        "symptoms": ["burning urination", "frequent urination", "cloudy urine", "pelvic pain", "strong urine odor", "low-grade fever"],
        "medicines": ["Cranberry supplements", "Increased water intake"],
        "specialist": "General Physician",
    },
    {
        "name": "Kidney Stones",
        "description": "Hard mineral deposits that form in the kidneys and can cause severe pain when passing through the urinary tract.",
        "urgency": "high",
        "symptoms": ["severe back pain", "pain in lower abdomen", "blood in urine", "nausea", "vomiting", "painful urination", "frequent urination"],
        "medicines": [],
        "specialist": "Urologist",
    },
    {
        "name": "Stroke",
        "description": "A medical emergency where blood supply to part of the brain is cut off, causing brain cells to die rapidly.",
        "urgency": "high",
        "symptoms": ["sudden face drooping", "arm weakness", "speech difficulty", "sudden severe headache", "vision loss", "confusion", "loss of balance"],
        "medicines": [],
        "specialist": "Emergency / Neurologist",
    },
    {
        "name": "Heart Attack",
        "description": "A medical emergency where blood flow to the heart muscle is blocked, causing permanent damage if not treated immediately.",
        "urgency": "high",
        "symptoms": ["chest pressure", "left arm pain", "jaw pain", "shortness of breath", "cold sweat", "nausea", "dizziness", "feeling of doom"],
        "medicines": [],
        "specialist": "Emergency / Cardiologist",
    },
    {
        "name": "Hypoglycemia",
        "description": "Abnormally low blood sugar levels, most common in diabetics but can affect anyone. Requires prompt treatment.",
        "urgency": "medium",
        "symptoms": ["shaking", "sweating", "hunger", "dizziness", "confusion", "rapid heartbeat", "pale skin", "weakness", "irritability"],
        "medicines": ["Glucose tablets (15-20g)", "Fruit juice (150ml)", "Sugar water", "Candy"],
        "specialist": "Endocrinologist",
    },
    {
        "name": "Fracture",
        "description": "A break or crack in a bone caused by trauma, overuse, or conditions that weaken bones like osteoporosis.",
        "urgency": "high",
        "symptoms": ["severe bone pain", "swelling", "bruising", "inability to move limb", "visible deformity", "numbness", "tenderness at site"],
        "medicines": [],
        "specialist": "Orthopedic",
    },
    {
        "name": "Severe Dehydration",
        "description": "A dangerous loss of body fluids and electrolytes that impairs normal body functions.",
        "urgency": "high",
        "symptoms": ["extreme thirst", "dark yellow urine", "dry mouth", "dizziness", "sunken eyes", "no urination", "rapid heartbeat", "fatigue"],
        "medicines": [],
        "specialist": "General Physician",
    },
    {
        "name": "Tuberculosis",
        "description": "A serious bacterial infection primarily affecting the lungs, caused by Mycobacterium tuberculosis. Spreads through air.",
        "urgency": "high",
        "symptoms": ["persistent cough over 3 weeks", "coughing blood", "night sweats", "unexplained weight loss", "chest pain", "fatigue", "fever", "loss of appetite"],
        "medicines": [],
        "specialist": "Pulmonologist",
    },
    # ── Low-urgency conditions ──────────────────────────────────────────────
    {
        "name": "Mild Fever",
        "description": "A low-grade rise in body temperature (99–100.4°F) that can often be managed at home with rest and OTC medicines.",
        "urgency": "low",
        "symptoms": ["body temperature above 99F", "mild headache", "sweating", "chills", "body ache", "fatigue"],
        "medicines": ["Paracetamol 500mg", "Plenty of fluids", "Cold compress"],
        "specialist": None,
    },
    {
        "name": "Mild Diarrhea",
        "description": "Loose, watery stools occurring a few times a day without severe cramping or dehydration.",
        "urgency": "low",
        "symptoms": ["loose stools", "stomach cramps", "nausea", "frequent bowel movements", "mild bloating"],
        "medicines": ["ORS", "Zinc tablets", "Probiotics", "Loperamide"],
        "specialist": None,
    },
    {
        "name": "Mouth Ulcer",
        "description": "Small, painful sores inside the mouth that usually heal on their own within 1–2 weeks.",
        "urgency": "low",
        "symptoms": ["painful sores in mouth", "white or yellow ulcers", "burning sensation", "difficulty eating", "swollen gums"],
        "medicines": ["Bonjela gel", "Antiseptic mouthwash", "Vitamin B12 supplements", "Salt water gargle"],
        "specialist": None,
    },
    {
        "name": "Acidity and Heartburn",
        "description": "A burning discomfort in the chest caused by stomach acid flowing back into the esophagus.",
        "urgency": "low",
        "symptoms": ["burning sensation in chest", "sour taste in mouth", "belching", "bloating", "nausea after eating", "discomfort after meals"],
        "medicines": ["Antacid", "Omeprazole", "Ranitidine", "Avoid spicy food"],
        "specialist": None,
    },
    {
        "name": "Constipation",
        "description": "Infrequent or difficult bowel movements, often caused by low fiber intake or dehydration.",
        "urgency": "low",
        "symptoms": ["difficulty passing stool", "hard stools", "bloating", "abdominal discomfort", "less than 3 bowel movements per week"],
        "medicines": ["Lactulose syrup", "Isabgol", "Plenty of water", "High fiber diet", "Glycerin suppository"],
        "specialist": None,
    },
    {
        "name": "Mild Headache",
        "description": "A tension-type or mild headache without severe neurological symptoms, usually manageable with rest and OTC pain relief.",
        "urgency": "low",
        "symptoms": ["dull head pain", "pressure around forehead", "tension in neck", "sensitivity to light", "mild nausea"],
        "medicines": ["Paracetamol", "Ibuprofen", "Rest in dark room", "Cold or warm compress"],
        "specialist": None,
    },
    {
        "name": "Toothache",
        "description": "Pain in or around a tooth, often caused by decay, infection, or sensitivity.",
        "urgency": "low",
        "symptoms": ["sharp tooth pain", "sensitivity to hot and cold", "swollen gum", "pain while chewing", "jaw pain"],
        "medicines": ["Clove oil", "Ibuprofen", "Paracetamol", "Antiseptic mouthwash"],
        "specialist": None,
    },
    {
        "name": "Ear Pain",
        "description": "Discomfort or pain inside the ear, commonly due to infection, wax buildup, or pressure changes.",
        "urgency": "low",
        "symptoms": ["pain inside ear", "ear itching", "mild hearing loss", "fluid from ear", "feeling of fullness in ear"],
        "medicines": ["Ear drops", "Paracetamol", "Warm compress on ear"],
        "specialist": None,
    },
    {
        "name": "Mild Cough",
        "description": "A dry or mildly productive cough without fever or breathing difficulty, often from a cold or throat irritation.",
        "urgency": "low",
        "symptoms": ["dry cough", "tickling in throat", "mild chest discomfort", "hoarse voice", "frequent throat clearing"],
        "medicines": ["Cough syrup", "Honey and ginger", "Steam inhalation", "Throat lozenges", "Warm water gargle"],
        "specialist": None,
    },
    {
        "name": "Insect Bite",
        "description": "Skin reaction to an insect bite or sting, causing localized redness, itching, and mild swelling.",
        "urgency": "low",
        "symptoms": ["redness at bite site", "itching", "mild swelling", "small bump on skin", "burning sensation"],
        "medicines": ["Antihistamine cream", "Calamine lotion", "Cold compress", "Hydrocortisone cream"],
        "specialist": None,
    },
    {
        "name": "Sunburn",
        "description": "Skin damage caused by overexposure to UV radiation, resulting in redness, pain, and peeling.",
        "urgency": "low",
        "symptoms": ["red skin", "skin pain", "skin peeling", "mild swelling", "warm to touch skin", "blisters"],
        "medicines": ["Aloe vera gel", "Moisturizing lotion", "Paracetamol", "Cool compress", "Hydrocortisone cream"],
        "specialist": None,
    },
    {
        "name": "Mild Muscle Pain",
        "description": "Soreness or stiffness in muscles after physical activity or minor strain.",
        "urgency": "low",
        "symptoms": ["sore muscles", "muscle stiffness", "tenderness on touch", "mild swelling", "reduced range of motion"],
        "medicines": ["Ibuprofen", "Diclofenac gel", "Heat or cold pack", "Rest", "Muscle relaxant cream"],
        "specialist": None,
    },
    {
        "name": "Dandruff",
        "description": "A common scalp condition causing flaking and mild itching due to dry skin or yeast overgrowth.",
        "urgency": "low",
        "symptoms": ["white flakes on scalp", "itchy scalp", "dry scalp", "oily patches on scalp", "scalp redness"],
        "medicines": ["Ketoconazole shampoo", "Zinc pyrithione shampoo", "Tea tree oil shampoo"],
        "specialist": None,
    },
    {
        "name": "Mild Back Pain",
        "description": "Lower back discomfort or stiffness from prolonged sitting, poor posture, or mild strain.",
        "urgency": "low",
        "symptoms": ["lower back ache", "stiffness in back", "pain after sitting long", "mild spasm", "pain on bending"],
        "medicines": ["Ibuprofen", "Diclofenac gel", "Heat pack", "Rest", "Gentle stretching"],
        "specialist": None,
    },
    {
        "name": "Dry Skin",
        "description": "Skin that lacks moisture, resulting in roughness, flaking, and tightness.",
        "urgency": "low",
        "symptoms": ["rough skin", "flaky skin", "skin tightness", "mild itching", "cracked skin"],
        "medicines": ["Moisturizing lotion", "Coconut oil", "Petroleum jelly", "Vitamin E cream"],
        "specialist": None,
    },
    {
        "name": "Cold Sores",
        "description": "Fluid-filled blisters around the lips caused by the herpes simplex virus, usually self-limiting.",
        "urgency": "low",
        "symptoms": ["blisters around lips", "tingling before blister", "pain around mouth", "itching on lips", "crusting sores"],
        "medicines": ["Acyclovir cream", "Lip balm", "Cold compress"],
        "specialist": None,
    },
    {
        "name": "Mild Anxiety",
        "description": "Low-level worry or nervousness that does not significantly impair daily functioning.",
        "urgency": "low",
        "symptoms": ["restlessness", "mild worry", "difficulty sleeping", "mild palpitations", "difficulty concentrating"],
        "medicines": ["Chamomile tea", "Deep breathing exercises", "Reduce caffeine", "Regular exercise"],
        "specialist": None,
    },
    {
        "name": "Motion Sickness",
        "description": "Nausea and dizziness triggered by conflicting sensory signals during travel.",
        "urgency": "low",
        "symptoms": ["nausea while travelling", "dizziness", "vomiting", "cold sweat", "headache during travel", "pale skin"],
        "medicines": ["Dimenhydrinate", "Ginger tablets", "Antihistamine", "Travel sickness bands"],
        "specialist": None,
    },
    {
        "name": "Mild Allergic Rhinitis",
        "description": "Inflammation of the nasal passages triggered by allergens such as pollen, dust, or pet dander.",
        "urgency": "low",
        "symptoms": ["sneezing", "runny nose", "nasal congestion", "itchy nose", "watery eyes", "postnasal drip"],
        "medicines": ["Antihistamine", "Nasal corticosteroid spray", "Saline nasal rinse", "Avoid allergens"],
        "specialist": None,
    },
    {
        "name": "Indigestion",
        "description": "Discomfort in the upper abdomen after eating, often caused by overeating or eating too fast.",
        "urgency": "low",
        "symptoms": ["bloating after eating", "nausea", "belching", "upper abdominal discomfort", "feeling full quickly"],
        "medicines": ["Antacid", "Digestive enzymes", "Ginger tea", "Avoid heavy meals"],
        "specialist": None,
    },
    {
        "name": "Mild UTI",
        "description": "A mild urinary tract infection with burning and frequent urination, manageable with increased fluids before antibiotic therapy.",
        "urgency": "low",
        "symptoms": ["burning urination", "frequent urination", "cloudy urine", "mild pelvic discomfort", "strong urine odor"],
        "medicines": ["Drink plenty of water", "Cranberry juice", "Urinary alkalinizer", "Avoid caffeine"],
        "specialist": None,
    },
    {
        "name": "Hiccups",
        "description": "Involuntary contractions of the diaphragm causing repeated sounds, usually resolving on their own.",
        "urgency": "low",
        "symptoms": ["repeated involuntary contractions", "sound with each contraction", "chest tightness", "mild discomfort"],
        "medicines": ["Hold breath", "Drink cold water", "Sugar on tongue", "Breathe into paper bag"],
        "specialist": None,
    },
    {
        "name": "Mild Insomnia",
        "description": "Short-term difficulty falling or staying asleep, often related to stress or poor sleep habits.",
        "urgency": "low",
        "symptoms": ["difficulty falling asleep", "waking up at night", "daytime fatigue", "irritability", "difficulty concentrating"],
        "medicines": ["Melatonin", "Chamomile tea", "Sleep hygiene routine", "Avoid screens before bed"],
        "specialist": None,
    },
    {
        "name": "Heat Rash",
        "description": "A skin irritation caused by blocked sweat ducts during hot, humid weather.",
        "urgency": "low",
        "symptoms": ["small red bumps on skin", "itching in skin folds", "prickling sensation", "mild swelling", "rash in sweaty areas"],
        "medicines": ["Calamine lotion", "Cool compress", "Loose cotton clothing", "Antihistamine"],
        "specialist": None,
    },
    {
        "name": "Flatulence",
        "description": "Excessive gas in the digestive tract causing bloating and discomfort, usually diet-related.",
        "urgency": "low",
        "symptoms": ["excessive gas", "bloating", "abdominal discomfort", "rumbling stomach", "belching"],
        "medicines": ["Simethicone", "Activated charcoal", "Fennel tea", "Avoid gas-producing foods"],
        "specialist": None,
    },
    {
        "name": "Minor Cuts and Wounds",
        "description": "Small superficial skin injuries that can be cleaned and dressed at home.",
        "urgency": "low",
        "symptoms": ["bleeding from skin", "pain at wound site", "redness around cut", "mild swelling"],
        "medicines": ["Antiseptic solution", "Bandage", "Antibiotic ointment", "Paracetamol"],
        "specialist": None,
    },
]

# ── Medium-urgency conditions (Oxford Handbook) ───────────────────────────────
# New fields vs. CONDITIONS:
#   condition        → used as node name
#   otc              → (Condition)-[:TREATED_BY]->(OTCMedicine)      supportive only
#   standard_medicines → (Condition)-[:PRESCRIBED_WITH]->(Medicine)  prescription drugs
#   refer_to         → (Condition)-[:REFERS_TO]->(Specialist)
#   book_source      → Condition.book_source + (Condition)-[:SOURCED_FROM]->(BookReference)
#   warning          → Condition.warning     + (Condition)-[:HAS_WARNING]->(Warning)
MEDIUM_CONDITIONS = [
    {
        "condition": "Moderate Asthma",
        "urgency": "medium",
        "symptoms": ["recurrent wheeze", "breathlessness", "chest tightness",
                     "nocturnal cough", "reduced peak flow", "exercise intolerance"],
        "otc": ["Salbutamol inhaler (reliever)", "Steam inhalation"],
        "standard_medicines": ["Salbutamol inhaler", "Beclomethasone inhaler (preventer)",
                               "Prednisolone (acute exacerbation)"],
        "refer_to": "Pulmonologist",
        "book_source": "Oxford Handbook Ch.4 p160",
        "warning": "Avoid NSAIDs and aspirin — can trigger fatal asthma attacks",
    },
    {
        "condition": "Moderate COPD",
        "urgency": "medium",
        "symptoms": ["chronic productive cough", "progressive breathlessness",
                     "wheeze", "frequent chest infections",
                     "barrel chest", "reduced exercise tolerance"],
        "otc": [],
        "standard_medicines": ["Salbutamol inhaler", "Tiotropium (LAMA)",
                               "Ipratropium bromide", "Prednisolone (exacerbations)"],
        "refer_to": "Pulmonologist",
        "book_source": "Oxford Handbook Ch.4 p166",
        "warning": "Never give high-flow oxygen without monitoring — risk of CO2 retention",
    },
    {
        "condition": "Community-Acquired Pneumonia (Mild)",
        "urgency": "medium",
        "symptoms": ["fever", "productive cough", "pleuritic chest pain",
                     "breathlessness", "malaise", "crackles on auscultation"],
        "otc": ["Paracetamol for fever", "Plenty of fluids"],
        "standard_medicines": ["Amoxicillin", "Doxycycline",
                               "Clarithromycin (if penicillin allergic)"],
        "refer_to": "General Physician",
        "book_source": "Oxford Handbook Ch.4 p168",
        "warning": "CURB-65 score ≥2 requires hospital admission immediately",
    },
    {
        "condition": "Hypertension (Stage 1-2)",
        "urgency": "medium",
        "symptoms": ["often asymptomatic", "headache", "dizziness",
                     "blurred vision", "palpitations", "nosebleed"],
        "otc": ["Reduce salt intake", "Regular exercise", "Avoid alcohol"],
        "standard_medicines": ["Amlodipine (calcium channel blocker)",
                               "Ramipril (ACE inhibitor)",
                               "Losartan (ARB)", "Bendroflumethiazide (diuretic)"],
        "refer_to": "Cardiologist",
        "book_source": "Oxford Handbook Ch.3 p108",
        "warning": "Assess for end-organ damage in eyes, kidneys, and heart",
    },
    {
        "condition": "Stable Angina Pectoris",
        "urgency": "medium",
        "symptoms": ["central chest tightness on exertion",
                     "pain radiates to left arm or jaw",
                     "relieved by rest", "breathlessness on exertion", "sweating"],
        "otc": ["GTN spray sublingual for acute attack", "Rest immediately"],
        "standard_medicines": ["GTN spray", "Aspirin 75mg daily",
                               "Atenolol (beta-blocker)", "Amlodipine",
                               "Atorvastatin (statin)"],
        "refer_to": "Cardiologist",
        "book_source": "Oxford Handbook Ch.3 p112",
        "warning": "Chest pain at rest or worsening pattern = emergency — call 108 immediately",
    },
    {
        "condition": "Type 2 Diabetes Mellitus",
        "urgency": "medium",
        "symptoms": ["polyuria", "polydipsia", "unexplained weight loss",
                     "fatigue", "blurred vision", "recurrent infections",
                     "slow wound healing", "numbness in feet"],
        "otc": ["Blood glucose monitoring", "Dietary modification", "Regular exercise"],
        "standard_medicines": ["Metformin (first-line)", "Gliclazide (sulfonylurea)",
                               "Empagliflozin (SGLT2 inhibitor)",
                               "Sitagliptin (DPP-4 inhibitor)"],
        "refer_to": "Endocrinologist",
        "book_source": "Oxford Handbook Ch.5 p200",
        "warning": "Monitor for complications: nephropathy, retinopathy, neuropathy, diabetic foot",
    },
    {
        "condition": "Hypothyroidism",
        "urgency": "medium",
        "symptoms": ["fatigue", "weight gain", "cold intolerance",
                     "constipation", "dry skin", "hair loss",
                     "bradycardia", "depression", "puffy face"],
        "otc": [],
        "standard_medicines": ["Levothyroxine (thyroxine) — titrated by TFTs"],
        "refer_to": "Endocrinologist",
        "book_source": "Oxford Handbook Ch.5 p214",
        "warning": "Do not start levothyroxine without confirming diagnosis with thyroid function tests",
    },
    {
        "condition": "Hyperthyroidism",
        "urgency": "medium",
        "symptoms": ["weight loss despite good appetite", "heat intolerance",
                     "tremor", "palpitations", "diarrhoea", "anxiety",
                     "excessive sweating", "exophthalmos", "goitre"],
        "otc": [],
        "standard_medicines": ["Carbimazole (antithyroid)",
                               "Propylthiouracil (alternative)",
                               "Propranolol (for symptom control)"],
        "refer_to": "Endocrinologist",
        "book_source": "Oxford Handbook Ch.5 p212",
        "warning": "Thyroid storm is a life-threatening emergency requiring immediate hospital care",
    },
    {
        "condition": "Hypoglycaemia",
        "urgency": "medium",
        "symptoms": ["sweating", "trembling", "palpitations",
                     "confusion", "blurred vision", "hunger",
                     "dizziness", "pale skin", "weakness"],
        "otc": ["Glucose tablets", "Sugary drinks", "Glucagon kit for severe"],
        "standard_medicines": ["Glucose 20g oral (if conscious)",
                               "Glucagon 1mg IM injection (if unconscious)",
                               "IV Dextrose 20% (hospital setting)"],
        "refer_to": "Endocrinologist",
        "book_source": "Oxford Handbook Ch.5 p208",
        "warning": "Recurrent hypoglycaemia indicates poor diabetes control — urgent GP review required",
    },
    {
        "condition": "Peptic Ulcer Disease",
        "urgency": "medium",
        "symptoms": ["epigastric pain", "nausea", "vomiting",
                     "heartburn", "belching", "loss of appetite",
                     "pain worse or better after food"],
        "otc": ["Antacid", "Omeprazole (OTC dose)", "Avoid NSAIDs and alcohol"],
        "standard_medicines": ["Omeprazole 20-40mg (PPI)",
                               "H. pylori eradication: Amoxicillin + Clarithromycin + Omeprazole",
                               "Ranitidine (H2 blocker)"],
        "refer_to": "Gastroenterologist",
        "book_source": "Oxford Handbook Ch.6 p248",
        "warning": "Vomiting blood or black tarry stools = emergency — go to hospital immediately",
    },
    {
        "condition": "Gastro-Oesophageal Reflux Disease (GERD)",
        "urgency": "medium",
        "symptoms": ["heartburn worse when lying down", "acid regurgitation",
                     "difficulty swallowing", "chronic cough",
                     "hoarse voice", "sour taste in mouth"],
        "otc": ["Antacid", "Omeprazole (OTC)", "Elevate head of bed",
                "Avoid spicy food and alcohol"],
        "standard_medicines": ["Omeprazole 20mg daily (PPI)",
                               "Lansoprazole", "Ranitidine 150mg twice daily"],
        "refer_to": "Gastroenterologist",
        "book_source": "Oxford Handbook Ch.6 p248",
        "warning": "Persistent symptoms despite PPI — endoscopy needed to exclude Barrett's oesophagus",
    },
    {
        "condition": "Pyelonephritis (Complicated UTI)",
        "urgency": "medium",
        "symptoms": ["fever and rigors", "loin pain", "vomiting",
                     "dysuria", "frequency", "cloudy urine",
                     "flank tenderness", "malaise"],
        "otc": ["Plenty of water", "Paracetamol for fever"],
        "standard_medicines": ["Nitrofurantoin MR 100mg twice daily",
                               "Trimethoprim 200mg twice daily",
                               "Ciprofloxacin (complicated/resistant cases)"],
        "refer_to": "Nephrologist",
        "book_source": "Oxford Handbook Ch.7 p292",
        "warning": "Recurrent pyelonephritis needs renal imaging to exclude structural abnormality",
    },
    {
        "condition": "Irritable Bowel Syndrome (IBS)",
        "urgency": "medium",
        "symptoms": ["recurrent abdominal pain", "bloating",
                     "alternating constipation and diarrhoea",
                     "mucus in stool", "relief on defecation", "worse with stress"],
        "otc": ["Peppermint oil capsules", "Psyllium husk", "Low FODMAP diet"],
        "standard_medicines": ["Mebeverine 135mg (antispasmodic)",
                               "Loperamide (for diarrhoea-predominant)",
                               "Low-dose Amitriptyline (for pain-predominant)"],
        "refer_to": "Gastroenterologist",
        "book_source": "Oxford Handbook Ch.6 p264",
        "warning": "Blood in stool or weight loss needs urgent colonoscopy to exclude colorectal cancer",
    },
    {
        "condition": "Mild Ulcerative Colitis",
        "urgency": "medium",
        "symptoms": ["bloody diarrhoea", "mucus in stool",
                     "abdominal cramps", "urgency to defecate",
                     "tenesmus", "fatigue", "mild fever"],
        "otc": [],
        "standard_medicines": ["Mesalazine (aminosalicylate — first-line)",
                               "Prednisolone (flare-ups)",
                               "Azathioprine (maintenance)"],
        "refer_to": "Gastroenterologist",
        "book_source": "Oxford Handbook Ch.6 p258",
        "warning": "Toxic megacolon is a life-threatening complication requiring emergency surgery",
    },
    {
        "condition": "Mild Crohn's Disease",
        "urgency": "medium",
        "symptoms": ["abdominal pain right lower area", "chronic diarrhoea",
                     "weight loss", "malaise", "fever",
                     "mouth ulcers", "perianal disease"],
        "otc": [],
        "standard_medicines": ["Prednisolone (flare-ups)",
                               "Azathioprine (maintenance)",
                               "Infliximab (biologic — severe)"],
        "refer_to": "Gastroenterologist",
        "book_source": "Oxford Handbook Ch.6 p260",
        "warning": "Strictures and fistulae may require surgical intervention",
    },
    {
        "condition": "Chronic Kidney Disease (Stage 1-3)",
        "urgency": "medium",
        "symptoms": ["often asymptomatic early", "fatigue",
                     "ankle swelling", "nocturia",
                     "hypertension", "anaemia", "skin itching"],
        "otc": ["Low salt diet", "Adequate hydration"],
        "standard_medicines": ["Ramipril (ACE inhibitor — slows progression)",
                               "Losartan (ARB alternative)",
                               "Furosemide (for fluid overload)",
                               "Erythropoietin (for anaemia)"],
        "refer_to": "Nephrologist",
        "book_source": "Oxford Handbook Ch.7 p298",
        "warning": "NSAIDs are nephrotoxic — strictly avoid in CKD at any stage",
    },
    {
        "condition": "Rheumatic Fever",
        "urgency": "medium",
        "symptoms": ["migratory joint pain", "high fever",
                     "carditis", "skin nodules",
                     "erythema marginatum rash", "Sydenham's chorea"],
        "otc": ["Paracetamol for fever", "Rest"],
        "standard_medicines": ["Penicillin V (treatment and prophylaxis)",
                               "Benzathine penicillin IM (long-term prophylaxis)",
                               "Aspirin (for arthritis)",
                               "Prednisolone (for carditis)"],
        "refer_to": "Cardiologist",
        "book_source": "Oxford Handbook Ch.3 p146",
        "warning": "Must be treated with penicillin to prevent permanent cardiac valve damage",
    },
    {
        "condition": "Viral Hepatitis (Hepatitis A or B)",
        "urgency": "medium",
        "symptoms": ["jaundice", "dark urine", "pale stools",
                     "fatigue", "loss of appetite", "nausea",
                     "right upper quadrant pain", "fever"],
        "otc": ["Rest", "Adequate hydration", "Avoid alcohol"],
        "standard_medicines": ["Hepatitis A: Supportive only (self-limiting)",
                               "Hepatitis B: Tenofovir or Entecavir (antiviral)",
                               "Peginterferon alpha (Hepatitis B)"],
        "refer_to": "Hepatologist",
        "book_source": "Oxford Handbook Ch.6 p274",
        "warning": "Hepatitis B can progress to cirrhosis and hepatocellular carcinoma if untreated",
    },
    {
        "condition": "Obstructive Sleep Apnoea (Moderate)",
        "urgency": "medium",
        "symptoms": ["loud snoring", "choking during sleep",
                     "excessive daytime sleepiness", "morning headache",
                     "poor concentration", "witnessed breathing pauses"],
        "otc": ["Weight loss", "Avoid alcohol and sedatives", "Sleep on side"],
        "standard_medicines": ["CPAP machine (Continuous Positive Airway Pressure)",
                               "Mandibular advancement device"],
        "refer_to": "Pulmonologist",
        "book_source": "Oxford Handbook Ch.4 p188",
        "warning": "Complications include hypertension, type II respiratory failure, stroke, arrhythmias",
    },
    {
        "condition": "Acute Gout",
        "urgency": "medium",
        "symptoms": ["sudden severe joint pain", "joint swelling and redness",
                     "warmth over joint", "tenderness on touch",
                     "inability to bear weight", "usually big toe or ankle"],
        "otc": ["Ibuprofen", "Ice pack on joint", "Rest", "Elevate limb"],
        "standard_medicines": ["Colchicine 500mcg (first-line acute)",
                               "Indomethacin (NSAID)",
                               "Prednisolone (if NSAIDs contraindicated)",
                               "Allopurinol (prophylaxis after acute phase)"],
        "refer_to": "Rheumatologist",
        "book_source": "Oxford Handbook Ch.12 p540",
        "warning": "Do not start allopurinol during an acute attack — worsens the flare",
    },
    {
        "condition": "Migraine",
        "urgency": "medium",
        "symptoms": ["severe unilateral throbbing headache",
                     "nausea", "vomiting", "photophobia",
                     "phonophobia", "visual aura", "lasts 4 to 72 hours"],
        "otc": ["Paracetamol", "Ibuprofen", "Rest in dark quiet room"],
        "standard_medicines": ["Sumatriptan 50mg (triptan — first-line)",
                               "Metoclopramide (antiemetic)",
                               "Propranolol (prophylaxis)",
                               "Amitriptyline (prophylaxis)"],
        "refer_to": "Neurologist",
        "book_source": "Oxford Handbook Ch.10 p458",
        "warning": "Sudden worst headache of life = subarachnoid haemorrhage — emergency",
    },
    {
        "condition": "Iron Deficiency Anaemia",
        "urgency": "medium",
        "symptoms": ["fatigue", "pallor", "breathlessness on exertion",
                     "palpitations", "dizziness", "brittle nails",
                     "koilonychia", "angular stomatitis"],
        "otc": ["Ferrous sulphate tablets", "Vitamin C with iron", "Iron-rich diet"],
        "standard_medicines": ["Ferrous sulphate 200mg three times daily",
                               "Ferrous fumarate (alternative)",
                               "IV iron infusion (if oral not tolerated)"],
        "refer_to": "Haematologist",
        "book_source": "Oxford Handbook Ch.8 p326",
        "warning": "Always investigate underlying cause — GI blood loss is most common in adult males",
    },
    {
        "condition": "Pelvic Inflammatory Disease (PID)",
        "urgency": "medium",
        "symptoms": ["lower abdominal pain", "abnormal vaginal discharge",
                     "fever", "pain during intercourse",
                     "irregular menstrual bleeding", "adnexal tenderness"],
        "otc": ["Paracetamol for pain", "Ibuprofen for pain"],
        "standard_medicines": ["Ceftriaxone 500mg IM (single dose)",
                               "Doxycycline 100mg twice daily 14 days",
                               "Metronidazole 400mg twice daily 14 days"],
        "refer_to": "Gynaecologist",
        "book_source": "Oxford Handbook Ch.13 p412",
        "warning": "Untreated PID causes infertility and ectopic pregnancy risk",
    },
    {
        "condition": "Acute Bacterial Sinusitis",
        "urgency": "medium",
        "symptoms": ["facial pain and pressure", "nasal congestion",
                     "purulent nasal discharge", "fever",
                     "reduced sense of smell", "headache worse on bending"],
        "otc": ["Saline nasal rinse", "Decongestant spray short-term",
                "Paracetamol", "Steam inhalation"],
        "standard_medicines": ["Amoxicillin 500mg three times daily 5 days",
                               "Co-amoxiclav (if no improvement in 48h)",
                               "Doxycycline (if penicillin allergic)"],
        "refer_to": "ENT Specialist",
        "book_source": "Oxford Handbook Ch.16 p568",
        "warning": "Symptoms beyond 10 days or worsening after 5 days suggest bacterial sinusitis",
    },
    {
        "condition": "Acute Otitis Media",
        "urgency": "medium",
        "symptoms": ["ear pain", "fever", "hearing loss",
                     "ear fullness", "ear discharge if perforated",
                     "irritability in children"],
        "otc": ["Paracetamol", "Ibuprofen", "Warm compress"],
        "standard_medicines": ["Amoxicillin 500mg three times daily 5 days",
                               "Co-amoxiclav (if no improvement in 48-72h)",
                               "Erythromycin (if penicillin allergic)"],
        "refer_to": "ENT Specialist",
        "book_source": "Oxford Handbook Ch.16 p562",
        "warning": "Persistent discharge or recurrent episodes need audiometry and ENT assessment",
    },
    {
        "condition": "Cellulitis",
        "urgency": "medium",
        "symptoms": ["red warm swollen painful skin", "fever",
                     "malaise", "red streaks from site",
                     "tender lymph nodes", "skin tight and shiny"],
        "otc": ["Elevate affected limb", "Cool compress"],
        "standard_medicines": ["Flucloxacillin 500mg four times daily",
                               "Co-amoxiclav (if penicillin allergic or mixed infection)",
                               "Cefalexin (alternative)"],
        "refer_to": "General Physician",
        "book_source": "Oxford Handbook Ch.9 p392",
        "warning": "Rapidly spreading redness or red streaks (lymphangitis) = emergency admission",
    },
    {
        "condition": "Moderate Anxiety Disorder (GAD)",
        "urgency": "medium",
        "symptoms": ["persistent worry", "muscle tension",
                     "restlessness", "fatigue", "poor concentration",
                     "irritability", "sleep disturbance", "palpitations"],
        "otc": ["Deep breathing exercises", "Mindfulness", "Reduce caffeine"],
        "standard_medicines": ["Sertraline 50mg (SSRI — first-line)",
                               "Escitalopram 10mg (SSRI)",
                               "Buspirone (non-benzodiazepine)",
                               "CBT (Cognitive Behavioural Therapy)"],
        "refer_to": "Psychiatrist",
        "book_source": "Oxford Handbook Ch.15 p344",
        "warning": "Benzodiazepines should not be used long-term — risk of dependency",
    },
    {
        "condition": "Mild to Moderate Depression",
        "urgency": "medium",
        "symptoms": ["persistent low mood", "loss of interest",
                     "fatigue", "sleep disturbance", "appetite change",
                     "poor concentration", "low self-worth",
                     "feelings of hopelessness"],
        "otc": ["Regular exercise", "Sleep hygiene", "Social support"],
        "standard_medicines": ["Sertraline 50mg (SSRI — first-line)",
                               "Fluoxetine 20mg (SSRI)",
                               "Amitriptyline (TCA — if SSRIs not tolerated)",
                               "CBT (Cognitive Behavioural Therapy)"],
        "refer_to": "Psychiatrist",
        "book_source": "Oxford Handbook Ch.15 p338",
        "warning": "Always assess suicide risk in every patient presenting with depression",
    },
    {
        "condition": "Osteoarthritis",
        "urgency": "medium",
        "symptoms": ["joint pain worse with use", "morning stiffness less than 30 min",
                     "crepitus on movement", "reduced range of motion",
                     "bony joint enlargement", "affects knees hips and hands"],
        "otc": ["Paracetamol", "Ibuprofen gel topical", "Heat or cold pack"],
        "standard_medicines": ["Diclofenac (oral NSAID)",
                               "Naproxen", "Tramadol (moderate-severe pain)",
                               "Intra-articular steroid injection"],
        "refer_to": "Rheumatologist",
        "book_source": "Oxford Handbook Ch.12 p536",
        "warning": "NSAIDs should be used with caution in elderly and those with renal or GI problems",
    },
    {
        "condition": "Renal Calculi (Kidney Stones)",
        "urgency": "medium",
        "symptoms": ["severe colicky loin-to-groin pain",
                     "haematuria", "nausea", "vomiting",
                     "sweating", "urinary frequency", "pain in waves"],
        "otc": ["Plenty of water", "Paracetamol", "Ibuprofen"],
        "standard_medicines": ["Diclofenac (pain — first-line)",
                               "Tamsulosin (alpha-blocker — aids stone passage)",
                               "Morphine IV (severe pain in hospital)"],
        "refer_to": "Urologist",
        "book_source": "Oxford Handbook Ch.7 p306",
        "warning": "Stones greater than 5mm unlikely to pass and need urological intervention",
    },
    {
        "condition": "Non-Alcoholic Fatty Liver Disease (NAFLD)",
        "urgency": "medium",
        "symptoms": ["often asymptomatic", "right upper quadrant discomfort",
                     "fatigue", "hepatomegaly on examination",
                     "elevated liver enzymes"],
        "otc": ["Weight loss", "Avoid alcohol", "Low-fat diet", "Regular exercise"],
        "standard_medicines": ["Pioglitazone (if concurrent diabetes)",
                               "Vitamin E (antioxidant)",
                               "Atorvastatin (if dyslipidaemia present)"],
        "refer_to": "Hepatologist",
        "book_source": "Oxford Handbook Ch.6 p281",
        "warning": "Can progress to NASH, cirrhosis and liver failure — avoid all hepatotoxic drugs",
    },
    {
        "condition": "Hyperprolactinaemia",
        "urgency": "medium",
        "symptoms": ["menstrual irregularity in women", "galactorrhoea",
                     "infertility", "erectile dysfunction in men",
                     "decreased libido", "headache", "visual disturbance"],
        "otc": [],
        "standard_medicines": ["Cabergoline (dopamine agonist — first-line)",
                               "Bromocriptine (alternative)"],
        "refer_to": "Endocrinologist",
        "book_source": "Oxford Handbook Ch.5 p230",
        "warning": "MRI pituitary mandatory to exclude macroadenoma compressing optic chiasm",
    },
    {
        "condition": "Chronic Diarrhoea",
        "urgency": "medium",
        "symptoms": ["loose stools more than 3 weeks", "urgency",
                     "abdominal cramps", "weight loss",
                     "nocturnal diarrhoea", "mucus or blood in stool"],
        "otc": ["ORS for hydration", "Loperamide short-term", "Probiotics"],
        "standard_medicines": ["Loperamide 2mg (symptomatic)",
                               "Codeine phosphate (refractory cases)",
                               "Cause-specific treatment after investigation"],
        "refer_to": "Gastroenterologist",
        "book_source": "Oxford Handbook Ch.6 p254",
        "warning": "Blood in stool or weight loss requires urgent colonoscopy to exclude cancer",
    },
    {
        "condition": "Sarcoidosis",
        "urgency": "medium",
        "symptoms": ["dry cough", "progressive dyspnoea", "fatigue",
                     "bilateral hilar lymphadenopathy", "erythema nodosum",
                     "uveitis", "joint pain", "skin lesions"],
        "otc": [],
        "standard_medicines": ["Prednisolone 40mg daily (first-line if symptomatic)",
                               "Methotrexate (steroid-sparing)",
                               "Hydroxychloroquine (skin or mild disease)"],
        "refer_to": "Pulmonologist",
        "book_source": "Oxford Handbook Ch.4 p190",
        "warning": "Cardiac and CNS involvement can be life-threatening — urgent specialist assessment",
    },
    {
        "condition": "Autoimmune Hepatitis",
        "urgency": "medium",
        "symptoms": ["fatigue", "jaundice", "arthralgia",
                     "abdominal discomfort", "amenorrhoea",
                     "fever", "elevated liver enzymes"],
        "otc": ["Avoid alcohol", "Avoid hepatotoxic drugs"],
        "standard_medicines": ["Prednisolone 30mg daily (induction)",
                               "Azathioprine 50-100mg (maintenance)",
                               "Mycophenolate mofetil (if azathioprine intolerant)"],
        "refer_to": "Hepatologist",
        "book_source": "Oxford Handbook Ch.6 p280",
        "warning": "Progresses to cirrhosis if untreated — immunosuppression must not be stopped abruptly",
    },
]

# ── High-urgency conditions (Oxford Handbook) ─────────────────────────────────
# Same schema as MEDIUM_CONDITIONS plus action field for emergency calls.
# New field vs. MEDIUM_CONDITIONS:
#   action           → "call_108" triggers Google Maps + emergency call in frontend
HIGH_CONDITIONS = [
    {
        "condition": "Tuberculosis (TB)",
        "urgency": "high",
        "symptoms": ["low-grade fever", "night sweats", "unexplained weight loss",
                     "chronic cough more than 3 weeks", "haemoptysis",
                     "malaise", "clubbing", "erythema nodosum"],
        "otc": [],
        "standard_medicines": ["Rifampicin (2 months intensive + 4 months continuation)",
                               "Isoniazid (2 months intensive + 4 months continuation)",
                               "Pyrazinamide (2 months intensive phase)",
                               "Ethambutol (2 months intensive phase)"],
        "refer_to": "Infectious Disease Specialist",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.9 p388-391",
        "warning": "Notifiable disease — Directly Observed Therapy (DOT) mandatory; drug-resistant TB needs specialist management",
    },
    {
        "condition": "Bacterial Meningitis",
        "urgency": "high",
        "symptoms": ["severe headache", "high fever", "neck stiffness",
                     "photophobia", "non-blanching purpuric rash",
                     "altered consciousness", "vomiting", "seizures"],
        "otc": [],
        "standard_medicines": ["Benzylpenicillin IM immediately (pre-hospital)",
                               "Ceftriaxone IV (first-line hospital)",
                               "Dexamethasone IV (reduce inflammation)",
                               "Cefotaxime IV (alternative)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.9 p386",
        "warning": "Do NOT wait for confirmation — start treatment immediately; non-blanching rash is a medical emergency",
    },
    {
        "condition": "HIV/AIDS",
        "urgency": "high",
        "symptoms": ["seroconversion illness", "persistent flu-like symptoms",
                     "unexplained weight loss", "recurrent infections",
                     "generalised lymphadenopathy", "oral candidiasis",
                     "night sweats", "chronic diarrhoea"],
        "otc": [],
        "standard_medicines": ["Tenofovir + Emtricitabine (Truvada — backbone)",
                               "Dolutegravir (integrase inhibitor)",
                               "Efavirenz (NNRTI)",
                               "Co-trimoxazole prophylaxis (if CD4 <200)"],
        "refer_to": "Infectious Disease Specialist",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.9 p394-397",
        "warning": "CD4 <200 cells/microlitre = AIDS; Pneumocystis jirovecii pneumonia prophylaxis essential",
    },
    {
        "condition": "Dengue Fever",
        "urgency": "high",
        "symptoms": ["sudden high fever", "severe headache",
                     "retro-orbital eye pain", "severe muscle and joint pain",
                     "skin rash", "bleeding from gums or nose",
                     "thrombocytopenia", "fatigue"],
        "otc": [],
        "standard_medicines": ["IV fluids (aggressive rehydration)",
                               "Paracetamol only (for fever)",
                               "Platelet transfusion (if severe bleeding)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.9 p416",
        "warning": "STRICTLY NO ibuprofen or aspirin — worsens platelet dysfunction and causes fatal haemorrhage; monitor platelets daily",
    },
    {
        "condition": "Malaria",
        "urgency": "high",
        "symptoms": ["cyclic fever and rigors", "severe headache",
                     "myalgia", "nausea", "vomiting",
                     "jaundice", "splenomegaly",
                     "confusion or seizures (cerebral malaria)"],
        "otc": [],
        "standard_medicines": ["Artemether-lumefantrine (Coartem — first-line)",
                               "IV Artesunate (severe/cerebral malaria)",
                               "Quinine + Doxycycline (alternative)",
                               "Chloroquine (if confirmed sensitive strain)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.9 p412-415",
        "warning": "Cerebral malaria has 20% mortality — blood film urgently; never delay treatment",
    },
    {
        "condition": "Sepsis",
        "urgency": "high",
        "symptoms": ["high fever or abnormally low temperature",
                     "rapid heart rate", "rapid breathing",
                     "confusion", "hypotension",
                     "reduced urine output", "mottled cold skin",
                     "signs of organ dysfunction"],
        "otc": [],
        "standard_medicines": ["IV Piperacillin-tazobactam (broad-spectrum)",
                               "IV Meropenem (carbapenem — severe)",
                               "IV Normal saline (fluid resuscitation)",
                               "Noradrenaline (vasopressor)",
                               "Oxygen therapy"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.9 p377",
        "warning": "Give antibiotics immediately — every hour of delay increases mortality by 7%",
    },
    {
        "condition": "Acute Myocardial Infarction (Heart Attack)",
        "urgency": "high",
        "symptoms": ["crushing central chest pain",
                     "pain radiates to left arm or jaw",
                     "profuse sweating", "breathlessness",
                     "nausea and vomiting", "pale and clammy skin",
                     "sense of impending doom"],
        "otc": [],
        "standard_medicines": ["Aspirin 300mg stat (chew immediately)",
                               "Ticagrelor 180mg or Clopidogrel 300mg",
                               "GTN spray sublingual",
                               "Morphine IV (pain)",
                               "Primary PCI (angioplasty within 90 min)",
                               "Heparin IV"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.3 p114",
        "warning": "Time is muscle — every minute of delay destroys heart muscle; do NOT eat or drink",
    },
    {
        "condition": "Acute Stroke",
        "urgency": "high",
        "symptoms": ["sudden facial drooping", "arm weakness",
                     "speech difficulty", "sudden severe headache",
                     "sudden vision loss", "loss of balance",
                     "confusion", "dizziness"],
        "otc": [],
        "standard_medicines": ["Alteplase (thrombolysis — within 4.5 hours of ischaemic stroke)",
                               "Aspirin 300mg (after haemorrhage excluded by CT)",
                               "Anticoagulation (for cardioembolic stroke)",
                               "Mechanical thrombectomy (large vessel occlusion)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.10 p470",
        "warning": "Use FAST test — do NOT give aspirin before CT scan; haemorrhagic stroke needs different treatment",
    },
    {
        "condition": "Pulmonary Embolism",
        "urgency": "high",
        "symptoms": ["sudden breathlessness", "pleuritic chest pain",
                     "haemoptysis", "tachycardia",
                     "hypotension (massive PE)", "syncope",
                     "unilateral leg swelling from DVT"],
        "otc": [],
        "standard_medicines": ["LMWH (Low molecular weight heparin — immediate)",
                               "Rivaroxaban or Apixaban (DOAC — oral)",
                               "Warfarin (long-term)",
                               "Alteplase (thrombolysis — massive PE only)",
                               "Oxygen high flow"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.4 p186",
        "warning": "Massive PE = immediate resuscitation and thrombolysis; Wells score to assess clinical probability",
    },
    {
        "condition": "Anaphylaxis",
        "urgency": "high",
        "symptoms": ["sudden urticaria or hives", "facial or throat swelling",
                     "bronchospasm and wheeze", "hypotension",
                     "tachycardia", "stridor",
                     "loss of consciousness after allergen exposure"],
        "otc": [],
        "standard_medicines": ["Adrenaline (Epinephrine) 0.5mg IM — immediately",
                               "Chlorphenamine 10mg IV (antihistamine)",
                               "Hydrocortisone 200mg IV",
                               "IV Normal saline (fluid)",
                               "Oxygen high flow",
                               "Salbutamol nebuliser (for wheeze)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.4 p162",
        "warning": "Adrenaline is the ONLY life-saving treatment — administer immediately; carry EpiPen for future",
    },
    {
        "condition": "Diabetic Ketoacidosis (DKA)",
        "urgency": "high",
        "symptoms": ["polyuria", "polydipsia", "vomiting",
                     "severe abdominal pain", "Kussmaul breathing (deep and rapid)",
                     "fruity breath odour", "severe dehydration",
                     "confusion or coma"],
        "otc": [],
        "standard_medicines": ["IV Normal saline (aggressive fluid replacement)",
                               "IV Insulin infusion (fixed rate)",
                               "IV Potassium replacement",
                               "IV Glucose (when blood sugar <15 mmol/L)",
                               "LMWH (thromboprophylaxis)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.5 p206",
        "warning": "DKA is a medical emergency — high mortality if untreated; monitor potassium every hour",
    },
    {
        "condition": "Acute Kidney Injury (AKI)",
        "urgency": "high",
        "symptoms": ["reduced or absent urine output", "fluid overload",
                     "ankle and leg swelling", "confusion",
                     "nausea", "raised creatinine on blood test",
                     "hyperkalaemia", "breathlessness from fluid overload"],
        "otc": [],
        "standard_medicines": ["IV fluids (if pre-renal cause)",
                               "Calcium gluconate IV (for hyperkalaemia)",
                               "IV Insulin + Dextrose (for hyperkalaemia)",
                               "Salbutamol nebuliser (K+ shifting)",
                               "Haemodialysis (severe)"],
        "refer_to": "Nephrologist",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.7 p294",
        "warning": "Stop all NSAIDs immediately — nephrotoxic; hyperkalaemia K+ >6.5 can cause fatal cardiac arrest",
    },
    {
        "condition": "Acute Heart Failure / Pulmonary Oedema",
        "urgency": "high",
        "symptoms": ["sudden severe breathlessness worse lying flat",
                     "pink frothy sputum", "bilateral basal crackles",
                     "tachycardia", "cool peripheries",
                     "cyanosis", "sweating"],
        "otc": [],
        "standard_medicines": ["Furosemide 40-80mg IV (diuretic)",
                               "GTN infusion IV (vasodilator)",
                               "Oxygen high flow",
                               "Morphine IV (reduces preload and anxiety)",
                               "Dobutamine (cardiogenic shock)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.3 p134",
        "warning": "Sit patient upright — never lay flat; high-flow oxygen essential; continuous cardiac monitoring",
    },
    {
        "condition": "Acute Appendicitis",
        "urgency": "high",
        "symptoms": ["periumbilical pain migrating to right lower abdomen",
                     "nausea and vomiting", "fever",
                     "rebound tenderness", "guarding on palpation",
                     "anorexia", "Rovsing's sign positive"],
        "otc": [],
        "standard_medicines": ["IV Cefuroxime + Metronidazole (pre-operative)",
                               "IV Morphine (analgesia)",
                               "Emergency appendicectomy (laparoscopic or open)",
                               "IV fluids"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.6 p606",
        "warning": "Perforation risk increases every hour — do NOT give laxatives or enemas; emergency surgical referral",
    },
    {
        "condition": "Acute Pancreatitis",
        "urgency": "high",
        "symptoms": ["severe upper abdominal pain radiating to back",
                     "nausea", "vomiting",
                     "abdominal tenderness", "fever",
                     "raised serum amylase", "jaundice if biliary cause"],
        "otc": [],
        "standard_medicines": ["IV fluids (aggressive — 3-4 litres/day)",
                               "IV Morphine (analgesia)",
                               "Nil by mouth (bowel rest)",
                               "IV antibiotics (if infected necrosis)",
                               "ERCP (if gallstone cause)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.6 p638",
        "warning": "Modified Glasgow score ≥3 = severe pancreatitis requiring ICU; mortality up to 30% in severe cases",
    },
    {
        "condition": "Hypertensive Emergency",
        "urgency": "high",
        "symptoms": ["severe headache", "blurred vision",
                     "confusion", "chest pain",
                     "BP above 180/120 mmHg",
                     "papilloedema", "nausea", "nosebleed"],
        "otc": [],
        "standard_medicines": ["IV Labetalol (first-line)",
                               "IV Sodium nitroprusside",
                               "Oral Amlodipine (less severe)",
                               "IV Hydralazine (pregnancy)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.3 p110",
        "warning": "Do NOT lower BP too rapidly — risk of watershed ischaemia; reduce by max 25% in first hour",
    },
    {
        "condition": "Status Epilepticus",
        "urgency": "high",
        "symptoms": ["continuous seizure lasting more than 5 minutes",
                     "multiple seizures without regaining consciousness",
                     "muscle rigidity", "loss of consciousness",
                     "tongue biting", "urinary incontinence",
                     "post-ictal confusion"],
        "otc": [],
        "standard_medicines": ["IV Lorazepam 4mg (first-line — immediate)",
                               "IV Phenytoin or Fosphenytoin",
                               "IV Levetiracetam",
                               "IV Phenobarbital",
                               "General anaesthesia (refractory)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.10 p496",
        "warning": "Airway management is primary — recovery position; hypoxic brain damage occurs within 5 minutes",
    },
    {
        "condition": "Subarachnoid Haemorrhage",
        "urgency": "high",
        "symptoms": ["sudden thunderclap headache (worst ever)",
                     "neck stiffness", "photophobia",
                     "vomiting", "loss of consciousness",
                     "focal neurological deficit"],
        "otc": [],
        "standard_medicines": ["Nimodipine (prevents cerebral vasospasm)",
                               "IV Morphine (analgesia)",
                               "Neurosurgical coiling or clipping of aneurysm",
                               "IV fluids (maintain euvolaemia)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.10 p478",
        "warning": "Worst headache of life = SAH until proven otherwise — urgent CT then LP if CT negative",
    },
    {
        "condition": "Ectopic Pregnancy (Ruptured)",
        "urgency": "high",
        "symptoms": ["unilateral lower abdominal pain",
                     "vaginal bleeding", "missed period",
                     "shoulder-tip pain (diaphragm irritation)",
                     "signs of shock — pale faint and dizzy",
                     "positive pregnancy test"],
        "otc": [],
        "standard_medicines": ["IV fluids (resuscitation)",
                               "IV Morphine (analgesia)",
                               "Emergency surgery (salpingectomy)",
                               "Blood transfusion (if ruptured)",
                               "Methotrexate (unruptured — medical management)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.13 p266",
        "warning": "Ruptured ectopic = haemorrhagic shock — life-threatening within minutes; emergency surgery only",
    },
    {
        "condition": "Acute Epiglottitis",
        "urgency": "high",
        "symptoms": ["severe sore throat", "high fever",
                     "drooling", "muffled or hot potato voice",
                     "stridor", "difficulty swallowing",
                     "tripod position (leaning forward to breathe)"],
        "otc": [],
        "standard_medicines": ["IV Ceftriaxone (antibiotic)",
                               "IV Dexamethasone (reduce swelling)",
                               "Emergency airway management (intubation or tracheostomy)",
                               "Oxygen therapy"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.9 p387",
        "warning": "Do NOT examine the throat — can precipitate complete airway obstruction and death",
    },
    {
        "condition": "Severe Pneumonia",
        "urgency": "high",
        "symptoms": ["high fever", "productive cough",
                     "severe breathlessness", "cyanosis",
                     "confusion", "hypotension",
                     "oxygen saturation below 92%",
                     "CURB-65 score 3 or above"],
        "otc": [],
        "standard_medicines": ["IV Co-amoxiclav + Clarithromycin",
                               "IV Piperacillin-tazobactam (severe)",
                               "Oxygen high flow",
                               "IV fluids",
                               "ICU ventilation (if respiratory failure)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.4 p168",
        "warning": "CURB-65 score ≥3 = ICU admission required; mortality 30% in severe community-acquired pneumonia",
    },
    {
        "condition": "Acute Liver Failure",
        "urgency": "high",
        "symptoms": ["jaundice", "confusion or encephalopathy",
                     "coagulopathy and bleeding",
                     "abdominal swelling", "right upper quadrant pain",
                     "rapid clinical deterioration",
                     "fetor hepaticus (sweet musty breath)"],
        "otc": [],
        "standard_medicines": ["N-acetylcysteine IV (paracetamol overdose)",
                               "Lactulose (hepatic encephalopathy)",
                               "Rifaximin (hepatic encephalopathy)",
                               "Vitamin K IV (coagulopathy)",
                               "Liver transplantation (severe)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.6 p270",
        "warning": "Most common cause = paracetamol overdose; contact liver transplant unit early; avoid all sedatives",
    },
    {
        "condition": "Eclampsia / Severe Pre-eclampsia",
        "urgency": "high",
        "symptoms": ["severe headache in pregnancy",
                     "visual disturbances in pregnancy",
                     "severe upper abdominal pain",
                     "facial and hand swelling",
                     "very high blood pressure in pregnancy",
                     "seizures (eclampsia)"],
        "otc": [],
        "standard_medicines": ["IV Magnesium sulphate (seizure prevention and treatment)",
                               "IV Labetalol (BP control)",
                               "IV Hydralazine (alternative BP control)",
                               "Emergency delivery of baby"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.13 p48",
        "warning": "Seizures in pregnancy = eclampsia until proven otherwise; emergency delivery may be only cure",
    },
    {
        "condition": "Spinal Cord Compression",
        "urgency": "high",
        "symptoms": ["severe back pain", "progressive bilateral leg weakness",
                     "sensory loss below level of lesion",
                     "urinary or faecal incontinence",
                     "saddle anaesthesia",
                     "unable to walk"],
        "otc": [],
        "standard_medicines": ["IV Dexamethasone high dose (immediate)",
                               "Emergency surgical decompression",
                               "Radiotherapy (malignant cord compression)",
                               "Bladder catheterisation"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.8 p462",
        "warning": "Delay beyond 24 hours leads to permanent paralysis — emergency MRI and surgery within hours",
    },
    {
        "condition": "Severe Hyperkalaemia",
        "urgency": "high",
        "symptoms": ["muscle weakness", "paralysis",
                     "palpitations", "tingling and numbness",
                     "ECG changes — peaked T waves and wide QRS",
                     "bradycardia", "cardiac arrest risk"],
        "otc": [],
        "standard_medicines": ["IV Calcium gluconate 10% (cardiac protection — immediate)",
                               "IV Insulin 10 units + Dextrose 50ml 50%",
                               "Salbutamol 10-20mg nebuliser",
                               "IV Sodium bicarbonate (if acidosis)",
                               "Calcium resonium (gut K+ removal)",
                               "Haemodialysis (refractory)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.7 p297",
        "warning": "K+ >6.5 mmol/L with ECG changes = cardiac arrest imminent — do NOT wait for lab confirmation",
    },
    {
        "condition": "Cholera",
        "urgency": "high",
        "symptoms": ["profuse watery diarrhoea (rice-water stools)",
                     "rapid severe dehydration",
                     "vomiting", "muscle cramps",
                     "sunken eyes", "dry mucous membranes",
                     "hypotension and shock"],
        "otc": [],
        "standard_medicines": ["ORS (massive oral volume replacement)",
                               "IV Ringer's lactate (if severe)",
                               "Doxycycline (antibiotic — shortens course)",
                               "Azithromycin (alternative antibiotic)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.9 p426",
        "warning": "Notifiable disease — can kill within hours from dehydration; isolate patient immediately",
    },
    {
        "condition": "Tetanus",
        "urgency": "high",
        "symptoms": ["trismus (lockjaw)", "risus sardonicus (fixed grin)",
                     "opisthotonus (rigid arched back)",
                     "muscle spasms triggered by noise or light",
                     "dysphagia", "autonomic instability",
                     "stiff neck"],
        "otc": [],
        "standard_medicines": ["Tetanus Immunoglobulin (TIG) — immediate",
                               "Metronidazole IV (antibiotic)",
                               "Diazepam IV (muscle spasm control)",
                               "Magnesium sulphate (autonomic instability)",
                               "Tracheostomy (airway protection)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.9 p385",
        "warning": "Preventable by vaccination — autonomic instability can cause fatal cardiac arrest; ICU essential",
    },
    {
        "condition": "Acute Coronary Syndrome (NSTEMI)",
        "urgency": "high",
        "symptoms": ["chest pain at rest", "prolonged chest tightness",
                     "new onset severe angina",
                     "sweating", "breathlessness",
                     "ECG changes — ST depression or T-wave inversion"],
        "otc": [],
        "standard_medicines": ["Aspirin 300mg (immediate)",
                               "Ticagrelor 180mg loading dose",
                               "IV Heparin (anticoagulation)",
                               "IV Beta-blocker (if no contraindication)",
                               "Coronary angiography with PCI"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.3 p116",
        "warning": "Unstable angina can progress to full STEMI — continuous cardiac monitoring mandatory",
    },
    {
        "condition": "Life-Threatening Asthma Attack",
        "urgency": "high",
        "symptoms": ["unable to speak in sentences",
                     "cyanosis (blue lips or fingers)",
                     "silent chest on auscultation",
                     "oxygen saturation below 92%",
                     "peak flow below 33% predicted",
                     "confusion or exhaustion"],
        "otc": [],
        "standard_medicines": ["Salbutamol 5mg nebulised back-to-back",
                               "Ipratropium 0.5mg nebulised",
                               "IV Hydrocortisone 200mg",
                               "IV Magnesium sulphate 1.2-2g",
                               "Oxygen high flow",
                               "IV Aminophylline (refractory)",
                               "Intubation and ventilation (ICU)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.4 p160",
        "warning": "Silent chest = near-fatal asthma; do NOT sedate — fatal respiratory depression; call ICU immediately",
    },
    {
        "condition": "Diabetic Hyperosmolar State (HHS)",
        "urgency": "high",
        "symptoms": ["blood glucose above 30 mmol/L",
                     "severe dehydration", "confusion or stupor",
                     "no ketoacidosis (unlike DKA)",
                     "usually elderly Type 2 diabetes patient",
                     "seizures", "focal neurological signs"],
        "otc": [],
        "standard_medicines": ["IV Normal saline (careful slow rehydration)",
                               "Low-dose IV insulin infusion",
                               "LMWH (extremely high thrombosis risk)",
                               "Potassium replacement",
                               "Treat underlying precipitant (infection)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.5 p210",
        "warning": "High mortality in elderly — thrombosis risk extreme; rehydrate over 48h not rapidly; LMWH mandatory",
    },
    {
        "condition": "Aortic Dissection",
        "urgency": "high",
        "symptoms": ["sudden severe tearing chest or back pain",
                     "blood pressure difference between both arms",
                     "absent or unequal peripheral pulses",
                     "neurological deficit",
                     "signs of shock",
                     "pain migrates as dissection extends"],
        "otc": [],
        "standard_medicines": ["IV Labetalol (BP and heart rate control)",
                               "IV Morphine (pain)",
                               "Emergency surgery (Type A dissection)",
                               "Endovascular stent graft (Type B)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.3 p154",
        "warning": "Mimics MI — NEVER give thrombolytics; immediate CT aortogram; Type A = surgical emergency",
    },
    {
        "condition": "Deep Vein Thrombosis with Pulmonary Embolism Risk",
        "urgency": "high",
        "symptoms": ["unilateral leg swelling", "redness and warmth in calf",
                     "tenderness along deep vein",
                     "sudden breathlessness (suggests PE)",
                     "chest pain on breathing",
                     "haemoptysis"],
        "otc": [],
        "standard_medicines": ["LMWH (immediate anticoagulation)",
                               "Rivaroxaban 15mg twice daily (DOAC)",
                               "Apixaban (alternative DOAC)",
                               "Warfarin (long-term if DOACs not suitable)",
                               "Compression stockings",
                               "Thrombolysis (massive iliofemoral DVT)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.8 p370",
        "warning": "DVT can embolise causing fatal PE within hours — immediate anticoagulation without delay",
    },
    {
        "condition": "Meningococcal Septicaemia",
        "urgency": "high",
        "symptoms": ["high fever", "non-blanching purpuric rash",
                     "severe headache", "neck stiffness",
                     "hypotension", "cold peripheries",
                     "rapid deterioration",
                     "limb pain and pale skin"],
        "otc": [],
        "standard_medicines": ["Benzylpenicillin IM or IV (immediate — pre-hospital)",
                               "Ceftriaxone IV (hospital)",
                               "IV fluids (aggressive resuscitation)",
                               "Dexamethasone IV",
                               "ICU admission and vasopressors"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.9 p386",
        "warning": "Glass test — non-blanching rash does NOT fade under glass; can kill within 24 hours; act immediately",
    },
    {
        "condition": "Acute Respiratory Failure",
        "urgency": "high",
        "symptoms": ["severe breathlessness at rest",
                     "oxygen saturation below 90%",
                     "cyanosis", "use of accessory muscles",
                     "confusion or drowsiness",
                     "inability to complete sentences",
                     "paradoxical breathing"],
        "otc": [],
        "standard_medicines": ["Oxygen therapy (controlled or high flow)",
                               "Non-invasive ventilation BiPAP or CPAP",
                               "IV Hydrocortisone",
                               "IV Salbutamol",
                               "Intubation and mechanical ventilation (ICU)"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.4 p158",
        "warning": "Type II respiratory failure — do NOT give high-flow oxygen in COPD; risk of CO2 retention and death",
    },
    {
        "condition": "Severe Burns",
        "urgency": "high",
        "symptoms": ["full thickness skin destruction",
                     "charring or white leathery skin",
                     "painless area (nerve destruction)",
                     "smoke inhalation injury",
                     "airway compromise and stridor",
                     "greater than 15% body surface area affected"],
        "otc": [],
        "standard_medicines": ["IV fluids (Parkland formula — 4ml/kg/% burn in 24h)",
                               "IV Morphine (analgesia)",
                               "Silver sulphadiazine cream (topical)",
                               "Tetanus toxoid prophylaxis",
                               "Surgical debridement and skin grafting"],
        "refer_to": "Emergency Department",
        "action": "call_108",
        "book_source": "Oxford Handbook Ch.11 p652",
        "warning": "Airway burns = anaesthesia immediately before swelling closes airway; cool with water NOT ice",
    },
]


def seed(driver):
    with driver.session() as session:

        # 1. Clear everything
        session.run("MATCH (n) DETACH DELETE n")
        print("Cleared all existing nodes and relationships.")

        # ── Seed legacy CONDITIONS list ───────────────────────────────────────
        for c in CONDITIONS:
            name = c["name"]
            urgency = c["urgency"]

            # 2. Create Condition node (name, urgency, description)
            session.run(
                """
                MERGE (cond:Condition {name: $name})
                SET cond.urgency = $urgency,
                    cond.description = $description
                """,
                name=name,
                urgency=urgency,
                description=c["description"],
            )

            # 3. Create Symptom nodes + (Symptom)-[:INDICATES]->(Condition)
            for symptom in c["symptoms"]:
                session.run(
                    """
                    MERGE (s:Symptom {name: $symptom})
                    WITH s
                    MATCH (cond:Condition {name: $condition})
                    MERGE (s)-[:INDICATES]->(cond)
                    """,
                    symptom=symptom,
                    condition=name,
                )

            # 4. Create OTCMedicine nodes + (Condition)-[:TREATED_BY]->(OTCMedicine)
            #    Only for urgency low or medium
            if urgency in ("low", "medium"):
                for medicine in c["medicines"]:
                    session.run(
                        """
                        MERGE (m:OTCMedicine {name: $medicine})
                        WITH m
                        MATCH (cond:Condition {name: $condition})
                        MERGE (cond)-[:TREATED_BY]->(m)
                        """,
                        medicine=medicine,
                        condition=name,
                    )

            # 5. Create Specialist node + (Condition)-[:REFERS_TO]->(Specialist)
            #    Only for urgency medium or high, and only when a specialist is set
            if urgency in ("medium", "high") and c.get("specialist"):
                session.run(
                    """
                    MERGE (sp:Specialist {name: $specialist})
                    WITH sp
                    MATCH (cond:Condition {name: $condition})
                    MERGE (cond)-[:REFERS_TO]->(sp)
                    """,
                    specialist=c["specialist"],
                    condition=name,
                )

            print(f"  Seeded (legacy): {name} ({urgency})")

        # ── Seed MEDIUM_CONDITIONS list ───────────────────────────────────────
        for c in MEDIUM_CONDITIONS:
            name = c["condition"]
            urgency = c["urgency"]
            book_source = c.get("book_source", "")
            warning_text = c.get("warning", "")

            # 6. Create Condition node with book_source and warning properties
            session.run(
                """
                MERGE (cond:Condition {name: $name})
                SET cond.urgency     = $urgency,
                    cond.book_source = $book_source,
                    cond.warning     = $warning
                """,
                name=name,
                urgency=urgency,
                book_source=book_source,
                warning=warning_text,
            )

            # 7. Create Symptom nodes + (Symptom)-[:INDICATES]->(Condition)
            for symptom in c.get("symptoms", []):
                session.run(
                    """
                    MERGE (s:Symptom {name: $symptom})
                    WITH s
                    MATCH (cond:Condition {name: $condition})
                    MERGE (s)-[:INDICATES]->(cond)
                    """,
                    symptom=symptom,
                    condition=name,
                )

            # 8. Create OTCMedicine nodes + (Condition)-[:TREATED_BY]->(OTCMedicine)
            #    Supportive / symptom-relief only
            for otc in c.get("otc", []):
                session.run(
                    """
                    MERGE (m:OTCMedicine {name: $medicine})
                    WITH m
                    MATCH (cond:Condition {name: $condition})
                    MERGE (cond)-[:TREATED_BY]->(m)
                    """,
                    medicine=otc,
                    condition=name,
                )

            # 9. Create Medicine nodes + (Condition)-[:PRESCRIBED_WITH]->(Medicine)
            #    Standard prescription medicines for medium-urgency conditions
            for med in c.get("standard_medicines", []):
                session.run(
                    """
                    MERGE (m:Medicine {name: $medicine})
                    WITH m
                    MATCH (cond:Condition {name: $condition})
                    MERGE (cond)-[:PRESCRIBED_WITH]->(m)
                    """,
                    medicine=med,
                    condition=name,
                )

            # 10. Create Specialist node + (Condition)-[:REFERS_TO]->(Specialist)
            if c.get("refer_to"):
                session.run(
                    """
                    MERGE (sp:Specialist {name: $specialist})
                    WITH sp
                    MATCH (cond:Condition {name: $condition})
                    MERGE (cond)-[:REFERS_TO]->(sp)
                    """,
                    specialist=c["refer_to"],
                    condition=name,
                )

            # 11. Create BookReference node + (Condition)-[:SOURCED_FROM]->(BookReference)
            if book_source:
                session.run(
                    """
                    MERGE (br:BookReference {citation: $citation})
                    WITH br
                    MATCH (cond:Condition {name: $condition})
                    MERGE (cond)-[:SOURCED_FROM]->(br)
                    """,
                    citation=book_source,
                    condition=name,
                )

            # 12. Create Warning node + (Condition)-[:HAS_WARNING]->(Warning)
            if warning_text:
                session.run(
                    """
                    MERGE (w:Warning {text: $text})
                    WITH w
                    MATCH (cond:Condition {name: $condition})
                    MERGE (cond)-[:HAS_WARNING]->(w)
                    """,
                    text=warning_text,
                    condition=name,
                )

            print(f"  Seeded (medium): {name}")

        # ── Seed HIGH_CONDITIONS list ─────────────────────────────────────────
        for c in HIGH_CONDITIONS:
            name = c["condition"]
            urgency = c["urgency"]
            book_source = c.get("book_source", "")
            warning_text = c.get("warning", "")
            action = c.get("action", "")

            # Create Condition node with book_source, warning, and action properties
            session.run(
                """
                MERGE (cond:Condition {name: $name})
                SET cond.urgency     = $urgency,
                    cond.book_source = $book_source,
                    cond.warning     = $warning,
                    cond.action      = $action
                """,
                name=name,
                urgency=urgency,
                book_source=book_source,
                warning=warning_text,
                action=action,
            )

            # Create Symptom nodes + (Symptom)-[:INDICATES]->(Condition)
            for symptom in c.get("symptoms", []):
                session.run(
                    """
                    MERGE (s:Symptom {name: $symptom})
                    WITH s
                    MATCH (cond:Condition {name: $condition})
                    MERGE (s)-[:INDICATES]->(cond)
                    """,
                    symptom=symptom,
                    condition=name,
                )

            # Create Medicine nodes + (Condition)-[:PRESCRIBED_WITH]->(Medicine)
            for med in c.get("standard_medicines", []):
                session.run(
                    """
                    MERGE (m:Medicine {name: $medicine})
                    WITH m
                    MATCH (cond:Condition {name: $condition})
                    MERGE (cond)-[:PRESCRIBED_WITH]->(m)
                    """,
                    medicine=med,
                    condition=name,
                )

            # Create Specialist node + (Condition)-[:REFERS_TO]->(Specialist)
            if c.get("refer_to"):
                session.run(
                    """
                    MERGE (sp:Specialist {name: $specialist})
                    WITH sp
                    MATCH (cond:Condition {name: $condition})
                    MERGE (cond)-[:REFERS_TO]->(sp)
                    """,
                    specialist=c["refer_to"],
                    condition=name,
                )

            # Create EmergencyAction node + (Condition)-[:REQUIRES_ACTION]->(EmergencyAction)
            if action:
                session.run(
                    """
                    MERGE (ea:EmergencyAction {name: $action})
                    WITH ea
                    MATCH (cond:Condition {name: $condition})
                    MERGE (cond)-[:REQUIRES_ACTION]->(ea)
                    """,
                    action=action,
                    condition=name,
                )

            # Create BookReference node + (Condition)-[:SOURCED_FROM]->(BookReference)
            if book_source:
                session.run(
                    """
                    MERGE (br:BookReference {citation: $citation})
                    WITH br
                    MATCH (cond:Condition {name: $condition})
                    MERGE (cond)-[:SOURCED_FROM]->(br)
                    """,
                    citation=book_source,
                    condition=name,
                )

            # Create Warning node + (Condition)-[:HAS_WARNING]->(Warning)
            if warning_text:
                session.run(
                    """
                    MERGE (w:Warning {text: $text})
                    WITH w
                    MATCH (cond:Condition {name: $condition})
                    MERGE (cond)-[:HAS_WARNING]->(w)
                    """,
                    text=warning_text,
                    condition=name,
                )

            print(f"  Seeded (high): {name}")

    total = len(CONDITIONS) + len(MEDIUM_CONDITIONS) + len(HIGH_CONDITIONS)
    print(f"\nDone. {total} conditions seeded as a graph.")
    print(f"  Legacy conditions : {len(CONDITIONS)}")
    print(f"  Medium conditions : {len(MEDIUM_CONDITIONS)}")
    print(f"  High conditions   : {len(HIGH_CONDITIONS)}")


if __name__ == "__main__":
    driver = GraphDatabase.driver(URI, auth=(USER, PASSWORD))
    try:
        driver.verify_connectivity()
        print("Connected to Neo4j.")
        seed(driver)
    finally:
        driver.close()
