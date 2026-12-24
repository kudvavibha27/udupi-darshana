// Samples in the exact shape the real pages had on 24 December 2026. Titles, dates and links are real; article text is shortened to our own words.
const E = `Kambala – Baradibeedu|12 Nov 2026|Baradibeedu|/event/kambala-buffalo-race
Kambala – Sanoor|14 Nov 2026|Sanoor|/event/kambala-buffalo-race
Kambala – Miyar|2 Jan 2027|Miyar|/event/kambala-buffalo-race
Brahmakalashotsava and Jatra Mahotsava|14 Jan 2027 – 21 Jan 2027|Sri Mahasatishwari Masti Amma Temple, Kodi Kanyana, Brahmavara taluk|/event/brahmakalashotsava-jatra-mahotsava
Saptotsava – Makara Sankranti Three-Chariot Festival|15 Jan 2027|Sri Krishna Mutt, Udupi|/event/saptotsava-makara-sankranti
Karnataka State Inter University Athletics Championships|15 Jan 2027|Udupi|
Shankaranarayana Jatre and Rathotsava|15 Jan 2027|Shri Shankaranarayana Temple, Kundapura taluk|/event/shankaranarayana-jatre-rathotsava
Adve Nandikooru Kambala|16 Jan 2027|Adve, near Padubidri, Kaup taluk|/event/adve-nandikooru-kambala
Attur Festival – St. Lawrence Shrine Basilica, Karkala|24 Jan 2027 – 28 Jan 2027|St. Lawrence Shrine Basilica, Karkala|/event/attur-festival-udupi
Shri Bahubali Mahamastakabhisheka, Karkala|8 Feb 2027 – 28 Feb 2027|Gommateshwara statue, Gommatta Betta, Karkala|/event/bahubali-mahamastakabhisheka-karkala
Sri Madhva Navami|15 Feb 2027|Sri Anantheshwara Temple and Sri Krishna Mutt, Udupi|/event/sri-madhva-navami
Yermal Kambala|27 Feb 2027|Yermal, Kaup taluk|/event/yermal-kambala
Maha Shivaratri|6 Mar 2027|Kotilingeshwara Temple and Shiva temples across the district|/event/maha-shivaratri
Suggi Mari Pooje, Kaup|16 Mar 2027|Marigudi temples, Kaup|/event/suggi-mari-pooje
Holi and the Kudubi Holi Dance|21 Mar 2027 – 22 Mar 2027|Suralu Aramane, Brahmavara taluk|/event/holi-kudubi-dance
Mookambika Temple – Annual Car Festival|29 Mar 2027|Kollur Sri Mookambika Temple, Byndoor taluk|/event/mookambika-temple-annual-car-festival
Ugadi|7 Apr 2027|Across the district|/event/ugadi
Bisu, Tulu New Year|14 Apr 2027|Across the district|/event/bisu-tulu-new-year
Badagabettu Kambala|24 Apr 2027|Badagabettu, Udupi taluk|/event/badagabettu-kambala
Kambala – Kadandale|1 May 2027|Kadandale|/event/kambala-buffalo-race
Narasimha Jayanti|18 May 2027|Sri Guru Narasimha Temple, Saligrama, Brahmavara taluk|/event/narasimha-jayanti
Aati Mari Pooje, Kaup|20 Jul 2027|Marigudi temples, Kaup|/event/aati-mari-pooje
Nagara Panchami|6 Aug 2027|Naga banas across the district|/event/nagara-panchami
Sri Krishna Janmashtami|24 or 25 August; the Krishna Matha will announce the date|Sri Krishna Matha, Udupi|/event/krishna-janmashtami
Vitla Pindi – Sri Krishna Temple|25 Aug 2027 – 26 Aug 2027|Sri Krishna Mutt, Udupi|/event/vitla-pindi-sri-krishna-temple
Gowri and Ganesha Chaturthi|3 Sept 2027 – 4 Sept 2027|Across the district|/event/gowri-and-ganesha-chaturthi
Monti Fest|8 Sept 2027|Churches across the district|/event/monti-fest
Navaratri, Sharada Mahotsava|30 Sept 2027 – 9 Oct 2027|Kollur, Mandarthi and Udupi town|/event/navaratri-sharada-mahotsava
Uchila Dasara|30 Sept 2027 – 10 Oct 2027|Shri Mahalakshmi Temple, Uchila, Kapu taluk|/event/uchila-dasara
Vijayadashami, Vidyarambha|9 Oct 2027|Sri Mookambika Temple, Kollur, Byndoor taluk|/event/vijayadashami-vidyarambha
Madhva Jayanti|10 Oct 2027|Pajaka Kshetra, Kunjarugiri, Kaup taluk|/event/madhva-jayanti
Deepavali, Balindra Puje, Go Puje|28 Oct 2027 – 30 Oct 2027|Across the district|/event/deepavali-balindra-puje
Laksha Deepotsava|11 Nov 2027|Sri Krishna Mutt, Udupi|/event/laksha-deepotsava
Jarde Mari Pooje|23 Nov 2027|Marigudi temples, Kaup|/event/jarde-mari-pooje
Subramanya Shashti|4 Dec 2027|Subramanya temples across the district|/event/subramanya-shashti
Udupi Triathlon|5 Dec 2027|Udupi|
Gita Jayanti|9 Dec 2027|Sri Krishna Matha, Udupi|/event/gita-jayanti
Kodi Habba – Sri Mahathobhara Kotilingeshwara Temple, Koteshwara|Expected 13 December; the temple will confirm|Koteshwara|/event/kodi-habba-festival-udupi
Christmas|25 Dec 2027|Milagres Cathedral, Kallianpur, Udupi taluk|/event/christmas-kallianpur
New Year Eve|31 Dec 2027|Malpe Beach, Udupi taluk|/event/new-year-eve-malpe
Udupi Pariyaya – Sri Krishna Mutt|Held every other year; expected in January|Sri Krishna Mutt, Udupi|/event/udupi-pariyaya-sri-krishna-mutt`
export const tourism = '<html><script>var a="<article>"</script>' + E.split('\n').map(l => { const [n, d, p, h] = l.split('|'); return `<article id="e" aria-label="${n}"><div class="x"><span>Cultural</span><!----></div><h3>${h ? `<a href="${h}"><!--[-->${n}<!--]--></a>` : n}</h3><!----><dl><div><dt>Event details</dt><dd>${d}</dd></div><div><dd>${p}</dd></div><!----></dl><!----></article>` }).join('') + '</html>'
export const feed = (items, host = 'newskarnataka.com') => `<?xml version="1.0"?><rss><channel><title>x</title>${items.map(([t, d, b, u]) => `<item>\n<title>${t}</title><link>${u || `https://${host}/udupi/${t.toLowerCase().replace(/[^a-z0-9]+/g, '-')}/`}</link><pubDate>${d}</pubDate><description><![CDATA[<p class="p">${host[0] === 'n' ? '<strong>UDUPI:</strong> ' : ''}${b}</p>]]></description></item>`).join('')}</channel></rss>`
const nk = 'https://newskarnataka.com/udupi/'
export const NK = [
  ['Udupi celebrates 10th Sri Dattatreya Jayanti', 'Thu, 24 Dec 2026 06:07:49 GMT', 'The 10th annual celebration was held at Maruthi Veethika in Udupi on Wednesday.', nk + 'udupi-celebrates-10th-sri-dattatreya-jayanti/24122026/'],
  ['Malpe fishing harbour shutdown on December 26', 'Thu, 24 Dec 2026 05:02:00 GMT', 'Malpe harbour will be shut on December 26 because of a protest by fishermen.', nk + 'malpe-fishing-harbour-shutdown-on-december-26/24122026/'],
  ['Gold-plated silver kavacha offered to Saligrama Mahaganapati', 'Wed, 23 Dec 2026 16:50:06 GMT', 'Offered at the temple in Saligrama.', nk + 'gold-plated-silver-kavacha-offered-to-saligrama-mahaganapati/23122026/'],
  ['Karkala schools to get three-day holiday for Bahubali Mahamastakabhisheka', 'Wed, 23 Dec 2026 16:24:23 GMT', 'Schools in Karkala will close from February 24 to 26, 2027.', nk + 'karkala-schools-to-get-three-day-holiday-for-bahubali-mahamastakabhisheka/23122026/'],
  ['Shirur Shri backs fishermen’s protest against Malpe island tourism plan', 'Wed, 23 Dec 2026 16:09:47 GMT', 'Udupi.', ''],
  ['Bishop Leslie D&apos;Souza Shares Christmas Message', 'Wed, 23 Dec 2026 09:03:14 GMT', 'Christmas in Udupi.', ''],
  ['Udupi Congress Seeks Cancellation of Malpe Tourism Tender', 'Wed, 23 Dec 2026 08:55:27 GMT', 'Politics.', ''],
  ['Udupi Man Dies in Bike Accident Near Hassan', 'Wed, 23 Dec 2026 07:18:06 GMT', 'A man died.', ''],
  ['Sunil Kumar Offers Prayers at Chikkamagaluru Datta Peetha', 'Wed, 23 Dec 2026 06:08:07 GMT', 'Karkala MLA.', ''],
  ['Malpe Sea Walk in Udupi Faces Maintenance Neglect', 'Wed, 23 Dec 2026 05:27:52 GMT', 'The Sea Walk needs repair.', nk + 'malpe-sea-walk-in-udupi-faces-maintenance-neglect/23122026/'],
  ['Udupi Man Admitted to Hospital After Public Incident', 'Tue, 22 Dec 2026 06:16:47 GMT', 'x', ''],
  ['Lokayukta Raids Anagalli PDO in Udupi', 'Tue, 22 Dec 2026 06:10:50 GMT', 'x', ''],
  ['Malpe Food Fest-2026 to be held on December 26 and 27', 'Fri, 18 Dec 2026 06:10:50 GMT', 'Malpe Beach will host the two-day festival with coastal food and local art.', nk + 'malpe-food-fest-2026-to-be-held-on-december-26-and-27/18122026/'],
]
export const KN = [
  ['ಮಲ್ಪೆ ಮೀನುಗಾರರ ಪ್ರತಿಭಟನೆಗೆ ದಲಿತ ಸಂಘಟನೆಗಳ ಬೆಂಬಲ', 'Thu, 24 Dec 2026 06:49:00 +0000', 'x', 'https://udupitimes.com/a/'], ['ಸಿಂಹ ರಾಶಿ 2027ರ ಭವಿಷ್ಯ', 'Thu, 24 Dec 2026 08:31:00 +0000', 'x', 'https://udupitimes.com/b/'], ['ಉಡುಪಿ: ಮಲ್ಪೆ ಬೀಚ್ ಉತ್ಸವಕ್ಕೆ ಚಾಲನೆ', 'Thu, 24 Dec 2026 08:31:00 +0000', 'x', 'https://udupitimes.com/c/'],
]
