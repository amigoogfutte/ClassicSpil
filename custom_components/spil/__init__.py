"""Spil: samler hvem der spiller i Spil-appen, og hvor mange gange.

Hver telefon/tablet med Spil-appen sender sine tal hertil (hele tællingen hver gang, så intet tælles dobbelt).
Tallene ligger i /config/spil/enheder.json. Statistikken vises i sidemenuen under "Spil".
Når telefoner spiller sammen, mødes de i et rum med kode – se rum.py.
"""

from __future__ import annotations

import json
import logging
import os
import re
import secrets
import threading
import time
from pathlib import Path

from aiohttp import web

from homeassistant.components import frontend
from homeassistant.components.http import HomeAssistantView, StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STOP
from homeassistant.core import HomeAssistant

from .rum import Central, RumView

_LOGGER = logging.getLogger(__name__)
DOMAIN = "spil"
APP_URL = "/spil-statistik"
PANEL = "spil"
MAX_BODY = 256 * 1024
MAX_ENHEDER = 500
WWW = Path(__file__).parent / "www"
_ID = re.compile(r"^[A-Za-z0-9_-]{3,40}$")
_NOEGLE = re.compile(r"^[A-Za-z0-9_-]{16,64}$")


def _txt(v, n: int = 40) -> str:
    return str(v or "").strip()[:n]


def _rens(body: dict) -> dict | None:
    """Tjek og ryd op i det, en telefon sender, så kun forventede felter gemmes."""
    if not isinstance(body, dict) or not _ID.match(str(body.get("enhed", ""))):
        return None
    spillere = []
    for p in (body.get("spillere") or [])[:50]:
        if isinstance(p, dict) and _ID.match(str(p.get("id", ""))) and _txt(p.get("navn")):
            farve = _txt(p.get("farve"), 9)
            spillere.append({"id": p["id"], "navn": _txt(p.get("navn"), 20),
                             "farve": farve if re.match(r"^#[0-9a-fA-F]{3,8}$", farve) else "#6b6f9e"})
    tael = {}
    for pid, spil in list((body.get("tael") or {}).items())[:60]:
        if not _ID.match(str(pid)) or not isinstance(spil, dict):
            continue
        t = {}
        for gid, v in list(spil.items())[:200]:
            if _ID.match(str(gid)) and isinstance(v, dict):
                try:
                    n, sidst = int(v.get("n", 0)), int(v.get("sidst", 0))
                except (TypeError, ValueError):
                    continue
                if 0 < n < 10_000_000:
                    t[gid] = {"n": n, "sidst": max(0, sidst)}
        if t:
            tael[pid] = t
    navne = {}
    for gid, navn in list((body.get("spilnavne") or {}).items())[:200]:
        if _ID.match(str(gid)):
            navne[gid] = _txt(navn)
    return {"enhed": body["enhed"], "type": _txt(body.get("type"), 30), "spillere": spillere, "tael": tael, "spilnavne": navne}


class Store:
    def __init__(self, root: str) -> None:
        self.root = Path(root)
        self._laas = threading.Lock()

    def ensure(self) -> None:
        self.root.mkdir(parents=True, exist_ok=True)
        if not (self.root / "noegle.txt").exists():
            (self.root / "noegle.txt").write_text(secrets.token_urlsafe(18), encoding="utf-8")

    def noegle(self) -> str:
        return (self.root / "noegle.txt").read_text(encoding="utf-8").strip()

    def _laes(self) -> dict:
        f = self.root / "enheder.json"
        try:
            d = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
        except (OSError, ValueError):
            d = {}
        return d if isinstance(d, dict) else {}

    def _skriv(self, d: dict) -> None:
        f = self.root / "enheder.json"
        tmp = f.with_suffix(".tmp")
        tmp.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
        os.replace(tmp, f)

    def modtag(self, data: dict) -> bool:
        with self._laas:
            d = self._laes()
            gammel = d.get(data["enhed"], {})
            if gammel.get("slettet"):
                return True  # fjernet af dig – tages ikke med igen
            if data["enhed"] not in d and len(d) >= MAX_ENHEDER:
                return False
            data["foerst"] = gammel.get("foerst") or int(time.time() * 1000)
            data["modtaget"] = int(time.time() * 1000)
            d[data["enhed"]] = data
            self._skriv(d)
            return True

    def alle(self) -> dict:
        with self._laas:
            return {k: v for k, v in self._laes().items() if not v.get("slettet")}

    def slet(self, eid: str) -> None:
        with self._laas:
            d = self._laes()
            if eid in d:
                d[eid] = {"enhed": eid, "slettet": True}
                self._skriv(d)

    def nulstil_noegle(self) -> str:
        with self._laas:
            n = secrets.token_urlsafe(18)
            (self.root / "noegle.txt").write_text(n, encoding="utf-8")
            return n


class IndView(HomeAssistantView):
    """Offentlig: Spil-appen sender sine tal hertil. POST /api/spil/ind/<nøgle>."""

    url = "/api/spil/ind/{noegle}"
    name = "api:spil:ind"
    requires_auth = False

    def __init__(self, hass: HomeAssistant, store: Store) -> None:
        self.hass, self.store = hass, store

    async def post(self, request: web.Request, noegle: str) -> web.Response:
        hdr = {"Access-Control-Allow-Origin": "*"}
        if not _NOEGLE.match(noegle) or not secrets.compare_digest(noegle, await self.hass.async_add_executor_job(self.store.noegle)):
            return web.Response(status=404, text="Ukendt", headers=hdr)
        raw = await request.content.read(MAX_BODY + 1)
        if len(raw) > MAX_BODY:
            return web.Response(status=413, text="For stor", headers=hdr)
        try:
            data = _rens(json.loads(raw.decode("utf-8")))
        except (ValueError, UnicodeDecodeError):
            data = None
        if not data:
            return web.Response(status=400, text="Ugyldig", headers=hdr)
        ok = await self.hass.async_add_executor_job(self.store.modtag, data)
        return web.Response(status=200 if ok else 507, text="ok" if ok else "fuld", headers=hdr)

    async def get(self, request: web.Request, noegle: str) -> web.Response:
        return web.Response(text="Spil: her modtages tal fra Spil-appen.")


class DataView(HomeAssistantView):
    url = "/api/spil/data"
    name = "api:spil:data"
    requires_auth = True

    def __init__(self, hass: HomeAssistant, store: Store) -> None:
        self.hass, self.store = hass, store

    async def get(self, request: web.Request) -> web.Response:
        from homeassistant.helpers.network import NoURLAvailableError, get_url

        try:
            base = get_url(self.hass, allow_internal=False, allow_ip=False)
        except NoURLAvailableError:
            base = None
        enheder = await self.hass.async_add_executor_job(self.store.alle)
        noegle = await self.hass.async_add_executor_job(self.store.noegle)
        return self.json({"enheder": list(enheder.values()), "noegle": noegle, "url": base, "admin": request["hass_user"].is_admin})

    async def post(self, request: web.Request) -> web.Response:
        if not request["hass_user"].is_admin:
            return self.json_message("Kun administrator", 403)
        try:
            body = await request.json()
        except ValueError:
            return self.json_message("Ugyldig", 400)
        if body.get("slet") and _ID.match(str(body["slet"])):
            await self.hass.async_add_executor_job(self.store.slet, body["slet"])
            return self.json({"ok": True})
        if body.get("nyNoegle"):
            return self.json({"noegle": await self.hass.async_add_executor_job(self.store.nulstil_noegle)})
        return self.json_message("Ukendt", 400)


class StartView(HomeAssistantView):
    url = "/spil-start"
    name = "spil:start"
    requires_auth = False

    async def get(self, request: web.Request) -> web.Response:
        raise web.HTTPFound(f"{APP_URL}/index.html")


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    store = Store(hass.config.path("spil"))
    await hass.async_add_executor_job(store.ensure)
    data = hass.data.setdefault(DOMAIN, {})
    if not data.get("http"):
        await hass.http.async_register_static_paths([StaticPathConfig(APP_URL, str(WWW), False)])
        central = data["central"] = Central()
        for v in (IndView(hass, store), DataView(hass, store), StartView(), RumView(hass, store, central)):
            hass.http.register_view(v)

        async def _stop(_event) -> None:
            await central.stop()

        hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, _stop)
        data["http"] = True
    data["central"].start()
    frontend.async_register_built_in_panel(
        hass, component_name="iframe", sidebar_title="Spil", sidebar_icon="mdi:gamepad-variant-outline",
        frontend_url_path=PANEL, config={"url": f"{APP_URL}/index.html"}, require_admin=True, update=True,
    )
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    frontend.async_remove_panel(hass, PANEL)
    if central := hass.data.get(DOMAIN, {}).get("central"):
        await central.stop()
    return True
