# Udupi Darshana, a travel app for Udupi

Darshana is Sanskrit for seeing, or a holy sight. The logo is `public/logo.webp`, made from the photos listed in `src/data/emblem.json` and shared under CC BY-SA 4.0. App icons and splash screens are in `assets/`. Check the name with a trademark search before launch. The internal app id is `in.udupidarshana.app`; it can never change after the first store upload.

One codebase for the website, the Android app and the iOS app, with a database and a staff "control room".

## How it stays up to date without anyone looking after it

Every hour GitHub runs `robot/run.mjs`, writes `src/data/live.json`, rebuilds the website and puts it online. The website and both phone apps read that file when they open, when they come back to the front, and every ten minutes while open. No database, no admin page.

| Source | What it gives |
| --- | --- |
| udupitourism.com festivals and events | The district's own dated list. It overrides our dates |
| News Karnataka (Udupi), Udupi Times, Mangalorean feeds | New events with a date in the text, closures, postponements, headlines. Crime, deaths and politics are filtered out |
| NDMA alerts | Official weather warnings that name Udupi or the coast |
| Open-Meteo | Temperature, rain, wave height. Free for non-commercial use only: get a paid plan or remove it before earning money from the app |

Rules are in `robot/read.mjs`, tests in `tests/robot.test.js`. If a source fails, its last good answer stays. If one is silent for two days, GitHub emails the owner. Business websites are checked daily; a site gone for three days loses its button. Events that appear only on Facebook, Instagram, posters or by word of mouth are not found. Phone numbers, taxi prices, places, stories and dishes are written in the code and do not refresh.

## Login and saved trips on SQL Server

Everything works without a login. With one, a person's trips and saved places open on every device. There are three ways in, and each appears only when its settings are filled in: Google, a code by SMS to an Indian mobile number, and a code by email. There are no passwords. `hosting/accounts.js` is the login server, `google.js` and `sms.js` the two services, `sqlserver.js` the database part, `tables.sql` the tables, which the server makes by itself on first start.

1. **Database.** In the Azure portal create a "SQL Database" with the free offer, region Central India. Authentication: SQL. Networking: public endpoint, and add the address of your hosting to the firewall. **On Amazon** instead: RDS, SQL Server Express Edition, region Mumbai, public access on, and the address of your hosting allowed on port 1433 in the security group; the server makes the database `DB_NAME` by itself. Any other SQL Server 2016 or newer works too. Settings: `DB_SERVER`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`.
2. **Google login (free).** In Google Cloud, Google Auth Platform > Clients, make a client of type Web application. Authorized JavaScript origins: your website, and `https://YOUR-NAME.github.io` if you use GitHub Pages. Setting: `GOOGLE_CLIENT_ID`.
   **Mobile code (optional, costs money per SMS).** Register the business, sender name and message on a DLT portal, then make an MSG91 account and an OTP template. Settings: `SMS_KEY`, `SMS_TEMPLATE`, and `SMS_DAILY_LIMIT` (300 a day unless you set it).
   **Email code (optional).** A mailbox on your hosting. Settings: `MAIL_HOST`, `MAIL_USER`, `MAIL_PASSWORD` (`MAIL_PORT` is 465 unless you set it).
3. Type all settings in the hosting panel, under the Node.js app's environment variables. Type them there only; never put them in this project or on GitHub.
4. Restart and open `/health`: it says `"database":"ok"`, and `set` or `ok` beside each way of logging in. Until then the website runs normally with no login.
5. Put the website address in `src/config.js`, so the Android and iPhone apps and GitHub Pages use the same login.

Every change to this part is checked on a real, throw-away SQL Server by the workflow "Login on a real SQL Server".

## Go live on Hostinger (or any Node.js hosting)
`npm run hosting` makes `../udupi-darshana-hostinger.zip`: the website plus the robot in one small Node.js app (`hosting/server.js`). Create the subdomain `udupi.mahamayahomestays.cloud` as its own website, choose Web app > Upload your files, preset Express, entry file `server.js`, Node 22 or 24, no build command. The list refreshes hourly while the site is awake, and on the first visit when it was asleep. `/health` shows when each source last answered. Build with another address by setting `VITE_SITE_URL` first.

Android without GitHub: `scripts/Build-Android-App.bat`, inside the ready-made `udupi-android-build` folder, uses the Java in Android Studio.

### Maps
Maps inside the app are Google's own. They work without a key through Google's share map. For the official, free Maps Embed API, create a key in Google Cloud, allow only that API and your website address, and save it as the secret `VITE_GOOGLE_MAPS_KEY`.

## Go live on GitHub Pages instead
1. Create a **public** GitHub repository named `udupi-darshana` and push this folder to `main`.
2. Settings > Pages > Source: **GitHub Actions**. Actions > "Website and live events" > Run workflow. The address is `https://YOUR-NAME.github.io/udupi-darshana/`.
3. Optional, Settings > Secrets and variables > Actions > Variables: `CONTACT_EMAIL` (only to change the address on the privacy page), `SITE_URL` (your own domain, ending with `/`).

GitHub Pages may not be used mainly to run a business or shop, and has a soft limit of 100 GB a month. Move to paid hosting before charging fees or running a big campaign.

**Android.** The workflow "Android and iPhone apps" builds a test app: on a phone open `https://github.com/YOUR-NAME/udupi-darshana/releases/tag/test`. For the Play Store make a key once on your own computer and keep it in two safe places:

    keytool -genkeypair -v -keystore udupi.jks -alias udupi -keyalg RSA -keysize 2048 -validity 10000

Save it as text in the secret `ANDROID_KEY` (PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("udupi.jks")) | Set-Clipboard`) and its password in `ANDROID_KEY_PASSWORD`. The next run makes `udupi-darshana-play-store`, the file Play Console asks for.

**iPhone.** No Mac needed. With an Apple Developer membership, create the app in App Store Connect with bundle id `in.udupidarshana.app`, then an App Store Connect API key with the Admin role. Add secrets `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_ISSUER_ID`, `APPLE_KEY_P8`. The next run sends the app to TestFlight.

## What is ready and what is not

| Part | State |
| --- | --- |
| Website and all features | Built; checked feature by feature in a browser at phone, tablet and desktop sizes |
| Robot | Rules tested on samples shaped like the real pages of 24 December 2026. First real run happens on GitHub |
| Android and iPhone apps | Projects ready. First compiled on GitHub; the store steps need your accounts |
| Login and saved trips | Built and tested; needs your database, mailbox and settings (above) |
| Booking desk and control room | Optional, switched off. Sections 1 to 3 below, only for a team that will answer requests |
| Photos and films | 507 real photographs and four short films (`public/film`) from Wikimedia Commons, credited in the app under Photo credits. The lead photo of each page is 1600 px and the opening photos 2400 px. Keep that page: the licences require it |
| Travel | `src/data/directory.js`: about 260 real stays, restaurants, rides, activities and guides with website, call and WhatsApp buttons. Homestays, resorts, kayaks and boats come from the public Udupi Tourism register (read 23 December 2026). Re-check numbers every few months;  |
| Traditions | One mixed list, never sorted or filtered by religion or caste (`MIXED` in `src/data/culture.js`). Have members of each community check the pages about them before launch. |
| Photo captions | `src/data/captions.js` marks photos taken outside the district and photos lent from a related place. |
| Stories | Known-for lines, legends, facts and links for all 123 places, traditions and communities. Written from general knowledge and encyclopedia articles; ask a local historian to review |
| Facts, prices, pins, Kannada and Hindi | Starter content. Needs a field check and a native editor |
| Online payment | Not included. Requests are collected; partners quote and confirm |

## 1. Run it on your computer
Install Node 24 or newer, then:

    npm install
    npm run dev

Open the address it prints. It works without any keys; booking requests stay on the device.

## 2. Set up the database (about 15 minutes)
1. Create a project at supabase.com. Choose the Mumbai region.
2. In the SQL editor run, in order: `supabase/migrations/001_schema.sql`, `002_supabase_only.sql`, then `supabase/seed.sql`.
3. In Authentication, turn off public sign-ups. Add your own user with an email and a strong password.
4. Make yourself administrator (use the user's id from the Authentication page):

       insert into staff (user_id, name, role) values ('PASTE-USER-ID', 'Your name', 'admin');

5. Copy `.env.example` to `.env`. Paste the project URL and the **anon** key. Never use the service_role key here.
6. Run `npm run dev` and open `/admin.html`.
7. Schedule the 180-day deletion of requests: enable `pg_cron`, then `select cron.schedule('purge','0 3 * * *','select public.purge_old_enquiries()');`

Roles: `admin` does everything, `editor` edits content and answers requests, `live` is a race-day volunteer who can change live details only and cannot see any traveller's data.

## 3. Google Maps (optional)
Every place already opens Google Maps for directions without a key. For a Google map inside the app, create a key for the Maps JavaScript API, restrict it to your website, set a daily limit, and add it as `VITE_GOOGLE_MAPS_KEY`. Phone apps need `https://localhost` and `capacitor://localhost` allowed on that key, or a separate key.

## 4. Before the public launch
- [ ] Visit or ring to confirm the main places, times and phone numbers
- [ ] Add photos and videos you own or have written permission for
- [ ] Get consent for anything showing a daiva ritual or a private shrine
- [ ] Native review of Kannada and Hindi
- [ ] Have the privacy page read by a lawyer
- [ ] Open-Meteo weather: its free service is for non-commercial use. Buy a plan or switch provider if you earn from the app
- [ ] Security audit and accessibility review (compulsory for an official government app)
- [ ] Test on a low-cost Android phone on a weak signal at Malpe

## Adding or replacing photos
Put pictures in `photos/`, named after the place or tradition (for example `kambala.jpg`), add a line in `photos/credits.csv`, then run `npm run photos`. That command rebuilds the whole set from the `photos/` folder.

## Commands
`npm test` checks the code and runs every test. `npm run robot` reads the live sources once. `npm run seed` rebuilds `supabase/seed.sql` from `src/data`. `npm run sync` builds and copies the site into both phone projects.
