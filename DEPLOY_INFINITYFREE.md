# Deploying MITU Birthday Surprise to InfinityFree

This project is built with pure HTML5, Modern CSS3, Vanilla JavaScript, and Font Awesome icons — zero backend or paid APIs required.

## Step 1: Build the Static Bundle
Run:
```bash
npm run build
```
This creates a clean static `dist/` folder containing:
- `index.html`
- `css/style.css`
- `js/config.js`, `js/audio.js`, `js/canvas-fx.js`, `js/calendar.js`, `js/slideshow.js`, `js/cake.js`, `js/app.js`
- `src/assets/images/...`

## Step 2: Personalize Photos, Letter & Music (Optional)
You can customize everything in either of two ways:
1. **Before uploading**: Edit `dist/js/config.js` (or `public/js/config.js` before building) and place MITU's real photos inside `dist/photos/` (e.g. `./photos/mitu-1.jpg`) and any legal MP3 inside `dist/audio/happy-birthday.mp3`.
2. **In the browser**: Open the site, click **Personalize**, add photos/text/music, and click **Export config.js**. Replace `htdocs/js/config.js` with the downloaded file.

## Step 3: Upload to InfinityFree
1. Log in to your **InfinityFree Client Area** and open **Control Panel -> Online File Manager** (or connect via FTP using FileZilla with your FTP hostname, username, and password).
2. Open the `htdocs/` directory of your domain/subdomain.
3. Delete the default `index2.html` placeholder if present.
4. Upload the entire contents of `dist/` directly into `htdocs/` so `htdocs/index.html` sits at the root.
5. Visit your domain (`https://your-site.infinityfreeapp.com/`) and test on mobile and desktop!
