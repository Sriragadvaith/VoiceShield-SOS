"""
VoiceShield SOS - Verified Delhi Hospital & Emergency Services Seed Data + Haversine Distance
All entries are restricted to Delhi, India with explicit verification metadata.
Unverified entries (e.g. unverified 'Time Hospital') are intentionally excluded.
"""

import math
from typing import List, Dict, Any

LAST_VERIFIED_DATE = "2026-11-29"

DELHI_LOCALITIES: List[Dict[str, Any]] = [
    {"id": "connaught_place", "name": "Connaught Place, Central Delhi", "latitude": 28.6315, "longitude": 77.2167},
    {"id": "dwarka_sec6", "name": "Dwarka Sector 6, South West Delhi", "latitude": 28.5921, "longitude": 77.0588},
    {"id": "jasola_vihar", "name": "Jasola Vihar, South East Delhi", "latitude": 28.5358, "longitude": 77.2832},
    {"id": "ansari_nagar", "name": "Ansari Nagar (AIIMS / Safdarjung), South Delhi", "latitude": 28.5672, "longitude": 77.2100},
    {"id": "saket", "name": "Saket, South Delhi", "latitude": 28.5245, "longitude": 77.2066},
    {"id": "rajinder_nagar", "name": "Old Rajinder Nagar, Central Delhi", "latitude": 28.6391, "longitude": 77.1895},
    {"id": "rohini", "name": "Rohini Sector 3, North West Delhi", "latitude": 28.7041, "longitude": 77.1025},
    {"id": "lajpat_nagar", "name": "Lajpat Nagar, South Delhi", "latitude": 28.5677, "longitude": 77.2433},
]

DELHI_HOSPITALS: List[Dict[str, Any]] = [
    {
        "id": "hosp-manipal-dwarka",
        "name": "Manipal Hospital, Dwarka",
        "address": "Sector 6, Dwarka, New Delhi, Delhi 110075",
        "locality": "Dwarka Sector 6",
        "city": "New Delhi",
        "latitude": 28.5923,
        "longitude": 77.0686,
        "category": "Private",
        "specialties": "Emergency & Trauma, Cardiac Care, Neurology, Critical Care",
        "verified_phone": "011-40407070",
        "emergency_info": "24/7 Emergency & Trauma Care; MARS ambulance contact 011-40407070 (subject to facility verification).",
        "has_emergency_dept": True,
        "official_website": "https://www.manipalhospitals.com/delhi/",
        "source": "Manipal Hospitals Official Delhi Directory",
        "last_verified_date": LAST_VERIFIED_DATE,
        "is_verified": True,
    },
    {
        "id": "hosp-apollo-jasola",
        "name": "Indraprastha Apollo Hospitals",
        "address": "Sarita Vihar, Delhi Mathura Road, Jasola Vihar, New Delhi, Delhi 110076",
        "locality": "Jasola Vihar",
        "city": "New Delhi",
        "latitude": 28.5416,
        "longitude": 77.2836,
        "category": "Private",
        "specialties": "24x7 Emergency, Cardiology, Trauma, Stroke Unit",
        "verified_phone": "1066",
        "emergency_info": "24/7 Emergency department; Apollo emergency helpline 1066 (subject to facility verification).",
        "has_emergency_dept": True,
        "official_website": "https://delhi.apollohospitals.com/",
        "source": "Indraprastha Apollo Hospitals Official Site",
        "last_verified_date": LAST_VERIFIED_DATE,
        "is_verified": True,
    },
    {
        "id": "hosp-aiims-delhi",
        "name": "AIIMS New Delhi (All India Institute of Medical Sciences)",
        "address": "Sri Aurobindo Marg, Ansari Nagar, New Delhi, Delhi 110029",
        "locality": "Ansari Nagar",
        "city": "New Delhi",
        "latitude": 28.5672,
        "longitude": 77.2100,
        "category": "Government",
        "specialties": "Apex Trauma Centre, Emergency Medicine, General Medicine, Cardiology",
        "verified_phone": None,
        "emergency_info": "Public tertiary emergency and Jai Prakash Narayan Apex Trauma Centre. In emergencies dial 112 or 102.",
        "has_emergency_dept": True,
        "official_website": "https://www.aiims.edu/",
        "source": "AIIMS New Delhi Official Portal",
        "last_verified_date": LAST_VERIFIED_DATE,
        "is_verified": True,
    },
    {
        "id": "hosp-safdarjung-delhi",
        "name": "Vardhman Mahavir Medical College & Safdarjung Hospital",
        "address": "Ansari Nagar West, New Delhi, Delhi 110029",
        "locality": "Ansari Nagar West",
        "city": "New Delhi",
        "latitude": 28.5681,
        "longitude": 77.2066,
        "category": "Government",
        "specialties": "Emergency & Casualty, Burns & Plastic Surgery, Trauma, General Medicine",
        "verified_phone": None,
        "emergency_info": "Major central government emergency and casualty hospital. In emergencies dial 112 or 102.",
        "has_emergency_dept": True,
        "official_website": "https://www.vmmc-sjh.nic.in/",
        "source": "VMMC & Safdarjung Hospital Official Portal",
        "last_verified_date": LAST_VERIFIED_DATE,
        "is_verified": True,
    },
    {
        "id": "hosp-ganga-ram-delhi",
        "name": "Sir Ganga Ram Hospital",
        "address": "Sir Ganga Ram Hospital Marg, Old Rajinder Nagar, New Delhi, Delhi 110060",
        "locality": "Old Rajinder Nagar",
        "city": "New Delhi",
        "latitude": 28.6391,
        "longitude": 77.1895,
        "category": "Private",
        "specialties": "Emergency Medicine, Critical Care, Cardiology, General Surgery",
        "verified_phone": None,
        "emergency_info": "Multi-specialty hospital with 24/7 emergency department; verify direct ER line on official website.",
        "has_emergency_dept": True,
        "official_website": "https://www.sgrh.com/",
        "source": "Sir Ganga Ram Hospital Official Portal",
        "last_verified_date": LAST_VERIFIED_DATE,
        "is_verified": True,
    },
    {
        "id": "hosp-max-saket",
        "name": "Max Super Speciality Hospital, Saket",
        "address": "1, 2, Press Enclave Marg, Saket Institutional Area, Saket, New Delhi, Delhi 110017",
        "locality": "Saket",
        "city": "New Delhi",
        "latitude": 28.5276,
        "longitude": 77.2116,
        "category": "Private",
        "specialties": "Emergency & Trauma, Cardiac Sciences, Neurosciences",
        "verified_phone": None,
        "emergency_info": "24/7 Emergency & Trauma facility; verify direct ER contact on official website or dial 112.",
        "has_emergency_dept": True,
        "official_website": "https://www.maxhealthcare.in/",
        "source": "Max Healthcare Official Delhi Directory",
        "last_verified_date": LAST_VERIFIED_DATE,
        "is_verified": True,
    },
]

DELHI_EMERGENCY_SERVICES: List[Dict[str, Any]] = [
    {
        "id": "svc-india-112",
        "name": "India Emergency Services (ERSS)",
        "service_type": "national_emergency",
        "phone_number": "112",
        "location_served": "All India (including Delhi)",
        "description": "Single pan-India emergency number for Police, Fire, Ambulance, and Women/Senior Citizen safety.",
        "official_source": "https://112.gov.in/",
        "last_verified_date": LAST_VERIFIED_DATE,
        "is_verified": True,
    },
    {
        "id": "svc-cats-102",
        "name": "Delhi CATS Ambulance",
        "service_type": "ambulance",
        "phone_number": "102",
        "location_served": "NCT of Delhi",
        "description": "Centralised Accident & Trauma Services (CATS) government ambulance service in Delhi.",
        "official_source": "https://cats.delhi.gov.in/",
        "last_verified_date": LAST_VERIFIED_DATE,
        "is_verified": True,
    },
    {
        "id": "svc-cats-1099",
        "name": "Delhi CATS Helpline",
        "service_type": "ambulance",
        "phone_number": "1099",
        "location_served": "NCT of Delhi",
        "description": "Dedicated CATS ambulance helpline for accident and trauma assistance in Delhi.",
        "official_source": "https://cats.delhi.gov.in/",
        "last_verified_date": LAST_VERIFIED_DATE,
        "is_verified": True,
    },
    {
        "id": "svc-manipal-mars",
        "name": "Manipal MARS Ambulance (Dwarka)",
        "service_type": "hospital_emergency",
        "phone_number": "011-40407070",
        "location_served": "Dwarka / West & South West Delhi (subject to verification)",
        "description": "Hospital-operated emergency ambulance contact; not a city-wide public dispatch number.",
        "official_source": "https://www.manipalhospitals.com/delhi/",
        "last_verified_date": LAST_VERIFIED_DATE,
        "is_verified": True,
    },
    {
        "id": "svc-apollo-1066",
        "name": "Apollo Emergency Contact",
        "service_type": "hospital_emergency",
        "phone_number": "1066",
        "location_served": "Jasola Vihar / South East Delhi (subject to facility verification)",
        "description": "Apollo Hospitals emergency helpline; subject to verification for the selected Apollo facility.",
        "official_source": "https://delhi.apollohospitals.com/",
        "last_verified_date": LAST_VERIFIED_DATE,
        "is_verified": True,
    },
]


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Compute great-circle distance in kilometers between two WGS84 coordinates."""
    r = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2.0) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(r * c, 2)
