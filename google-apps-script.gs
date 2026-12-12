/**
 * Recibe los formularios de la web de Abdel:
 *  - guarda cada persona en una fila de la hoja "Clientes"
 *  - envía un aviso por correo
 * Se pega en: Hoja de Google > Extensiones > Apps Script
 */
const EMAIL_AVISO = 'abdeljm19@gmail.com';
const WHATSAPP_LINK = 'https://wa.me/';

function doPost(e) {
  const p = (e && e.parameter) || {};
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
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let hoja = ss.getSheetByName('Clientes');
    if (!hoja) hoja = ss.insertSheet('Clientes');
    if (hoja.getLastRow() === 0) {
      hoja.appendRow(['Fecha', 'Nombre', 'Teléfono', 'Email', 'Objetivo', 'Test', 'Mensaje', 'WhatsApp', 'Estado']);
      hoja.getRange(1, 1, 1, 9).setFontWeight('bold').setBackground('#d2ef7a');
      hoja.setFrozenRows(1);
    }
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

function respuesta() {
  return ContentService.createTextOutput('{"ok":true}').setMimeType(ContentService.MimeType.JSON);
}

/** Ejecuta esta función una vez desde el editor para dar permisos y probar el aviso. */
function probar() {
  doPost({ parameter: { nombre: 'Prueba', telefono: '+34 600 000 000', objetivo: 'Ganar músculo', test: 'Prueba', mensaje: 'Esto es una prueba' } });
}
