# ICBM: Immediate Consumption Business Model

> "Delivering Flavor at Terminal Velocity"

A comedic hackathon demo web app that parodies aerospace delivery systems. Watch your meal "launch" from the kitchen and track its dramatic flight path to your location with military-style HUD, countdown timers, and warning overlays.

*No actual missiles involved. We use bicycles.*

## Live Demo

**https://barnsley.vercel.app**

## Features

- Menu to select your payload (Burger, Fries, Coke) with quantity controls
- Real-time geolocation (with fallback to Austin, TX)
- Animated flight path on map
- Moving "payload" marker along the route
- Live countdown timer (T-XX seconds)
- Warning overlay at T-10 with "Red Light / Green Light" effect
- Confetti celebration on delivery
- Fully responsive design

## Local Development

```bash
# Install dependencies
npm install

# Start the server
npm start

# Open http://localhost:3000
```

No API keys needed.

## Deployment

Hosted on Vercel:

```bash
npx vercel --yes
```

Dashboard: https://vercel.com/rabrooks-projects/barnsley/settings

## Tech Stack

- Vanilla HTML/CSS/JavaScript (no frameworks)
- Leaflet + OpenStreetMap (free, no API key)
- CartoDB Voyager tiles
- Express.js (minimal server)

## Project Structure

```
.
├── server.js           # Express static file server
├── package.json        # Dependencies
├── README.md           # This file
└── public/
    ├── index.html      # Main HTML structure
    ├── app.js          # Application logic
    └── styles.css      # Styling
```

## Customization

### Change Launch Site

Edit `CONFIG.LAUNCH_SITE` in `public/app.js`:

```javascript
LAUNCH_SITE: { lat: YOUR_LAT, lng: YOUR_LNG }
```

### Change Default Target

Edit `CONFIG.DEFAULT_TARGET` in `public/app.js`:

```javascript
DEFAULT_TARGET: { lat: YOUR_LAT, lng: YOUR_LNG }
```

### Adjust Flight Duration

Edit `CONFIG.MISSION_DURATION_MS` in `public/app.js` (milliseconds):

```javascript
MISSION_DURATION_MS: 30000  // 30 seconds
```

## Troubleshooting

### Geolocation not working

- The app falls back to Austin, TX if geolocation fails
- Geolocation requires HTTPS in production (localhost is exempt)
- User must grant location permission when prompted

### Map tiles not loading

- Check your internet connection
- CartoDB tiles are free and don't require authentication

## License

MIT - Built for hackathon fun!
