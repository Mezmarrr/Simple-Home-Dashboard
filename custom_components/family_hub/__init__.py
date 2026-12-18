"""Household board shared by authenticated Home Assistant users."""
import asyncio
import base64
import json
import random
import time
from pathlib import Path
from uuid import UUID

import voluptuous as vol
from homeassistant.components import websocket_api as ws
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.storage import Store

DOMAIN = "family_hub"
CONFIG_SCHEMA = cv.empty_config_schema(DOMAIN)


async def async_setup(hass, config):
    store = Store(hass, 1, DOMAIN)
    board = await store.async_load() or {"version": 0, "data": None}
    lock = asyncio.Lock()
    path = Path(hass.config.path("orbit-family.json"))
    profile = await hass.async_add_executor_job(lambda: json.loads(path.read_text()) if path.is_file() else {})
    members = profile.get("members", [])
    if not isinstance(members, list) or any(not isinstance(m, str) or not m.strip()
            or m.startswith("REPLACE_") or m in {"__proto__", "constructor", "prototype"}
            for m in members) or len(set(members)) != len(members):
        members = []
    settings = profile.get("immich") or {}
    if not all(settings.get(k) and "REPLACE_" not in settings[k] for k in ("url","album","key")):
        settings = {}
    elif not settings["url"].startswith(("https://","http://")):
        raise ValueError("Invalid Immich origin")
    else:
        settings["url"] = settings["url"].rstrip("/")
    cache = {"until": 0, "ids": []}

    @ws.websocket_command({vol.Required("type"): "family_hub/board",
                           vol.Optional("version"): int, vol.Optional("data"): dict})
    @ws.async_response
    async def handle_board(hass, connection, msg):
        nonlocal board
        async with lock:
            if "data" in msg:
                if msg.get("version") != board["version"]:
                    connection.send_error(msg["id"], "stale", "Another screen updated the board. Check the latest version and retry.")
                    return
                data = msg["data"]
                if (set(data) != {"chores","shopping","meals","rewards","history","stars"}
                        or not all(isinstance(data[k], list) and all(isinstance(x, dict) for x in data[k])
                                   for k in ("chores","shopping","rewards","history"))
                        or not all(isinstance(data[k], dict) for k in ("stars","meals"))
                        or not all(type(x) is int and x >= 0 for x in data["stars"].values())
                        or len(json.dumps(data)) > 600000):
                    connection.send_error(msg["id"], "invalid", "Invalid or oversized board.")
                    return
                updated = {"version": board["version"] + 1, "data": data}
                await store.async_save(updated)
                board = updated
            connection.send_result(msg["id"], {**board, "members": members, "photos": bool(settings)})

    @ws.websocket_command({vol.Required("type"): "family_hub/photo"})
    @ws.async_response
    async def handle_photo(hass, connection, msg):
        if not settings:
            connection.send_error(msg["id"], "disabled", "Set up an Immich album in orbit-family.json.")
            return
        session = async_get_clientsession(hass)
        url = settings["url"] + "/api"
        opts = {"headers": {"x-api-key": settings["key"]}, "allow_redirects": False, "timeout": 15}
        try:
            if time.monotonic() >= cache["until"] or not cache["ids"]:
                assets = await album_images(session, url, settings, opts)
                ids = [str(UUID(a["id"])) for a in assets if a.get("type") == "IMAGE" and not a.get("isTrashed")]
                random.shuffle(ids)
                cache.update(ids=ids, until=time.monotonic()+600)
            if not cache["ids"]:
                raise ValueError()
            asset = cache["ids"].pop()
            async with session.get(url + "/assets/" + asset + "/thumbnail?size=preview", **opts) as res:
                if res.status != 200 or res.content_type not in ("image/jpeg","image/png","image/webp","image/avif"):
                    raise ValueError()
                buf = bytearray()
                async for block in res.content.iter_chunked(65536):
                    buf.extend(block)
                    if len(buf) > 4000000:
                        raise ValueError()
                src = "data:" + res.content_type + ";base64," + base64.b64encode(buf).decode()
        except Exception:
            connection.send_error(msg["id"], "unavailable", "Check Immich access, album ID and image previews.")
            return
        connection.send_result(msg["id"], {"src": src})

    ws.async_register_command(hass, handle_board)
    ws.async_register_command(hass, handle_photo)
    return True


async def album_images(session, url, settings, opts):
    album = str(UUID(settings['album']))
    async with session.get(url + '/albums/' + album, **opts) as res:
        if res.status != 200:
            raise RuntimeError(f'Album HTTP {res.status}. Check album.read and the album ID.')
        info = await res.json()
    assets = info.get('assets')
    if isinstance(assets, list) and assets:
        return assets
    page = 1
    images = []
    while True:
        query = {'albumIds': [album], 'type': 'IMAGE', 'size': 250, 'page': page}
        async with session.post(url + '/search/metadata', json=query, **opts) as res:
            if res.status != 200:
                raise RuntimeError(f'Album search HTTP {res.status}. Check asset.read, album.read and key ownership.')
            data = (await res.json())['assets']
        images.extend(data['items'])
        if len(images) > int(info.get('assetCount', len(images))):
            raise RuntimeError('Results exceed album count. Refusing to display photos. Retry after album sync.')
        if not data.get('nextPage'):
            return images
        if int(data['nextPage']) != page + 1 or page >= 500:
            raise RuntimeError('Unexpected album pagination.')
        page += 1
