/**
 * Recibe los formularios de la web de Abdel:
 *  - guarda cada persona en una fila de la hoja "Clientes"
 *  - envía un aviso por correo
 * Se pega en: Hoja de Google > Extensiones > Apps Script
 */
const EMAIL_AVISO = 'abdeljm19@gmail.com';
const WHATSAPP_LINK = 'https://wa.me/';
// Contraseña de tu panel privado «Mis clientes». Cámbiala por una tuya (larga, que nadie adivine).
// Escríbela SOLO aquí en Apps Script, nunca en GitHub.
const CLAVE_PANEL = 'CAMBIA_ESTO';
const ESTADOS = ['Nuevo', 'Contactado', 'Cliente', 'Descartado'];

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.accion) return panel(p); // peticiones del panel privado
  if (p.web) return respuesta(); // anti-spam (campo oculto)

  const limpio = v => {
    v = String(v || '').slice(0, 1000).trim();
    return /^[=+\-@]/.test(v) ? "'" + v : v; // evita fórmulas en la hoja
  };
  const d = {
    nombre: limpio(p.nombre), telefono: limpio(p.telefono), email: limpio(p.email),
    objetivo: limpio(p.objetivo), test: limpio(p.test), mensaje: limpio(p.mensaje)
  };
  if (!d.nombre || !d.telefono) return respuesta();

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const hoja = hojaClientes();
    const num = d.telefono.replace(/\D/g, '');
    const numWa = num.length === 9 ? '34' + num : num;
    hoja.appendRow([new Date(), d.nombre, "'" + d.telefono.replace(/^'/, ''), d.email, d.objetivo,
      d.test, d.mensaje, WHATSAPP_LINK + numWa, 'Nuevo']);
  } finally {
    lock.releaseLock();
  }

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = d.telefono.replace(/\D/g, '');
  const numWa = num.length === 9 ? '34' + num : num;
  MailApp.sendEmail({
    to: EMAIL_AVISO,
    subject: '🔔 Nuevo cliente en tu web: ' + d.nombre,
    htmlBody:
      '<h2>' + esc(d.nombre) + ' quiere información</h2>' +
      '<p><b>Teléfono:</b> ' + esc(d.telefono.replace(/^'/, '')) + '<br>' +
      '<b>Email:</b> ' + esc(d.email || '—') + '<br>' +
      '<b>Objetivo:</b> ' + esc(d.objetivo) + '<br>' +
      '<b>Test:</b> ' + esc(d.test || 'No lo hizo') + '<br>' +
      '<b>Mensaje:</b> ' + esc(d.mensaje || '—') + '</p>' +
      '<p><a href="' + WHATSAPP_LINK + numWa + '">👉 Escribirle por WhatsApp</a></p>' +
      '<p><a href="' + SpreadsheetApp.getActiveSpreadsheet().getUrl() + '">Ver todos tus clientes en la hoja</a></p>'
  });
  return respuesta();
}

function respuesta(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj || { ok: true })).setMimeType(ContentService.MimeType.JSON);
}

function hojaClientes() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let hoja = ss.getSheetByName('Clientes');
  if (!hoja) hoja = ss.insertSheet('Clientes');
  if (hoja.getLastRow() === 0) {
    hoja.appendRow(['Fecha', 'Nombre', 'Teléfono', 'Email', 'Objetivo', 'Test', 'Mensaje', 'WhatsApp', 'Estado', 'Notas']);
    hoja.getRange(1, 1, 1, 10).setFontWeight('bold').setBackground('#d2ef7a');
    hoja.setFrozenRows(1);
  } else if (hoja.getRange(1, 10).getValue() === '') {
    hoja.getRange(1, 10).setValue('Notas').setFontWeight('bold').setBackground('#d2ef7a');
  }
  return hoja;
}

/** Panel privado: solo responde si la contraseña es correcta. */
function panel(p) {
  if (CLAVE_PANEL === 'CAMBIA_ESTO' || String(p.clave || '') !== CLAVE_PANEL) {
    Utilities.sleep(1500); // frena a quien intente adivinar la contraseña
    return respuesta({ ok: false, error: 'clave' });
  }
  const hoja = hojaClientes();
  if (p.accion === 'lista') {
    const n = hoja.getLastRow() - 1;
    if (n < 1) return respuesta({ ok: true, clientes: [] });
    const filas = hoja.getRange(2, 1, n, 10).getValues();
    const clientes = filas.map((f, i) => ({
      fila: i + 2,
      fecha: f[0] instanceof Date ? f[0].toISOString() : String(f[0]),
      nombre: String(f[1]), telefono: String(f[2]).replace(/^'/, ''), email: String(f[3]),
      objetivo: String(f[4]), test: String(f[5]), mensaje: String(f[6]),
      estado: String(f[8] || 'Nuevo'), notas: String(f[9] || '')
    })).filter(c => c.nombre);
    return respuesta({ ok: true, clientes: clientes });
  }
  if (p.accion === 'guardar') {
    const fila = parseInt(p.fila, 10);
    if (!(fila >= 2 && fila <= hoja.getLastRow())) return respuesta({ ok: false, error: 'fila' });
    const estado = ESTADOS.indexOf(p.estado) >= 0 ? p.estado : 'Nuevo';
    let notas = String(p.notas || '').slice(0, 2000);
    if (/^[=+\-@]/.test(notas)) notas = "'" + notas;
    hoja.getRange(fila, 9, 1, 2).setValues([[estado, notas]]);
    return respuesta({ ok: true });
  }
  return respuesta({ ok: false, error: 'accion' });
}

/** Ejecuta esta función una vez desde el editor para dar permisos y probar el aviso. */
function probar() {
  doPost({ parameter: { nombre: 'Prueba', telefono: '+34 600 000 000', objetivo: 'Ganar músculo', test: 'Prueba', mensaje: 'Esto es una prueba' } });
}
