export type Language = "en" | "hi" | "mr"

export const translations = {
  // Common
  sehatAi: {
    en: "Sehat AI",
    hi: "सेहत AI",
    mr: "सेहत AI",
  },
  loading: {
    en: "Loading...",
    hi: "लोड हो रहा है...",
    mr: "लोड होत आहे...",
  },
  
  // Greetings
  goodMorning: {
    en: "Good Morning",
    hi: "सुप्रभात",
    mr: "सुप्रभात",
  },
  goodAfternoon: {
    en: "Good Afternoon",
    hi: "शुभ दोपहर",
    mr: "शुभ दुपार",
  },
  goodEvening: {
    en: "Good Evening",
    hi: "शुभ संध्या",
    mr: "शुभ संध्याकाळ",
  },
  welcomeMessage: {
    en: "Welcome to Sehat AI",
    hi: "सेहत AI में आपका स्वागत है",
    mr: "सेहत AI मध्ये तुमचे स्वागत आहे",
  },
  welcomeDescription: {
    en: "Describe your symptoms and get AI-powered health guidance with transparent reasoning.",
    hi: "अपने लक्षणों का वर्णन करें और पारदर्शी तर्क के साथ AI-संचालित स्वास्थ्य मार्गदर्शन प्राप्त करें।",
    mr: "तुमच्या लक्षणांचे वर्णन करा आणि पारदर्शक तर्कासह AI-संचालित आरोग्य मार्गदर्शन मिळवा.",
  },

  // Quick Actions
  startConsultation: {
    en: "Start Consultation",
    hi: "परामर्श शुरू करें",
    mr: "सल्लामसलत सुरू करा",
  },
  describeSymptoms: {
    en: "Describe your symptoms",
    hi: "अपने लक्षण बताएं",
    mr: "तुमची लक्षणे सांगा",
  },
  viewHistory: {
    en: "View History",
    hi: "इतिहास देखें",
    mr: "इतिहास पहा",
  },
  pastConsultations: {
    en: "Past consultations",
    hi: "पिछले परामर्श",
    mr: "मागील सल्लामसलत",
  },
  myReports: {
    en: "My Reports",
    hi: "मेरी रिपोर्ट",
    mr: "माझे अहवाल",
  },
  generatedReports: {
    en: "Generated reports",
    hi: "उत्पन्न रिपोर्ट",
    mr: "तयार केलेले अहवाल",
  },
  bmiCalculator: {
    en: "BMI Calculator",
    hi: "BMI कैलकुलेटर",
    mr: "BMI कॅल्क्युलेटर",
  },
  checkBmi: {
    en: "Check your BMI",
    hi: "अपना BMI जांचें",
    mr: "तुमचा BMI तपासा",
  },
  healthTips: {
    en: "Health Tips",
    hi: "स्वास्थ्य सुझाव",
    mr: "आरोग्य टिप्स",
  },
  dailyHealthTips: {
    en: "Daily health tips",
    hi: "दैनिक स्वास्थ्य सुझाव",
    mr: "दैनिक आरोग्य टिप्स",
  },
  findNearbyDoctor: {
    en: "Find Nearby Doctors",
    hi: "पास के डॉक्टर खोजें",
    mr: "जवळील डॉक्टर शोधा",
  },
  findNearbyClinics: {
    en: "Find nearby clinics",
    hi: "पास की क्लीनिक खोजें",
    mr: "जवळील क्लिनिक शोधा",
  },

  // Features
  whatWeOffer: {
    en: "What Sehat AI Offers",
    hi: "सेहत AI क्या प्रदान करता है",
    mr: "सेहत AI काय देते",
  },
  smartConversations: {
    en: "Smart Conversations",
    hi: "स्मार्ट बातचीत",
    mr: "स्मार्ट संवाद",
  },
  smartConversationsDesc: {
    en: "Describe your symptoms and get intelligent follow-up questions",
    hi: "अपने लक्षणों का वर्णन करें और बुद्धिमान अनुवर्ती प्रश्न प्राप्त करें",
    mr: "तुमच्या लक्षणांचे वर्णन करा आणि बुद्धिमान फॉलो-अप प्रश्न मिळवा",
  },
  aiPoweredAnalysis: {
    en: "AI-Powered Analysis",
    hi: "AI-संचालित विश्लेषण",
    mr: "AI-संचालित विश्लेषण",
  },
  aiPoweredAnalysisDesc: {
    en: "Context-aware medical triage with explainable reasoning",
    hi: "व्याख्या योग्य तर्क के साथ संदर्भ-जागरूक चिकित्सा ट्राइएज",
    mr: "स्पष्ट करण्यायोग्य तर्कासह संदर्भ-जागरूक वैद्यकीय ट्रायएज",
  },
  detailedReports: {
    en: "Detailed Reports",
    hi: "विस्तृत रिपोर्ट",
    mr: "तपशीलवार अहवाल",
  },
  detailedReportsDesc: {
    en: "Get comprehensive health reports with severity assessment",
    hi: "गंभीरता मूल्यांकन के साथ व्यापक स्वास्थ्य रिपोर्ट प्राप्त करें",
    mr: "तीव्रता मूल्यांकनासह सर्वसमावेशक आरोग्य अहवाल मिळवा",
  },
  medicineSuggestions: {
    en: "Medicine Suggestions",
    hi: "दवाई सुझाव",
    mr: "औषध सूचना",
  },
  medicineSuggestionsDesc: {
    en: "OTC medicine recommendations for mild to moderate conditions",
    hi: "हल्की से मध्यम स्थितियों के लिए OTC दवाई सिफारिशें",
    mr: "सौम्य ते मध्यम स्थितींसाठी OTC औषध शिफारसी",
  },

  // Trust Badge
  ethicalAi: {
    en: "Ethical & Transparent AI",
    hi: "नैतिक और पारदर्शी AI",
    mr: "नैतिक आणि पारदर्शक AI",
  },
  ethicalAiDesc: {
    en: "Sehat AI is built with fairness checks and explainable reasoning. Our AI shows the rationale behind every recommendation, ensuring transparency in healthcare guidance.",
    hi: "सेहत AI निष्पक्षता जांच और व्याख्या योग्य तर्क के साथ निर्मित है। हमारा AI हर सिफारिश के पीछे के कारणों को दिखाता है, स्वास्थ्य मार्गदर्शन में पारदर्शिता सुनिश्चित करता है।",
    mr: "सेहत AI निष्पक्षता तपासणी आणि स्पष्ट करण्यायोग्य तर्कासह बनवले आहे. आमचा AI प्रत्येक शिफारसीमागील कारणे दर्शवतो, आरोग्य मार्गदर्शनात पारदर्शकता सुनिश्चित करतो.",
  },

  // Disclaimer
  disclaimer: {
    en: "Sehat AI provides preliminary guidance only. Always consult a healthcare professional for medical advice.",
    hi: "सेहत AI केवल प्रारंभिक मार्गदर्शन प्रदान करता है। चिकित्सा सलाह के लिए हमेशा किसी स्वास्थ्य पेशेवर से परामर्श करें।",
    mr: "सेहत AI केवळ प्राथमिक मार्गदर्शन प्रदान करते. वैद्यकीय सल्ल्यासाठी नेहमी आरोग्य व्यावसायिकांचा सल्ला घ्या.",
  },

  // BMI Calculator
  bmiTitle: {
    en: "BMI Calculator",
    hi: "BMI कैलकुलेटर",
    mr: "BMI कॅल्क्युलेटर",
  },
  bmiDescription: {
    en: "Calculate your Body Mass Index to understand your health status",
    hi: "अपनी स्वास्थ्य स्थिति को समझने के लिए अपना बॉडी मास इंडेक्स कैलकुलेट करें",
    mr: "तुमच्या आरोग्य स्थितीचे आकलन करण्यासाठी तुमचा बॉडी मास इंडेक्स कॅल्क्युलेट करा",
  },
  weight: {
    en: "Weight (kg)",
    hi: "वजन (kg)",
    mr: "वजन (kg)",
  },
  height: {
    en: "Height (cm)",
    hi: "ऊंचाई (cm)",
    mr: "उंची (cm)",
  },
  age: {
    en: "Age",
    hi: "उम्र",
    mr: "वय",
  },
  gender: {
    en: "Gender",
    hi: "लिंग",
    mr: "लिंग",
  },
  male: {
    en: "Male",
    hi: "पुरुष",
    mr: "पुरुष",
  },
  female: {
    en: "Female",
    hi: "महिला",
    mr: "स्त्री",
  },
  other: {
    en: "Other",
    hi: "अन्य",
    mr: "इतर",
  },
  calculate: {
    en: "Calculate BMI",
    hi: "BMI कैलकुलेट करें",
    mr: "BMI कॅल्क्युलेट करा",
  },
  yourBmi: {
    en: "Your BMI",
    hi: "आपका BMI",
    mr: "तुमचा BMI",
  },
  underweight: {
    en: "Underweight",
    hi: "कम वजन",
    mr: "कमी वजन",
  },
  normal: {
    en: "Normal",
    hi: "सामान्य",
    mr: "सामान्य",
  },
  overweight: {
    en: "Overweight",
    hi: "अधिक वजन",
    mr: "जास्त वजन",
  },
  obese: {
    en: "Obese",
    hi: "मोटापा",
    mr: "लठ्ठपणा",
  },
  bmiCategories: {
    en: "BMI Categories",
    hi: "BMI श्रेणियां",
    mr: "BMI श्रेणी",
  },
  backToDashboard: {
    en: "Back to Dashboard",
    hi: "डैशबोर्ड पर वापस जाएं",
    mr: "डॅशबोर्डवर परत जा",
  },

  // Health Tips
  healthTipsTitle: {
    en: "Health Tips",
    hi: "स्वास्थ्य सुझाव",
    mr: "आरोग्य टिप्स",
  },
  healthTipsDescription: {
    en: "Daily tips for a healthier lifestyle",
    hi: "स्वस्थ जीवनशैली के लिए दैनिक सुझाव",
    mr: "निरोगी जीवनशैलीसाठी दैनिक टिप्स",
  },
  nutrition: {
    en: "Nutrition",
    hi: "पोषण",
    mr: "पोषण",
  },
  exercise: {
    en: "Exercise",
    hi: "व्यायाम",
    mr: "व्यायाम",
  },
  mentalHealth: {
    en: "Mental Health",
    hi: "मानसिक स्वास्थ्य",
    mr: "मानसिक आरोग्य",
  },
  sleep: {
    en: "Sleep",
    hi: "नींद",
    mr: "झोप",
  },
  hydration: {
    en: "Hydration",
    hi: "जलयोजन",
    mr: "हायड्रेशन",
  },
  preventiveCare: {
    en: "Preventive Care",
    hi: "निवारक देखभाल",
    mr: "प्रतिबंधात्मक काळजी",
  },
}

export function t(key: keyof typeof translations, lang: Language): string {
  return translations[key]?.[lang] || translations[key]?.en || key
}

export function getGreeting(lang: Language): string {
  const hour = new Date().getHours()
  if (hour < 12) return t("goodMorning", lang)
  if (hour < 17) return t("goodAfternoon", lang)
  return t("goodEvening", lang)
}
