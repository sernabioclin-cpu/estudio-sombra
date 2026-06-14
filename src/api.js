// ── API LAYER — GET-only pattern (Apps Script compatible) ───
// Reemplaza esta URL con tu Web App URL después de publicar el Apps Script

export const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbx-l6CVq1jiGncdViNi8fQeOEJedXr2jQFS38zCZmt9LjkhYXoHSxgn07xcS93LBn5ETQ/exec";

async function call(params) {
  const url = new URL(SCRIPT_URL);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
  });
  const res = await fetch(url.toString(), { redirect: "follow" });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || "Error desconocido");
  return json.data;
}

// AUTH
export const login = (email, password) => call({ action: "login", email, password });
export const register = (nombre, email, password) => call({ action: "register", nombre, email, password });

// USUARIOS
export const getUsuarios = () => call({ action: "getUsuarios" });
export const createUsuario = (nombre, email, password, rol) => call({ action: "createUsuario", nombre, email, password, rol });
export const deleteUsuario = (id) => call({ action: "deleteUsuario", id });

// UNIDADES
export const getUnidades = () => call({ action: "getUnidades" });
export const createUnidad = (nombre, codigo) => call({ action: "createUnidad", nombre, codigo });
export const deleteUnidad = (id) => call({ action: "deleteUnidad", id });

// SESIONES
export const getSesiones = () => call({ action: "getSesiones" });
export const createSesion = (unidad, observador_id, observador_nombre) =>
  call({ action: "createSesion", unidad, observador_id, observador_nombre });
export const cerrarSesion = (id) => call({ action: "cerrarSesion", id });

// OBSERVACIONES
export const getObservaciones = () => call({ action: "getObservaciones" });
export const createObservacion = (data) => call({ action: "createObservacion", ...data });
