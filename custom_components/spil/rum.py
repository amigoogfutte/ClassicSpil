"""Rum med kode: lader telefoner spille sammen gennem Home Assistant.

Relæet kender ikke reglerne i spillene. Den, der opretter rummet, er vært og styrer spillet.
Gæsternes beskeder går kun til værten, og værtens beskeder går til én eller alle gæster.
Intet gemmes – rummet findes kun, mens der spilles.
"""

from __future__ import annotations

import asyncio
import json
import logging
import re
import secrets
import time

from aiohttp import WSMsgType, web

from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant

_LOGGER = logging.getLogger(__name__)
TEGN = "BCDFGHJKLMNPRSTVXZ"  # ingen vokaler, så koden aldrig bliver et ord
MAX_RUM = 40
MAX_PLADSER = 10
MAX_FORBINDELSER = 150
MAX_BESKED = 32 * 1024
MAX_PR_SEK = 60
KOE = 300
VENT_VAERT = 60  # sekunder værten kan være væk, før rummet lukker
VENT_GAEST = 150  # sekunder en gæst kan være væk og stadig komme tilbage på sin plads
MAX_ALDER = 6 * 3600
_NOEGLE = re.compile(r"^[A-Za-z0-9_-]{16,64}$")
_SPIL = re.compile(r"^[a-z0-9_-]{2,30}$")


def _navn(v) -> str:
    return re.sub(r"[\x00-\x1f<>]", "", str(v or "")).strip()[:12] or "Spiller"


def _tal(v, op: int) -> int:
    try:
        return max(0, min(op, int(v)))
    except (TypeError, ValueError):
        return 0


class Plads:
    """Én telefon i et rum."""

    def __init__(self, pid: int, prof: dict) -> None:
        self.id = pid
        self.billet = secrets.token_urlsafe(12)
        self.navn = _navn(prof.get("navn"))
        self.far = _tal(prof.get("far"), 30)
        self.hat = _tal(prof.get("hat"), 30)
        self.ws: web.WebSocketResponse | None = None
        self.koe: asyncio.Queue | None = None
        self.vaek: float | None = None

    def send(self, d: dict) -> None:
        self.raa(json.dumps(d, ensure_ascii=False, separators=(",", ":")))

    def raa(self, s: str) -> None:
        if self.koe is None:
            return
        try:
            self.koe.put_nowait(s)
        except asyncio.QueueFull:  # for langsom forbindelse – telefonen kobler selv på igen
            ws, self.ws, self.koe = self.ws, None, None
            if ws is not None:
                asyncio.ensure_future(ws.close())

    def kort(self) -> dict:
        return {"id": self.id, "navn": self.navn, "far": self.far, "hat": self.hat}


class Rum:
    def __init__(self, kode: str, spil: str) -> None:
        self.kode, self.spil = kode, spil
        self.pladser: dict[int, Plads] = {}
        self.naeste = 0
        self.laast = False
        self.foedt = time.monotonic()

    def ny(self, prof: dict) -> Plads:
        p = Plads(self.naeste, prof)
        self.naeste += 1
        self.pladser[p.id] = p
        return p


class Central:
    def __init__(self) -> None:
        self.rum: dict[str, Rum] = {}
        self.antal = 0
        self._ryd: asyncio.Task | None = None

    def start(self) -> None:
        if self._ryd is None or self._ryd.done():
            self._ryd = asyncio.ensure_future(self._rydder())

    async def stop(self) -> None:
        if self._ryd:
            self._ryd.cancel()
            self._ryd = None
        for r in list(self.rum.values()):
            await self.luk(r, "genstart")

    async def luk(self, r: Rum, hvorfor: str) -> None:
        self.rum.pop(r.kode, None)
        for p in list(r.pladser.values()):
            p.send({"t": "lukket", "hvorfor": hvorfor})
            if p.koe is not None:
                try:
                    p.koe.put_nowait(None)
                except asyncio.QueueFull:
                    pass
        r.pladser.clear()

    async def _rydder(self) -> None:
        """Lukker rum, hvor værten er gået, og fjerner gæster, der ikke kom tilbage."""
        while True:
            await asyncio.sleep(5)
            nu = time.monotonic()
            for r in list(self.rum.values()):
                v = r.pladser.get(0)
                if v is None or (v.vaek and nu - v.vaek > VENT_VAERT) or nu - r.foedt > MAX_ALDER:
                    await self.luk(r, "vaert")
                    continue
                for p in list(r.pladser.values()):
                    if p.id and p.vaek and nu - p.vaek > VENT_GAEST:
                        r.pladser.pop(p.id, None)
                        v.send({"t": "ude", "id": p.id})

    def _kode(self) -> str:
        while True:
            k = "".join(secrets.choice(TEGN) for _ in range(5))
            if k not in self.rum:
                return k

    def aabn(self, d: dict) -> tuple[Rum, Plads, bool] | str:
        """Opret rum, gå ind i et rum, eller kom tilbage på sin plads. Giver en fejltekst, hvis det ikke går."""
        spil = str(d.get("spil", ""))
        if not _SPIL.match(spil):
            return "ukendt"
        if d.get("t") == "opret":
            if len(self.rum) >= MAX_RUM:
                return "optaget"
            r = Rum(self._kode(), spil)
            self.rum[r.kode] = r
            return r, r.ny(d), False
        if d.get("t") != "ind":
            return "ukendt"
        r = self.rum.get(str(d.get("kode", "")).upper().strip())
        if r is None or r.spil != spil:
            return "ingenrum"
        billet = str(d.get("billet") or "")
        if billet:
            for p in r.pladser.values():
                if secrets.compare_digest(p.billet, billet):
                    return r, p, True
        if r.laast:
            return "igang"
        if len(r.pladser) >= MAX_PLADSER:
            return "fuldt"
        return r, r.ny(d), False

    def besked(self, r: Rum, p: Plads, d: dict) -> None:
        t = d.get("t")
        if p.id == 0:
            if t == "m":
                til = d.get("til")
                s = json.dumps({"t": "m", "d": d.get("d")}, ensure_ascii=False, separators=(",", ":"))
                for g in r.pladser.values():
                    if g.id and (til is None or g.id == til):
                        g.raa(s)
            elif t == "laas":
                r.laast = bool(d.get("v"))
            elif t == "smid":
                g = r.pladser.get(d.get("id")) if d.get("id") else None
                if g:
                    r.pladser.pop(g.id, None)
                    g.send({"t": "lukket", "hvorfor": "smidt"})
                    if g.koe is not None:
                        g.koe.put_nowait(None)
        elif t == "m":
            v = r.pladser.get(0)
            if v:
                v.send({"t": "m", "fra": p.id, "d": d.get("d")})


class RumView(HomeAssistantView):
    """Offentlig, men kræver nøglen fra Spil. GET /api/spil/rum/<nøgle> (WebSocket)."""

    url = "/api/spil/rum/{noegle}"
    name = "api:spil:rum"
    requires_auth = False

    def __init__(self, hass: HomeAssistant, store, central: Central) -> None:
        self.hass, self.store, self.c = hass, store, central

    async def get(self, request: web.Request, noegle: str) -> web.StreamResponse:
        if not _NOEGLE.match(noegle) or not secrets.compare_digest(noegle, await self.hass.async_add_executor_job(self.store.noegle)):
            return web.Response(status=404, text="Ukendt")
        if self.c.antal >= MAX_FORBINDELSER:
            return web.Response(status=503, text="Optaget")
        ws = web.WebSocketResponse(heartbeat=20, max_msg_size=MAX_BESKED)
        if not ws.can_prepare(request).ok:
            return web.Response(text="Spil: her mødes telefonerne, når I spiller sammen.")
        await ws.prepare(request)
        self.c.antal += 1
        r = p = skriver = None
        try:
            try:
                f = await ws.receive(timeout=15)
                d = json.loads(f.data) if f.type == WSMsgType.TEXT else None
            except (asyncio.TimeoutError, ValueError):
                d = None
            svar = self.c.aabn(d) if isinstance(d, dict) else "ukendt"
            if isinstance(svar, str):
                await ws.send_json({"t": "fejl", "hvorfor": svar})
                return ws
            r, p, igen = svar
            gammel, p.ws, p.koe, p.vaek = p.ws, ws, asyncio.Queue(KOE), None
            if gammel is not None and not gammel.closed:
                asyncio.ensure_future(gammel.close())
            koe = p.koe
            skriver = asyncio.ensure_future(self._skriv(ws, koe))
            p.send({"t": "rum", "kode": r.kode, "id": p.id, "billet": p.billet, "igen": igen,
                    "med": [q.kort() | {"vaek": bool(q.vaek)} for q in r.pladser.values()] if p.id == 0 else []})
            v = r.pladser.get(0)
            if p.id and v:
                v.send({"t": "kom", "igen": igen} | p.kort())
            elif not p.id and igen:
                for g in r.pladser.values():
                    if g.id:
                        g.send({"t": "vaert", "vaek": False})
            sek, n = 0, 0
            async for m in ws:
                if m.type != WSMsgType.TEXT:
                    break
                s = int(time.monotonic())
                sek, n = (s, 1) if s != sek else (sek, n + 1)
                if n > MAX_PR_SEK:
                    continue
                try:
                    d = json.loads(m.data)
                except ValueError:
                    continue
                if not isinstance(d, dict):
                    continue
                if d.get("t") == "farvel":
                    if p.id == 0:
                        await self.c.luk(r, "vaert")
                    elif r.pladser.pop(p.id, None) and r.pladser.get(0):
                        r.pladser[0].send({"t": "ude", "id": p.id})
                    break
                self.c.besked(r, p, d)
        except (ConnectionError, asyncio.TimeoutError):
            pass
        finally:
            self.c.antal -= 1
            if p is not None and p.ws is ws:
                p.ws, p.koe, p.vaek = None, None, time.monotonic()
                if self.c.rum.get(r.kode) is r and p.id in r.pladser:
                    if p.id == 0:
                        for g in r.pladser.values():
                            if g.id:
                                g.send({"t": "vaert", "vaek": True})
                    elif r.pladser.get(0):
                        r.pladser[0].send({"t": "gik", "id": p.id})
            if skriver:
                skriver.cancel()
            if not ws.closed:
                await ws.close()
        return ws

    @staticmethod
    async def _skriv(ws: web.WebSocketResponse, koe: asyncio.Queue) -> None:
        try:
            while True:
                s = await koe.get()
                if s is None:
                    await ws.close()
                    return
                await ws.send_str(s)
        except (ConnectionError, RuntimeError):
            pass
