// Prices are planning guides, not quotes. Update them in the admin page.
export const maps = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q)
// Names Google knows better than ours. The island is reached from the boat office at Malpe.
const KNOWN = { 'st-marys-island': 'St. Mary’s Island boat office, Malpe', 'kaup-lighthouse': 'Kaup Lighthouse, Kapu', mattu: 'Mattu Beach, Udupi', 'saligrama-kayak': 'Saligrama Kayaking Point, Saligrama', gommateshwara: 'Gomateshwara Betta, Karkala', 'mulki-surf': 'Surfing Swami Ashram, Mulki', barkur: 'Barkur, Udupi', basrur: 'Basrur, Kundapura', maravanthe: 'Maravanthe Beach', padubidri: 'Padubidri Blue Flag Beach', 'hebri-padmanabha': 'Ananthapadmanabha Temple, Hebri', uchila: 'Mahalakshmi Temple, Uchila', kollur: 'Mookambika Temple, Kollur', koteshwara: 'Kotilingeshwara Temple, Koteshwara', varanga: 'Kere Basadi, Varanga' }
const gname = p => p.q || (KNOWN[p.id] || `${p.name}, ${p.taluk}`) + ', Karnataka', e = encodeURIComponent
export const directions = p => 'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=' + e(gname(p))
// A whole day in the Google Maps app or site, stop by stop.
export const dayRoute = (base, stops) => 'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=' + e(base + ', Karnataka') + '&destination=' + e(gname(stops.at(-1))) + (stops.length > 1 ? '&waypoints=' + stops.slice(0, -1).map(p => e(gname(p))).join('%7C') : '')
// Google's own map inside a page. With a key it uses the official Embed API, which is free; without one, the plain share map.
const at = p => p.q ? e(p.q) : p.id === 'st-marys-island' ? '13.3477,74.6958' : `${p.lat},${p.lng}`
export const mapPlace = (p, key, z = 14) => key ? `https://www.google.com/maps/embed/v1/place?key=${key}&zoom=${z}&q=${at(p)}` : `https://maps.google.com/maps?q=${at(p)}${p.q ? '' : `+(${e(p.name.replace(/[()]/g, ''))})`}&z=${z}&output=embed`
export const mapSearch = (q, key, z = 13) => key ? `https://www.google.com/maps/embed/v1/place?key=${key}&zoom=${z}&q=${e(q)}` : `https://maps.google.com/maps?q=${e(q)}&z=${z}&output=embed`
export const mapRoute = (base, stops, key) => { const o = e(base + ', Karnataka'), l = stops.map(at); return key ? `https://www.google.com/maps/embed/v1/directions?key=${key}&mode=driving&origin=${o}&destination=${l.at(-1)}${l.length > 1 ? '&waypoints=' + l.slice(0, -1).join('%7C') : ''}` : `https://maps.google.com/maps?saddr=${o}&daddr=${l.join('+to:')}&output=embed` }

export const REACH = [
  { id: 'train', name: 'Train', text: 'Udupi station (UD) is on the Konkan line. Kundapura (KUDA), Byndoor, Barkur and Padubidri also have stations.', link: ['Book on IRCTC', 'https://www.irctc.co.in/'] },
  { id: 'air', name: 'Flight', text: 'Mangaluru airport (IXE) is about 60 km away. Allow 1.5 to 2 hours by road.', link: ['Compare flights', 'https://www.google.com/travel/flights?q=flights%20to%20IXE'] },
  { id: 'bus', name: 'Bus', text: 'KSRTC and private sleepers run overnight from Bengaluru, Mysuru, Hubballi and Mumbai.', link: ['Book on KSRTC', 'https://ksrtc.in/'] },
  { id: 'road', name: 'By road', text: 'NH 66 runs the length of the coast. From Bengaluru it is roughly 400 km through the ghats; check for monsoon closures.', link: ['Open the route', 'https://www.google.com/maps/dir/?api=1&destination=Udupi%2C%20Karnataka'] },
]

export const RIDES = [
  { id: 'taxi', name: 'Taxi with driver', perDay: 2600, note: 'Usually 8 hours and 80 km a day; ask the extra-kilometre rate.', q: 'taxi service in Udupi' },
  { id: 'selfdrive', name: 'Self-drive car', perDay: 1800, note: 'Carry your licence and ID. Photograph the car before you leave.', q: 'self drive car rental Udupi' },
  { id: 'bike', name: 'Scooter or bike', perDay: 600, note: 'Two helmets included? Check. Avoid ghat roads in rain.', q: 'bike rental Udupi Manipal' },
  { id: 'auto', name: 'Auto and city bus', perDay: 500, note: 'Buses are frequent on main roads. Agree the auto fare or ask for the meter.', q: 'auto rickshaw stand Udupi' },
  { id: 'tempo', name: 'Tempo traveller', perDay: 5500, note: 'For 9 to 16 people. Large vehicles cannot use Agumbe Ghat.', q: 'tempo traveller rental Udupi' },
]
export const SERVICES = [
  { id: 'stay', name: 'Homestay or hotel', scene: 'house', text: 'Beach homestays, temple-side lodges, resorts and hostels', q: 'homestay in Udupi' },
  { id: 'taxi', name: 'Taxi with driver', scene: 'road', text: 'Airport pickup, day hire or a one-way drop', q: 'taxi service in Udupi' },
  { id: 'selfdrive', name: 'Self-drive car', scene: 'road', text: 'Hatchbacks to SUVs, delivered to the station', q: 'self drive car rental Udupi' },
  { id: 'bike', name: 'Scooter or bike', scene: 'road', text: 'By the day, from Udupi or Manipal', q: 'bike rental Udupi Manipal' },
  { id: 'boat', name: 'Boats and water sports', scene: 'island', text: 'Island ferry, houseboat, kayak, surf lesson', q: 'boat to St Marys Island Malpe' },
  { id: 'guide', name: 'Local guide', scene: 'ruin', text: 'Temple town walks, Barkur, treks and birding', q: 'tour guide Udupi' },
]
export const STAY_COST = { budget: 1200, comfort: 2800, premium: 6500 }
export const FOOD_COST = { budget: 400, comfort: 700, premium: 1400 }

export const HELP = [
  ['112', 'Police, fire or medical emergency'], ['108', 'Ambulance'], ['1093', 'Coastal security'],
  ['139', 'Railway enquiry and help'], ['1363', 'Tourist helpline, many languages'], ['1091', 'Women’s helpline'],
]
export const NEAR_ME = ['Public toilet', 'Hospital', 'Pharmacy', 'ATM', 'Petrol pump', 'EV charging station', 'Parking', 'Bus stop', 'Police station', 'Laundry', 'Luggage storage', 'Wheelchair accessible hotel']
export const PACK = {
  'Before you leave': ['ID card for hotel and island boat', 'Train or bus ticket saved offline', 'Driving licence for rentals', 'Room and taxi confirmed', 'Medicines and prescription'],
  'For temples': ['Clothes covering shoulders and knees', 'Dhoti or saree if you have a seva booked', 'Easy-to-remove footwear', 'Small notes for offerings'],
  'For beaches and ghats': ['Sunscreen and hat', 'Swimwear and towel', 'Grip shoes for falls', 'Reusable water bottle', 'Umbrella or raincoat from June to October'],
  'Going home': ['Taxi to station or airport booked', 'Leave Udupi 4 hours before a flight from Mangaluru', 'Checked the room for chargers', 'Local buys packed: saree, jasmine, banana chips', 'Rated the places you visited'],
}
