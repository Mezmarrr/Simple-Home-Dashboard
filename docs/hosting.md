# Getting the files into Home Assistant

The dashboard is a folder of static files. Home Assistant serves anything in `<config>/www/` at `/local/`, so the goal is to end up with:

```
<config>/www/house/index.html
<config>/www/house/app.js
<config>/www/house/...
```

then open `http://<home-assistant>:8123/local/house/index.html`.

> Home Assistant only starts serving `www` if the folder existed **when it started**. If you just created it, restart Home Assistant once. Later file updates need no restart, only a browser refresh (Ctrl+F5).

## Home Assistant OS or Supervised

Use your preferred file editor or file share to copy the contents of the public folder into the dashboard folder.

## Home Assistant Container or Core

Use the directory containing your Home Assistant configuration. Create the dashboard folder described above and copy the public files there. Ensure Home Assistant can read them.

## Any other web server

The page works from any static host (nginx, Caddy, a NAS). Enter your Home Assistant address on the Connect page. Two things to know:

- The sign-in-with-your-Home-Assistant-login shortcut only works when the page is served from Home Assistant itself, so elsewhere you use a long-lived token.
- Receipt upload is a cross-origin request, so Home Assistant needs your page's address in `http: cors_allowed_origins` in `configuration.yaml`.

Browsers also block insecure `ws://` connections from `https://` pages, so keep both on `http://` on your local network, or both on `https://`.

## Updating

Copy the new files over the old ones. If a browser keeps showing the old page, change the panel URL to `/local/house/index.html?v=2` (bump the number) once.
