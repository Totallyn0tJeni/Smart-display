# Smart Home Display

A touchscreen dashboard for a Raspberry Pi 5. It shows the time, a photo slideshow, my calendar, what's playing on Spotify, the local weather and a focus timer, and it controls a colour light wired to the Pi. Everything sits on frosted-glass cards so it looks good on a desk or a wall.

I built it with React and TypeScript for the screen, a Node.js server for the data, and a small Python program that drives the Raspberry Pi's pins.

<!-- PHOTO PLACEHOLDER: add a photo of the display running on the Raspberry Pi here.
     Save it as docs/photos/display-front.jpg, then replace this comment with:
     ![The Smart Home Display running on a Raspberry Pi touchscreen](docs/photos/display-front.jpg) -->

> **Photo coming soon:** the display running on the Raspberry Pi touchscreen.

<!-- VIDEO PLACEHOLDER: record a 30-second video of the display. Drag the video file into
     the GitHub editor for this page (GitHub uploads it and gives you a link), then replace
     this comment and the line below with that link. -->

> **Video coming soon:** a 30-second clip of the display in use.

## What it does

- **Clock and daily affirmation:** a large clock with a new encouraging line every two minutes.
- **Photo slideshow:** cycles through my photo gallery, and I can upload more photos from the touchscreen.
- **Calendar:** my Google Calendar, signed in right on the screen.
- **Spotify now playing:** shows the song, artist, cover and a progress bar for whatever is playing on my Spotify account, on any device.
- **Lights:** picks a colour, a brightness and a mode (steady, slow fade, sunrise) for a red, green and blue light wired to the Pi. A night mode dims the light.
- **Focus timer:** a study timer I can start from the home screen.
- **Weather:** the current weather where the display is.
- **Quick notes:** a sticky note on the home screen that remembers what I typed.
- **Shortcuts:** buttons for YouTube, Netflix, Notion and more.

## Parts list

From my Grade 12 Computer Engineering project report. The whole build came to about $200 Canadian.

| Part | What I used |
| --- | --- |
| Computer | Raspberry Pi 5 |
| Screen | Touchscreen _(model to add)_, powered from the Pi's 5-volt and ground pins |
| Video cable | Standard-to-mini video cable from the Pi to the screen |
| Stylus | Digital pen for drawing and tapping on the touchscreen |
| Storage | 32 or 64 gigabyte memory card with Raspberry Pi OS |
| Speaker | WAVE-14595 speaker |
| Audio boards | Two MAX98357A digital audio amplifier boards from Adafruit, which the speaker needs to play sound from the Pi |
| Lights | Red, green and blue light-emitting diodes with a shared positive leg |
| Resistors | Three, one for each colour _(values to add)_ |
| Wires | Jumper wires and a breadboard |
| Keyboard | Bluetooth keyboard, used while programming |
| Case | Custom case printed on a three-dimensional printer, painted by hand |
| Power | Raspberry Pi power supply cable |

### Wiring the light

The light's three colour legs connect to these Raspberry Pi pins (Broadcom numbering), each through a resistor. The shared leg connects to the Pi's 3.3-volt pin. _(Check this matches your wiring.)_

| Colour | Pin |
| --- | --- |
| Red | 17 |
| Green | 27 |
| Blue | 22 |

Because the light shares its positive leg, a pin set fully "on" turns that colour off. The Python program in `server/scripts/led_service.py` handles this for you.

## How it's built

```
Touchscreen browser
        │
        ▼
Node.js server (Express) ── saves settings, photos and focus sessions
   │        │                 to a file, or to a PostgreSQL database
   │        └── asks Spotify what's playing
   ▼
Python light program (Flask) ── drives Raspberry Pi pins 17, 27 and 22
```

- **Screen (`client/`):** React and TypeScript, built with Vite. Styling is Tailwind with frosted-glass cards, and animations use Framer Motion.
- **Server (`server/`):** Node.js with Express. It serves the screen and the data routes from one port.
- **Shared types (`shared/`):** the data shapes and routes that the screen and the server both use, so they always agree.
- **Saving data:** with no database set, everything goes into `data/smart-display.json`. Set `DATABASE_URL` and it uses PostgreSQL through Drizzle instead.
- **Light program (`server/scripts/led_service.py`):** the server starts it automatically and sends it a colour twice a second. On a laptop there are no pins, so it stops and the display runs in simulation mode.

## Design sketches

Early layouts for the home, photo and music screens, with ideas for the stand:

![Hand-drawn screen layouts and stand ideas](docs/sketches/layout-and-stand-ideas.jpg)

The stand's final measurements:

![Hand-drawn stand with its measurements in centimetres](docs/sketches/stand-dimensions.jpg)

## How I built it

I built the display from October 2025 to January 2026 for my Grade 12 Computer Engineering project, in about 130 hours over 11 weeks.

1. **Research and planning:** I studied smart displays like the Google Nest Hub and Amazon Echo, then sketched the screen layouts and the case.
2. **Circuit:** I wired the Pi to the touchscreen, the lights and the speaker on a breadboard and tested each part on its own first.
3. **Code:** I wrote the screen in React and TypeScript, the server in Node.js, and the light control in Python.
4. **Case:** I designed the case and printed it on a three-dimensional printer, reprinted it when the sizing was off, then painted it.
5. **Final assembly:** I mounted everything inside the case, routed the wires so nothing came loose, and tested every feature together.

### What was hard, and what I learned

- **Loose video cable:** the cable to the screen kept slipping out, so I learned to secure every connection before testing.
- **Sound needed extra boards:** the speaker couldn't play sound from the Pi alone, so I added two amplifier boards I hadn't planned for. That pushed the cost well past my first budget, and taught me to research every part before ordering.
- **Joining Python and Node.js:** the light code was in Python and the rest was in Node.js and React, so I turned the light code into a small service that the server talks to.
- **Music services:** some music services only let developers in with a paid account, so at first I linked out to them. The display now shows what's playing on Spotify.
- **The case:** failed prints and sizing mistakes meant several reprints and revisions as I added parts.

## Run it on your computer

You need [Node.js](https://nodejs.org) version 20.12 or newer.

```bash
git clone https://github.com/Totallyn0tJeni/Smart-display.git
cd Smart-display
npm install
cp .env.example .env     # on Windows: copy .env.example .env
npm run dev
```

Then open http://127.0.0.1:5000 in your browser.

That's all you need. With no database set, the display saves its data to `data/smart-display.json`. The Lights app shows "Simulation Mode", because a laptop has no Raspberry Pi pins.

On a Mac, port 5000 is often used by AirPlay. If the display won't start, set `PORT=5050` in `.env` and open http://127.0.0.1:5050 instead.

## Run it on the Raspberry Pi

1. Install Node.js 20.12 or newer, and the Python packages for the light program:

   ```bash
   sudo apt install python3-flask python3-rpi-lgpio
   ```

   The Raspberry Pi 5 uses a new chip for its pins, so it needs `rpi-lgpio`, which works in place of the older `RPi.GPIO`. If the package isn't found, run `pip install flask rpi-lgpio` instead.

2. Clone the project, install it and build it:

   ```bash
   git clone https://github.com/Totallyn0tJeni/Smart-display.git
   cd Smart-display
   npm install
   cp .env.example .env
   npm run build
   npm start
   ```

3. Open the display full screen in the Pi's browser:

   ```bash
   chromium-browser --kiosk http://127.0.0.1:5000
   ```

   On newer Raspberry Pi OS versions the command is `chromium`.

### Start it automatically when the Pi turns on

Save this as `/etc/systemd/system/smart-display.service`, changing `pi` to your user name and the folder to where you cloned the project:

```ini
[Unit]
Description=Smart Home Display
After=network-online.target

[Service]
User=pi
WorkingDirectory=/home/pi/Smart-display
ExecStart=/usr/bin/npm start
Restart=always

[Install]
WantedBy=multi-user.target
```

Then turn it on:

```bash
sudo systemctl enable --now smart-display
```

## Optional: use a database

The display works without a database. If you'd rather keep its data in PostgreSQL, for example to share it between your laptop and the Pi:

1. Make a free database with a hosted service such as [Neon](https://neon.tech), or install PostgreSQL on the Pi.
2. Copy its connection address into `.env` as `DATABASE_URL`.
3. Create the tables:

   ```bash
   npm run db:push
   ```

4. Restart the display.

## Optional: show what's playing on Spotify

1. Sign in at the [Spotify developer dashboard](https://developer.spotify.com/dashboard) and create an app. Spotify asks for a Premium account for apps in development.
2. In the app's settings, add this redirect address exactly: `http://127.0.0.1:5000/api/spotify/callback` (change `5000` if you changed the port). Spotify does not accept `localhost` here.
3. Copy the app's client identifier and client secret into `.env` as `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET`, then restart the display.
4. On the device running the display, open the Spotify app on the screen and tap **Connect Spotify**, or go to http://127.0.0.1:5000/api/spotify/login. Sign in and accept.

Your sign-in is saved in `data/spotify.json`. Both `.env` and `data/` are left out of Git, so your keys never reach GitHub.

## Settings

All settings live in `.env`. See `.env.example` for the full list.

| Setting | What it does |
| --- | --- |
| `PORT` | The port the display runs on (5000 if not set) |
| `DATABASE_URL` | A PostgreSQL address. Leave empty to save to a file |
| `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` | Your Spotify developer app, for "now playing" |
| `LIGHTS_SERVICE` | Set to `off` to skip the light program |
| `PYTHON` | The command that runs Python, if it isn't `python3` |

## History

I first built this as a Python Flask app on the Raspberry Pi, then rebuilt it in TypeScript with React. Most of that work happened on Replit. This version runs anywhere Node.js does, with no Replit account needed.
