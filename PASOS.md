# Cómo poner tu web en marcha (gratis y sin límites)

La web se aloja en **GitHub Pages**: es gratis, no funciona por créditos y no caduca.
Los formularios se guardan en una **Hoja de Google**: tienes una fila por persona y
te llega un correo a abdeljm19@gmail.com cada vez que alguien lo rellena.

---

## Paso 1 · Crear la hoja donde verás a tus clientes (10 min)

1. Entra en **sheets.new** con tu cuenta abdeljm19@gmail.com. Ponle de nombre «Clientes web».
2. Arriba: **Extensiones → Apps Script**.
3. Borra lo que haya y pega todo el contenido del archivo `google-apps-script.gs`. Pulsa 💾 Guardar.
4. Arriba, en el desplegable de funciones, elige **probar** y pulsa **▶ Ejecutar**.
   - Google te pedirá permisos: *Revisar permisos → tu cuenta → Configuración avanzada →
     Ir a (proyecto) → Permitir*. (Es tu propio script, es normal que avise).
   - Te llegará un correo de prueba y verás una fila «Prueba» en la hoja. Ya puedes borrarla.
5. Pulsa **Implementar → Nueva implementación**.
   - Tipo (rueda ⚙️): **Aplicación web**
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
   - Pulsa **Implementar** y **copia la URL** (empieza por `https://script.google.com/macros/s/...`).
6. Mándame esa URL y la pongo en la web (o pégala tú en `index.html`, en la línea
   `const SHEET_URL = '';`, entre las comillas).

Para ver tus clientes desde el móvil: app **Google Sheets** → «Clientes web».
La columna «WhatsApp» tiene un enlace directo para escribir a cada persona, y en
«Estado» puedes ir poniendo *Contactado*, *Cliente*, etc.

## Paso 2 · Subir la web (10 min)

1. Crea una cuenta gratis en **github.com** (si no tienes).
2. Pulsa **+ → New repository**. Nombre: `abdel-coaching`. Marca **Public**. Crear.
3. Pulsa **uploading an existing file** y arrastra `index.html` y la carpeta `fotos`
   con tus fotos dentro. Abajo, **Commit changes**.
4. Ve a **Settings → Pages**. En «Branch» elige **main** y **/(root)** → **Save**.
5. En 1–2 minutos tu web estará en:
   **https://abdel-coach.github.io**
   Ese es el enlace para tu bio de Instagram.

## Las fotos

Ya están puestas en la carpeta `fotos` (hero, antes, pista, espalda, foto1 y foto2).
Si algún día quieres cambiar una, sube otra con el mismo nombre y se reemplaza sola.

## Panel privado «Mis clientes» y app en el móvil

- Panel: https://abdel-coach.github.io/panel.html (no aparece en la web; protegido con contraseña).
- La contraseña va SOLO en Apps Script (`const CLAVE_PANEL = '...'`), nunca en GitHub.
- Después de cambiar el script: Implementar → Gestionar implementaciones → lápiz → Versión: «Nueva versión» → Implementar. Así la dirección no cambia.
- Instalar como app en iPhone: abrir en Safari → Compartir → «Añadir a pantalla de inicio». En Android: Chrome → ⋮ → «Instalar aplicación».

## Zona de cada cliente («Mi zona»)

- Página para clientes: https://abdel-coach.github.io/mi-zona.html (enlace «Mi zona» en la web).
- En tu panel, abre un cliente → «Su zona» → «Crear acceso». Se le asigna un código (columna «Código» de la hoja).
- «Mandar acceso» abre WhatsApp con su enlace y su código. Con eso solo ve lo suyo.
- «Enviar a su zona»: título, texto y un enlace opcional (PDF o vídeo de Google Drive compartido como «Cualquier persona con el enlace», YouTube…).
- Lo enviado se guarda en la pestaña «Contenido» de la hoja.
