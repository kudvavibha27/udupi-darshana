// Interface words. Kannada and Hindi need a review by a native editor before public launch.
export const STR = {
  trips: ['My trips', 'ನನ್ನ ಪ್ರವಾಸಗಳು', 'मेरी यात्राएँ'], home: ['Home', 'ಮುಖಪುಟ', 'होम'], places: ['Places', 'ಸ್ಥಳಗಳು', 'स्थान'], stories: ['Traditions', 'ಸಂಪ್ರದಾಯ', 'परंपराएँ'], events: ['Live events', 'ಕಾರ್ಯಕ್ರಮಗಳು', 'कार्यक्रम'], kambala: ['Kambala', 'ಕಂಬಳ', 'कंबला'], plan: ['Plan', 'ಯೋಜನೆ', 'योजना'], travel: ['Travel', 'ಪ್ರಯಾಣ', 'यात्रा'], food: ['Food', 'ಊಟ', 'खाना'], help: ['Help', 'ಸಹಾಯ', 'सहायता'], saved: ['Saved', 'ಉಳಿಸಿದವು', 'सहेजे गए'],
  hero: ['Udupi, from the sea to the Ghats', 'ಉಡುಪಿ, ಕಡಲಿನಿಂದ ಘಟ್ಟದವರೆಗೆ', 'उडुपी, समुद्र से घाट तक'],
  heroSub: ['Slide along the coast and tap anything you like the look of.', 'ಕರಾವಳಿಯುದ್ದಕ್ಕೂ ಸರಿಸಿ, ಇಷ್ಟವಾದುದನ್ನು ಒತ್ತಿ.', 'तट के साथ खिसकाएँ और जो पसंद आए उसे छुएँ।'],
  search: ['Search a place, temple, dish or tradition', 'ಸ್ಥಳ, ದೇವಸ್ಥಾನ, ತಿಂಡಿ ಹುಡುಕಿ', 'स्थान, मंदिर, व्यंजन या परंपरा खोजें'],
  planTrip: ['Plan my trip', 'ನನ್ನ ಪ್ರವಾಸ ಯೋಜಿಸಿ', 'मेरी यात्रा बनाएँ'], seeAll: ['See all', 'ಎಲ್ಲವನ್ನೂ ನೋಡಿ', 'सभी देखें'], directions: ['Directions', 'ದಾರಿ', 'रास्ता'], save: ['Save', 'ಉಳಿಸಿ', 'सहेजें'], savedOne: ['Saved', 'ಉಳಿಸಲಾಗಿದೆ', 'सहेजा गया'], addTrip: ['Add to trip', 'ಪ್ರವಾಸಕ್ಕೆ ಸೇರಿಸಿ', 'यात्रा में जोड़ें'], back: ['Back', 'ಹಿಂದೆ', 'वापस'],
  today: ['Today in Udupi', 'ಇಂದು ಉಡುಪಿಯಲ್ಲಿ', 'आज उडुपी में'], traditions: ['The living traditions', 'ಜೀವಂತ ಸಂಪ್ರದಾಯಗಳು', 'जीवित परंपराएँ'], hidden: ['Hidden Udupi', 'ಅಡಗಿದ ಉಡುಪಿ', 'छिपा हुआ उडुपी'], book: ['Request a booking', 'ಬುಕಿಂಗ್ ಕೋರಿಕೆ', 'बुकिंग का अनुरोध'], nearby: ['Beyond the district', 'ಜಿಲ್ಲೆಯ ಆಚೆ', 'ज़िले के बाहर'],
}
export const LANGS = [['en', 'English'], ['kn', 'ಕನ್ನಡ'], ['hi', 'हिन्दी']]
export const tr = lang => k => STR[k]?.[lang === 'kn' ? 1 : lang === 'hi' ? 2 : 0] ?? k
