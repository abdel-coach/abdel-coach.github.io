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
  if (p.accion === 'mizona') return zona(p); // zona de cada cliente
  if (p.accion) return panel(p); // peticiones de tu panel privado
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
  const cab = ['Fecha', 'Nombre', 'Teléfono', 'Email', 'Objetivo', 'Test', 'Mensaje', 'WhatsApp', 'Estado', 'Notas', 'Código'];
  if (hoja.getLastRow() === 0) hoja.setFrozenRows(1);
  if (hoja.getRange(1, 11).getValue() === '') {
    hoja.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setBackground('#d2ef7a');
  }
  return hoja;
}

function hojaContenido() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let hoja = ss.getSheetByName('Contenido');
  if (!hoja) {
    hoja = ss.insertSheet('Contenido');
    hoja.appendRow(['Fecha', 'Código', 'Título', 'Texto', 'Enlace']);
    hoja.getRange(1, 1, 1, 5).setFontWeight('bold').setBackground('#d2ef7a');
    hoja.setFrozenRows(1);
  }
  return hoja;
}

const seguro = (v, max) => {
  v = String(v || '').slice(0, max || 5000);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
};
const fechaIso = f => f instanceof Date ? f.toISOString() : String(f);

/** Todo lo enviado a cada código: { 'ABCD-EFGH': [ {id, fecha, titulo, texto, enlace}, ... ] } */
function envios() {
  const hoja = hojaContenido(), n = hoja.getLastRow() - 1, porCodigo = {};
  if (n < 1) return porCodigo;
  hoja.getRange(2, 1, n, 5).getValues().forEach((f, i) => {
    const c = String(f[1]);
    if (!c) return;
    (porCodigo[c] = porCodigo[c] || []).push({
      id: i + 2, fecha: fechaIso(f[0]), titulo: String(f[2]).replace(/^'/, ''), texto: String(f[3]).replace(/^'/, ''), enlace: String(f[4])
    });
  });
  Object.keys(porCodigo).forEach(c => porCodigo[c].reverse()); // lo más nuevo primero
  return porCodigo;
}

function nuevoCodigo(usados) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c;
  do {
    const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Date.now());
    c = '';
    for (let i = 0; i < 8; i++) c += abc[(bytes[i] + 256) % abc.length] + (i === 3 ? '-' : '');
  } while (usados.indexOf(c) >= 0);
  return c;
}

/** Zona de cada cliente: con su código solo ve SUS cosas. */
function zona(p) {
  const codigo = String(p.codigo || '').trim().toUpperCase();
  const hoja = hojaClientes(), n = hoja.getLastRow() - 1;
  const filas = n > 0 ? hoja.getRange(2, 1, n, 11).getValues() : [];
  const cli = codigo.length >= 9 ? filas.find(f => String(f[10]) === codigo) : null;
  if (!cli) {
    Utilities.sleep(1500); // frena a quien intente adivinar códigos
    return respuesta({ ok: false, error: 'codigo' });
  }
  return respuesta({ ok: true, nombre: String(cli[1]).trim().split(' ')[0], envios: envios()[codigo] || [] });
}

/** Panel privado: solo responde si la contraseña es correcta. */
function panel(p) {
  if (CLAVE_PANEL === 'CAMBIA_ESTO' || String(p.clave || '') !== CLAVE_PANEL) {
    Utilities.sleep(1500); // frena a quien intente adivinar la contraseña
    return respuesta({ ok: false, error: 'clave' });
  }
  const hoja = hojaClientes();
  const n = hoja.getLastRow() - 1;
  const filas = n > 0 ? hoja.getRange(2, 1, n, 11).getValues() : [];
  // Comprueba que la fila sigue siendo de esa persona (por si has movido filas en la hoja)
  const filaDe = () => {
    const fila = parseInt(p.fila, 10);
    const f = filas[fila - 2];
    return f && String(f[1]) === String(p.nombre) ? fila : 0;
  };

  if (p.accion === 'lista') {
    const env = envios();
    const clientes = filas.map((f, i) => ({
      fila: i + 2, fecha: fechaIso(f[0]),
      nombre: String(f[1]), telefono: String(f[2]).replace(/^'/, ''), email: String(f[3]),
      objetivo: String(f[4]), test: String(f[5]), mensaje: String(f[6]),
      estado: String(f[8] || 'Nuevo'), notas: String(f[9] || '').replace(/^'/, ''),
      codigo: String(f[10] || ''), envios: env[String(f[10])] || []
    })).filter(c => c.nombre);
    return respuesta({ ok: true, clientes: clientes });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (p.accion === 'guardar') {
      const fila = filaDe();
      if (!fila) return respuesta({ ok: false, error: 'recarga' });
      const estado = ESTADOS.indexOf(p.estado) >= 0 ? p.estado : 'Nuevo';
      hoja.getRange(fila, 9, 1, 2).setValues([[estado, seguro(p.notas, 2000)]]);
      return respuesta({ ok: true });
    }
    if (p.accion === 'codigo') {
      const fila = filaDe();
      if (!fila) return respuesta({ ok: false, error: 'recarga' });
      let codigo = String(filas[fila - 2][10] || '');
      if (!codigo) {
        codigo = nuevoCodigo(filas.map(f => String(f[10])));
        hoja.getRange(fila, 11).setValue(codigo);
      }
      return respuesta({ ok: true, codigo: codigo });
    }
    if (p.accion === 'enviar') {
      const codigo = String(p.codigo || '');
      if (!codigo || !filas.some(f => String(f[10]) === codigo)) return respuesta({ ok: false, error: 'codigo' });
      const titulo = seguro(p.titulo, 200), enlace = String(p.enlace || '').trim();
      if (!titulo) return respuesta({ ok: false, error: 'titulo' });
      hojaContenido().appendRow([new Date(), codigo, titulo, seguro(p.texto, 5000), /^https:\/\/\S+$/.test(enlace) ? enlace : '']);
      return respuesta({ ok: true });
    }
    if (p.accion === 'borrar') {
      const hc = hojaContenido(), id = parseInt(p.id, 10);
      if (!(id >= 2 && id <= hc.getLastRow()) || String(hc.getRange(id, 2).getValue()) !== String(p.codigo)) {
        return respuesta({ ok: false, error: 'recarga' });
      }
      hc.deleteRow(id);
      return respuesta({ ok: true });
    }
  } finally {
    lock.releaseLock();
  }
  return respuesta({ ok: false, error: 'accion' });
}

/** Ejecuta esta función una vez desde el editor para dar permisos y probar el aviso. */
function probar() {
  doPost({ parameter: { nombre: 'Prueba', telefono: '+34 600 000 000', objetivo: 'Ganar músculo', test: 'Prueba', mensaje: 'Esto es una prueba' } });
}
