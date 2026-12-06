import json
import os
import re
import threading
import uuid
from typing import Optional

import gradio as gr
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel
from modules import script_callbacks, scripts



# COPYRIGHT / DERECHOS DE AUTOR
""" 
==================== ESPAÑOL (de España...) =============================
Hola. Soy Trojan, el creador de esta extensión para Automatic1111.

Soy consciente de que A1111 está obsoleto, pero sigue siendo una herramienta potente y para muchos usuarios, la más fácil y cómoda de emplear ya que no necesitan romperse las neuronas.
Sí... está ComfyUi. Si vas a comentarme sobre esto... ahorratelo.

Bueno... si estas leyendo esto, gracias.
Eres de esas personas que entran en el código para ver como funciona o simplemente para ver... y que no haya nada raro, no?
Bueno... sea lo que sea me hace mucha ilusión que estés aquí leyendo esto.

Quiero recordarte de que este programa tiene una licencia MIT, haz lo que quieras pero conserva el aviso de copyright: los creditos del autor original son un código sagrado.

Gracias por descargar y usar mi plugin :)




==================== ENGLISH =============================
Hi. I'm Trojan, the creator of this extension for Automatic1111.

I know that A1111 is outdated, but it's still a powerful tool—and for many users, the easiest and most convenient to use since it doesn't require them to rack their brains.
Yeah... there's ComfyUi. If you're going to comment on that... save it.

Well… if you’re reading this, thanks.
You’re one of those people who dig into the code to see how it works or just to make sure… there’s nothing fishy going on, right?
Well… whatever the case, I’m really excited that you’re here reading this.

I want to remind you that this program is licensed under the MIT License; do whatever you want with it, but keep the copyright notice: crediting the original author is sacred.

Thanks for downloading and using my plugin :)

"""

# VERSIÓN
TAGINFO_VERSION = "1.0.0"
# AUTOR ORIGINAL
TAGINFO_GITHUB_URL = "https://github.com/TrojanCreations"



""" === Apologies? ===

By the way, the comments are in my language... I was too lazy to translate them.
"""

# CONFIGURACION
EXT_DIR = scripts.basedir()
DATA_DIR = os.path.join(EXT_DIR, "data")
DATA_FILE = os.path.join(DATA_DIR, "tags.json")
ICON_DIR = os.path.join(EXT_DIR, "assets", "icons")

TAG_MAX = 200
DESC_MAX = 2000
CAT_MAX = 40
ICON_EMOJI_MAX = 16
ICON_IMG_MAX = 250_000
LANGUAGES = {"en", "es", "fr", "de", "ru", "zh"}
DEFAULT_SETTINGS = {"show_weights": True, "language": "en", "language_chosen": False}

_IMG_RE = re.compile(r"^data:image/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$")

DEFAULT_CATEGORIES = [
    ("cabeza", "Cabeza", "🙂"),
    ("brazos", "Brazos", "💪"),
    ("torso", "Torso", "🧍"),
    ("cadera", "Cadera", "🩳"),
    ("piernas", "Piernas", "🦵"),
    ("prenda", "Prenda", "👗"),
    ("lugar", "Lugar", "📍"),
    ("objetos", "Objetos", "📦"),
]
DEFAULT_IDS = {i for i, _, _ in DEFAULT_CATEGORIES}
_OLD_EMOJI = {i: e for i, _, e in DEFAULT_CATEGORIES}

_lock = threading.Lock()


class IconBody(BaseModel):
    type: str = ""
    value: str = ""


class TagBody(BaseModel):
    tag: str = ""
    description: str = ""
    category: str = ""


class CategoryBody(BaseModel):
    name: str = ""
    icon: IconBody = IconBody()


class SettingsBody(BaseModel):
    show_weights: Optional[bool] = None
    language: Optional[str] = None
    language_chosen: Optional[bool] = None


class ResetBody(BaseModel):
    delete_tags: bool = False


def _err(status, code, **params):
    """Los errores llevan un codigo: la interfaz los traduce al idioma elegido."""
    return HTTPException(status_code=status, detail={"code": code, "params": params})


# ALMACENAMIENTO
def _default_categories():
    return [{"id": i, "name": n, "icon": {"type": "builtin", "value": i}} for i, n, _ in DEFAULT_CATEGORIES]


def _icon_or_none(icon):
    if not isinstance(icon, dict):
        return None
    kind, value = icon.get("type"), icon.get("value")
    if not isinstance(value, str) or not value:
        return None
    if kind == "emoji" and len(value) <= ICON_EMOJI_MAX:
        return {"type": "emoji", "value": value}
    if kind == "builtin" and value in DEFAULT_IDS:
        return {"type": "builtin", "value": value}
    if kind == "image" and len(value) <= ICON_IMG_MAX and _IMG_RE.match(value):
        return {"type": "image", "value": value}
    return None


def _clean_settings(raw):
    s = dict(DEFAULT_SETTINGS)
    if isinstance(raw, dict):
        if isinstance(raw.get("show_weights"), bool):
            s["show_weights"] = raw["show_weights"]
        if raw.get("language") in LANGUAGES:
            s["language"] = raw["language"]
        if isinstance(raw.get("language_chosen"), bool):
            s["language_chosen"] = raw["language_chosen"]
    return s


def _normalize(data):
    """Acepta el formato antiguo (lista de tags) y el nuevo ({categories, tags, settings})."""
    raw_cats = None
    raw_settings = None
    if isinstance(data, list):
        raw_tags = data
    elif isinstance(data, dict):
        raw_tags = data.get("tags", [])
        raw_cats = data.get("categories")
        raw_settings = data.get("settings")
    else:
        raw_tags = []
    if not isinstance(raw_tags, list):
        raw_tags = []

    if isinstance(raw_cats, list):
        cats, seen = [], set()
        for c in raw_cats:
            if not isinstance(c, dict):
                continue
            cid = str(c.get("id", ""))
            name = str(c.get("name", "")).strip()
            if not cid or not name or cid in seen:
                continue
            seen.add(cid)
            icon = _icon_or_none(c.get("icon")) or {"type": "emoji", "value": "🏷️"}
            if cid in DEFAULT_IDS and icon["type"] == "emoji" and icon["value"] == _OLD_EMOJI[cid]:
                icon = {"type": "builtin", "value": cid}
            cats.append({"id": cid, "name": name, "icon": icon})
    else:
        cats = _default_categories()

    ids = {c["id"] for c in cats}
    tags = []
    for t in raw_tags:
        if isinstance(t, dict) and "id" in t and "tag" in t:
            cat = str(t.get("category", "") or "")
            tags.append(
                {
                    "id": str(t["id"]),
                    "tag": str(t["tag"]),
                    "description": str(t.get("description", "")),
                    "category": cat if cat in ids else "",
                }
            )
    return {"categories": cats, "tags": tags, "settings": _clean_settings(raw_settings)}


def _load():
    if not os.path.isfile(DATA_FILE):
        return _normalize(None)
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
    except ValueError:
        try:
            os.replace(DATA_FILE, DATA_FILE + ".corrupt")
        except OSError:
            pass
        return _normalize(None)
    except OSError:
        raise _err(500, "data_read")
    return _normalize(data)


def _save(data):
    try:
        os.makedirs(DATA_DIR, exist_ok=True)
        tmp = DATA_FILE + ".tmp"
        payload = {"categories": data["categories"], "tags": data["tags"], "settings": data["settings"]}
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
        os.replace(tmp, DATA_FILE)
    except OSError:
        raise _err(500, "data_write")


# VALIDACION
def _clean_tag(body: TagBody):
    tag = (body.tag or "").strip()
    desc = (body.description or "").strip()
    if not tag:
        raise _err(400, "tag_empty")
    if len(tag) > TAG_MAX:
        raise _err(400, "tag_too_long", max=TAG_MAX)
    if len(desc) > DESC_MAX:
        raise _err(400, "desc_too_long", max=DESC_MAX)
    return tag, desc, (body.category or "").strip()


def _check_category_exists(data, cat_id):
    if cat_id and not any(c["id"] == cat_id for c in data["categories"]):
        raise _err(400, "cat_not_exist")


def _check_duplicate_tag(tags, tag, ignore_id=None):
    low = tag.casefold()
    for t in tags:
        if t["id"] != ignore_id and t["tag"].casefold() == low:
            raise _err(409, "tag_duplicate", name=t["tag"])


def _clean_category(body: CategoryBody):
    name = (body.name or "").strip()
    if not name:
        raise _err(400, "cat_empty")
    if len(name) > CAT_MAX:
        raise _err(400, "cat_too_long", max=CAT_MAX)
    icon = _icon_or_none({"type": body.icon.type, "value": body.icon.value})
    if icon is None:
        raise _err(400, "icon_invalid")
    return name, icon


def _check_duplicate_category(cats, name, ignore_id=None):
    low = name.casefold()
    for c in cats:
        if c["id"] != ignore_id and c["name"].casefold() == low:
            raise _err(409, "cat_duplicate", name=c["name"])


def _sorted_tags(tags):
    return sorted(tags, key=lambda t: t["tag"].casefold())


def _meta():
    return {"version": TAGINFO_VERSION, "github": TAGINFO_GITHUB_URL}


# API
def _on_app_started(_demo, app: FastAPI):
    if getattr(app.state, "taginfo_registered", False):
        return
    app.state.taginfo_registered = True

    @app.get("/taginfo/icons/{name}.png")
    def get_icon(name: str):
        path = os.path.join(ICON_DIR, name + ".png")
        if name not in DEFAULT_IDS or not os.path.isfile(path):
            raise _err(404, "icon_not_found")
        return FileResponse(path, media_type="image/png", headers={"Cache-Control": "public, max-age=3600"})

    @app.get("/taginfo/data")
    def get_data():
        with _lock:
            data = _load()
        return {
            "categories": data["categories"],
            "tags": _sorted_tags(data["tags"]),
            "settings": data["settings"],
            "meta": _meta(),
        }

    # AJUSTES
    @app.put("/taginfo/settings")
    def update_settings(body: SettingsBody):
        if body.language is not None and body.language not in LANGUAGES:
            raise _err(400, "bad_language")
        with _lock:
            data = _load()
            if body.show_weights is not None:
                data["settings"]["show_weights"] = body.show_weights
            if body.language is not None:
                data["settings"]["language"] = body.language
            if body.language_chosen is not None:
                data["settings"]["language_chosen"] = body.language_chosen
            _save(data)
        return data["settings"]

    @app.post("/taginfo/reset")
    def factory_reset(body: ResetBody):
        with _lock:
            data = _load()
            data["categories"] = _default_categories()
            data["settings"] = dict(DEFAULT_SETTINGS)
            ids = {c["id"] for c in data["categories"]}
            if body.delete_tags:
                data["tags"] = []
            else:
                for t in data["tags"]:
                    if t["category"] not in ids:
                        t["category"] = ""
            _save(data)
        return {
            "categories": data["categories"],
            "tags": _sorted_tags(data["tags"]),
            "settings": data["settings"],
            "meta": _meta(),
        }

    # TAGS
    @app.post("/taginfo/tags")
    def create_tag(body: TagBody):
        tag, desc, cat = _clean_tag(body)
        with _lock:
            data = _load()
            _check_category_exists(data, cat)
            _check_duplicate_tag(data["tags"], tag)
            item = {"id": uuid.uuid4().hex, "tag": tag, "description": desc, "category": cat}
            data["tags"].append(item)
            _save(data)
        return item

    @app.put("/taginfo/tags/{tag_id}")
    def update_tag(tag_id: str, body: TagBody):
        tag, desc, cat = _clean_tag(body)
        with _lock:
            data = _load()
            target = next((t for t in data["tags"] if t["id"] == tag_id), None)
            if target is None:
                raise _err(404, "tag_not_found")
            _check_category_exists(data, cat)
            _check_duplicate_tag(data["tags"], tag, ignore_id=tag_id)
            target["tag"] = tag
            target["description"] = desc
            target["category"] = cat
            _save(data)
        return target

    @app.delete("/taginfo/tags/{tag_id}")
    def delete_tag(tag_id: str):
        with _lock:
            data = _load()
            remaining = [t for t in data["tags"] if t["id"] != tag_id]
            if len(remaining) == len(data["tags"]):
                raise _err(404, "tag_not_found")
            data["tags"] = remaining
            _save(data)
        return {"deleted": tag_id}

    # CATEGORIAS
    @app.post("/taginfo/categories")
    def create_category(body: CategoryBody):
        name, icon = _clean_category(body)
        with _lock:
            data = _load()
            _check_duplicate_category(data["categories"], name)
            item = {"id": uuid.uuid4().hex, "name": name, "icon": icon}
            data["categories"].append(item)
            _save(data)
        return item

    @app.put("/taginfo/categories/{cat_id}")
    def update_category(cat_id: str, body: CategoryBody):
        name, icon = _clean_category(body)
        with _lock:
            data = _load()
            target = next((c for c in data["categories"] if c["id"] == cat_id), None)
            if target is None:
                raise _err(404, "cat_not_found")
            _check_duplicate_category(data["categories"], name, ignore_id=cat_id)
            target["name"] = name
            target["icon"] = icon
            _save(data)
        return target

    @app.delete("/taginfo/categories/{cat_id}")
    def delete_category(cat_id: str):
        with _lock:
            data = _load()
            remaining = [c for c in data["categories"] if c["id"] != cat_id]
            if len(remaining) == len(data["categories"]):
                raise _err(404, "cat_not_found")
            affected = 0
            for t in data["tags"]:
                if t["category"] == cat_id:
                    t["category"] = ""  # los tags no se borran: pasan a "Sin categoria"
                    affected += 1
            data["categories"] = remaining
            _save(data)
        return {"deleted": cat_id, "tags_affected": affected}


# PESTAÑA UI
def _on_ui_tabs():
    with gr.Blocks(analytics_enabled=False) as ui:
        gr.HTML(
            '<div id="taginfo_root" class="ti-root">'
            '<div class="ti-empty">Loading TagInfo…</div>'
            "</div>"
        )
    return [(ui, "TagInfo", "taginfo")]


script_callbacks.on_app_started(_on_app_started)
script_callbacks.on_ui_tabs(_on_ui_tabs)
