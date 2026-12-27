// Real businesses with public contact details. Only the business name, village and booking number are kept.
// src: T = Udupi Tourism (Government of Karnataka) register, read on 23 December 2026. W = the business's own website. D = public listing page.
// Nothing here is a recommendation. Owners can ask to be changed or removed; live entries from the admin page are added on top.
const B = (group, type, name, area, about, phone = '', wa = '', web = '', src = 'W', rooms = 0) => ({ id: type + '-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + (phone ? phone.slice(-3) : ''), group, type, name, area, about, phone, wa, web, src, rooms })
export const GROUPS_GO = [
  { id: 'stay', name: 'Stay and eat', kn: 'ವಾಸ, ಊಟ', cover: 'hasta-shilpa', lead: 'Hotels, beach resorts, homestays, service apartments and restaurants', types: [['hotel', 'Hotels'], ['resort', 'Resorts'], ['homestay', 'Homestays'], ['apartment', 'Service apartments'], ['food', 'Restaurants']] },
  { id: 'drive', name: 'Ride and drive', kn: 'ಪ್ರಯಾಣ', cover: 'ride-auto', lead: 'Taxi, auto, bus, self-drive car, scooter and bike', types: [['taxi', 'Taxi'], ['auto', 'Auto and bus'], ['selfdrive', 'Self-drive car'], ['bike', 'Scooter and bike']] },
  { id: 'play', name: 'Things to do', kn: 'ಸಾಹಸ', cover: 'play-para', lead: 'Kayaks, houseboats, river boats, surf lessons and beach sports', types: [['kayak', 'Kayaking'], ['boat', 'Boat rides'], ['houseboat', 'Houseboats'], ['surf', 'Surfing'], ['water', 'Beach sports'], ['camp', 'Tent stays'], ['yoga', 'Yoga and wellness']] },
  { id: 'guide', name: 'Local guides', kn: 'ಮಾರ್ಗದರ್ಶಿ', cover: 'barkur', lead: 'People who grew up here and know the stories', types: [['walk', 'Walks and stories'], ['driverguide', 'Driver guides'], ['office', 'Tourist office']] },
]
const T = 'https://www.udupitourism.com'
const FIXED = [
  B('stay', 'hotel', 'Samanvay Luxury Boutique Hotel', 'Kinnimulki, Udupi', 'Boutique hotel near Krishna Matha, with a pool and restaurant.', '9448011111', '', 'https://www.samanvayudupi.com/'),
  B('stay', 'hotel', 'The Ocean Pearl', 'Kadiyali, Udupi', 'Upscale hotel in the middle of town.', '08202508800', '918202508800', 'https://theoceanpearl.in/udupi/'),
  B('stay', 'hotel', 'The Ocean Pearl Times Square', 'Kunjibettu, Udupi', 'City hotel joined to the Times Square mall.', '08204003800', '918204003800', 'https://www.theoceanpearl.in/timessquare/'),
  B('stay', 'hotel', 'Country Inn and Suites by Radisson', 'Manipal', 'International chain hotel near the district offices.', '08202701600', '', 'https://www.radissonhotels.com/en-us/hotels/country-inn-manipal'),
  B('stay', 'hotel', 'Fortune Valley View', 'Madhav Nagar, Manipal', 'Hotel on the edge of the plateau, with a pool.', '08203500600', '', 'https://fortunehotels.in/manipal-fortune-inn-valley-view.dh.10'),
  B('stay', 'hotel', 'Hotel Madhuvan Serai', 'Tiger Circle, Manipal', 'Mid-range hotel close to the university.', '7829901250', '', 'https://www.hotelmadhuvanserai.com/service/contact-us'),
  B('stay', 'hotel', 'Hotel Tranquil', 'Vidyaratna Nagar, Manipal', 'City hotel on the Manipal road.', '7406165885', '', 'https://hoteltranquilmanipal.com/', 'T'),
  B('stay', 'hotel', 'Kediyoor Hotel', 'Service bus stand, Udupi', 'Long-running family hotel beside the bus stand.', '08202508145', '', 'https://kediyoorhotels.com/'),
  B('stay', 'hotel', 'Hotel Manipal Inn', 'NH 66, Bannanje, Udupi', 'Highway hotel with two restaurants.', '9371194556', '', 'https://www.essentiahotels.in/', 'T'),
  B('stay', 'hotel', 'Hotel Swadesh Heritage', 'Maruthi Veethika, Udupi', 'Close to the temple square.', '9448124468', '', 'https://www.hotelswadesh.com/', 'T'),
  B('stay', 'hotel', 'Hotel Ambika International', 'Byndoor railway station', 'Handy for Kollur and the northern beaches.', '7259764567', '', 'https://hotelambikainternational.in/', 'T'),
  B('stay', 'hotel', 'Hotel Prakash', 'Anantha Shayana, Karkala', 'Simple town hotel with a restaurant.', '9632826562', '', '', 'T'),
  B('stay', 'hotel', 'Vardhaman Dhanshala Residency', 'Near Gommateshwara hill, Karkala', 'A short walk from the statue.', '9845082417', '', '', 'T'),
  B('stay', 'hotel', 'Akshay Comforts', 'Malpe', 'Rooms on Bapu Thota Road.', '9886341142', '', '', 'T'),
  B('stay', 'hotel', 'Coral Comforts', 'Malpe', 'Rooms near the post office.', '9632699379', '', '', 'T'),
  B('stay', 'hotel', 'Vyavahar Lodge', 'Kanakadasa Road, Udupi', 'Budget rooms beside the Krishna Matha.', '9845248891', '', '', 'T'),
  B('stay', 'resort', 'Paradise Isle Beach Resort', 'Malpe Beach', 'Large beachfront resort with a pool and spa.', '7847800800', '', 'https://www.theparadiseisle.com/'),
  B('stay', 'resort', 'Sai Radha Heritage', 'Kaup', 'Beach resort between Kaup and Uchila.', '9243310505', '', '', 'T'),
  B('stay', 'resort', 'Sai Vishram Beach Resort', 'Dombe, Byndoor', 'Quiet cottages near Someshwara beach.', '8861302296', '', 'https://ewaproperties.in/listing/sai-vishram-beach-resort', 'T'),
  B('stay', 'resort', 'Uva Meridian Bay Resort and Spa', 'Koteshwara, Kundapura', 'Resort with a spa and large lawns.', '9448375511', '', 'https://www.meridianbayresort.com/', 'T'),
  B('stay', 'resort', 'Uva Sands Resort', 'Beejadi, Kundapura', 'Small beach resort.', '9611600281', '', '', 'T'),
  B('stay', 'resort', 'Coqueiros Beach Cottages', 'Kodi beach, Koteshwara', 'Six wooden cottages by the sand.', '8123911781', '', 'https://coqueirosbeachcottages.com/'),
  B('stay', 'resort', 'The Ocean Beach Resort', 'Kaup beach', 'Near the lighthouse.', '9663139889', '', '', 'T'),
  B('stay', 'resort', 'Thonse Par Beach Resort', 'Malpe beach road', 'Beachside rooms at Malpe.', '9740570822', '', '', 'T'),
  B('stay', 'resort', 'Eagle Resort', 'Vadabandeshwara, Malpe', 'Close to Malpe beach.', '9902195054', '', '', 'T'),
  B('stay', 'resort', 'Denta Resort', 'Beejadi, Kundapura', 'Resort near Beejadi beach.', '9448375511', '', 'https://hoteldenta.com/', 'T'),
  B('stay', 'resort', 'Swarna Green Valley Resort', 'Puthige bridge, Perdoor', 'Green riverside resort inland.', '9844179731', '', 'https://swarnagreenvalley.com/', 'T'),
  B('stay', 'resort', 'Kanasu Resort', 'Kukkehalli', 'Village resort north of Manipal.', '9481753689', '', 'https://kanasuresort.com/', 'T'),
  B('stay', 'resort', 'Tin Ton Resort', 'Thombattu, Goliyangadi', 'Forest-side resort near the Varahi river.', '9481672769', '', '', 'T'),
  B('stay', 'homestay', 'Mahamaya Homestay, Kaipunjal', 'Ulliyaragoli Beach Road, Kaipunjal, Kaup', 'Two-bedroom house in a garden near the beach, for up to 6 guests. Vegetarian only.', '9448357347', '919448357347', '', 'L'),
  B('stay', 'homestay', 'Mahamaya Homestay, Katapadi', 'Katapadi, Kaup', 'Homestay near Mattu and the Shankarapura jasmine fields.', '9448357347', '919448357347', '', 'L'),
  B('stay', 'homestay', 'Mahamaya Homestay, Udupi', 'Udupi', 'Homestay in Udupi town.', '9448357347', '919448357347', '', 'L'),
  B('stay', 'homestay', 'Greenland Waterfront', 'Chakra bridge, near Maravanthe', 'Riverside homestay with kayaks for guests.', '9449507266', '919449507266', 'https://www.greenlandwaterfront.in/'),
  B('stay', 'homestay', 'Oasis Beach House', 'Kodi Bengre', 'Beach house on the sandspit.', '9845230886', '', 'https://www.oasisbeachhouse.in/', 'T'),
  B('stay', 'homestay', 'Nilaya Stays', 'Yermal, Kaup', 'Stay near Yermal beach.', '9870601813', '', 'https://nilayastays.com/', 'T'),
  B('stay', 'apartment', 'Manish Luxurious Serviced Apartments', 'Manipal', 'Furnished flats for longer stays.', '08204299996', '', '', 'D'),
  B('stay', 'apartment', 'Manipal Atalia Service Apartments', 'Vidyaratna Nagar, Manipal', 'Flats with balcony and parking.', '', '', 'https://www.ixigo.com/hotels/manipal-atalia-service-apartments-in-udupi-35081-d', 'D'),
  B('stay', 'apartment', 'Solandis Service Apartment', 'Udupi', 'Eight apartments, some with several bedrooms.', '', '', 'https://www.hotels.com/ho3680240448', 'D'),
  B('stay', 'apartment', 'Bella Vista Extended Stay', 'Hoode, near Delta beach', 'Self-contained stay by the beach.', '9187089909', '', '', 'T', 1),
  B('stay', 'apartment', 'Arya Studio Stays', 'Gundibail, Udupi', 'Studio rooms in town.', '8722279979', '', '', 'T', 2),
  B('stay', 'food', 'Mitra Samaj', 'Car Street, Udupi', 'Goli baje, buns and masala dosa. Vegetarian.', '9880199678', '', '', 'D'),
  B('stay', 'food', 'Woodlands', 'Near Krishna Matha, Udupi', 'Vegetarian meals and tiffin.', '9590176333', '', '', 'D'),
  B('stay', 'food', 'Diana', 'Jodukatte, Udupi', 'Home of gadbad ice cream.', '08202520505', '', '', 'D'),
  B('stay', 'food', 'Thimmappa Fish Hotel', 'Adi Udupi, Malpe road', 'Fish meals and tawa fry, busy at lunch.', '', '', '', 'D'),
  B('stay', 'food', 'Shetty Lunch Home', 'Kundapura', 'Known for chicken ghee roast.', '', '', '', 'D'),
  B('stay', 'food', 'Forever Family Restaurant', 'Nitte, Karkala road', 'Family restaurant on the Karkala road.', '9480064209', '', 'https://www.ratnaforever.com/', 'T'),
  B('stay', 'food', 'Udupi Rasoi and Viraasat', 'Hotel Manipal Inn, Udupi', 'Two restaurants under one roof.', '9371194556', '', 'https://www.essentiahotels.in/', 'T'),

  B('drive', 'taxi', 'Veerabadra Travels', 'Manipal and Udupi', 'Running since 2010, day and night.', '9481340540', '919481340540', 'https://www.veerabadratravels.in/'),
  B('drive', 'taxi', 'Reeta Travels', 'Car Street, Udupi', 'Airport, local and outstation cabs.', '9611196793', '919611196793', 'https://www.reetatravels.com/'),
  B('drive', 'taxi', 'White Cabs', 'Manipal', 'Airport drops, temple tours and local rides.', '9448012378', '919448012378', 'https://www.whitecabsmanipal.in/'),
  B('drive', 'taxi', 'EazyRide Cab', 'Udupi to Manipal road', 'Owner-run cabs. Cash or UPI.', '6361184867', '916361184867', 'https://eazyridecab.com/taxi-service-udupi.html'),
  B('drive', 'taxi', 'Mahakali Travels', 'Near KMC, Manipal', 'Taxi at any hour, with WhatsApp booking.', '9482968811', '919482968811', 'https://mahakalitravel.in/'),
  B('drive', 'taxi', 'Udupi Manipal Travels', 'Near KMC, Manipal', 'Sedan, SUV, Innova and tempo traveller.', '9845214196', '919845214196', 'https://udupimanipaltaxi.in/local-taxi-udupi'),
  B('drive', 'taxi', 'Atharv Cabs', 'Udupi and Manipal', 'Sightseeing days and airport transfers.', '9900984841', '919900984841', 'https://www.atharvcabs.in/udupi-sightseeing-cab'),
  B('drive', 'taxi', 'Vishnu Travels', 'Udupi', 'Local and outstation taxi.', '9535325362', '919535325362', 'https://udupitaxivishnutravels.com/reliable-taxi-services-in-udupi/'),
  B('drive', 'auto', 'Uber', 'Udupi and Manipal', 'Book in the app. Fewer rides late at night.', '', '', 'https://www.uber.com/global/kn/r/cities/udupi-karnataka-in', 'D'),
  B('drive', 'auto', 'Auto stand, service bus stand', 'Udupi town', 'Ask for the meter or agree the fare first.', '', '', '', 'D'),
  B('drive', 'auto', 'Auto stand, Tiger Circle', 'Manipal', 'Autos wait here through the day.', '', '', '', 'D'),
  B('drive', 'auto', 'City buses to Malpe and Manipal', 'City bus stand, Udupi', 'Frequent and cheap. Pay the conductor.', '', '', '', 'D'),
  B('drive', 'selfdrive', 'TransRentals', 'Udupi, Manipal and the airport', 'Hatchbacks to SUVs, brought to you.', '', '', 'https://transrentals.in/self-drive-car-rentals/udupi'),
  B('drive', 'selfdrive', 'Compare local owners on Justdial', 'Udupi and Manipal', 'About 25 local self-drive rentals with reviews.', '', '', 'https://www.justdial.com/Udupi/Car-Rental-For-Self-Driven-in-Manipal/nct-11276270', 'D'),
  B('drive', 'bike', 'Royal Brothers', 'Udupi and Manipal', 'Activa, Jupiter, Royal Enfield and more.', '08045309747', '919019595595', 'https://www.royalbrothers.com/udupi-manipal/bike-rentals'),
  B('drive', 'bike', 'ONN Bikes', 'Udupi', 'Scooters and bikes by the day or month.', '', '', 'https://onnbikes.com/bike-rental-udupi'),
  B('drive', 'bike', 'IndiaRides', 'End Point Road, Manipal', 'Geared and gearless two-wheelers, 9 AM to 10 PM.', '9540435616', '', 'http://www.indiarides.com/', 'D'),

  B('play', 'kayak', 'Kadal Adventures Centre', 'Thottam beach, Malpe', 'Kayaks, stand-up paddle boards and SUP yoga.', '9217663010', '', '', 'T'),
  B('play', 'kayak', 'Rajesh Suvaris kayaking', 'Shambhavi river, Hejamady', '25 kayaks at Chennaya Kudru.', '9945423206', '', '', 'T'),
  B('play', 'kayak', 'Sachin Naik kayaking', 'Hejamady, Kaup', '40 kayaks, good for groups.', '9845057788', '', '', 'T'),
  B('play', 'kayak', 'Heroor mangrove kayaks', 'Hanging bridge, Heroor, Brahmavar', 'Paddle the Madisalu stream.', '9880958195', '', '', 'T'),
  B('play', 'kayak', 'Raghavendra Naik kayaking', 'Swarna river, Padutonse', 'Kayaks and a small tourist boat.', '9845645575', '', '', 'T'),
  B('play', 'kayak', 'Habibulla Saheb kayaking', 'Swarna river, Hoode', 'Kayaks and a small tourist boat.', '9901083803', '', '', 'T'),
  B('play', 'kayak', 'Richard Machado kayaking', 'Papanashini river, Udyavar', 'Four kayaks on a quiet river.', '8310566180', '', '', 'T'),
  B('play', 'boat', 'Kodi Sea Walk boats: Ajith', 'Kodi, Kundapura', 'Ride on the Panchagangavali river.', '9535391758', '', '', 'T'),
  B('play', 'boat', 'Kodi Sea Walk boats: Bharath Kumar', 'Kodi, Kundapura', 'Two boats beside the sea walk.', '8655758152', '', '', 'T'),
  B('play', 'boat', 'Kodi Sea Walk boats: Gururaj Kharvi', 'Kodi, Kundapura', 'River boat ride.', '8880180182', '', '', 'T'),
  B('play', 'boat', 'Kodi Delta boats: Shashidhara Bangera', 'Kodi Delta beach, Kundapura', 'Ride where the river meets the sea.', '9900894214', '', '', 'T'),
  B('play', 'boat', 'Seeta backwater boat: Manoj Kanchan', 'Salikeri, Brahmavar', 'Quiet backwaters of the Seeta river.', '9880840690', '', '', 'T'),
  B('play', 'boat', 'Kanchugodu shore boat: Nagaraj Kharvi', 'Hosadu, near Trasi', 'Boat from the shore near Maravanthe.', '9980330205', '', '', 'T'),
  B('play', 'houseboat', 'Panchajanya Cruise', 'Manipal office', 'Houseboat on the backwaters.', '9972933167', '', '', 'T'),
  B('play', 'houseboat', 'Thirumala Cruise', 'Kodi Bengre', 'Houseboat from the delta.', '9901412360', '', '', 'T'),
  B('play', 'houseboat', 'River Mist', 'Hoode', 'Houseboat on the Swarna.', '7019809142', '', '', 'T'),
  B('play', 'houseboat', 'Gangothri Holidays Cruise', 'Gangolli, Kundapura', 'Houseboat near the five-river estuary.', '9341049444', '', '', 'T'),
  B('play', 'houseboat', 'Amit Pujari houseboat', 'Edabettu, Kallianpur', 'Houseboat on the Swarna.', '9986874352', '', '', 'T'),
  B('play', 'surf', 'Kadal Adventures surf school', 'Thottam beach, Malpe', 'Surfing, SUP, body and skim boarding.', '9217663010', '', '', 'T'),
  B('play', 'surf', 'Walk On Water Surf School', 'Hejamady beach', 'Lessons with ten boards.', '7624887694', '', '', 'T'),
  B('play', 'surf', 'Sachin Naik surfing', 'Hejamady', '30 boards, good for groups.', '9845057788', '', '', 'T'),
  B('play', 'surf', 'Mantra Surf Club', 'Mulki, 30 km south', 'India’s first surf camp, teaching since 2004.', '8310384842', '', 'https://logout.world/tours/stand-up-paddle-courses'),
  B('play', 'water', 'Ocean Adventures', 'Malpe beach', 'Island boat, parasailing, jet ski and banana boat.', '', '', T + '/services/water-sports', 'T'),
  B('play', 'water', 'Swacham Water Adventures', 'Kaup beach', 'Round boat, jet ski, parasailing and sand bikes.', '', '', T + '/services/water-sports', 'T'),
  B('play', 'camp', 'Bengre tents: Raghavendra Naik', 'Bengre, Padutonse', 'Tents close to the river mouth.', '9845645575', '', '', 'T'),
  B('play', 'camp', 'Hejamady tents: Sachin Naik', 'Hejamady, Kaup', 'Tents near the surf beach.', '9845057788', '', '', 'T'),

  B('play', 'yoga', 'SHRF Yoga Bana', 'Moodu Giliyaru, Kota', 'Yoga, meditation, Ayurveda and nature cure around the Vivekananda statue. Rooms and one-week programs.', '9606031231', '', 'https://www.shrfyoga.com/'),

  B('guide', 'walk', 'Udupi beyond the tourist trail', 'Udupi and Malpe', 'Temple, island and fish harbour with a local storyteller.', '', '', 'https://www.airbnb.co.in/experiences/7315975', 'D'),
  B('guide', 'walk', 'Temples, island and adventure', 'Udupi and Malpe', 'A day with a host from the coastal community.', '', '', 'https://www.airbnb.co.in/experiences/7315942', 'D'),
  B('guide', 'walk', 'Manipal heritage trail', 'Manipal', 'Museum, End Point and lake with a storyteller.', '', '', 'https://www.airbnb.co.in/experiences/7305423', 'D'),
  B('guide', 'walk', 'Anil S, approved guide', 'Mangaluru, covers Udupi', 'Says he is approved by the Ministry of Tourism.', '', '', 'https://www.toursbylocals.com/tours/india/mangalore/tour-details/mangalore-city-heritage-tour-664d2395f7e596905bdee3bc', 'D'),
  B('guide', 'driverguide', 'Ram Tours and Travels', 'Manipal', 'Taxi with a driver who explains the sights.', '9108785440', '919108785440', 'https://ramtravelsmanipal.com/udupi.html'),
  B('guide', 'driverguide', 'Padmavathi Tours', 'Kalsanka, Udupi', 'Half-day and full-day temple circuits.', '9449230083', '919449230083', 'https://padmavathitours.com/packages'),
  B('guide', 'office', 'District Tourist Office', 'Rajatadri, Manipal', 'Ask for registered guides, permits and complaints.', '08202574868', '', T + '/contact-us', 'T'),
]
// Registered homestays: name | village | booking number | rooms
const HOMES = `Udupi taluk
Agm Homestay|Ambalpady|9686119806|3
Allus Riverside Family Homestay|Kalmady, Malpe|9844295137|2
Amala Beach Villa|Mattu|9845123124|3
Amma Homestay|Kola, Malpe|7760422618|2
Amma Homestay Thottam|Beach road, Thottam|9448327918|2
Amrutha Homestay|Thenkanidiyoor|9448677183|1
Ankitha|Malpe|7348953866|3
Anmol Homestay|Ambalpady|9845650345|2
Arasu|Padukere|9738221563|2
Ashirwad Beach Homestay|Gujjarbettu, Hoode|9945044793|2
Athithi Homestay|Kidiyoor|9880055339|3
Atithi Home Stay|Thottam, Malpe|9381029171|0
Avatar Sea Homestay|Kola, Malpe|9686387399|3
Back Water Homestay|Hoode|9148396906|5
Balakrishna Udupi Homestay|Santhekatte|9821025589|4
Beach at the White House|Hoode|9900937609|2
Bhairavi|Kemmannu|9880722921|2
Black Pepper Homestay|Manipura|7676560241|2
Blue Bay Luxury Homestay|Malpe|6364637070|4
Blue Heaven|Beach road, Malpe|7996065669|5
Castle Homestay|Ambalpady|8618570986|4
Chandramathi|Kunjibettu, Udupi|6360671324|2
Charming Guesthouse|Manipal|9901732374|3
Coasta Homestay|Thottam|6364774698|2
Coastal Hideout Family Cottages|Malpe beach road|9742506125|4
Deja Blue|Hoode|8123314222|6
Delamer|Kemmannu|9844995052|2
Delta Sixty Six Homestay|Kemmannu|9845213085|4
Dhoomavathi Retreat|Kola, Malpe|9481844253|5
Divya Homestay|Kemmannu|9972741773|2
Diya Homestay|Santhekatte|9945731221|3
Foreshore Beach Home|Thottam|9741080201|3
Galaxy|Badanidiyoor|9611073998|4
Gayathri Nest|Kuthpady|9743295679|6
Gintara Beach Homestay|Hoode|9845161737|3
Golden Beach Homestay|Malpe beach road|7795704604|5
Good Times|Thottam|9880103708|5
Gruham Malpe Homestay|Badanidiyoor|9731765920|5
Half Moon Homestay|Hoode|8050289777|5
Hangout|Honnappa Kudru|8904487897|4
Happy Homestay|Badanidiyoor|9008519974|3
His Grace Holiday Homestay|Thenkanidiyoor|8310510761|4
Horizon Homestay|Mattu|9845072344|2
House by the Bay|Padukudru|7718922227|4
Island Vista|Padukere, Malpe|9845084629|3
Jalaj Beach House|Padukere, Malpe|9845384879|4
Johns Castle|Kemmannu|9844994171|5
Karkera Family Homestay|Malpe|9448107611|6
Kinara Homestay|Thottam|8105831623|4
Krishna Kamala Heritage|Korangrapady|6362009299|3
Kudru Nest Homestay|Thimmanna Kudru, Kemmannu|9845645575|4
Leela’s Beach House|Padukere, Malpe|9742023005|3
Madonna Beach Homestay|Mattu beach|9844152697|5
Mahima|Church road, Thottam|8884363555|5
Mazville Medhaya|Thottam|8197681931|6
Mermaid’s Whisper Beach Villa|Mattu|9845243284|3
Morning Star|Kola, Malpe|7259529541|5
Ocean Breez|Thenkanidiyoor|9845145253|5
Ocean Eye Beach|Kola, Malpe|8310603354|3
Ocean Pearl Homestay|Kodi Bengre|9364134331|2
Palm De Peninsula|Padukudru|9880172284|5
Pancharathna Heritage Ooru Farmstay|Kodavoor|9590426656|3
Parnakuti|Manipal|9342759000|4
Radhe Beach Side Homestay|Thottam|9591834347|2
River Sea View|Pithrody, Udyavara|9535824263|4
Riverdale Homestay|Hoode|9449550620|5
Riverside Retreat|Kemmannu|9844994484|2
Rock N River|Kalmady, Malpe|9844989433|2
Saltwater Homestay|Gujjarbettu|9986179052|4
Seascape Home Stay|Thottam|9845182495|3
Silver Sands Home Stay|Thottam|9686272298|4
SKS Homestay|Ambalpady|6363968699|3
The Green Citadel Homes|Perdoor|9448842873|6
The Palm Island|Thimmanna Kudru|8105833101|2
Tranquil Homestay|Malpe|9008051416|3
Udupi Coral Homestay|Santhekatte|9900792308|3
Vanya Home Stay|Bengre|9611697566|5
Vika Vitha|Kola, Malpe|9964895564|4
Welcome Beach Homestay|Hoode|9008875550|2
Yashaswi Homestay|Manipal|8792128459|3
Kaup taluk
Blue Wave Homestay|Mattu|9964019260|2
Butterfly Homestay|Chandranagar|9901312967|5
Casa Sea Side|Muloor|9820733588|2
Chiradeep|Lighthouse ward, Kaup|9322295692|4
Gahandaksh Homestay|Yermal|9845083829|3
Golden Nest|Kaipunjal|9845400484|4
Kadala Homestay|Majoor|9980732547|4
Lahari|Yermal|9611283742|4
Light House Beach Homestay|Kaup lighthouse|9379946336|3
Mathruchaya Beach Homestay|Padubidri|9004256609|4
Namaste Homestay|Polipu, Kaup|7760775045|4
Padmaja Villa|Muloor|9980312320|3
RK Homestay|Mallar, Kaup|9740253477|5
Saagara Homestay|Kaup beach road|9901938589|2
Sagarika|Yermal|9448113305|4
Saheb Seaview Homestay|Padu, Kaup|8296365162|3
Seetha Home Stay|Yermal|9995426620|5
Suja Homestay|Padu, Kaup|9036440534|3
Suvarna Homestay|Padubidri|9844056841|5
The Blue Matsya|Kaup beach road|9820770427|2
The Rambagh Homestay|Padu, Kaup|9632548889|3
Tranquilla|Hejamady|7026296510|3
Udupi Homestay Hill Top Villa|Manipura|8050123132|3
Villa Nini|Uliyargoli|9448282455|5
White Waves|Yermal|9986141999|2
Brahmavara taluk
Almeida River View|Hangarakatte|6360258033|2
Barnes Homestay|Uppoor|9901271290|2
Blue Bell Homestay|Cherkady|9844046395|2
Coco Bay|Kodi Kanyana|9591220144|3
Csquare|Kodi Kanyana|9448955444|4
Girigiri Riverside Homestay|Heroor|8618403365|3
Hidden Heaven|Neelavara|9148065652|4
Island Nest|Baikady|9620274111|3
Kanasu Heritage|Havanje|9743292607|5
Lewis Paradise|Baikady|9448311963|3
Ournest Homestay|Mavina Kudru, Uppoor|9902897950|2
Pingara, the Village Retreat|Havanje|9663415848|4
Samanvi Delta Homestay|Kodi Bengre|9341197306|4
Seashine Homestay|Kodi Bengre|9901723920|2
Shetty’s Riverview Farm|Sasthana|9845523139|2
Silent River Homestay|Karje|6355489649|2
Souza Homestay|Uppoor|9980020654|3
Swarna River View|Abbanna Kudru|9242830302|5
The Heaven in River|Baikady|9901724784|4
Tiny Waves|Hangarakatte|9845670910|2
White Serenity Homestay|Hangarakatte|9886752008|2
Kundapura taluk
Alok Homestay|Hale Alive, Koteshwara|9844489017|1
Aqua Vista|Koravadi, Kumbhashi|8660679734|2
Aradhana Beach Front Home Stay|Koravadi, Kumbhashi|9902176305|5
Ashirwad|Kodi, Kundapura|9769186486|2
Bay Nest Beach House|Kumbhashi|9845121498|3
Beachcomber|Hale Alive, Koteshwara|9611798806|3
Delta Paradise|Kodi, Kundapura|9902415754|4
Gowri Farm Stay|Vakwadi|9448262220|2
Hegde Farm Stay|Vakwadi|9986085411|2
Manjusha Homestay|Vaderahobli, Kundapura|9326723028|2
Shri Balaji Homestay|Beejadi|9448505384|3
Siri Homestay|Idur, Kollur road|9591146123|3
Tatasth Beach Villa|Koravadi, Kumbhashi|9686260711|5
The Velika Homestay|Hale Alive, Koteshwara|8197795851|3
Uva Sands Homestay|Beejadi|9845295625|5
Waves Beach House|Kome, Thekkatte|9448548830|3
Byndoor taluk
Green Lagoon|Jadkal|8861317698|1
Kalavady Farmstay|Kalavady|9731258717|4
Lakshmi Vilas|Navunda|9036866716|1
Mathru Bhoomi|Mayyadi|9448502055|4
Pavan Homestay|Uppunda|9900144733|2
Praana Experience Homestay|Dombe, Paduvari|9920914437|2
Velvet Vines Homestay|Jadkal|7022043671|5
Karkala taluk
Angel Avenue|Karkala town|9980881076|4
Evergreen Farmhouse|Kadthala|8546867771|4
Laxani|Palli|9448487719|2
Mala Nature Stay|Mala|9008518960|1
Manaje Nature Stay|Ajekar|9900469745|3
Mannapaapu Mane|Mala|9964667000|4
Oma|Nitte|9108919115|5
Panchatattva Homestay|Inna|9448135396|5
Prakruthi|Kukkundoor|9738803977|2
Shrunga Shyamala Nature Village|Barady|8147487181|4
Hebri taluk
Adavi|Mudradi|9448547734|2
Ekkodlu Home Stay|Hebri|9448677777|3
Janmabhoomi|Seethanadi|8762724491|5
Monappa Estate|Chara|9243968632|5
Mutlupady Homestay|Muniyal|9448207968|2
Sangine Homestay|Mudradi|7026285481|2`
let taluk = ''
const homes = HOMES.split('\n').flatMap(l => { const [n, a, p, r] = l.split('|'); if (!a) { taluk = n.replace(' taluk', ''); return [] } return [{ ...B('stay', 'homestay', n, a, r > 0 ? `Registered homestay with ${r} ${r > 1 ? 'rooms' : 'room'}.` : 'Registered homestay.', p, '', '', 'T', +r), taluk }] })
const guess = a => /Karkala|Nitte/.test(a) ? 'Karkala' : /Kundapura|Koteshwara|Beejadi|Trasi|Maravanthe|Gangolli/.test(a) ? 'Kundapura' : /Byndoor/.test(a) ? 'Byndoor' : /Kaup|Hejamady|Yermal|Katapadi/.test(a) ? 'Kaup' : /Brahmavar/.test(a) ? 'Brahmavara' : 'Udupi'
const DIET = { 'Mitra Samaj': 'veg', Woodlands: 'veg', 'Thimmappa Fish Hotel': 'nonveg', 'Shetty Lunch Home': 'nonveg' }
export const DIRECTORY = [...FIXED.map(x => ({ ...x, taluk: guess(x.area), ...(DIET[x.name] ? { diet: DIET[x.name] } : {}) })), ...homes]
export const TALUK_GO = ['Udupi', 'Kaup', 'Brahmavara', 'Kundapura', 'Byndoor', 'Karkala', 'Hebri']
export const SRC = { T: 'Listed by Udupi Tourism', W: 'From their own website', D: 'From a public listing', L: 'Checked by our team' }
// Entries added in the admin page join the same groups.
const KIND = { stay: ['stay', 'hotel'], food: ['stay', 'food'], taxi: ['drive', 'taxi'], selfdrive: ['drive', 'selfdrive'], bike: ['drive', 'bike'], boat: ['play', 'boat'], guide: ['guide', 'walk'] }
export const fromLive = l => l.filter(b => KIND[b.kind]).map(b => ({ id: b.id, group: KIND[b.kind][0], type: KIND[b.kind][1], name: b.name, area: b.area, about: b.about || '', phone: b.phone || '', wa: (b.whatsapp || '').replace(/\D/g, ''), web: b.website || '', src: 'L', rooms: 0, taluk: guess(b.area), price: b.price_from, sponsored: b.sponsored }))
export const mobile = p => /^[6-9]\d{9}$/.test(p)
export const pretty = p => mobile(p) ? p.slice(0, 5) + ' ' + p.slice(5) : p.startsWith('080') ? '080 ' + p.slice(3, 7) + ' ' + p.slice(7) : p.startsWith('08') ? p.slice(0, 4) + ' ' + p.slice(4) : p
