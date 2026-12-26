-- UDUPI DARSHANA: ADD YOUR OWN CONTENT
-- Copy ONE example, change the words between the quotes, and press Run. Keep the N before each quote (needed for Kannada).
-- If a word has an apostrophe, type it twice: N'St Mary''s'
-- After adding, open the /refresh page of the login address. It says what was read and what is wrong.

-- 1. PLACE.  type: beach, temple, church, mosque, jain, heritage, nature, view, museum, family
--    lat and lng: in Google Maps, right-click the place and click the numbers to copy them. Without them it is not used in trip plans.
INSERT INTO dbo.content (kind, type, name, name_kn, about, story, tip, taluk, lat, lng, photo, photo_by)
VALUES (N'place', N'beach', N'Name of the place', N'ಕನ್ನಡ ಹೆಸರು', N'One short line about it.', N'The full story in a few sentences.', N'One useful tip.', N'Udupi', 13.3500, 74.7000, NULL, NULL);

-- 2. EVENT.  type: festival, kambala, show.  Dates are year-month-day. An event leaves the app by itself when it is over.
INSERT INTO dbo.content (kind, type, name, area, date_from, date_to, when_text, about, website)
VALUES (N'event', N'festival', N'Name of the event', N'Village or temple', '2027-02-10', '2027-02-12', N'6 pm to 10 pm', N'What happens there.', NULL);

-- 3. TRADITION.  type: festival, daiva, stage, village, craft
INSERT INTO dbo.content (kind, type, name, name_kn, about, story, when_text, area, tip)
VALUES (N'tradition', N'village', N'Name of the tradition', N'ಕನ್ನಡ ಹೆಸರು', N'One short line.', N'The full story.', N'August', N'Where it is seen', N'How a visitor should behave.');

-- 4. FOOD.  type: tiffin, leaf, sea, sweet.  diet: veg, non-veg, seafood.  area: where to try it
INSERT INTO dbo.content (kind, type, name, name_kn, about, story, diet, area)
VALUES (N'food', N'tiffin', N'Name of the dish', N'ಕನ್ನಡ ಹೆಸರು', N'One short line.', N'How it is made.', N'veg', N'Restaurants around Car Street');

-- 5. HOTEL, RESORT, HOMESTAY, RESTAURANT, TAXI and so on.
--    kind: hotel, resort, homestay, apartment, restaurant, taxi, auto, selfdrive, bike,
--          kayak, boat, houseboat, surf, water, camp, walk, driverguide, office
--    price is the starting price in rupees.
--    photo is a link that starts with https:// (NULL if there is none). lat and lng put it in Near me (NULL if you do not know).
INSERT INTO dbo.content (kind, name, area, taluk, about, phone, whatsapp, website, price, photo, lat, lng)
VALUES (N'homestay', N'Name of the homestay', N'Malpe', N'Udupi', N'One short line.', N'9800000000', N'9800000000', NULL, 1800, NULL, 13.3500, 74.7050);

-- SEE EVERYTHING YOU ADDED
SELECT * FROM dbo.content ORDER BY id DESC;

-- CHANGE A ROW (use its id from the list)
-- UPDATE dbo.content SET price = 2000, about = N'New words' WHERE id = 5;

-- HIDE A ROW, or show it again with show = 1
-- UPDATE dbo.content SET show = 0 WHERE id = 5;

-- CORRECT SOMETHING THAT CAME WITH THE APP: add a row with exactly the same name. The boxes you fill replace the old words.
-- INSERT INTO dbo.content (kind, name, phone) VALUES (N'hotel', N'Hotel Prakash', N'9800000000');

-- REMOVE SOMETHING THAT CAME WITH THE APP: same name, show = 0.
-- INSERT INTO dbo.content (kind, name, show) VALUES (N'hotel', N'Hotel Prakash', 0);

-- ANOTHER DISTRICT, later: add region = N'mysuru' to the rows. The Udupi app shows only udupi.
