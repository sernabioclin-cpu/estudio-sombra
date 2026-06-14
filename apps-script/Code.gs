// ============================================================
// ESTUDIO DE SOMBRA — Apps Script Backend
// Hospital General Reynosa "Dr. José María Cantú Garza"
// Subdirección de Planeación y Calidad · IMSS-Bienestar
// ============================================================

const SS_ID = "TU_SPREADSHEET_ID_AQUI"; // <-- Reemplaza con tu ID de Google Sheets
const ss = () => SpreadsheetApp.openById(SS_ID);

// ── HOJA NAMES ──────────────────────────────────────────────
const SHEETS = {
  usuarios:     "usuarios",
  unidades:     "unidades",
  sesiones:     "sesiones",
  observaciones:"observaciones",
};

// ── HEADERS por hoja ────────────────────────────────────────
const HEADERS = {
  usuarios:     ["id","nombre","email","password","rol","createdAt"],
  unidades:     ["id","nombre","codigo"],
  sesiones:     ["id","unidad","observador_id","observador_nombre","estado","fecha_inicio","fecha_fin"],
  observaciones:["id","sesion_id","fecha","momento","profesional","unidad","realizada","accion","uso_guantes","observador_id","notas"],
};

// ── SEED DATA ────────────────────────────────────────────────
const SEED_ADMIN = {
  id: "admin_seed",
  nombre: "Administrador",
  email: "admin@imssbienestar.gob.mx",
  password: "admin123",
  rol: "admin",
  createdAt: new Date().toISOString(),
};

const SEED_UNIDADES = [
  { id: "u1", nombre: "Consulta Externa", codigo: "CEX" },
  { id: "u2", nombre: "Hospitalización",  codigo: "HOSP" },
  { id: "u3", nombre: "Pediatría",        codigo: "PED" },
  { id: "u4", nombre: "Quirófano",        codigo: "QX" },
  { id: "u5", nombre: "UCI",              codigo: "UCI" },
  { id: "u6", nombre: "UCIN",             codigo: "UCIN" },
  { id: "u7", nombre: "Urgencias",        codigo: "URG" },
];

// ── UTILS ────────────────────────────────────────────────────
function uid() {
  return Utilities.getUuid().replace(/-/g, "").slice(0, 24);
}

function getSheet(name) {
  const spreadsheet = ss();
  let sheet = spreadsheet.getSheetByName(name);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(name);
    sheet.appendRow(HEADERS[name]);
    sheet.getRange(1, 1, 1, HEADERS[name].length)
      .setFontWeight("bold")
      .setBackground("#006657")
      .setFontColor("#ffffff");
  }
  return sheet;
}

function sheetToObjects(sheet) {
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  const headers = data[0];
  return data.slice(1).map(row => {
    const obj = {};
    headers.forEach((h, i) => { obj[h] = row[i]; });
    return obj;
  });
}

function appendRow(sheetName, obj) {
  const sheet = getSheet(sheetName);
  const row = HEADERS[sheetName].map(h => obj[h] !== undefined ? obj[h] : "");
  sheet.appendRow(row);
}

function updateRow(sheetName, id, updates) {
  const sheet = getSheet(sheetName);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const idIdx = headers.indexOf("id");
  for (let i = 1; i < data.length; i++) {
    if (data[i][idIdx] === id) {
      Object.keys(updates).forEach(key => {
        const colIdx = headers.indexOf(key);
        if (colIdx >= 0) sheet.getRange(i + 1, colIdx + 1).setValue(updates[key]);
      });
      return true;
    }
  }
  return false;
}

function deleteRow(sheetName, id) {
  const sheet = getSheet(sheetName);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const idIdx = headers.indexOf("id");
  for (let i = data.length - 1; i >= 1; i--) {
    if (data[i][idIdx] === id) {
      sheet.deleteRow(i + 1);
      return true;
    }
  }
  return false;
}

function cors(output) {
  return output
    .setMimeType(ContentService.MimeType.JSON)
    .addHeader("Access-Control-Allow-Origin", "*")
    .addHeader("Access-Control-Allow-Methods", "GET")
    .addHeader("Access-Control-Allow-Headers", "Content-Type");
}

function ok(data) {
  return cors(ContentService.createTextOutput(JSON.stringify({ ok: true, data })));
}

function err(msg) {
  return cors(ContentService.createTextOutput(JSON.stringify({ ok: false, error: msg })));
}

// ── SETUP (ejecutar una vez manualmente) ────────────────────
function setup() {
  Object.values(SHEETS).forEach(name => getSheet(name));

  // Seed admin si no existe
  const usuarios = sheetToObjects(getSheet(SHEETS.usuarios));
  if (!usuarios.find(u => u.email === SEED_ADMIN.email)) {
    appendRow(SHEETS.usuarios, SEED_ADMIN);
  }

  // Seed unidades
  const unidades = sheetToObjects(getSheet(SHEETS.unidades));
  SEED_UNIDADES.forEach(u => {
    if (!unidades.find(x => x.id === u.id)) appendRow(SHEETS.unidades, u);
  });

  Logger.log("Setup completado ✓");
}

// ── ROUTER ───────────────────────────────────────────────────
function doGet(e) {
  try {
    const action = e.parameter.action || "";
    const p = e.parameter;

    switch (action) {

      // ── AUTH ──────────────────────────────────────────────
      case "login": {
        const users = sheetToObjects(getSheet(SHEETS.usuarios));
        const user = users.find(u => u.email === p.email && u.password === p.password);
        if (!user) return err("Credenciales incorrectas");
        const { password, ...safe } = user;
        return ok(safe);
      }

      case "register": {
        const users = sheetToObjects(getSheet(SHEETS.usuarios));
        if (users.find(u => u.email === p.email)) return err("Email ya registrado");
        const nu = { id: uid(), nombre: p.nombre, email: p.email, password: p.password, rol: "observador", createdAt: new Date().toISOString() };
        appendRow(SHEETS.usuarios, nu);
        const { password, ...safe } = nu;
        return ok(safe);
      }

      // ── USUARIOS ──────────────────────────────────────────
      case "getUsuarios": {
        const users = sheetToObjects(getSheet(SHEETS.usuarios)).map(u => { const { password, ...s } = u; return s; });
        return ok(users);
      }

      case "createUsuario": {
        const users = sheetToObjects(getSheet(SHEETS.usuarios));
        if (users.find(u => u.email === p.email)) return err("Email ya registrado");
        const nu = { id: uid(), nombre: p.nombre, email: p.email, password: p.password, rol: p.rol || "observador", createdAt: new Date().toISOString() };
        appendRow(SHEETS.usuarios, nu);
        return ok({ id: nu.id });
      }

      case "deleteUsuario": {
        deleteRow(SHEETS.usuarios, p.id);
        return ok({});
      }

      // ── UNIDADES ──────────────────────────────────────────
      case "getUnidades": {
        return ok(sheetToObjects(getSheet(SHEETS.unidades)));
      }

      case "createUnidad": {
        const nu = { id: uid(), nombre: p.nombre, codigo: p.codigo };
        appendRow(SHEETS.unidades, nu);
        return ok(nu);
      }

      case "deleteUnidad": {
        deleteRow(SHEETS.unidades, p.id);
        return ok({});
      }

      // ── SESIONES ──────────────────────────────────────────
      case "getSesiones": {
        return ok(sheetToObjects(getSheet(SHEETS.sesiones)));
      }

      case "createSesion": {
        const ns = {
          id: uid(), unidad: p.unidad,
          observador_id: p.observador_id, observador_nombre: p.observador_nombre,
          estado: "activa", fecha_inicio: new Date().toISOString(), fecha_fin: "",
        };
        appendRow(SHEETS.sesiones, ns);
        return ok(ns);
      }

      case "cerrarSesion": {
        updateRow(SHEETS.sesiones, p.id, { estado: "cerrada", fecha_fin: new Date().toISOString() });
        return ok({});
      }

      // ── OBSERVACIONES ─────────────────────────────────────
      case "getObservaciones": {
        return ok(sheetToObjects(getSheet(SHEETS.observaciones)));
      }

      case "createObservacion": {
        const no = {
          id: uid(), sesion_id: p.sesion_id, fecha: new Date().toISOString(),
          momento: parseInt(p.momento), profesional: p.profesional,
          unidad: p.unidad, realizada: p.realizada === "true",
          accion: p.accion, uso_guantes: p.uso_guantes === "true",
          observador_id: p.observador_id, notas: p.notas || "",
        };
        appendRow(SHEETS.observaciones, no);
        return ok(no);
      }

      // ── EXPORT CSV ────────────────────────────────────────
      case "exportCSV": {
        const obs = sheetToObjects(getSheet(SHEETS.observaciones));
        const MOMENTOS_DESC = {
          1: "Antes del contacto con el paciente",
          2: "Antes de tarea aséptica",
          3: "Después de exposición a fluidos corporales",
          4: "Después del contacto con el paciente",
          5: "Después del entorno",
        };
        const now = new Date();
        const ts = Utilities.formatDate(now, "UTC", "yyyy-MM-dd HH:mm") + " UTC";
        const users = sheetToObjects(getSheet(SHEETS.usuarios));
        const genUser = users.find(u => u.id === p.observador_id) || { nombre: "Sistema", email: "" };

        let csv = `Servicios de Salud IMSS Bienestar\n`;
        csv += `"Hospital General Reynosa ""Dr. José María Cantú Garza"""\n`;
        csv += `CLUES: TSIMB001260\n`;
        csv += `Vigilancia de Higiene de Manos · Estrategia OMS (Estudio de Sombra)\n`;
        csv += `Desarrollada y administrada por la Subdirección de Planeación y Calidad\n`;
        csv += `Reporte generado: ${ts}\n`;
        csv += `Generado por: ${genUser.nombre} (${genUser.email})\n`;
        csv += `Filtros: ${p.filtros || "Ninguno"}\n`;
        csv += `Total de oportunidades: ${obs.length}\n\n`;
        csv += `fecha,sesion_id,momento,momento_descripcion,profesional,unidad,realizada,accion,uso_guantes,observador_id,notas\n`;
        obs.forEach(o => {
          csv += [
            o.fecha, o.sesion_id, o.momento, MOMENTOS_DESC[o.momento] || "",
            o.profesional, o.unidad, o.realizada ? "Sí" : "No",
            o.accion, o.uso_guantes ? "Sí" : "No", o.observador_id, o.notas || ""
          ].join(",") + "\n";
        });
        return cors(ContentService.createTextOutput(csv).setMimeType(ContentService.MimeType.TEXT));
      }

      default:
        return err("Acción no reconocida: " + action);
    }
  } catch (e) {
    return err("Error interno: " + e.message);
  }
}
