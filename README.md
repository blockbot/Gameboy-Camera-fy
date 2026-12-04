# Game Boy Camera-fy

A browser camera that turns webcam frames into four-color pixel photos. Photos can be downloaded as PNGs and are processed locally.

## Run standalone

From the project folder, run `python3 -m http.server 3000` and open `http://localhost:3000`. For hosting, serve the project as static files over HTTPS. The browser prompts for camera access after the user selects **Start camera**.

Add `?layout=classic` to the URL for the original-inspired desktop layout. On narrow screens, the controls move above the camera.

## Use on Suhnthun

Serve the camera's static files under a path such as `/camera/` and link to `/camera/?edition=gorb` for the Gorb Boy Camera edition, or embed it in an iframe. Keep the relative paths to `css/camera.css`, `js/main.js`, `images/gboy.jpg`, and `images/gboy-screencap.jpg`.

```html
<iframe
  src="/camera/?edition=gorb"
  title="Gorb Boy Camera"
  allow="camera"
  style="width: 100%; min-height: 58rem; border: 0"
></iframe>
```

For a separately hosted camera, use its HTTPS URL and allow that origin in the parent site's `Permissions-Policy` if the site sets one. The camera page also works as a direct link.

The Gorb edition adapts the Ultra GorbBoy shell from the Suhnthun game `Where-the-f-is-gorb` (game revision `b43e4e8`). The camera attachment and viewfinder are specific to this edition.
