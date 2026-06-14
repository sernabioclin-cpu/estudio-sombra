import { useState, useEffect, useCallback, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, CartesianGrid,
} from "recharts";
import * as api from "./api.js";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const C = {
  verde: "#006657", verdeOscuro: "#004d40", verdeMedio: "#00796b",
  dorado: "#BC955C", crema: "#DDC9A3", vino: "#6B2332",
  bg: "#f5f5f0", white: "#ffffff",
  textDark: "#1a1a1a", textMid: "#4a4a4a", textLight: "#888",
  border: "#e0ddd5", error: "#c62828", success: "#2e7d32",
};

const MOMENTOS = [
  { id: 1, label: "M1", desc: "Antes del contacto con el paciente" },
  { id: 2, label: "M2", desc: "Antes de tarea aséptica" },
  { id: 3, label: "M3", desc: "Después de exposición a fluidos corporales" },
  { id: 4, label: "M4", desc: "Después del contacto con el paciente" },
  { id: 5, label: "M5", desc: "Después del entorno" },
];

const PROFESIONALES = [
  "Médico (a)", "Residente", "MIP", "Enfermera (o)",
  "EPSS", "Estudiante de enfermería", "Camillero",
  "Personal de laboratorio", "Otras categorías",
];

const MOMENTOS_DESC = {
  1: "Antes del contacto con el paciente",
  2: "Antes de tarea aséptica",
  3: "Después de exposición a fluidos corporales",
  4: "Después del contacto con el paciente",
  5: "Después del entorno",
};

const ROL_LABELS = { admin: "ADMINISTRADOR", supervisor: "SUPERVISOR", observador: "OBSERVADOR" };

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const globalCss = `
  @import url('https://fonts.googleapis.com/css2?family=Chivo:wght@300;400;600;700&family=IBM+Plex+Sans:wght@300;400;500;600&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'IBM Plex Sans', sans-serif; background: ${C.bg}; color: ${C.textDark}; }
  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: ${C.border}; }
  ::-webkit-scrollbar-thumb { background: ${C.verde}; border-radius: 3px; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
`;

// ─── TINY UI COMPONENTS ───────────────────────────────────────────────────────
const Btn = ({ children, onClick, variant = "primary", size = "md", disabled, loading, style = {} }) => {
  const base = {
    display: "inline-flex", alignItems: "center", gap: 6,
    border: "none", borderRadius: 6, cursor: (disabled || loading) ? "not-allowed" : "pointer",
    fontFamily: "'IBM Plex Sans', sans-serif", fontWeight: 600,
    fontSize: size === "sm" ? 13 : 14,
    padding: size === "sm" ? "6px 14px" : "10px 20px",
    transition: "all .15s", opacity: (disabled || loading) ? .6 : 1,
  };
  const variants = {
    primary: { background: C.verde, color: "#fff" },
    secondary: { background: C.crema, color: C.verdeOscuro },
    danger: { background: C.vino, color: "#fff" },
    ghost: { background: "transparent", color: C.verde, border: `1px solid ${C.verde}` },
  };
  return (
    <button style={{ ...base, ...variants[variant], ...style }} onClick={onClick} disabled={disabled || loading}>
      {loading ? <span style={{ display: "inline-block", width: 14, height: 14, border: "2px solid rgba(255,255,255,.4)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin .7s linear infinite" }} /> : null}
      {children}
    </button>
  );
};

const Input = ({ label, value, onChange, type = "text", placeholder, error, style = {} }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 4, ...style }}>
    {label && <label style={{ fontSize: 12, fontWeight: 600, color: C.textMid, textTransform: "uppercase", letterSpacing: .5 }}>{label}</label>}
    <input
      type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      style={{
        border: `1px solid ${error ? C.error : C.border}`, borderRadius: 6,
        padding: "9px 12px", fontSize: 14, background: "#fff", color: C.textDark,
        fontFamily: "'IBM Plex Sans', sans-serif", outline: "none",
      }}
    />
    {error && <span style={{ fontSize: 12, color: C.error }}>{error}</span>}
  </div>
);

const Select = ({ label, value, onChange, options, style = {} }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 4, ...style }}>
    {label && <label style={{ fontSize: 12, fontWeight: 600, color: C.textMid, textTransform: "uppercase", letterSpacing: .5 }}>{label}</label>}
    <select value={value} onChange={e => onChange(e.target.value)}
      style={{ border: `1px solid ${C.border}`, borderRadius: 6, padding: "9px 12px", fontSize: 14, background: "#fff", color: C.textDark, fontFamily: "'IBM Plex Sans', sans-serif", cursor: "pointer" }}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>
);

const Badge = ({ children, color = C.verde }) => (
  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: .8, padding: "2px 8px", borderRadius: 4, background: color + "22", color, textTransform: "uppercase" }}>{children}</span>
);

const Card = ({ children, style = {} }) => (
  <div style={{ background: "#fff", borderRadius: 10, border: `1px solid ${C.border}`, padding: 24, ...style }}>{children}</div>
);

const Modal = ({ title, children, onClose, width = 500 }) => (
  <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
    onClick={e => e.target === e.currentTarget && onClose()}>
    <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: width, maxHeight: "90vh", overflow: "auto" }}>
      <div style={{ padding: "20px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 18, color: C.verdeOscuro }}>{title}</h3>
        <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: C.textMid }}>×</button>
      </div>
      <div style={{ padding: 24 }}>{children}</div>
    </div>
  </div>
);

const Toast = ({ msg, type }) => msg ? (
  <div style={{
    position: "fixed", bottom: 24, right: 24, zIndex: 2000,
    background: type === "error" ? C.vino : C.verde,
    color: "#fff", padding: "12px 20px", borderRadius: 8,
    fontWeight: 600, fontSize: 14, boxShadow: "0 4px 20px rgba(0,0,0,.25)",
    animation: "fadeIn .2s",
  }}>{msg}</div>
) : null;

const Spinner = ({ text = "Cargando…" }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 60, gap: 16 }}>
    <div style={{ width: 36, height: 36, border: `3px solid ${C.border}`, borderTopColor: C.verde, borderRadius: "50%", animation: "spin .7s linear infinite" }} />
    <span style={{ color: C.textMid, fontSize: 14 }}>{text}</span>
  </div>
);

// ─── LOGIN ────────────────────────────────────────────────────────────────────
function LoginPage({ onLogin }) {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("login");
  const [reg, setReg] = useState({ nombre: "", email: "", pass: "", pass2: "" });
  const [regErr, setRegErr] = useState({});
  const [regOk, setRegOk] = useState(false);
  const [regLoading, setRegLoading] = useState(false);

  const handleLogin = async () => {
    setErr(""); setLoading(true);
    try {
      const user = await api.login(email, pass);
      onLogin(user);
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  const handleRegister = async () => {
    const e = {};
    if (!reg.nombre.trim()) e.nombre = "Requerido";
    if (!reg.email.includes("@")) e.email = "Email inválido";
    if (reg.pass.length < 6) e.pass = "Mínimo 6 caracteres";
    if (reg.pass !== reg.pass2) e.pass2 = "No coinciden";
    if (Object.keys(e).length) { setRegErr(e); return; }
    setRegLoading(true);
    try {
      await api.register(reg.nombre, reg.email, reg.pass);
      setRegOk(true);
    } catch (e) { setRegErr({ email: e.message }); }
    finally { setRegLoading(false); }
  };

  return (
    <div style={{ minHeight: "100vh", background: `linear-gradient(135deg, ${C.verdeOscuro} 0%, ${C.verde} 60%, ${C.verdeMedio} 100%)`, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <style>{globalCss}</style>
      <div style={{ width: "100%", maxWidth: 420 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ width: 64, height: 64, background: C.dorado, borderRadius: "50%", margin: "0 auto 16px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: 28 }}>🩺</span>
          </div>
          <h1 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 28, color: "#fff", fontWeight: 700 }}>Estudio de Sombra</h1>
          <p style={{ color: "rgba(255,255,255,.7)", fontSize: 13, marginTop: 4 }}>IMSS BIENESTAR · HIGIENE DE MANOS OMS</p>
        </div>

        <Card style={{ boxShadow: "0 8px 40px rgba(0,0,0,.25)" }}>
          {mode === "login" ? (
            <>
              <h2 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 20, marginBottom: 20, color: C.verdeOscuro }}>Iniciar sesión</h2>
              {err && <div style={{ background: "#fdecea", color: C.error, padding: "10px 14px", borderRadius: 6, marginBottom: 16, fontSize: 14 }}>{err}</div>}
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <Input label="Correo" value={email} onChange={setEmail} type="email" placeholder="correo@dominio.mx" />
                <Input label="Contraseña" value={pass} onChange={setPass} type="password" placeholder="••••••••" />
                <Btn onClick={handleLogin} loading={loading} style={{ width: "100%", justifyContent: "center", marginTop: 6 }}>Entrar</Btn>
              </div>
              <p style={{ textAlign: "center", marginTop: 16, fontSize: 13, color: C.textMid }}>
                ¿Primera vez? <button onClick={() => setMode("register")} style={{ color: C.verde, fontWeight: 600, background: "none", border: "none", cursor: "pointer" }}>Solicitar registro</button>
              </p>
            </>
          ) : regOk ? (
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
              <h3 style={{ fontFamily: "'Chivo', sans-serif", color: C.verde, marginBottom: 8 }}>Cuenta creada</h3>
              <p style={{ fontSize: 14, color: C.textMid, marginBottom: 20 }}>Tu cuenta fue creada como <strong>Observador</strong>. Ya puedes iniciar sesión.</p>
              <Btn onClick={() => { setMode("login"); setRegOk(false); }}>Ir al inicio de sesión</Btn>
            </div>
          ) : (
            <>
              <h2 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 20, marginBottom: 20, color: C.verdeOscuro }}>Solicitar registro</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <Input label="Nombre completo" value={reg.nombre} onChange={v => setReg(d => ({ ...d, nombre: v }))} error={regErr.nombre} />
                <Input label="Correo" value={reg.email} onChange={v => setReg(d => ({ ...d, email: v }))} type="email" error={regErr.email} />
                <Input label="Contraseña" value={reg.pass} onChange={v => setReg(d => ({ ...d, pass: v }))} type="password" error={regErr.pass} />
                <Input label="Confirmar contraseña" value={reg.pass2} onChange={v => setReg(d => ({ ...d, pass2: v }))} type="password" error={regErr.pass2} />
                <Btn onClick={handleRegister} loading={regLoading} style={{ width: "100%", justifyContent: "center", marginTop: 6 }}>Crear cuenta</Btn>
              </div>
              <p style={{ textAlign: "center", marginTop: 16, fontSize: 13, color: C.textMid }}>
                <button onClick={() => setMode("login")} style={{ color: C.verde, fontWeight: 600, background: "none", border: "none", cursor: "pointer" }}>← Volver</button>
              </p>
            </>
          )}
        </Card>
        <p style={{ textAlign: "center", color: "rgba(255,255,255,.4)", fontSize: 11, marginTop: 16 }}>
          Subdirección de Planeación y Calidad · HGR "Dr. José María Cantú Garza" · CLUES: TSIMB001260
        </p>
      </div>
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────
const NAV = [
  { id: "tablero",  label: "Tablero",  icon: "📊" },
  { id: "sesiones", label: "Sesiones", icon: "📋" },
  { id: "reportes", label: "Reportes", icon: "📈" },
  { id: "unidades", label: "Unidades", icon: "🏥", roles: ["admin", "supervisor"] },
  { id: "usuarios", label: "Usuarios", icon: "👥", roles: ["admin"] },
];

function Sidebar({ page, setPage, user, onLogout }) {
  const items = NAV.filter(n => !n.roles || n.roles.includes(user.rol));
  return (
    <div style={{ width: 200, minHeight: "100vh", background: C.verdeOscuro, display: "flex", flexDirection: "column", position: "fixed", left: 0, top: 0, bottom: 0, zIndex: 100 }}>
      <div style={{ padding: "20px 16px 16px", borderBottom: "1px solid rgba(255,255,255,.1)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 36, height: 36, background: C.dorado, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🩺</div>
          <div>
            <div style={{ fontFamily: "'Chivo', sans-serif", fontWeight: 700, color: "#fff", fontSize: 13, lineHeight: 1.2 }}>Estudio de Sombra</div>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,.4)", textTransform: "uppercase", letterSpacing: .5 }}>IMSS Bienestar · OMS</div>
          </div>
        </div>
      </div>
      <nav style={{ flex: 1, padding: "12px 0" }}>
        {items.map(n => (
          <button key={n.id} onClick={() => setPage(n.id)} style={{
            width: "100%", textAlign: "left", padding: "10px 16px",
            background: page === n.id ? C.verde : "transparent",
            border: "none", color: page === n.id ? "#fff" : "rgba(255,255,255,.65)",
            fontSize: 14, fontFamily: "'IBM Plex Sans', sans-serif", cursor: "pointer",
            display: "flex", alignItems: "center", gap: 10, fontWeight: page === n.id ? 600 : 400,
          }}>
            <span style={{ fontSize: 16 }}>{n.icon}</span>{n.label}
          </button>
        ))}
      </nav>
      <div style={{ padding: 16, borderTop: "1px solid rgba(255,255,255,.1)" }}>
        <div style={{ fontSize: 10, color: "rgba(255,255,255,.3)", lineHeight: 1.6 }}>
          OMS · 5 MOMENTOS<br />
          Antes del paciente · Antes de tarea aséptica · Después de fluidos · Después del paciente · Después del entorno.
        </div>
      </div>
    </div>
  );
}

function TopBar({ user, onLogout }) {
  return (
    <div style={{ position: "fixed", top: 0, left: 200, right: 0, height: 56, background: "#fff", borderBottom: `1px solid ${C.border}`, zIndex: 90, display: "flex", alignItems: "center", justifyContent: "flex-end", padding: "0 24px", gap: 16 }}>
      <div style={{ textAlign: "right" }}>
        <div style={{ fontWeight: 600, fontSize: 14 }}>{user.nombre}</div>
        <div style={{ fontSize: 11, color: C.dorado, fontWeight: 700, letterSpacing: .5 }}>{ROL_LABELS[user.rol]}</div>
      </div>
      <Btn onClick={onLogout} variant="ghost" size="sm">↪ Salir</Btn>
    </div>
  );
}

// ─── DATA HOOK ────────────────────────────────────────────────────────────────
function useData() {
  const [data, setData] = useState({ obs: [], sesiones: [], unidades: [], usuarios: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [obs, sesiones, unidades, usuarios] = await Promise.all([
        api.getObservaciones(),
        api.getSesiones(),
        api.getUnidades(),
        api.getUsuarios(),
      ]);
      setData({ obs, sesiones, unidades, usuarios });
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  return { ...data, loading, error, refresh };
}

// ─── TABLERO ──────────────────────────────────────────────────────────────────
function Tablero({ user, data, onNewSesion }) {
  const { obs: allObs, sesiones, unidades } = data;
  const obs = user.rol === "observador" ? allObs.filter(o => o.observador_id === user.id) : allObs;

  const total = obs.length;
  const cumplidas = obs.filter(o => o.realizada === true || o.realizada === "TRUE" || o.realizada === "Sí").length;
  const pct = total ? Math.round(cumplidas / total * 100) : 0;
  const sesActivas = sesiones.filter(s => s.estado === "activa" && (user.rol !== "observador" || s.observador_id === user.id)).length;
  const unidadesConObs = [...new Set(obs.map(o => o.unidad))].length;

  const isRealizada = (o) => o.realizada === true || o.realizada === "TRUE" || o.realizada === "Sí";

  const porMomento = MOMENTOS.map(m => {
    const sub = obs.filter(o => Number(o.momento) === m.id);
    const c = sub.filter(isRealizada).length;
    return { label: m.label, pct: sub.length ? Math.round(c / sub.length * 100) : 0, n: sub.length };
  });

  const porProf = PROFESIONALES.map(p => {
    const sub = obs.filter(o => o.profesional === p);
    const c = sub.filter(isRealizada).length;
    return { label: p, pct: sub.length ? Math.round(c / sub.length * 100) : 0, n: sub.length };
  }).filter(p => p.n > 0).sort((a, b) => b.pct - a.pct);

  const porUnidad = unidades.map(u => {
    const sub = obs.filter(o => o.unidad === u.nombre);
    const c = sub.filter(isRealizada).length;
    return { nombre: u.nombre, pct: sub.length ? Math.round(c / sub.length * 100) : 0, n: sub.length };
  }).filter(u => u.n > 0).sort((a, b) => b.pct - a.pct);

  const byDate = {};
  obs.forEach(o => {
    const d = o.fecha ? String(o.fecha).slice(0, 10) : "?";
    if (!byDate[d]) byDate[d] = { total: 0, cumplidas: 0 };
    byDate[d].total++;
    if (isRealizada(o)) byDate[d].cumplidas++;
  });
  const tendencia = Object.entries(byDate).sort(([a], [b]) => a.localeCompare(b)).map(([d, v]) => ({
    fecha: d, pct: Math.round(v.cumplidas / v.total * 100), n: v.total,
  }));

  const metodos = [
    { name: "Alcohol gel", value: obs.filter(o => o.accion === "alcohol").length, color: C.verde },
    { name: "Jabón y agua", value: obs.filter(o => o.accion === "jabon").length, color: C.dorado },
    { name: "Ninguna", value: obs.filter(o => o.accion === "ninguna").length, color: C.vino },
  ];

  const KPI = ({ label, val, sub }) => (
    <Card style={{ flex: 1, minWidth: 150 }}>
      <div style={{ fontSize: 11, color: C.textMid, textTransform: "uppercase", letterSpacing: .8, marginBottom: 4 }}>{label}</div>
      <div style={{ fontFamily: "'Chivo', sans-serif", fontSize: 36, fontWeight: 700, color: C.verde, lineHeight: 1 }}>{val}</div>
      {sub && <div style={{ fontSize: 12, color: C.textMid, marginTop: 4 }}>{sub}</div>}
    </Card>
  );

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.textMid, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Panel general</div>
          <h1 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 32 }}>Hola, <span style={{ color: C.verde }}>{user.nombre}</span>.</h1>
          <p style={{ color: C.textMid, fontSize: 14, marginTop: 4 }}>Indicadores clave del cumplimiento de Higiene de Manos.</p>
        </div>
        <Btn onClick={onNewSesion}>+ Nueva sesión de observación</Btn>
      </div>

      <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
        <KPI label="Oportunidades" val={total} sub="Total observado" />
        <KPI label="Cumplimiento" val={`${pct}%`} sub={`${cumplidas} de ${total}`} />
        <KPI label="Sesiones activas" val={sesActivas} sub={`${sesiones.length} totales`} />
        <KPI label="Unidades" val={unidadesConObs} sub="Con observaciones" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        <Card>
          <div style={{ fontSize: 11, color: C.textMid, textTransform: "uppercase", letterSpacing: .8, marginBottom: 4 }}>Cumplimiento</div>
          <h3 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 16, marginBottom: 16 }}>Por momento OMS</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={porMomento} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={v => `${v}%`} />
              <Tooltip formatter={v => `${v}%`} />
              <Bar dataKey="pct" fill={C.verde} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", gap: 12, marginTop: 12, flexWrap: "wrap" }}>
            {porMomento.map(m => (
              <div key={m.label} style={{ textAlign: "center" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.verde }}>{m.pct}%</div>
                <div style={{ fontSize: 10, color: C.textMid }}>{m.label} n={m.n}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div style={{ fontSize: 11, color: C.textMid, textTransform: "uppercase", letterSpacing: .8, marginBottom: 4 }}>Cumplimiento</div>
          <h3 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 16, marginBottom: 16 }}>Por categoría profesional</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={porProf} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 110 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border} horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} tickFormatter={v => `${v}%`} />
              <YAxis type="category" dataKey="label" tick={{ fontSize: 10 }} width={110} />
              <Tooltip formatter={v => `${v}%`} />
              <Bar dataKey="pct" fill={C.dorado} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        <Card>
          <div style={{ fontSize: 11, color: C.textMid, textTransform: "uppercase", letterSpacing: .8, marginBottom: 4 }}>Tendencia diaria</div>
          <h3 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 16, marginBottom: 16 }}>Cumplimiento en el tiempo</h3>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={tendencia} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border} />
              <XAxis dataKey="fecha" tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} tickFormatter={v => `${v}%`} />
              <Tooltip formatter={v => `${v}%`} />
              <Line type="monotone" dataKey="pct" stroke={C.verde} strokeWidth={2} dot={{ r: 4, fill: C.verde }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <div style={{ fontSize: 11, color: C.textMid, textTransform: "uppercase", letterSpacing: .8, marginBottom: 4 }}>Método</div>
          <h3 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 16, marginBottom: 8 }}>Acción ejecutada</h3>
          {total > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={130}>
                <PieChart>
                  <Pie data={metodos} innerRadius={38} outerRadius={60} dataKey="value" paddingAngle={3}>
                    {metodos.map((m, i) => <Cell key={i} fill={m.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 4 }}>
                {metodos.map(m => (
                  <div key={m.name} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                    <div style={{ width: 10, height: 10, borderRadius: "50%", background: m.color, flexShrink: 0 }} />
                    <span style={{ flex: 1, color: C.textMid }}>{m.name}</span>
                    <span style={{ fontWeight: 700 }}>{m.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : <p style={{ color: C.textMid, fontSize: 13 }}>Sin datos aún.</p>}
        </Card>
      </div>

      {porUnidad.length > 0 && (
        <Card>
          <div style={{ fontSize: 11, color: C.textMid, textTransform: "uppercase", letterSpacing: .8, marginBottom: 2 }}>Por unidad / servicio</div>
          <h3 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 16, marginBottom: 16 }}>Ranking de cumplimiento</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {porUnidad.map(u => (
              <div key={u.nombre} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 13, width: 140, flexShrink: 0, color: C.textMid }}>{u.nombre}</span>
                <div style={{ flex: 1, height: 8, background: C.border, borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ width: `${u.pct}%`, height: "100%", background: C.verde, borderRadius: 4 }} />
                </div>
                <span style={{ fontSize: 13, fontWeight: 700, width: 40, textAlign: "right" }}>{u.pct}%</span>
                <span style={{ fontSize: 11, color: C.textMid, width: 40, textAlign: "right" }}>n={u.n}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

// ─── SESIONES ─────────────────────────────────────────────────────────────────
function SesionesPage({ user, data, refresh, initNewSesion, setInitNewSesion, toast }) {
  const { sesiones, unidades, obs: allObs } = data;
  const [showNew, setShowNew] = useState(false);
  const [selected, setSelected] = useState(null);
  const [newUnidad, setNewUnidad] = useState(unidades[0]?.nombre || "");
  const [creating, setCreating] = useState(false);

  useEffect(() => { if (unidades.length && !newUnidad) setNewUnidad(unidades[0].nombre); }, [unidades]);
  useEffect(() => { if (initNewSesion) { setShowNew(true); setInitNewSesion(false); } }, [initNewSesion]);

  const mySession = user.rol === "observador" ? sesiones.filter(s => s.observador_id === user.id) : sesiones;

  const crearSesion = async () => {
    setCreating(true);
    try {
      await api.createSesion(newUnidad, user.id, user.nombre);
      await refresh();
      setShowNew(false);
      toast("Sesión creada", "ok");
    } catch (e) { toast(e.message, "error"); }
    finally { setCreating(false); }
  };

  const cerrarSesion = async (id) => {
    try {
      await api.cerrarSesion(id);
      await refresh();
      toast("Sesión cerrada", "ok");
    } catch (e) { toast(e.message, "error"); }
  };

  const formatDate = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleDateString("es-MX") + ", " + d.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
  };

  const countObs = (id) => allObs.filter(o => o.sesion_id === id).length;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.textMid, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Sesiones de observación</div>
          <h1 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 32 }}>Sesiones</h1>
          <p style={{ color: C.textMid, fontSize: 14 }}>Cada sesión agrupa observaciones realizadas en un mismo periodo/unidad.</p>
        </div>
        <Btn onClick={() => setShowNew(true)}>+ Nueva sesión</Btn>
      </div>

      {showNew && (
        <Modal title="Nueva sesión de observación" onClose={() => setShowNew(false)} width={400}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Select label="Unidad / Servicio" value={newUnidad} onChange={setNewUnidad}
              options={unidades.map(u => ({ value: u.nombre, label: u.nombre }))} />
            <Btn onClick={crearSesion} loading={creating} style={{ width: "100%", justifyContent: "center" }}>Iniciar sesión</Btn>
          </div>
        </Modal>
      )}

      {selected && (
        <RegistroModal sesion={selected} user={user} allObs={allObs} onClose={async () => { setSelected(null); await refresh(); }} toast={toast} />
      )}

      <Card>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${C.border}` }}>
              {["Inicio", "Unidad", "Observador", "Estado", "Observ.", "Acciones"].map(h => (
                <th key={h} style={{ textAlign: "left", padding: "8px 12px", fontSize: 12, fontWeight: 700, color: C.textMid, textTransform: "uppercase", letterSpacing: .5 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {mySession.length === 0 && (
              <tr><td colSpan={6} style={{ padding: "32px 12px", textAlign: "center", color: C.textMid, fontSize: 14 }}>Ninguna sesión registrada aún.</td></tr>
            )}
            {[...mySession].sort((a, b) => String(b.fecha_inicio).localeCompare(String(a.fecha_inicio))).map(s => (
              <tr key={s.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                <td style={{ padding: "12px 12px", fontSize: 13 }}>{formatDate(s.fecha_inicio)}</td>
                <td style={{ padding: "12px 12px", fontSize: 13 }}>{s.unidad}</td>
                <td style={{ padding: "12px 12px", fontSize: 13 }}>{s.observador_nombre}</td>
                <td style={{ padding: "12px 12px" }}>
                  <span style={{ fontSize: 13, color: s.estado === "activa" ? C.verde : C.textMid, fontWeight: 600 }}>
                    {s.estado === "activa" ? "● Activa" : "○ Cerrada"}
                  </span>
                </td>
                <td style={{ padding: "12px 12px", fontSize: 13, fontWeight: 600 }}>{countObs(s.id)}</td>
                <td style={{ padding: "12px 12px", display: "flex", gap: 8 }}>
                  {s.estado === "activa" && (user.rol !== "observador" || s.observador_id === user.id) &&
                    <Btn size="sm" variant="ghost" onClick={() => cerrarSesion(s.id)}>Cerrar</Btn>}
                  <Btn size="sm" onClick={() => setSelected(s)}>Abrir →</Btn>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ─── REGISTRO MODAL ───────────────────────────────────────────────────────────
function RegistroModal({ sesion, user, allObs, onClose, toast }) {
  const [localObs, setLocalObs] = useState(allObs.filter(o => o.sesion_id === sesion.id));
  const [form, setForm] = useState({ momento: null, profesional: PROFESIONALES[0], accion: "alcohol", uso_guantes: false, notas: "" });
  const [step, setStep] = useState("momento");
  const [saving, setSaving] = useState(false);

  const canWrite = sesion.estado === "activa" && (user.rol !== "observador" || sesion.observador_id === user.id);
  const isRealizada = (o) => o.realizada === true || o.realizada === "TRUE" || o.realizada === "Sí";

  const totalObs = localObs.length;
  const cumplidas = localObs.filter(isRealizada).length;
  const pct = totalObs ? Math.round(cumplidas / totalObs * 100) : 0;

  const guardar = async () => {
    setSaving(true);
    try {
      const realizada = form.accion !== "ninguna";
      const no = await api.createObservacion({
        sesion_id: sesion.id,
        momento: form.momento,
        profesional: form.profesional,
        unidad: sesion.unidad,
        realizada: String(realizada),
        accion: realizada ? form.accion : "ninguna",
        uso_guantes: String(form.uso_guantes),
        observador_id: user.id,
        notas: form.notas,
      });
      setLocalObs(prev => [...prev, { ...no, fecha: new Date().toISOString() }]);
      setForm({ momento: null, profesional: PROFESIONALES[0], accion: "alcohol", uso_guantes: false, notas: "" });
      setStep("momento");
      toast("Observación registrada", "ok");
    } catch (e) { toast(e.message, "error"); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 1000, display: "flex" }}>
      {/* LEFT: formulario */}
      <div style={{ width: 480, background: "#fff", overflowY: "auto", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "20px 24px", background: C.verde, color: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontFamily: "'Chivo', sans-serif", fontWeight: 700, fontSize: 18 }}>Sesión: {sesion.unidad}</div>
            <div style={{ fontSize: 12, opacity: .8 }}>{totalObs} observaciones · {pct}% cumplimiento</div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#fff", fontSize: 22, cursor: "pointer" }}>×</button>
        </div>

        {!canWrite && (
          <div style={{ margin: 24, padding: 16, background: C.crema, borderRadius: 8, color: C.textMid, fontSize: 13 }}>
            Esta sesión está cerrada o pertenece a otro observador. Solo visualización.
          </div>
        )}

        {canWrite && (
          <div style={{ padding: 20, flex: 1 }}>
            <div style={{ display: "flex", gap: 6, marginBottom: 20, fontSize: 12, color: C.textMid }}>
              {["momento", "profesional", "accion"].map((s, i) => (
                <span key={s} style={{ color: ["momento", "profesional", "accion"].indexOf(step) >= i ? C.verde : C.textLight, fontWeight: step === s ? 700 : 400, cursor: i < ["momento", "profesional", "accion"].indexOf(step) ? "pointer" : "default" }}
                  onClick={() => { if (i < ["momento", "profesional", "accion"].indexOf(step)) setStep(s); }}>
                  {i + 1}. {s.charAt(0).toUpperCase() + s.slice(1)}{i < 2 ? " ›" : ""}
                </span>
              ))}
            </div>

            {step === "momento" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <h3 style={{ fontFamily: "'Chivo', sans-serif", marginBottom: 8 }}>¿Cuál momento OMS?</h3>
                {MOMENTOS.map(m => (
                  <button key={m.id} onClick={() => { setForm(f => ({ ...f, momento: m.id })); setStep("profesional"); }}
                    style={{ width: "100%", padding: "14px 12px", background: "#fff", border: `2px solid ${C.border}`, borderRadius: 8, cursor: "pointer", textAlign: "left", display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ width: 36, height: 36, background: C.verde + "22", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Chivo'", fontWeight: 700, color: C.verde, flexShrink: 0 }}>{m.label}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{m.label}</div>
                      <div style={{ fontSize: 12, color: C.textMid }}>{m.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {step === "profesional" && (
              <div>
                <h3 style={{ fontFamily: "'Chivo', sans-serif", marginBottom: 16 }}>¿Qué profesional?</h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 }}>
                  {PROFESIONALES.map(p => (
                    <button key={p} onClick={() => setForm(f => ({ ...f, profesional: p }))}
                      style={{ padding: "10px 8px", borderRadius: 6, border: `2px solid ${form.profesional === p ? C.verde : C.border}`, background: form.profesional === p ? C.verde + "15" : "#fff", color: form.profesional === p ? C.verde : C.textDark, fontWeight: form.profesional === p ? 700 : 400, fontSize: 12, cursor: "pointer" }}>
                      {p}
                    </button>
                  ))}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                  <input type="checkbox" id="guantes" checked={form.uso_guantes} onChange={e => setForm(f => ({ ...f, uso_guantes: e.target.checked }))} />
                  <label htmlFor="guantes" style={{ fontSize: 13, cursor: "pointer" }}>Uso de guantes</label>
                </div>
                <Btn onClick={() => setStep("accion")} style={{ width: "100%", justifyContent: "center" }}>Siguiente →</Btn>
              </div>
            )}

            {step === "accion" && (
              <div>
                <h3 style={{ fontFamily: "'Chivo', sans-serif", marginBottom: 6 }}>¿Realizó higiene de manos?</h3>
                <p style={{ fontSize: 12, color: C.textMid, marginBottom: 16 }}>
                  Momento: <strong>{MOMENTOS.find(m => m.id === form.momento)?.desc}</strong><br />
                  Profesional: <strong>{form.profesional}</strong>
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
                  {[
                    { val: "alcohol", label: "Sí — Alcohol gel", color: C.verde },
                    { val: "jabon", label: "Sí — Jabón y agua", color: C.verdeMedio },
                    { val: "ninguna", label: "No realizó", color: C.vino },
                  ].map(opt => (
                    <button key={opt.val} onClick={() => setForm(f => ({ ...f, accion: opt.val }))}
                      style={{ padding: "14px 16px", borderRadius: 8, border: `2px solid ${form.accion === opt.val ? opt.color : C.border}`, background: form.accion === opt.val ? opt.color + "18" : "#fff", color: form.accion === opt.val ? opt.color : C.textDark, fontWeight: form.accion === opt.val ? 700 : 400, fontSize: 14, cursor: "pointer", textAlign: "left" }}>
                      {opt.label}
                    </button>
                  ))}
                </div>
                <Input label="Notas (opcional)" value={form.notas} onChange={v => setForm(f => ({ ...f, notas: v }))} placeholder="Observaciones adicionales…" style={{ marginBottom: 16 }} />
                <div style={{ display: "flex", gap: 8 }}>
                  <Btn variant="secondary" onClick={() => setStep("profesional")} style={{ flex: 1, justifyContent: "center" }}>← Atrás</Btn>
                  <Btn onClick={guardar} loading={saving} style={{ flex: 2, justifyContent: "center", background: form.accion === "ninguna" ? C.vino : C.verde }}>
                    Registrar observación
                  </Btn>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* RIGHT: lista */}
      <div style={{ flex: 1, background: C.bg, overflowY: "auto", padding: 20 }}>
        <h3 style={{ fontFamily: "'Chivo', sans-serif", marginBottom: 16 }}>Observaciones registradas ({totalObs})</h3>
        {localObs.length === 0 && <p style={{ color: C.textMid, fontSize: 13 }}>Ninguna observación aún.</p>}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[...localObs].reverse().map((o, idx) => {
            const real = isRealizada(o);
            return (
              <div key={o.id || idx} style={{ background: "#fff", borderRadius: 8, padding: "12px 16px", border: `1px solid ${C.border}`, borderLeft: `4px solid ${real ? C.verde : C.vino}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <span style={{ fontWeight: 700, fontSize: 13, color: real ? C.verde : C.vino }}>
                    {real ? "✓" : "✗"} {o.accion === "alcohol" ? "Alcohol gel" : o.accion === "jabon" ? "Jabón y agua" : "No realizado"}
                  </span>
                  <Badge color={real ? C.verde : C.vino}>M{o.momento}</Badge>
                </div>
                <div style={{ fontSize: 12, color: C.textMid }}>{o.profesional} · {o.unidad}</div>
                {(o.uso_guantes === true || o.uso_guantes === "TRUE" || o.uso_guantes === "Sí") && <div style={{ fontSize: 11, color: C.dorado, marginTop: 2 }}>🧤 Con guantes</div>}
                {o.notas && <div style={{ fontSize: 11, color: C.textMid, marginTop: 2, fontStyle: "italic" }}>{o.notas}</div>}
                <div style={{ fontSize: 10, color: C.textLight, marginTop: 4 }}>{o.fecha ? new Date(o.fecha).toLocaleTimeString("es-MX") : ""}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── REPORTES ─────────────────────────────────────────────────────────────────
function ReportesPage({ user, data }) {
  const { obs: allObs, unidades } = data;
  const myObs = user.rol === "observador" ? allObs.filter(o => o.observador_id === user.id) : allObs;

  const [fUnidad, setFUnidad] = useState("todas");
  const [fProf, setFProf] = useState("todos");
  const [fMomento, setFMomento] = useState("todos");
  const [fDesde, setFDesde] = useState("");
  const [fHasta, setFHasta] = useState("");

  const isRealizada = (o) => o.realizada === true || o.realizada === "TRUE" || o.realizada === "Sí";

  const filtered = useMemo(() => myObs.filter(o => {
    if (fUnidad !== "todas" && o.unidad !== fUnidad) return false;
    if (fProf !== "todos" && o.profesional !== fProf) return false;
    if (fMomento !== "todos" && Number(o.momento) !== parseInt(fMomento)) return false;
    if (fDesde && String(o.fecha) < fDesde) return false;
    if (fHasta && String(o.fecha) > fHasta + "T23:59:59") return false;
    return true;
  }), [myObs, fUnidad, fProf, fMomento, fDesde, fHasta]);

  const total = filtered.length;
  const cumplidas = filtered.filter(isRealizada).length;
  const pct = total ? Math.round(cumplidas / total * 100) : 0;

  const porMomento = MOMENTOS.map(m => {
    const sub = filtered.filter(o => Number(o.momento) === m.id);
    const c = sub.filter(isRealizada).length;
    return { label: m.label, pct: sub.length ? Math.round(c / sub.length * 100) : 0, n: sub.length };
  });

  const porUnidad = unidades.map(u => {
    const sub = filtered.filter(o => o.unidad === u.nombre);
    const c = sub.filter(isRealizada).length;
    return { nombre: u.nombre, pct: sub.length ? Math.round(c / sub.length * 100) : 0, n: sub.length };
  }).filter(u => u.n > 0).sort((a, b) => b.pct - a.pct);

  const exportCSV = () => {
    const now = new Date();
    const ts = now.toISOString().slice(0, 16).replace("T", " ");
    const filtros = [
      fUnidad !== "todas" ? `Unidad: ${fUnidad}` : null,
      fProf !== "todos" ? `Profesional: ${fProf}` : null,
      fMomento !== "todos" ? `Momento: M${fMomento}` : null,
      fDesde ? `Desde: ${fDesde}` : null,
      fHasta ? `Hasta: ${fHasta}` : null,
    ].filter(Boolean).join(", ") || "Ninguno";

    let csv = `Servicios de Salud IMSS Bienestar\n`;
    csv += `"Hospital General Reynosa ""Dr. José María Cantú Garza"""\n`;
    csv += `CLUES: TSIMB001260\n`;
    csv += `Vigilancia de Higiene de Manos · Estrategia OMS (Estudio de Sombra)\n`;
    csv += `Desarrollada y administrada por la Subdirección de Planeación y Calidad\n`;
    csv += `Reporte generado: ${ts} UTC\n`;
    csv += `Generado por: ${user.nombre} (${user.email})\n`;
    csv += `Filtros: ${filtros}\n`;
    csv += `Total de oportunidades: ${total}\n\n`;
    csv += `fecha,sesion_id,momento,momento_descripcion,profesional,unidad,realizada,accion,uso_guantes,observador_id,notas\n`;
    filtered.forEach(o => {
      const mDesc = MOMENTOS_DESC[Number(o.momento)] || "";
      const realStr = isRealizada(o) ? "Sí" : "No";
      const guantesStr = (o.uso_guantes === true || o.uso_guantes === "TRUE" || o.uso_guantes === "Sí") ? "Sí" : "No";
      csv += [o.fecha, o.sesion_id, o.momento, mDesc, o.profesional, o.unidad, realStr, o.accion, guantesStr, o.observador_id, o.notas || ""].join(",") + "\n";
    });

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `observaciones_${now.toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.textMid, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Reportes</div>
          <h1 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 32 }}>Análisis de cumplimiento</h1>
          <p style={{ color: C.textMid, fontSize: 14 }}>Filtre por unidad, profesional, momento o rango de fechas.</p>
        </div>
        <Btn onClick={exportCSV} variant="secondary">⬇ Exportar CSV</Btn>
      </div>

      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12 }}>
          <Select label="Unidad" value={fUnidad} onChange={setFUnidad} options={[{ value: "todas", label: "Todas" }, ...unidades.map(u => ({ value: u.nombre, label: u.nombre }))]} />
          <Select label="Profesional" value={fProf} onChange={setFProf} options={[{ value: "todos", label: "Todos" }, ...PROFESIONALES.map(p => ({ value: p, label: p }))]} />
          <Select label="Momento" value={fMomento} onChange={setFMomento} options={[{ value: "todos", label: "Todos" }, ...MOMENTOS.map(m => ({ value: String(m.id), label: m.label }))]} />
          <Input label="Desde" value={fDesde} onChange={setFDesde} type="date" />
          <Input label="Hasta" value={fHasta} onChange={setFHasta} type="date" />
        </div>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 20 }}>
        {[
          { label: "Cumplimiento global", val: `${pct}%`, bg: C.verde, color: "#fff" },
          { label: "Oportunidades", val: total, bg: "#fff" },
          { label: "Cumplidas", val: cumplidas, bg: "#fff" },
        ].map(k => (
          <div key={k.label} style={{ background: k.bg, borderRadius: 10, border: `1px solid ${C.border}`, padding: "20px 24px", color: k.color || C.textDark }}>
            <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: .8, marginBottom: 4, opacity: .8 }}>{k.label}</div>
            <div style={{ fontFamily: "'Chivo', sans-serif", fontSize: 40, fontWeight: 700, lineHeight: 1 }}>{k.val}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Card>
          <h3 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 15, marginBottom: 16 }}>5 Momentos OMS</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={porMomento}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} tickFormatter={v => `${v}%`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v, _, p) => [`${v}% (n=${p.payload.n})`, "Cumplimiento"]} />
              <Bar dataKey="pct" fill={C.verde} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card>
          <h3 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 15, marginBottom: 16 }}>Ranking de unidades</h3>
          {porUnidad.length === 0 ? <p style={{ color: C.textMid, fontSize: 13 }}>Sin datos con los filtros aplicados.</p> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
              {porUnidad.map(u => (
                <div key={u.nombre} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <span style={{ fontSize: 13, width: 130, flexShrink: 0 }}>{u.nombre}</span>
                  <div style={{ flex: 1, height: 8, background: C.border, borderRadius: 4, overflow: "hidden" }}>
                    <div style={{ width: `${u.pct}%`, height: "100%", background: C.verde, borderRadius: 4 }} />
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 700, width: 42, textAlign: "right" }}>{u.pct}%</span>
                  <span style={{ fontSize: 11, color: C.textMid }}>n={u.n}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

// ─── UNIDADES ─────────────────────────────────────────────────────────────────
function UnidadesPage({ data, refresh, toast }) {
  const { unidades } = data;
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ nombre: "", codigo: "" });
  const [saving, setSaving] = useState(false);

  const crear = async () => {
    if (!form.nombre.trim() || !form.codigo.trim()) return;
    setSaving(true);
    try {
      await api.createUnidad(form.nombre, form.codigo.toUpperCase());
      await refresh(); setShowNew(false); setForm({ nombre: "", codigo: "" });
      toast("Unidad creada", "ok");
    } catch (e) { toast(e.message, "error"); }
    finally { setSaving(false); }
  };

  const eliminar = async (id) => {
    try { await api.deleteUnidad(id); await refresh(); toast("Unidad eliminada", "ok"); }
    catch (e) { toast(e.message, "error"); }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.textMid, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Administración</div>
          <h1 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 32 }}>Unidades / Servicios</h1>
          <p style={{ color: C.textMid, fontSize: 14 }}>Catálogo de unidades hospitalarias donde se realiza la vigilancia.</p>
        </div>
        <Btn onClick={() => setShowNew(true)}>+ Nueva unidad</Btn>
      </div>
      {showNew && (
        <Modal title="Nueva unidad" onClose={() => setShowNew(false)} width={380}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <Input label="Nombre" value={form.nombre} onChange={v => setForm(f => ({ ...f, nombre: v }))} placeholder="Ej. Urgencias" />
            <Input label="Código" value={form.codigo} onChange={v => setForm(f => ({ ...f, codigo: v }))} placeholder="Ej. URG" />
            <Btn onClick={crear} loading={saving} style={{ width: "100%", justifyContent: "center" }}>Crear unidad</Btn>
          </div>
        </Modal>
      )}
      <Card>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${C.border}` }}>
              {["Nombre", "Código", ""].map(h => (
                <th key={h} style={{ textAlign: "left", padding: "8px 12px", fontSize: 12, fontWeight: 700, color: C.textMid, textTransform: "uppercase", letterSpacing: .5 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {unidades.map(u => (
              <tr key={u.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                <td style={{ padding: "12px 12px", fontWeight: 600, fontSize: 14 }}>{u.nombre}</td>
                <td style={{ padding: "12px 12px", fontSize: 13, color: C.textMid }}>{u.codigo}</td>
                <td style={{ padding: "12px 12px", textAlign: "right" }}>
                  <button onClick={() => eliminar(u.id)} style={{ color: C.vino, background: "none", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>🗑 Eliminar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ─── USUARIOS ─────────────────────────────────────────────────────────────────
function UsuariosPage({ user, data, refresh, toast }) {
  const { usuarios } = data;
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ nombre: "", email: "", password: "", rol: "observador" });
  const [saving, setSaving] = useState(false);

  const crear = async () => {
    if (!form.nombre || !form.email || !form.password) return;
    setSaving(true);
    try {
      await api.createUsuario(form.nombre, form.email, form.password, form.rol);
      await refresh(); setShowNew(false);
      setForm({ nombre: "", email: "", password: "", rol: "observador" });
      toast("Usuario creado", "ok");
    } catch (e) { toast(e.message, "error"); }
    finally { setSaving(false); }
  };

  const eliminar = async (id) => {
    if (id === user.id) { toast("No puedes eliminarte a ti mismo", "error"); return; }
    try { await api.deleteUsuario(id); await refresh(); toast("Usuario eliminado", "ok"); }
    catch (e) { toast(e.message, "error"); }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.textMid, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>Administración</div>
          <h1 style={{ fontFamily: "'Chivo', sans-serif", fontSize: 32 }}>Usuarios</h1>
          <p style={{ color: C.textMid, fontSize: 14 }}>Gestione observadores, supervisores y administradores.</p>
        </div>
        <Btn onClick={() => setShowNew(true)}>+ Nuevo usuario</Btn>
      </div>
      {showNew && (
        <Modal title="Nuevo usuario" onClose={() => setShowNew(false)} width={420}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <Input label="Nombre completo" value={form.nombre} onChange={v => setForm(f => ({ ...f, nombre: v }))} />
            <Input label="Correo" value={form.email} onChange={v => setForm(f => ({ ...f, email: v }))} type="email" />
            <Input label="Contraseña" value={form.password} onChange={v => setForm(f => ({ ...f, password: v }))} type="password" />
            <Select label="Rol" value={form.rol} onChange={v => setForm(f => ({ ...f, rol: v }))}
              options={[{ value: "observador", label: "Observador" }, { value: "supervisor", label: "Supervisor" }, { value: "admin", label: "Administrador" }]} />
            <Btn onClick={crear} loading={saving} style={{ width: "100%", justifyContent: "center" }}>Crear usuario</Btn>
          </div>
        </Modal>
      )}
      <Card>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${C.border}` }}>
              {["Nombre", "Correo", "Rol", ""].map(h => (
                <th key={h} style={{ textAlign: "left", padding: "8px 12px", fontSize: 12, fontWeight: 700, color: C.textMid, textTransform: "uppercase", letterSpacing: .5 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {usuarios.map(u => (
              <tr key={u.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                <td style={{ padding: "12px 12px", fontWeight: 600, fontSize: 14 }}>{u.nombre}</td>
                <td style={{ padding: "12px 12px", fontSize: 13, color: C.textMid }}>{u.email}</td>
                <td style={{ padding: "12px 12px" }}>
                  <Badge color={u.rol === "admin" ? C.dorado : u.rol === "supervisor" ? C.verde : C.textMid}>{ROL_LABELS[u.rol] || u.rol}</Badge>
                </td>
                <td style={{ padding: "12px 12px", textAlign: "right" }}>
                  <button onClick={() => eliminar(u.id)} style={{ color: C.vino, background: "none", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>🗑 Eliminar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ─── APP ROOT ─────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("tablero");
  const [toastMsg, setToastMsg] = useState(null);
  const [initNewSesion, setInitNewSesion] = useState(false);

  const toast = useCallback((msg, type = "ok") => {
    setToastMsg({ msg, type });
    setTimeout(() => setToastMsg(null), 3000);
  }, []);

  const data = useData();

  if (!user) return <LoginPage onLogin={u => { setUser(u); setPage("tablero"); }} />;

  if (data.error) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 32 }}>
      <style>{globalCss}</style>
      <Card style={{ maxWidth: 480, textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
        <h2 style={{ fontFamily: "'Chivo', sans-serif", color: C.vino, marginBottom: 12 }}>Error de conexión</h2>
        <p style={{ color: C.textMid, fontSize: 14, marginBottom: 20 }}>No se pudo conectar con el servidor de datos.<br /><strong>{data.error}</strong></p>
        <p style={{ fontSize: 13, color: C.textMid, marginBottom: 20 }}>Verifica que el Apps Script esté publicado y que la URL en <code>src/api.js</code> sea correcta.</p>
        <Btn onClick={data.refresh}>Reintentar</Btn>
      </Card>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: C.bg }}>
      <style>{globalCss}</style>
      <Sidebar page={page} setPage={setPage} user={user} onLogout={() => setUser(null)} />
      <TopBar user={user} onLogout={() => setUser(null)} />
      <main style={{ marginLeft: 200, paddingTop: 56 }}>
        <div style={{ padding: "32px 32px 0" }}>
          {data.loading ? <Spinner text="Cargando datos del servidor…" /> : (
            <>
              {page === "tablero" && <Tablero user={user} data={data} onNewSesion={() => { setPage("sesiones"); setInitNewSesion(true); }} />}
              {page === "sesiones" && <SesionesPage user={user} data={data} refresh={data.refresh} initNewSesion={initNewSesion} setInitNewSesion={setInitNewSesion} toast={toast} />}
              {page === "reportes" && <ReportesPage user={user} data={data} />}
              {page === "unidades" && (user.rol === "admin" || user.rol === "supervisor") && <UnidadesPage data={data} refresh={data.refresh} toast={toast} />}
              {page === "usuarios" && user.rol === "admin" && <UsuariosPage user={user} data={data} refresh={data.refresh} toast={toast} />}
            </>
          )}
        </div>
        <div style={{ borderTop: `1px solid ${C.border}`, padding: "16px 32px", marginTop: 40, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, color: C.textMid }}>
          <span><strong>Subdirección de Planeación y Calidad</strong> · Hospital General Reynosa "Dr. José María Cantú Garza"</span>
          <span>IMSS BIENESTAR · VIGILANCIA DE HIGIENE DE MANOS</span>
          <span style={{ fontWeight: 700 }}>BASADO EN ESTRATEGIA OMS · 2026</span>
        </div>
      </main>
      <Toast msg={toastMsg?.msg} type={toastMsg?.type} />
    </div>
  );
}
