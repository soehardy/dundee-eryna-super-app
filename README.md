# Dundee Eryna Super App 🩺🇲🇾🏴󠁧󠁢󠁳󠁣󠁴󠁿

A personalized, iPhone-ready Progressive Web App (PWA) crafted for **Alya Eryna**, a Malaysian medical student at the **University of Dundee / Ninewells Hospital, UK**.

## Features
- **Rose-Pink iPhone Layout** with Daylight Rose Blush & Rose Midnight Dark themes and a custom stethoscope-heart + crescent moon iOS Home Screen icon
- **Live GBP ↔ MYR Forex** — mid-market rate, bidirectional instant converter, 7D/30D/90D interactive chart, and transfer target alert
- **Live Dundee Prayer Times & Halal Guide** — Next Prayer countdown directly on the hero card (Shafi'i / Scotland high-latitude method), 6 daily times, Dundee Qibla compass (`121° ESE`), Mosques, Halal food & Asian groceries (Matthews Foods, Perth Rd, Hilltown)
- **Live Spot Markets & Interactive Charts** — Gold (`XAU`), Silver (`XAG`), `XRP`, `XLM`, `BTC`, `ETH` across `1D / 1W / 1M / 1Y` and `USD / GBP / MYR`, plus Malaysian **Gold RM/gram (999 & 916)**
- **Live Weather & Dual Clocks** — Dundee (windchill, rain chance, sunrise/sunset, 12h hourly & 5-day) vs Kuala Lumpur
- **Ninewells Med Hub** — Editable OSCE countdown, clinical rotation checklist, OSCE station/study timer (`8m / 25m / 5m`), and one-tap UK med links (BNF, Geeky Medics, MyDundee, Passmedicine, NICE, NHS Inform)
- **Dundee Bus & Rail** — Xplore Dundee Ninewells routes (`#22`, `#17`, `#28`, `#5`), Ember electric coaches (Edinburgh/Glasgow), and ScotRail
- **Dual-Currency Student Budget (£ / RM)** — Track monthly allowance & expenses in GBP or MYR synced to live FX
- **Live News Hub** — Curated **Dundee**, **UK & NHS**, and **Malaysia** headlines with search
- **SOS & Family Home** — Customizable Ayah/Ibu one-tap Call & WhatsApp, "Good Time to Call Malaysia?" status, UK `999`, NHS `111`, UoD Security, Ninewells, and High Commission of Malaysia London

## Installing on iPhone (Important Note on `.apk`)
iPhones run **iOS** and cannot open Android `.apk` files. Instead, once this app is hosted at an HTTPS URL (free on **Render**, **Google Cloud Run**, or **Railway**):
1. Send the HTTPS link to Alya via **WhatsApp**
2. Open the link in **Safari** on her iPhone
3. Tap **Share (↑)** → **Add to Home Screen** → **Add**
4. The cute rose-pink **Dundee Eryna** icon appears on her iPhone Home Screen and launches full-screen like a native app!

## Local Development
```bash
npm install
npm run build
npm start
# Open http://localhost:8080
```
