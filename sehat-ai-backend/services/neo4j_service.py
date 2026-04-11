import os
from dotenv import load_dotenv
from neo4j import GraphDatabase

load_dotenv()

_driver = GraphDatabase.driver(
    os.getenv("NEO4J_URI"),
    auth=(os.getenv("NEO4J_USER"), os.getenv("NEO4J_PASSWORD")),
)

# OTC medicines per condition (hardcoded, safe for general guidance)
_OTC_MEDICINES = {
    "Fever":          ["Paracetamol (500mg)", "Ibuprofen (400mg)"],
    "Dengue":         ["Paracetamol (500mg)"],  # avoid NSAIDs/aspirin
    "Malaria":        ["Paracetamol (500mg)"],   # prescription antimalarials needed
    "Typhoid":        ["Paracetamol (500mg)"],   # prescription antibiotics needed
    "Common Cold":    ["Paracetamol (500mg)", "Cetirizine (10mg)", "Pseudoephedrine nasal spray"],
    "Pneumonia":      ["Paracetamol (500mg)"],   # prescription antibiotics needed
    "Appendicitis":   [],                         # surgical — no OTC
    "Migraine":       ["Ibuprofen (400mg)", "Paracetamol (500mg)", "Naproxen (250mg)"],
    "Food Poisoning": ["ORS (oral rehydration salts)", "Loperamide (2mg)"],
    "Hypertension":   [],                         # prescription only
    "Asthma":         ["Salbutamol inhaler (if prescribed)", "Montelukast (if prescribed)"],
    "Chest Pain":     [],                         # see doctor immediately
    "Jaundice":       [],                         # treat underlying cause
    "Diarrhea":       ["ORS (oral rehydration salts)", "Loperamide (2mg)", "Zinc supplements"],
    "Anemia":                  ["Ferrous sulfate (325mg)", "Folic acid (5mg)", "Vitamin B12 (1000mcg)"],
    "Urinary Tract Infection": ["Cranberry supplements", "Increased water intake"],
    "Conjunctivitis":          ["Antihistamine eye drops", "Artificial tears", "Cold compress"],
    "Skin Allergy":            ["Cetirizine (10mg)", "Loratadine (10mg)", "Calamine lotion", "Hydrocortisone cream (1%)"],
    "Kidney Stones":           [],   # requires medical management
    "Stroke":                  [],   # emergency — call services immediately
    "Heart Attack":            [],   # emergency — call services immediately
    "Hypoglycemia":            ["Glucose tablets (15-20g)", "Fruit juice (150ml)", "Sugar water", "Candy"],
    "Fracture":                [],   # requires immobilization and medical care
    "Severe Dehydration":      ["ORS (oral rehydration salts)", "Electrolyte solution", "Coconut water"],
    "Tuberculosis":            [],   # prescription-only 6-month regimen
}

_SEVERITY_MAP = {
    "mild":             "mild",
    "mild_to_moderate": "moderate",
    "moderate_to_severe": "high",
    "severe":           "high",
    "chronic_serious":  "moderate",
    "potentially_severe": "high",
    "mild_to_severe":   "moderate",
}


def match_conditions(symptoms: list) -> dict:
    """
    Query Neo4j for conditions matching the given symptoms.
    Applies urgency rules:
      low    → show OTC medicines, no doctor needed
      medium → show OTC medicines + recommend doctor appointment
      high   → NO medicines, show specialist contact immediately
    """
    if not symptoms:
        return _not_found()

    query = """
    MATCH (c:Condition)
    WITH c,
         [s IN $symptoms WHERE any(cs IN c.symptoms WHERE toLower(cs) CONTAINS toLower(s))] AS matched
    WHERE size(matched) > 0
    RETURN c.name            AS name,
           c.description     AS description,
           c.severity        AS severity,
           c.urgency         AS urgency,
           c.requires_emergency AS requires_emergency,
           c.specialist      AS specialist,
           c.treatments      AS treatments,
           c.red_flags       AS red_flags,
           size(matched)     AS match_count
    ORDER BY match_count DESC
    LIMIT 3
    """

    with _driver.session() as session:
        records = [dict(r) for r in session.run(query, symptoms=symptoms)]

    if not records:
        return _not_found()

    top = records[0]
    urgency = top.get("urgency", "medium")
    condition_name = top["name"]

    # Apply urgency rules
    if urgency == "high":
        medicines = []          # no OTC for high urgency
        see_doctor = True
    elif urgency == "medium":
        medicines = get_medicines(condition_name)
        see_doctor = True       # recommend doctor appointment
    else:  # low
        medicines = get_medicines(condition_name)
        see_doctor = False      # OTC is enough

    return {
        "condition":          condition_name,
        "description":        top["description"],
        "severity":           _SEVERITY_MAP.get(top["severity"], top["severity"]),
        "urgency":            urgency,
        "requires_emergency": top["requires_emergency"],
        "specialist":         top["specialist"],
        "medicines":          medicines,
        "see_doctor":         see_doctor,
        "red_flags":          top["red_flags"],
        "other_possibilities": [r["name"] for r in records[1:]],
    }


def get_medicines(condition: str) -> list:
    """
    Returns a list of OTC medicine suggestions for the given condition name.
    Falls back to querying Neo4j treatments if condition not in local map.
    """
    if condition in _OTC_MEDICINES:
        return _OTC_MEDICINES[condition]

    query = "MATCH (c:Condition {name: $name}) RETURN c.treatments AS treatments"
    with _driver.session() as session:
        result = session.run(query, name=condition).single()
    return result["treatments"] if result else []


def get_specialist(condition: str) -> str:
    """
    Returns the recommended specialist type for the given condition name.
    """
    query = "MATCH (c:Condition {name: $name}) RETURN c.specialist AS specialist"
    with _driver.session() as session:
        result = session.run(query, name=condition).single()
    return result["specialist"] if result else "General Physician"


def _not_found() -> dict:
    return {
        "condition":          "Unknown",
        "description":        "No matching condition found for the reported symptoms.",
        "severity":           "unknown",
        "urgency":            "medium",
        "requires_emergency": False,
        "specialist":         "General Physician",
        "medicines":          [],
        "see_doctor":         True,
        "red_flags":          [],
        "other_possibilities": [],
    }
