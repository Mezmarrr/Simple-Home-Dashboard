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

Use an add-on to reach the config folder:

- **Samba share** add-on: open `\\<home-assistant>\config` (Windows) or `smb://<home-assistant>/config` (Mac/Linux), create `www/house` and copy the contents of `public/` in.
- **File editor** or **Studio Code Server** add-on: create the folders and upload the files.

## Home Assistant Container or Core (no add-ons)

Your config folder is whatever you mapped to `/config` in Docker (check with `docker inspect <container> --format '{{range .Mounts}}{{.Source}} -> {{.Destination}}{{"\n"}}{{end}}'`). Create `www/house` inside it and copy the files, for example over SSH:

```bash
ssh user@server "mkdir -p /path/to/config/www/house"
scp -r public/* user@server:/path/to/config/www/house/
```

If `scp` says "Permission denied", the folder is owned by another user (often root):
`sudo chown -R $USER:$USER /path/to/config/www`.

## Any other web server

The page works from any static host (nginx, Caddy, a NAS). Enter your Home Assistant address on the Connect page. Two things to know:

- The sign-in-with-your-Home-Assistant-login shortcut only works when the page is served from Home Assistant itself, so elsewhere you use a long-lived token.
- Receipt upload is a cross-origin request, so Home Assistant needs your page's address in `http: cors_allowed_origins` in `configuration.yaml`.

Browsers also block insecure `ws://` connections from `https://` pages, so keep both on `http://` on your local network, or both on `https://`.

## Updating

Copy the new files over the old ones. If a browser keeps showing the old page, change the panel URL to `/local/house/index.html?v=2` (bump the number) once.
