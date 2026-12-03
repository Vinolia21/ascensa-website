# Ascensa website

Plain HTML, CSS and JavaScript. No build step.

## Run it in VS Code
1. Open this folder in VS Code (File > Open Folder).
2. Install the "Live Server" extension.
3. Right-click `index.html` > "Open with Live Server". It reloads when you save.

## Files
- `index.html` : all the page content and text
- `css/styles.css` : colours (top of the file, `:root`), fonts, layout
- `js/main.js` : contact details (`CONFIG` at the top), menu and quote form
- `images/` : your logo files and favicon

## Things to set before going live
- Facebook link: replace `facebook` in `js/main.js` with your real page URL.
- TikTok: when it is live, change the "Coming very soon" line in `index.html` (Contact section) to a link.
- The quote form sends a WhatsApp message (or email) from the visitor's own phone or email app. It does not need a server.
- Uploading: put all the files on your hosting, keeping the folder structure. `index.html` must sit in the main folder (public_html).
