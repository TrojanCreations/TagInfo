# 🏷️ TagInfo

**Español** · [English](README.md)

Una extensión para **AUTOMATIC1111 (Stable Diffusion WebUI)** donde guardas tus tags con su descripción y su categoría, y los insertas en el prompt con un clic desde **txt2img** e **img2img**.

¿Eres de los que se acuerdan de un tag pero no de qué hacía exactamente? ¿O tienes una libreta de texto con tags que copias y pegas? Esto sustituye a esa libreta: lo apuntas una vez y luego lo tienes a mano mientras generas.

Disponible en **6 idiomas**: English, Español, Français, Deutsch, Русский y 中文.

---

## ✨ Qué te trae

- 💾 **Guardar tags** con un nombre, una descripción (para qué sirve o cuándo usarlo) y una categoría.
- 📁 **8 categorías** de serie, y puedes crear las tuyas con un emoji o con tu propia imagen.
- 🔍 **Buscar y filtrar** por categoría.
- 🖲️ **Un panel flotante** en txt2img e img2img para insertar tags en el prompt con un clic.
- 🎚️ **Pesos** (`+0.1` / `-0.1`) para ajustar un tag justo antes de insertarlo, si quieres.
- 🌍 **6 idiomas** y la opción de **volver a los valores de fábrica** cuando quieras.
- Tus datos se **guardan en un único archivo** que puedes copiar o pasar a otro ordenador.

---

## ✅ Compatibilidad

| Motor | Versión | Estado |
|---|---|---|
| **AUTOMATIC1111** | 1.9.3 (Gradio 3.41.2) | ✅ Probado |
| **AUTOMATIC1111** | 1.8.0 – 1.9.2, y cualquiera posterior a la 1.9.3 | 🟡 Debería funcionar (sin probar) |
| **AUTOMATIC1111** | Anteriores a la 1.8.0 | ⚠️ Puede dar problemas |
| **Forge Neo** | Gradio 4.40.0 | ❓ Sin probar, no garantizado |
| **ComfyUI** | Cualquiera | ❌ No compatible |

**AUTOMATIC1111.** TagInfo se ha probado en la versión **1.9.3**, que usa **Gradio 3.41.2**. Debería ser compatible también con la **1.8.0 y superiores**. En versiones anteriores puede haber problemas de compatibilidad, y **no hay planes** de adaptar la extensión a versiones inferiores a la 1.8.0.

**Forge Neo.** No se ha probado. La compatibilidad **no está garantizada**, porque Forge Neo usa Gradio **4.40.0**, bastante distinto del que se tuvo en cuenta al crear TagInfo. Es posible que la extensión funcione, pero no se puede asegurar. **No hay planes** de hacer una versión estable para Forge Neo.

**ComfyUI.** TagInfo **no es compatible** con ComfyUI.

---

## 📦 Instalación

**Desde la propia WebUI (lo más fácil):**

1. Abre la WebUI y ve a la pestaña **Extensions**.
2. Entra en **Install from URL**.
3. En *URL for extension's git repository* pega la dirección de este repositorio:
4. Pulsa **Install**.
5. Ve a **Installed** y pulsa **Apply and restart UI** (o reinicia la WebUI del todo).

**A mano:**

1. Descarga este repositorio (botón verde **Code → Download ZIP**) y descomprímelo.
2. Copia la carpeta dentro de `stable-diffusion-webui/extensions/`.
3. Reinicia la WebUI.

Si todo va bien, verás una pestaña nueva arriba que se llama **TagInfo** y un botón de etiqueta en txt2img e img2img (abajo te explico dónde).

> 💡 La primera vez, reinicia la WebUI de verdad y recarga el navegador con **Ctrl + F5**. "Reload UI" a veces no basta para que cargue el JavaScript nuevo.

> 🌍 La primera vez que abras la pestaña TagInfo te preguntará en qué idioma la quieres. Luego lo puedes cambiar en Ajustes.

---

## 🕹️ Cómo se usa

### 1. Crear tags (pestaña TagInfo)

En la pestaña **TagInfo** tienes un formulario a un lado y la lista de tus tags al otro.

1. Escribe el **nombre del tag** (por ejemplo `hoodie`).
2. Escribe la **descripción**: lo que significa o cuándo usarlo (por ejemplo "Sudadera con capucha"). Es opcional, pero es lo que hace útil la extensión.
3. Elige una **categoría** (o déjalo en *Sin categoría*).
4. Pulsa **Crear tag**.

Cosas a tener en cuenta:

- No puedes repetir tags: `Hoodie` y `hoodie` cuentan como el mismo.
- El nombre del tag admite hasta 200 caracteres y la descripción hasta 2000.
- Después de crear un tag, la categoría que elegiste se queda seleccionada para que puedas meter varios seguidos en la misma.

En la lista de la derecha puedes:

- **Filtrar** por categoría con el desplegable (hay una opción *Todas las categorías* y otra *Sin categoría*).
- **Modificar** un tag (nombre, descripción o categoría).
- **Eliminar** un tag (te pide confirmación, no se puede deshacer).
- Ver cuántos tags hay: aparece como "X de Y" cuando estás filtrando.

### 2. Usar tus tags al generar (txt2img / img2img)

Debajo del botón **Generate**, en la fila de botones pequeños (donde está el de borrar el prompt), tienes un **botón con forma de etiqueta**. Si pasas el ratón por encima dice "TagInfo: consultar tags".

Al pulsarlo se abre un **panel flotante a la derecha**:

- A la izquierda tienes las **categorías** como iconos, para cambiar de una a otra rápido. *Todas* te enseña todo junto.
- Arriba hay un **buscador**. Busca en el nombre y en la descripción, no distingue mayúsculas ni acentos, y busca en *todas* las categorías aunque tengas una seleccionada.
- Pasa el ratón por encima de un tag para ver su **descripción** en un cuadrito.
- **Haz clic en un tag** y se añade al final del prompt positivo, separado por coma. Verás un avisito verde junto al ratón confirmando que se ha añadido.
- El panel **se queda abierto**, así que puedes ir pulsando varios tags seguidos.

Para cerrarlo: pulsa la **✕**, la tecla **Esc**, o haz clic fuera del panel.

El panel funciona por separado en txt2img y en img2img: lo que insertas va al prompt de la pestaña desde la que lo abriste.

### 3. Pesos (opcional)

Junto a cada tag del panel hay dos botones, **-0.1** y **+0.1**, para ajustar el peso antes de insertarlo.

- El peso por defecto es **1** (sin cambios): se inserta el tag tal cual.
- Si lo cambias, se inserta con el formato de A1111. Por ejemplo, con 1.2 se inserta `(hoodie:1.2)`.
- El rango va de **0.1 a 2.0**, de décima en décima.
- Los pesos **no se guardan**: si recargas la página, vuelven a 1.
- Si no los quieres ver, los puedes desactivar en Ajustes (más abajo). Entonces los tags siempre se insertan sin peso.

> ⚠️ Si un tag ya lleva paréntesis o dos puntos, la extensión no los "escapa" al insertarlo con peso. Es raro, pero si usas tags así, revisa el prompt.

---

## 🗂️ Categorías

Las categorías sirven para tener tus tags ordenados. Vienen **8 por defecto**: Cabeza, Brazos, Torso, Cadera, Piernas, Prenda, Lugar y Objetos. Sus nombres se traducen solos al cambiar el idioma de la interfaz (si renombras una, se respeta el nombre que le pusiste). Son solo un punto de partida: puedes modificarlas, borrarlas o crear las tuyas.

Se gestionan desde **Ajustes** (el botón de la pestaña TagInfo), en el apartado *Categorías*:

- **Crear categoría**: le pones un nombre (hasta 40 caracteres) y un icono. El icono puede ser un **emoji** de la rejilla o una **imagen tuya** (botón *Subir imagen…*). Las imágenes grandes se reducen solas a un tamaño pequeño, así que no te preocupes por el peso del archivo.
- **Modificar categorías**: eliges una y cambias su nombre o su icono.
- **Eliminar categorías**: eliges una y la borras. **Tus tags no se borran**: pasan a *Sin categoría*.

También puedes crear una categoría sobre la marcha: en el desplegable de categoría del formulario hay una opción **➕ Nueva categoría…**.

Tampoco puedes repetir nombres de categoría (`Ropa` y `ropa` serían la misma).

---

## ⚙️ Ajustes

Los encuentras en el botón **Ajustes** de la pestaña TagInfo. Las opciones están repartidas en dos columnas, y abajo del todo aparece la tarjeta del creador.

| Opción | Qué hace |
|---|---|
| **Botones de peso (+0.1 / -0.1)** | Activa o desactiva los botones de peso del panel. Si los desactivas, los tags siempre se insertan sin peso. |
| **Categorías** | Crear, modificar o eliminar categorías (explicado arriba). |
| **Idioma** | Cambia el idioma de la interfaz: English, Español, Français, Deutsch, Русский o 中文. |
| **Valores de fábrica** | Vuelve a la configuración original (explicado justo abajo). |

**Valores de fábrica.** Es el botón de "volver a empezar". Antes de hacer nada te enseña un aviso con lo que va a pasar, y el botón rojo de confirmar se desbloquea tras **10 segundos** para que no lo pulses sin querer. Esto es lo que hace:

- Los **ajustes** vuelven a sus valores por defecto y te vuelve a pedir el idioma.
- Se **restauran las categorías por defecto**. Las categorías que hayas creado tú se eliminan, y sus tags pasan a *Sin categoría*.
- **Tus tags se conservan**, a no ser que marques la casilla *Eliminar también todos mis tags*. Esa casilla **no se puede deshacer**.

---

## 💾 Dónde se guardan mis datos

Todo (tus tags, categorías y ajustes) se guarda en un único archivo:

```
extensions/<carpeta de la extensión>/data/tags.json
```

- **Haz copia de seguridad** de ese archivo de vez en cuando. Si borras la carpeta de la extensión, se pierde.
- Para **pasar tus tags a otro ordenador**, copia ese archivo al mismo sitio en el otro.
- **Actualizar la extensión no borra tus datos**: ese archivo no forma parte del repositorio.
- Si el archivo se estropea y no se puede leer, la extensión lo renombra a `tags.json.corrupt` y empieza de cero, para no machacar el original. Puedes intentar recuperarlo a mano.

---

## 🖼️ ¿Quieres cambiar los iconos de las categorías?

Los iconos de las 8 categorías de serie son imágenes PNG que están en `assets/icons/`. Si quieres poner los tuyos, **sustituye los archivos** manteniendo el mismo nombre (`cabeza.png`, `brazos.png`, `torso.png`, `cadera.png`, `piernas.png`, `prenda.png`, `lugar.png`, `objetos.png`) y recarga la WebUI con **Ctrl + F5**.

---

## 🛠️ Si algo no funciona

- **No veo la pestaña TagInfo, se queda en "Loading TagInfo…" o no aparece el botón de etiqueta:** reinicia la WebUI por completo y recarga con **Ctrl + F5**. Si sigue igual, abre las herramientas del navegador (F12) y mira la pestaña *Console* por si hay errores. Revisa también la tabla de [Compatibilidad](#-compatibilidad).
- **Hago clic en un tag y no se inserta en el prompt:** comprueba que abriste el panel desde la pestaña en la que quieres escribir. Si usas un fork o una versión de la WebUI distinta de la probada, puede que hayan cambiado los nombres internos de los elementos (mira [Limitaciones conocidas](#-limitaciones-conocidas)).
- **Cambié algo en los archivos y no se nota:** Ctrl + F5, y si no, reinicia la WebUI.
- **Mis tags han desaparecido:** mira si existe `data/tags.json` (o `tags.json.corrupt`) dentro de la carpeta de la extensión.

---

## ⚠️ Limitaciones conocidas

Mejor que lo sepas desde el principio:

- Para colocar el botón y el panel y para insertar el texto, la extensión se apoya en tres elementos de A1111: `#txt2img_clear_prompt` / `#img2img_clear_prompt`, `#txt2img_generate_box` / `#img2img_generate_box` y `#txt2img_prompt textarea` / `#img2img_prompt textarea`. Si una versión de A1111 o un fork (Forge, etc.) cambia esos nombres, el botón o la inserción pueden fallar.
- Si tienes varias pestañas del navegador abiertas con TagInfo, gana la última que guarde. La lista se recarga al volver a la pestaña TagInfo.
- La API de la extensión no tiene contraseña propia: es la misma que la de la WebUI. Quien pueda abrir tu WebUI puede ver y modificar tus tags. Ten esto en cuenta si abres la WebUI a tu red o a internet (por ejemplo, con `--listen`).

---

## 🗑️ Desinstalar

Desinstalar TagInfo es simplemente borrar su carpeta:

1. **Haz antes una copia de tus datos** si quieres conservar tus tags: copia `data/tags.json`, que está dentro de la carpeta de la extensión, a un lugar seguro. Al borrar la carpeta se borra también ese archivo.
2. **Cierra la WebUI** (cierra la ventana de la consola o detén el proceso).
3. Ve a `stable-diffusion-webui/extensions/` y **borra la carpeta de TagInfo** (tendrá el nombre que le salió al instalarla).
4. **Vuelve a iniciar la WebUI.** Habrán desaparecido la pestaña TagInfo y el botón de etiqueta de txt2img e img2img.

Si algún día la reinstalas, copia tu `tags.json` dentro de la nueva carpeta `data/` (créala si no existe) y tendrás de vuelta todos tus tags, categorías y ajustes.

---

## 📄 Licencia

Este proyecto está bajo la licencia **MIT**. Puedes usarlo, modificarlo y compartirlo como quieras, pero **mantén el aviso de copyright y los créditos del autor**. Consulta el archivo [LICENSE](LICENSE).

El software se ofrece "tal cual", sin garantías de ningún tipo.

---

## 💜 Créditos

Creado por **Trojan Creations**. Gracias por usar la extensión :)
