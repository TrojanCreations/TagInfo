# 🏷️ TagInfo

**English** · [Español](README.es.md)

An extension for **AUTOMATIC1111 (Stable Diffusion WebUI)** where you save your tags together with a description and a category, and insert them into your prompt with a single click from **txt2img** and **img2img**.

Ever remember a tag but not what it actually did? Or keep a notepad full of tags that you copy and paste? This replaces that notepad: write a tag down once, then have it at hand while you generate.

Available in **6 languages**: English, Español, Français, Deutsch, Русский and 中文.

---

## ✨ What you get

- **Save tags** with a name, a description (what it's for or when to use it) and a category.
- **8 built-in categories**, and you can create your own with an emoji or your own image.
- **Search and filter** by category.
- **A floating panel** in txt2img and img2img to insert tags into the prompt with one click.
- **Weights** (`+0.1` / `-0.1`) to adjust a tag right before inserting it, if you want.
- **6 languages** and the option to **reset to factory settings** whenever you like.
- Your data is **saved in a single file** that you can copy or move to another computer.

---

## ✅ Compatibility

| Engine | Version | Status |
|---|---|---|
| **AUTOMATIC1111** | 1.9.3 (Gradio 3.41.2) | ✅ Tested |
| **AUTOMATIC1111** | 1.8.0 – 1.9.2, and anything newer than 1.9.3 | 🟡 Should work (not tested) |
| **AUTOMATIC1111** | Older than 1.8.0 | ⚠️ May have problems |
| **Forge Neo** | Gradio 4.40.0 | ❓ Not tested, not guaranteed |
| **ComfyUI** | Any | ❌ Not compatible |

**AUTOMATIC1111.** TagInfo has been tested on version **1.9.3**, which uses **Gradio 3.41.2**. It should also work on **1.8.0 and newer**. On older versions you may run into compatibility problems, and there are **no plans** to adapt the extension to versions older than 1.8.0.

**Forge Neo.** It hasn't been tested there. Compatibility is **not guaranteed**, because Forge Neo uses Gradio **4.40.0**, which is quite different from the one TagInfo was built for. The extension may well work, but I can't promise it. There are **no plans** to make a stable version for Forge Neo.

**ComfyUI.** TagInfo is **not compatible** with ComfyUI.

---

## 📦 Installation

**From the WebUI itself (the easy way):**

1. Open the WebUI and go to the **Extensions** tab.
2. Open **Install from URL**.
3. In *URL for extension's git repository*, paste this repository's address:
4. Click **Install**.
5. Go to **Installed** and click **Apply and restart UI** (or fully restart the WebUI).

**Manually:**

1. Download this repository (green **Code → Download ZIP** button) and unzip it.
2. Copy the folder into `stable-diffusion-webui/extensions/`.
3. Restart the WebUI.

If everything goes well, you'll see a new **TagInfo** tab at the top and a tag-shaped button in txt2img and img2img (I explain where below).

> 💡 The first time, restart the WebUI properly and reload the browser with **Ctrl + F5**. "Reload UI" sometimes isn't enough for the new JavaScript to load.

> 🌍 The first time you open the TagInfo tab it will ask which language you want. You can change it later in Settings.

---

## 🕹️ How to use it

### 1. Create tags (TagInfo tab)

The **TagInfo** tab has a form on one side and the list of your tags on the other.

1. Type the **tag name** (for example `hoodie`).
2. Type the **description**: what it means or when to use it (for example "Hooded sweatshirt"). It's optional, but it's what makes the extension useful.
3. Pick a **category** (or leave it as *No category*).
4. Click **Create tag**.

Things to keep in mind:

- You can't have duplicate tags: `Hoodie` and `hoodie` count as the same one.
- A tag name can be up to 200 characters and a description up to 2000.
- After creating a tag, the category you picked stays selected so you can add several in a row to the same one.

In the list you can:

- **Filter** by category with the dropdown (there are *All categories* and *No category* options).
- **Edit** a tag (name, description or category).
- **Delete** a tag (it asks for confirmation and can't be undone).
- See how many tags there are: it shows as "X of Y" while you're filtering.

### 2. Use your tags while generating (txt2img / img2img)

Below the **Generate** button, in the row of small buttons (where the clear-prompt button is), there's a **tag-shaped button**. If you hover over it, it says "TagInfo: browse tags".

Clicking it opens a **floating panel on the right**:

- On the left you have the **categories** as icons, so you can switch between them quickly. *All* shows everything together.
- At the top there's a **search box**. It searches both name and description, ignores capitals and accents, and searches *all* categories even if you have one selected.
- Hover over a tag to see its **description** in a small tooltip.
- **Click a tag** and it's added to the end of the positive prompt, separated by a comma. A small green note next to your cursor confirms it was added.
- The panel **stays open**, so you can click several tags in a row.

To close it: click the **✕**, press **Esc**, or click outside the panel.

The panel works separately in txt2img and img2img: whatever you insert goes into the prompt of the tab you opened it from.

### 3. Weights (optional)

Next to each tag in the panel there are two buttons, **-0.1** and **+0.1**, to adjust its weight before inserting it.

- The default weight is **1** (no change): the tag is inserted as is.
- If you change it, it's inserted in A1111's format. For example, at 1.2 it inserts `(hoodie:1.2)`.
- The range goes from **0.1 to 2.0**, in steps of 0.1.
- Weights are **not saved**: if you reload the page, they go back to 1.
- If you don't want to see them, you can turn them off in Settings (see below). Tags will then always be inserted without a weight.

> ⚠️ If a tag already contains parentheses or colons, the extension doesn't escape them when inserting it with a weight. It's rare, but if you use tags like that, check your prompt.

---

## 🗂️ Categories

Categories keep your tags tidy. **8 come built in**: Head, Arms, Torso, Hips, Legs, Clothing, Place and Objects. Their names are translated automatically when you change the interface language (if you rename one, your name is kept as you wrote it). They're just a starting point: you can edit them, delete them or create your own.

You manage them from **Settings** (the button in the TagInfo tab), under *Categories*:

- **Create category**: give it a name (up to 40 characters) and an icon. The icon can be an **emoji** from the grid or **your own image** (*Upload image…* button). Large images are automatically shrunk to a small size, so don't worry about file size.
- **Edit categories**: pick one and change its name or icon.
- **Delete categories**: pick one and remove it. **Your tags are not deleted**: they move to *No category*.

You can also create a category on the fly: the category dropdown in the form has a **➕ New category…** option.

Category names can't be duplicated either (`Clothes` and `clothes` would be the same).

---

## ⚙️ Settings

You'll find them under the **Settings** button in the TagInfo tab. The options are laid out in two columns, with the creator's card at the bottom.

| Option | What it does |
|---|---|
| **Weight buttons (+0.1 / -0.1)** | Turns the panel's weight buttons on or off. If you turn them off, tags are always inserted without a weight. |
| **Categories** | Create, edit or delete categories (explained above). |
| **Language** | Changes the interface language: English, Español, Français, Deutsch, Русский or 中文. |
| **Factory reset** | Goes back to the original configuration (explained right below). |

**Factory reset.** This is the "start over" button. Before doing anything it shows you a notice with what's going to happen, and the red confirm button unlocks after **10 seconds** so you can't press it by accident. Here's what it does:

- **Settings** go back to their defaults and it asks for your language again.
- The **default categories are restored**. Categories you created yourself are removed, and their tags move to *No category*.
- **Your tags are kept**, unless you tick the *Also delete all my tags* checkbox. That checkbox **can't be undone**.

---

## 💾 Where is my data stored

Everything (your tags, categories and settings) is saved in a single file:

```
extensions/<extension folder>/data/tags.json
```

- **Back up** that file from time to time. If you delete the extension folder, it's gone.
- To **move your tags to another computer**, copy that file to the same place on the other one.
- **Updating the extension doesn't delete your data**: that file isn't part of the repository.
- If the file gets corrupted and can't be read, the extension renames it to `tags.json.corrupt` and starts fresh, so the original isn't overwritten. You can try to recover it by hand.

---

## 🖼️ Want to change the category icons?

The icons of the 8 built-in categories are PNG images located in `assets/icons/`. If you want to use your own, **replace the files** keeping the same names (`cabeza.png`, `brazos.png`, `torso.png`, `cadera.png`, `piernas.png`, `prenda.png`, `lugar.png`, `objetos.png`) and reload the WebUI with **Ctrl + F5**.

---

## 🛠️ If something doesn't work

- **I can't see the TagInfo tab, it stays on "Loading TagInfo…" or the tag button doesn't show up:** fully restart the WebUI and reload with **Ctrl + F5**. If it's still the same, open the browser's developer tools (F12) and check the *Console* tab for errors. Also check the [Compatibility](#-compatibility) table.
- **I click a tag and it doesn't get inserted into the prompt:** make sure you opened the panel from the tab you want to write in. If you use a fork or a WebUI version other than the tested one, the internal element names may have changed (see [Known limitations](#-known-limitations)).
- **I changed something in the files and nothing changed:** Ctrl + F5, and if that doesn't work, restart the WebUI.
- **My tags have disappeared:** check whether `data/tags.json` (or `tags.json.corrupt`) exists inside the extension folder.

---

## ⚠️ Known limitations

Better to know up front:

- To place the button and the panel, and to insert text, the extension relies on three A1111 elements: `#txt2img_clear_prompt` / `#img2img_clear_prompt`, `#txt2img_generate_box` / `#img2img_generate_box` and `#txt2img_prompt textarea` / `#img2img_prompt textarea`. If an A1111 version or a fork (Forge, etc.) renames them, the button or the insertion may fail.
- If you have several browser tabs open with TagInfo, the last one to save wins. The list reloads when you return to the TagInfo tab.
- The extension's API has no password of its own: it's the same as the WebUI's. Anyone who can open your WebUI can view and modify your tags. Keep this in mind if you expose the WebUI to your network or the internet (for example, with `--listen`).

---

## 🗑️ Uninstalling

Uninstalling TagInfo is just deleting its folder:

1. **Back up your data first** if you want to keep your tags: copy `data/tags.json` from inside the extension folder somewhere safe. Deleting the folder deletes that file too.
2. **Close the WebUI** (close the console window or stop the process).
3. Go to `stable-diffusion-webui/extensions/` and **delete the TagInfo folder** (it has the name it got when you installed it).
4. **Start the WebUI again.** The TagInfo tab and the tag button in txt2img and img2img will be gone.

If you ever reinstall it, copy your `tags.json` back into the new `data/` folder (create it if it doesn't exist) and you'll have all your tags, categories and settings again.

---

## 📄 License

This project is under the **MIT** license. You can use, modify and share it however you like, but **keep the copyright notice and the author's credits**. See the [LICENSE](LICENSE) file.

The software is provided "as is", without warranty of any kind.

---

## 💜 Credits

Created by **Trojan Creations**. Thanks for using the extension :)
