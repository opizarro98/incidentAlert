/* =====================================================================
   NÚCLEO DEL PROTOTIPO
   - Configuración institucional y normativa
   - Utilidades de fechas y cálculo de plazos (días hábiles con feriados 2026)
   - Almacenamiento simulado (localStorage) y datos de demostración
   - Reglas del flujo: etapas, responsables, estados y trazabilidad
   ===================================================================== */

/* ---------------------------------------------------------------------
   1. CONFIGURACIÓN (editable por TIC sin tocar la lógica)
   --------------------------------------------------------------------- */
const CONFIG = {
  // 'habiles' = días laborables/término (Reg. ARCONEL 008/24 art. 20.2) · 'calendario' = días corridos
  TIPO_PLAZO: 'habiles',
  PLAZO_NOTIFICACION: 3,
  PLAZO_DOCUMENTACION: 10,
  DIAS_ALERTA: 2,              // a partir de cuántos días restantes se muestra "por vencer"
  CLAVE_BD: 'arconel_proto_bd_v1',
  CLAVE_SESION: 'arconel_proto_sesion_v1',
  CLAVE_DESFASE: 'arconel_proto_desfase_dias',
  // Autoridad a quien la distribuidora dirige sus oficios (tomado del prototipo v20 y de los oficios reales)
  DESTINATARIO_ARCONEL: ['Señor Magíster', 'Luis Fidel Lasso Ramos', 'Director Ejecutivo Encargado', 'AGENCIA DE REGULACIÓN Y CONTROL DE ELECTRICIDAD', 'En su Despacho'],
  // Firmantes institucionales por defecto para documentos NUEVOS (nombres ficticios de demostración; reemplazables)
  FIRMANTES: {
    revisorTecnico:  { nombre: 'Ing. Carlos Méndez Ortiz', cargo: 'Especialista de Control Económico Financiero' },
    aprobadorTecnico:{ nombre: 'Ing. Patricio León Aguirre', cargo: 'Director Técnico de Control de la Distribución' },
    directorJuridico:{ nombre: 'Abg. Verónica Salazar Mena', cargo: 'Directora de Asesoría Jurídica y Patrocinio Judicial' },
    coordinador:     { nombre: 'Ing. Roberto Andrade Castillo', cargo: 'Coordinador de Control del Sector Eléctrico' }
  },
  ENLACE_REG_008: 'https://www.gob.ec/regulaciones/regulacion-nro-arconel-0082024-distribucion-comercializacion-energia-electrica'
};

/* Tipología según los literales del art. 20.1 de la Reg. Nro. ARCONEL 008/24 */
const TIPOS_EVENTO = {
  a: { lit: 'a', nombre: 'Guerra declarada', origen: 'una guerra declarada' },
  b: { lit: 'b', nombre: 'Actos terroristas', origen: 'actos terroristas' },
  c: { lit: 'c', nombre: 'Actos vandálicos', origen: 'actos vandálicos contra la infraestructura eléctrica' },
  d: { lit: 'd', nombre: 'Caída de aeronaves', origen: 'la caída de una aeronave' },
  e: { lit: 'e', nombre: 'Impacto de vehículos contra estructuras de la red', origen: 'el impacto de un vehículo contra la infraestructura eléctrica' },
  f: { lit: 'f', nombre: 'Fenómenos climáticos extraordinarios', origen: 'fenómenos climáticos extraordinarios', requiereDeclaratoria: true },
  g: { lit: 'g', nombre: 'Desastres naturales (erupción, inundación, terremoto, derrumbes, deslaves)', origen: 'un desastre natural', requiereDeclaratoria: true },
  h: { lit: 'h', nombre: 'Accidentes ocasionados por terceros que realizan obras', origen: 'un accidente ocasionado por terceros que realizaban trabajos' },
  i: { lit: 'i', nombre: 'Robo o hurto de conductores o equipos eléctricos', origen: 'el robo o hurto de conductores o equipos eléctricos' },
  j: { lit: 'j', nombre: 'Incendio interno o aledaño a las instalaciones', origen: 'un incendio aledaño a las instalaciones eléctricas' },
  k: { lit: '—', nombre: 'Otro / por determinar en el informe detallado', origen: 'causas externas a la operación de la distribuidora' }
};

const NORMA = {
  art20_1: 'Se considera fuerza mayor o caso fortuito a todo acontecimiento concreto, inmediato, imprevisto, probado y objetivo, que no ha podido preverse o no ha podido resistirse y que impide hacer lo que se debía o era posible y lícito; constituyéndose como obstáculo, ajeno a las fuerzas naturales, que se opone al ejercicio de un derecho o al espontáneo cumplimiento de una obligación.',
  art20_1_excl_b: 'Se excluyen como eventos de fuerza mayor o caso fortuito: b) Cuando la causa obedezca a condiciones propias del riesgo que naturalmente acompaña a las redes de distribución, a consecuencia del entorno ambiental en el que se encuentran sus instalaciones, tales como: fallas relacionadas con la vegetación (crecimiento de ramas, caídas de ramas, caída de árboles y similares), fauna, condiciones de lluvia, viento y descargas atmosféricas propias de la zona que puedan ser mitigadas por la infraestructura establecida conforme la normativa vigente.',
  art20_2: 'Si se produjeren interrupciones que presumiblemente correspondan a un evento de fuerza mayor o caso fortuito, la distribuidora notificará a la ARCONEL sobre tal evento, dentro de los siguientes tres (3) días laborables de producido y entregará, dentro de diez (10) días término, toda la documentación probatoria que el caso requiera, a efectos de demostrar y justificar la causa de la interrupción.',
  art13_3: 'Para el cálculo de los índices e indicadores de calidad de servicio técnico, se considerarán todas las interrupciones con duración mayor a tres (3) minutos… Se excluyen las siguientes: a) Interrupciones debido a suspensiones generales del servicio; b) Interrupciones debido a eventos de fuerza mayor o caso fortuito; …'
};

/* Base normativa para el pronunciamiento jurídico (tomada del Memorando ARCONEL-DAJPJ-2026-1016-ME) */
const NORMAS_JURIDICAS = [
  { id: 'const76', titulo: 'Constitución de la República, art. 76', texto: 'En todo proceso en el que se determinen derechos y obligaciones de cualquier orden, se asegurará el derecho al debido proceso que incluirá las siguientes garantías básicas: 1. Corresponde a toda autoridad administrativa o judicial, garantizar el cumplimiento de las normas y los derechos de las partes.' },
  { id: 'const82', titulo: 'Constitución de la República, art. 82', texto: 'El derecho a la seguridad jurídica se fundamenta en el respeto a la Constitución y en la existencia de normas jurídicas previas, claras, públicas y aplicadas por las autoridades competentes.' },
  { id: 'coa14', titulo: 'Código Orgánico Administrativo, art. 14', texto: 'Principio de juridicidad. La actuación administrativa se somete a la Constitución, a los instrumentos internacionales, a la ley, a los principios, a la jurisprudencia aplicable y al presente Código.' },
  { id: 'coa122', titulo: 'Código Orgánico Administrativo, arts. 122 y 123', texto: 'El dictamen y el informe aportan elementos de opinión o juicio, para la formación de la voluntad administrativa (…) El dictamen o informe se referirá a los aspectos objeto de la consulta o del requerimiento; a las materias objeto de la competencia del órgano emisor.' },
  { id: 'cc30', titulo: 'Código Civil, art. 30', texto: 'Se llama fuerza mayor o caso fortuito, el imprevisto a que no es posible resistir, como un naufragio, un terremoto, el apresamiento de enemigos, los actos de autoridad ejercidos por un funcionario público, etc.' },
  { id: 'reg008', titulo: 'Regulación Nro. ARCONEL 008/24, art. 20.1', texto: NORMA.art20_1 + ' Se consideran eventos de fuerza mayor o caso fortuito: a) Guerra declarada; b) Actos terroristas; c) Actos vandálicos; d) Caída de aeronaves; e) Impacto de vehículos contra estructuras de la red eléctrica (…); f) Fenómenos climáticos extraordinarios (…) declarados por autoridad pública competente (…); g) Desastres naturales (…) de características excepcionales y declarados por la autoridad pública competente; h) Accidentes ocasionados por terceros (…); i) Robo o hurto de conductores o equipos eléctricos; y, j) Incendio interno o aledaño a las instalaciones eléctricas.' },
  { id: 'reg009', titulo: 'Regulación Nro. ARCONEL 009/24, numeral 13.3', texto: NORMA.art13_3 }
];

/* Tipos de evidencia que se solicitan en la Etapa 2 (consolidan los anexos 2.2 a 2.6 del caso analizado) */
const TIPOS_EVIDENCIA = {
  foto:  { nombre: 'Fotografías georreferenciadas (frontal y panorámica)', oblig: true,  ico: '📷' },
  adms:  { nombre: 'Reporte del sistema ADMS / SCADA por incidente', oblig: true,  ico: '🖥️' },
  mapa:  { nombre: 'Ubicación y alcance geográfico (mapa / GIS)', oblig: true,  ico: '🗺️' },
  meteo: { nombre: 'Información meteorológica / técnica de soporte', oblig: false, ico: '🌧️' },
  decl:  { nombre: 'Declaratoria o pronunciamiento de autoridad competente', oblig: false, ico: '🏛️' },
  otro:  { nombre: 'Otros documentos de respaldo', oblig: false, ico: '📎' }
};

/* Etapas del proceso (orden de trabajo, §5 y §6) */
const ETAPAS = [
  { n: 1, nombre: 'Notificación inicial', corto: 'Notificación', resp: 'DIST', respTxt: 'Distribuidora', producto: 'Oficio de notificación' },
  { n: 2, nombre: 'Informe detallado del incidente', corto: 'Informe detallado', resp: 'DIST', respTxt: 'Distribuidora', producto: 'Oficio de remisión + Informe técnico detallado' },
  { n: 3, nombre: 'Informe de respuesta ARCONEL', corto: 'Respuesta técnica', resp: 'TEC', respTxt: 'Técnico ARCONEL', producto: 'Informe técnico de respuesta' },
  { n: 4, nombre: 'Revisión y pronunciamiento jurídico', corto: 'Pronunciamiento jurídico', resp: 'JUR', respTxt: 'Jurídico ARCONEL', producto: 'Informe jurídico' },
  { n: 5, nombre: 'Conclusión del proceso', corto: 'Conclusión', resp: 'TEC', respTxt: 'Técnico ARCONEL', producto: 'Registro de decisión final' },
  { n: 6, nombre: 'Notificación de la respuesta', corto: 'Notificación final', resp: 'TEC', respTxt: 'ARCONEL', producto: 'Oficio de respuesta' }
];
const PERFILES = {
  DIST: { nombre: 'Empresa distribuidora', color: '#0f766e', ico: '🏢' },
  TEC:  { nombre: 'Técnico ARCONEL', color: '#1D4ED8', ico: '🛠️' },
  JUR:  { nombre: 'Jurídico ARCONEL', color: '#6D28D9', ico: '⚖️' }
};
const USUARIOS_ARCONEL = [
  { usuario: 'tecnico.arconel', clave: 'Tecnico2026!', perfil: 'TEC', nombre: 'Ing. Andrea Paredes Vega', cargo: 'Especialista de Control Técnico de Distribución' },
  { usuario: 'juridico.arconel', clave: 'Juridico2026!', perfil: 'JUR', nombre: 'Abg. Daniel Cevallos Ruiz', cargo: 'Analista de Asesoría Jurídica y Patrocinio Judicial' }
];
const RESULTADOS = {
  califica:    { txt: 'Califica como fuerza mayor o caso fortuito', corto: 'Califica', cls: 'verde' },
  no_califica: { txt: 'No califica como fuerza mayor o caso fortuito', corto: 'No califica', cls: 'rojo' },
  no_aplica:   { txt: 'No aplica análisis (sin documentación probatoria)', corto: 'Sin análisis', cls: 'gris' }
};

/* ---------------------------------------------------------------------
   2. UTILIDADES
   --------------------------------------------------------------------- */
const U = {
  esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
  uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },
  pad(n, l = 2) { return String(n).padStart(l, '0'); },
  MESES: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  DIAS: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  desfase() { return parseInt(localStorage.getItem(CONFIG.CLAVE_DESFASE) || '0', 10) || 0; },
  /** "Ahora" del sistema: fecha real + desfase de días simulado (panel de demostración) */
  ahora() { const d = new Date(); d.setDate(d.getDate() + U.desfase()); return d; },
  hoyISO() { return U.iso(U.ahora()); },
  ahoraISO() { const d = U.ahora(); return `${U.iso(d)}T${U.pad(d.getHours())}:${U.pad(d.getMinutes())}`; },
  iso(d) { return `${d.getFullYear()}-${U.pad(d.getMonth() + 1)}-${U.pad(d.getDate())}`; },
  fecha(v) { // ISO 'aaaa-mm-dd' o 'aaaa-mm-ddThh:mm' → Date local
    if (!v) return null; if (v instanceof Date) return v;
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(v); if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
  },
  dmy(v) { const d = U.fecha(v); return d ? `${U.pad(d.getDate())}/${U.pad(d.getMonth() + 1)}/${d.getFullYear()}` : '—'; },
  dmyhm(v) { const d = U.fecha(v); return d ? `${U.dmy(d)} ${U.pad(d.getHours())}:${U.pad(d.getMinutes())}` : '—'; },
  hm(v) { const d = U.fecha(v); return d ? `${U.pad(d.getHours())}:${U.pad(d.getMinutes())}` : '—'; },
  larga(v, conDia) { const d = U.fecha(v); if (!d) return '—'; const b = `${d.getDate()} de ${U.MESES[d.getMonth()]} de ${d.getFullYear()}`; return conDia ? `${U.DIAS[d.getDay()]} ${b}` : b; },
  minutosEntre(a, b) { const x = U.fecha(a), y = U.fecha(b); return (x && y) ? Math.round((y - x) / 60000) : null; },
  duracionTxt(min) { if (min == null || isNaN(min) || min === '') return '—'; min = +min; const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h ${m} min` : `${m} min`; },
  num(v) { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; },
  copiar(o) { return JSON.parse(JSON.stringify(o)); },
  nombreDist(abbr) { const d = credencialesDistribuidoras.find(x => x.abbr === abbr); return d ? d.nombre : abbr; },
  ciudadDist(abbr) { return sedeCiudadDistribuidora[abbr] || ''; }
};

/* ---------------------------------------------------------------------
   3. PLAZOS (reutiliza feriados nacionales y locales 2026 del prototipo v20)
   --------------------------------------------------------------------- */
const Plazos = {
  esHabil(d, canton) {
    if (CONFIG.TIPO_PLAZO === 'calendario') return true;
    const dia = d.getDay(); if (dia === 0 || dia === 6) return false;
    const iso = U.iso(d);
    if (feriadosNacionales2026.has(iso)) return false;
    const loc = feriadosLocalesPorCiudad2026[canton];
    return !(loc && loc.has(iso));
  },
  /** Fecha límite: n días (hábiles o calendario) contados desde el día siguiente a la ocurrencia */
  sumar(fechaISO, n, canton) {
    const d = U.fecha(fechaISO); if (!d) return null;
    const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    let c = 0; while (c < n) { r.setDate(r.getDate() + 1); if (Plazos.esHabil(r, canton)) c++; }
    return U.iso(r);
  },
  /** Días computables transcurridos desde la ocurrencia hasta 'hasta' (inclusive) */
  contar(desdeISO, hastaISO, canton) {
    const a = U.fecha(desdeISO), b = U.fecha(hastaISO); if (!a || !b) return 0;
    const r = new Date(a.getFullYear(), a.getMonth(), a.getDate()), fin = new Date(b.getFullYear(), b.getMonth(), b.getDate());
    let c = 0; while (r < fin) { r.setDate(r.getDate() + 1); if (Plazos.esHabil(r, canton)) c++; }
    return c;
  },
  restar(fechaISO, n, canton) {
    const r = U.fecha(fechaISO); let c = 0;
    while (c < n) { r.setDate(r.getDate() - 1); if (Plazos.esHabil(r, canton)) c++; }
    return U.iso(r);
  },
  unidad() { return CONFIG.TIPO_PLAZO === 'habiles' ? 'días hábiles' : 'días'; },
  /** Evalúa un plazo: límite, fecha de cumplimiento y estado */
  evaluar(ocurrencia, n, canton, presentadoISO) {
    const limite = Plazos.sumar(ocurrencia, n, canton);
    const hoy = U.hoyISO();
    const ref = presentadoISO ? presentadoISO.slice(0, 10) : hoy;
    const usados = Math.min(Plazos.contar(ocurrencia, ref, canton), 99);
    const r = { limite, presentado: presentadoISO || null, total: n, usados, restantes: null, estado: '', txt: '', cls: '' };
    if (presentadoISO) {
      const ok = presentadoISO.slice(0, 10) <= limite;
      Object.assign(r, ok ? { estado: 'cumplido', txt: 'Cumplido', cls: 'verde' } : { estado: 'extemporaneo', txt: 'Extemporáneo', cls: 'rojo' });
    } else if (hoy > limite) {
      Object.assign(r, { estado: 'vencido', txt: 'Vencido', cls: 'rojo', restantes: -Plazos.contar(limite, hoy, canton) });
    } else {
      const rest = Plazos.contar(hoy, limite, canton);
      r.restantes = rest;
      Object.assign(r, rest <= CONFIG.DIAS_ALERTA ? { estado: 'por_vencer', txt: rest === 0 ? 'Vence hoy' : `Por vencer (${rest})`, cls: 'ambar' } : { estado: 'en_plazo', txt: `En plazo (${rest})`, cls: 'azul' });
    }
    return r;
  },
  deExpediente(exp) {
    const e1 = exp.e1 || {}; if (!e1.fechaOcurrencia) return null;
    return {
      notif: Plazos.evaluar(e1.fechaOcurrencia, CONFIG.PLAZO_NOTIFICACION, e1.canton, exp.etapa > 1 ? e1.fechaNotificacion : null),
      doc: Plazos.evaluar(e1.fechaOcurrencia, CONFIG.PLAZO_DOCUMENTACION, e1.canton, (exp.e2 && exp.e2.fechaEnvio) || null)
    };
  }
};

/* ---------------------------------------------------------------------
   4. SESIÓN Y ALMACENAMIENTO
   --------------------------------------------------------------------- */
const Sesion = {
  actual: null,
  cargar() { try { Sesion.actual = JSON.parse(sessionStorage.getItem(CONFIG.CLAVE_SESION) || 'null'); } catch (e) { Sesion.actual = null; } return Sesion.actual; },
  iniciar(s) { Sesion.actual = s; sessionStorage.setItem(CONFIG.CLAVE_SESION, JSON.stringify(s)); },
  cerrar() { Sesion.actual = null; sessionStorage.removeItem(CONFIG.CLAVE_SESION); },
  paraDistribuidora(abbr) {
    const d = credencialesDistribuidoras.find(x => x.abbr === abbr);
    return { perfil: 'DIST', usuario: d.user, dist: abbr, nombre: `Operador ${abbr}`, cargo: d.nombre };
  },
  paraArconel(usuario) {
    const u = USUARIOS_ARCONEL.find(x => x.usuario === usuario);
    return { perfil: u.perfil, usuario: u.usuario, nombre: u.nombre, cargo: u.cargo };
  }
};

const BD = {
  datos: null,
  cargar() {
    try { BD.datos = JSON.parse(localStorage.getItem(CONFIG.CLAVE_BD) || 'null'); } catch (e) { BD.datos = null; }
    if (!BD.datos || !Array.isArray(BD.datos.expedientes)) { BD.datos = Semillas.generar(); BD.guardar(); }
    return BD.datos;
  },
  guardar() {
    try { localStorage.setItem(CONFIG.CLAVE_BD, JSON.stringify(BD.datos)); return true; }
    catch (e) { Vista && Vista.aviso('No se pudo guardar: el almacenamiento local del navegador está lleno. Use fotografías más livianas.', 'error'); return false; }
  },
  restablecer() { localStorage.removeItem(CONFIG.CLAVE_BD); BD.cargar(); },
  todos() { return BD.datos.expedientes; },
  obtener(id) { return BD.datos.expedientes.find(e => e.id === id); },
  /** Expedientes visibles para la sesión: la distribuidora solo ve los suyos */
  visibles(s = Sesion.actual) {
    const lista = BD.datos.expedientes.filter(e => !(e.etapa === 1 && s.perfil !== 'DIST'));
    return (s.perfil === 'DIST' ? lista.filter(e => e.dist === s.dist) : lista)
      .sort((a, b) => (b.e1.fechaOcurrencia || '').localeCompare(a.e1.fechaOcurrencia || ''));
  },
  siguiente(clave) { BD.datos.secuencias[clave] = (BD.datos.secuencias[clave] || 0) + 1; return BD.datos.secuencias[clave]; },
  numeroExpediente(abbr) {
    const d = credencialesDistribuidoras.find(x => x.abbr === abbr);
    const pref = d ? d.prefijoCodigo : `${abbr}-CF-2026`;
    return `${pref}-${U.pad(BD.siguiente('EXP_' + abbr), 4)}`;
  }
};

/* ---------------------------------------------------------------------
   5. FLUJO DEL PROCESO
   --------------------------------------------------------------------- */
const Flujo = {
  etapa(n) { return ETAPAS.find(e => e.n === n); },
  /** Estado general visible del expediente */
  estado(exp) {
    const p = Plazos.deExpediente(exp);
    switch (exp.etapa) {
      case 1: return { txt: 'Borrador de notificación', cls: 'gris' };
      case 2: return p && p.doc.estado === 'vencido' ? { txt: 'Informe no presentado · plazo vencido', cls: 'rojo' } : { txt: 'Pendiente de informe detallado', cls: 'ambar' };
      case 3: return exp.devuelto ? { txt: 'Devuelto para corrección', cls: 'morado' } : { txt: 'En revisión técnica ARCONEL', cls: 'azul' };
      case 4: return { txt: 'En revisión jurídica', cls: 'azul' };
      case 5: return { txt: 'Pendiente de conclusión', cls: 'azul' };
      case 6: return { txt: 'Pendiente de notificación final', cls: 'azul' };
      default: {
        const res = (exp.e5 || {}).resultado;
        const r = res === 'parcial' ? { corto: 'Califica parcialmente' } : (RESULTADOS[res] || null);
        return { txt: 'Concluido' + (r ? ' · ' + r.corto : ''), cls: 'verde' };
      }
    }
  },
  /** Estado de cada etapa para la línea de tiempo */
  estadoEtapa(exp, n) {
    if (exp.etapa > n) return 'ok';
    if (exp.etapa === n) return (n === 3 && exp.devuelto) ? 'dev' : 'act';
    return 'pend';
  },
  fechaEtapa(exp, n) {
    return ({ 1: exp.e1 && exp.e1.fechaNotificacion, 2: exp.e2 && exp.e2.fechaEnvio, 3: exp.e3 && exp.e3.fechaRemision, 4: exp.e4 && exp.e4.fecha, 5: exp.e5 && exp.e5.fecha, 6: exp.ef && exp.ef.fechaEnvio })[n] || null;
  },
  /** ¿La sesión puede actuar sobre la etapa actual del expediente? */
  puedeActuar(exp, s = Sesion.actual) {
    if (!s || exp.etapa > 6) return false;
    const et = Flujo.etapa(exp.etapa);
    if (et.resp !== s.perfil) return false;
    if (s.perfil === 'DIST' && exp.dist !== s.dist) return false;
    return true;
  },
  /** Cierre de la etapa 2 por vencimiento (acción ARCONEL cuando la distribuidora no presentó el informe) */
  puedeCerrarPorVencimiento(exp, s = Sesion.actual) {
    const p = Plazos.deExpediente(exp);
    return s && s.perfil === 'TEC' && exp.etapa === 2 && p && p.doc.estado === 'vencido';
  },
  fueraDePlazo(exp) {
    const p = Plazos.deExpediente(exp); if (!p || exp.etapa === 1) return false;
    return p.notif.estado === 'extemporaneo' || p.doc.estado === 'vencido' || p.doc.estado === 'extemporaneo';
  },
  pendienteDe(exp, s = Sesion.actual) { return Flujo.puedeActuar(exp, s) || Flujo.puedeCerrarPorVencimiento(exp, s); },
  registrar(exp, accion, detalle, s = Sesion.actual, fecha) {
    exp.historial = exp.historial || [];
    // _etapaAccion: etapa en la que se ejecutó la acción (antes de que el expediente avance)
    exp.historial.push({ f: fecha || U.ahoraISO(), usuario: s ? s.nombre : 'Sistema', perfil: s ? s.perfil : 'SYS', cargo: s ? s.cargo : '', accion, detalle: detalle || '', etapa: exp._etapaAccion || exp.etapa });
  },
  /** Documentos que existen para el expediente (en orden del proceso) */
  documentos(exp) {
    const L = [];
    const nombreDist = U.nombreDist(exp.dist);
    if (exp.e1 && exp.e1.fechaNotificacion) L.push({ id: 'notificacion', etapa: 1, tipo: 'Oficio de notificación', numero: exp.e1.oficioNro, fecha: exp.e1.fechaNotificacion, firma: exp.e1.notificador.nombre, emisor: nombreDist });
    if (exp.e2 && exp.e2.fechaEnvio) {
      L.push({ id: 'remision', etapa: 2, tipo: 'Oficio de remisión del informe', numero: exp.e2.oficioNro, fecha: exp.e2.fechaEnvio, firma: exp.e1.notificador.nombre, emisor: nombreDist });
      L.push({ id: 'informeDist', etapa: 2, tipo: 'Informe técnico detallado del incidente', numero: exp.e2.informeNro, fecha: exp.e2.fechaEnvio, firma: (exp.e2.aprueba || {}).nombre, emisor: nombreDist });
    }
    if (exp.e3 && exp.e3.fechaRemision) L.push({ id: 'informeTec', etapa: 3, tipo: 'Informe técnico de respuesta ARCONEL', numero: exp.e3.numero, fecha: exp.e3.fechaRemision, firma: (exp.e3.firmas.aprobado || {}).nombre, emisor: 'ARCONEL' });
    if (exp.e4 && exp.e4.fecha) L.push({ id: 'informeJur', etapa: 4, tipo: 'Informe jurídico', numero: exp.e4.numero, fecha: exp.e4.fecha, firma: (exp.e4.firmante || {}).nombre, emisor: 'ARCONEL' });
    if (exp.ef && exp.ef.fechaEnvio) L.push({ id: 'oficioResp', etapa: 6, tipo: 'Oficio de respuesta a la distribuidora', numero: exp.ef.numero, fecha: exp.ef.fechaEnvio, firma: (exp.ef.firmante || {}).nombre, emisor: 'ARCONEL' });
    return L;
  }
};

/* ---------------------------------------------------------------------
   6. DATOS DE DEMOSTRACIÓN
   - Caso real reconstruido: CENTROSUR, alimentador 0527, 18/10/2026 (documentos 1 a 6 analizados)
   - Casos ficticios en distintas etapas, con fechas relativas a "hoy" para que las alertas tengan sentido
   --------------------------------------------------------------------- */
const Semillas = {
  generar() {
    const bd = { version: 1, creado: U.ahoraISO(), secuencias: {}, expedientes: [] };
    BD.datos = bd;
    bd.expedientes.push(Semillas.casoReal());
    bd.secuencias.EXP_CENTROSUR = 1;
    Semillas.ficticios().forEach(e => bd.expedientes.push(e));
    return bd;
  },

  casoReal() {
    const ev = 'evidencias/caso_0527/';
    const ofNotif = 'CENTROSUR-DIDIS-2026-2208-OF';
    const exp = {
      id: 'CENTROSUR-CF-2026-0001', dist: 'CENTROSUR', etapa: 7, casoReal: true, creado: '2026-10-20T15:40',
      e1: {
        notificador: { nombre: 'Mgs. Enrique Molina Alvarado', cargo: 'Director de Distribución (E)', resolucion: 'Resolución Nro. DELG-2026-0296 del 30 de marzo de 2026', ciudad: 'Cuenca', correo: 'centrosur@centrosur.gob.ec', telefono: '07 4135 136' },
        fechaOcurrencia: '2026-10-18', horaOcurrencia: '10:23', fechaDeteccion: '2026-10-18', horaDeteccion: '10:26',
        provincia: 'Azuay', canton: 'Cuenca', sector: 'Comunidad de Caimatán, parroquia Molleturo', referencia: 'Ramal del alimentador 0527 entre los postes 349421 y 349454', coordenadas: '',
        infraTipo: 'Alimentador', subestacion: 'S/E 05 "El Arenal"', elemento: 'Alimentador 0527', codigoElemento: '0505_0527',
        tipo: 'g',
        descripcion: 'El domingo 18 de octubre de 2026, aproximadamente a las 10h26, se generaron los incidentes reportados por el COD, identificados con los números 11031594948 y 11031596663, que afectaron el suministro de energía eléctrica en la comunidad de Caimatán, parroquia Molleturo. Los incidentes ocasionaron la interrupción del servicio eléctrico a una parte de la carga correspondiente a un ramal del alimentador 0527, asociado a la Subestación 05 "El Arenal".',
        causaPreliminar: 'Deslizamiento de tierra (derrumbe) que provocó la caída de árboles sobre la red de medio voltaje, ocasionando un cortocircuito y daños en los conductores eléctricos.',
        incidentes: [
          { adms: '11031594948', equipo: 'SFU 2275905', usuarios: '', duracion: '' },
          { adms: '11031596663', equipo: 'Seccionador fusible 22759', usuarios: '7', duracion: '487' }
        ],
        fechaNotificacion: '2026-10-20T15:40', oficioNro: ofNotif
      },
      e2: {
        antecedentes: `Mediante Oficio Nro. ${ofNotif} de 20 de octubre de 2026 la Empresa Eléctrica Regional Centro Sur C.A. notificó a la ARCONEL el evento ocurrido el 18 de octubre de 2026 en el alimentador 0527 y solicitó su calificación como fuerza mayor o caso fortuito, conforme el artículo 20 de la Regulación Nro. ARCONEL 008/24.`,
        cronologia: [
          { f: '2026-10-18T10:23', h: 'Interrupción registrada en el ADMS (INC. 11031596663): apertura del seccionador fusible 05_SFU_22758, fase C.' },
          { f: '2026-10-18T10:26', h: 'Llamada de usuario al Centro de Contacto por falta de servicio en Caimatán; creación del incidente en ADMS.' },
          { f: '2026-10-18T14:57', h: 'Tiempo estimado de restitución (ETR) registrado por el COD; cuadrilla 05TG-MRAP-CUA-058A asignada.' },
          { f: '2026-10-18T18:30', h: 'Restitución del servicio a los 7 clientes afectados (ATR).' },
          { f: '2026-10-18T20:05', h: 'Cierre del operador: línea de MV arrancada por árboles sobre la red por deslizamiento del terreno; se repara y se cambia 1 tirafusible quemado, fase C, 15 kVA.' }
        ],
        causa: 'La desconexión se originó a causa de un deslizamiento de tierra (derrumbe), provocado por las intensas lluvias, fuertes vientos y descargas atmosféricas registradas de manera atípica en el sector de Chacanceo-Caimatán, parroquia Molleturo. Como consecuencia del deslizamiento, varios árboles se inclinaron hacia la red de medio voltaje, ocasionando un cortocircuito que provocó la apertura del seccionador fusible.',
        literal: 'g',
        justificacion: 'Lluvias intensas atípicas en la zona occidental del Azuay, conforme la Advertencia Meteorológica N.° 80 (tarde del 17 y madrugada del 18 de octubre) que identifica zonas de probables deslizamientos, y el registro de precipitación PERSIANN del INAMHI.',
        declaratoria: 'Advertencia Meteorológica N.° 80 — Gobierno del Ecuador / INAMHI (no constituye declaratoria de autoridad competente).',
        incidentes: [
          { adms: '11031594948', inicio: '', fin: '', clientes: '', equipo: '', posteIni: '', posteFin: '', coordenadas: '', tramo: 'No se adjuntó información técnica de este incidente.' },
          { adms: '11031596663', inicio: '2026-10-18T10:23', fin: '2026-10-18T18:30', clientes: '7', equipo: '05_SFU_22758 (aguas arriba 05_SFU_22759)', posteIni: '', posteFin: '', coordenadas: '', tramo: 'Ramal fase C del alimentador 0527 — Caimatán (CMI 3409 min; ENS 0,26 kW afectados)' }
        ],
        alcance: 'Afectación a una parte de la carga del alimentador 0527 (ramal monofásico, fase C) en la comunidad de Caimatán. Ver anexos de ubicación de referencia y alcance.',
        acciones: '- Revisión del alimentador 0527, enfocada en la detección de aisladores fisurados, estructuras deterioradas y presencia de árboles sobre la red producto del deslizamiento de tierra.\n- Confirmación de daños en la red de medio voltaje.\n- Reparación, restablecimiento y normalización del servicio eléctrico.',
        conclusiones: 'Se solicita NO considerar el INC. 11031596663 para el cálculo de los indicadores de calidad del servicio técnico, por corresponder a la interrupción producida por el evento descrito.',
        elabora: { nombre: 'Tlgo. Juan Cajamarca Zh.', cargo: 'Coordinador de oficina Molleturo' },
        aprueba: { nombre: 'Mgs. Enrique Molina Alvarado', cargo: 'Director de Distribución (E)' },
        evidencias: [
          { id: 'r1', tipo: 'adms', nombre: 'Reporte ADMS INC. 11031596663', archivo: ev + '03_reporte_ADMS_INC_11031596663.pdf', incidente: '11031596663' },
          { id: 'r2', tipo: 'mapa', nombre: 'Ubicación de referencia INC. 11031596663', archivo: ev + '05_ubicacion_referencia.pdf', incidente: '11031596663' },
          { id: 'r3', tipo: 'mapa', nombre: 'Alcance de la afectación (esquema del tramo)', archivo: ev + 'esquema_alcance.jpg', imagen: true, incidente: '11031596663' },
          { id: 'r4', tipo: 'meteo', nombre: 'Precipitación acumulada INAMHI (PERSIANN) 17–18/10/2026', archivo: ev + 'inamhi_precipitacion.jpg', imagen: true },
          { id: 'r5', tipo: 'decl', nombre: 'Advertencia Meteorológica N.° 80', archivo: ev + 'advertencia_meteorologica_80.jpg', imagen: true },
          { id: 'r6', tipo: 'foto', nombre: 'Trabajos de reparación en la red', archivo: ev + 'foto_campo_04.jpg', imagen: true, toma: 'Frontal', incidente: '11031596663', meta: 'Sin fecha, coordenadas ni número de poste' },
          { id: 'r7', tipo: 'foto', nombre: 'Deslizamiento bajo la red de MV', archivo: ev + 'foto_campo_05.jpg', imagen: true, toma: 'Panorámica', incidente: '11031596663', meta: 'Sin fecha, coordenadas ni número de poste' },
          { id: 'r8', tipo: 'foto', nombre: 'Árboles caídos en la zona', archivo: ev + 'foto_campo_06.jpg', imagen: true, toma: 'Frontal', incidente: '11031596663', meta: 'Sin fecha, coordenadas ni número de poste' },
          { id: 'r9', tipo: 'foto', nombre: 'Ladera con deslaves', archivo: ev + 'foto_campo_07.jpg', imagen: true, toma: 'Panorámica', incidente: '11031596663', meta: 'Sin fecha, coordenadas ni número de poste' },
          { id: 'r10', tipo: 'foto', nombre: 'Derrumbe bajo los conductores', archivo: ev + 'foto_campo_08.jpg', imagen: true, toma: 'Panorámica', incidente: '11031596663', meta: 'Sin fecha, coordenadas ni número de poste' },
          { id: 'r11', tipo: 'foto', nombre: 'Material del deslizamiento', archivo: ev + 'foto_campo_09.jpg', imagen: true, toma: 'Frontal', incidente: '11031596663', meta: 'Sin fecha, coordenadas ni número de poste' },
          { id: 'r12', tipo: 'otro', nombre: 'Expediente original remitido (oficios e informe en PDF)', archivo: ev + '04_informe_evento_INC_11031596663.pdf' }
        ],
        fechaEnvio: '2026-10-27T12:10', oficioNro: 'CENTROSUR-DIDIS-2026-2280-OF', informeNro: 'Informe del evento INC. 11031596663'
      },
      e3: {
        numero: 'INF.DZA.2026.104', tipificacion: 'g',
        verificacion: { foto: 'insuficiente', adms: 'parcial', mapa: 'insuficiente', meteo: 'si', decl: 'no', otro: 'si' },
        incidentes: [
          { adms: '11031594948', resultado: 'no_aplica', analisis: 'No se adjunta información técnica de la interrupción. No se cuenta con elementos para verificar la ocurrencia, duración, causa ni alcance de la interrupción, por lo que no aplica análisis de calificación como fuerza mayor o caso fortuito.' },
          { adms: '11031596663', resultado: 'no_califica', analisis: 'Desde las 10h26 hasta las 18h30, con una duración aproximada de 8 horas y 4 minutos (afectación a 7 consumidores). La distribuidora atribuye la interrupción a un deslizamiento de tierra que habría provocado que varios árboles se inclinaran hacia la red de medio voltaje. Sin embargo, la documentación gráfica no identifica los postes ni delimita el tramo afectado, así como tampoco permite verificar el punto de falla o el contacto de los árboles con los conductores. Presumiblemente, el evento no correspondería a una fuerza mayor o caso fortuito.' }
        ],
        analisis: 'Pese a la solicitud de calificación de las incidencias Nros. 11031594948 y 11031596663, únicamente se presentó información probatoria del segundo registro.',
        conclusiones: '1. La distribuidora reportó y solicitó la calificación de las incidencias Nros. 11031594948 y 11031596663. La notificación y la entrega de la documentación asociada a la incidencia Nro. 11031596663 se realizaron dentro del término establecido en la Regulación Nro. ARCONEL 008/24.\n2. No se remitió documentación probatoria de la incidencia Nro. 11031594948; por tanto, no se cuenta con elementos técnicos para verificar su ocurrencia, causa, duración ni alcance.\n3. La documentación presentada para la incidencia Nro. 11031596663 no permite identificar de forma clara el tramo afectado, el punto de falla ni el contacto de la vegetación con los conductores (ausencia de numeración de postes y de registro fotográfico panorámico de la infraestructura afectada).',
        recomJuridica: 'Dentro del ámbito de sus atribuciones, realizar el análisis y emitir el informe jurídico correspondiente al caso fortuito o fuerza mayor.',
        recomDistribuidora: 'Para futuras solicitudes de calificación se recomienda proporcionar toda la documentación de respaldo y cumplir los plazos previstos en el artículo 20 de la Regulación Nro. ARCONEL 008/2024.',
        firmas: {
          elaborado: { nombre: 'Ing. Yadyra Ortiz González', cargo: 'Especialista de Control Técnico Distrital', fecha: '2026-11-04' },
          revisado: { nombre: 'Ing. María Gabriela Molina Rivera', cargo: 'Especialista de Control Económico Financiero de la Generación', fecha: '2026-11-04' },
          aprobado: { nombre: 'Dr. Ricardo David Medina Velecela', cargo: 'Director Zonal del Azuay', fecha: '2026-11-04' }
        },
        comentarioPase: 'Se solicita el análisis y emisión del informe jurídico referente a si el evento se enmarca o no como caso fortuito o fuerza mayor (reemplaza al Memorando Nro. ARCONEL-DAZ-2026-0215-M).',
        fechaRemision: '2026-11-10T09:30'
      },
      e4: {
        numero: 'ARCONEL-DAJPJ-2026-1016-ME', normas: NORMAS_JURIDICAS.map(n => n.id),
        analisis: '3.1 Del análisis del artículo 30 del Código Civil se concluye que la fuerza mayor o caso fortuito se configura por dos factores: hechos de la naturaleza imposibles de resistir y actos de autoridad competente. En virtud del reporte presentado por la empresa distribuidora, el evento que provocó la desconexión del alimentador 0527 de la Subestación "El Arenal", ocurrida el 18 de octubre de 2026, no se sitúa como de fuerza mayor.\n3.2 Sobre los ámbitos de índole técnica no se emite pronunciamiento por no ser materia de competencia; con base en el principio de legalidad se acogen las consideraciones del Informe Técnico Nro. INF.DZA.2026.104.',
        decision: 'conforme', observaciones: '',
        recomendacion: 'Se recomienda no aceptar la solicitud presentada por la Empresa Eléctrica Regional Centro Sur C.A., por cuanto el evento que provocó la desconexión del alimentador 0527 de la Subestación "El Arenal", ocurrida el 18 de octubre de 2026, no se sitúa jurídicamente dentro de lo establecido como evento de fuerza mayor. Así también se recomienda acatar los plazos y términos establecidos en la normativa aplicable.',
        firmante: { nombre: 'Mgs. Elsa Belén Ampudia Moreno', cargo: 'Directora de Asesoría Jurídica y Patrocinio Judicial' },
        fecha: '2026-11-10T16:20'
      },
      e5: {
        decision: 'aprobar', resultado: 'no_califica',
        observaciones: 'Se acoge el Informe Técnico Nro. INF.DZA.2026.104 y el informe jurídico contenido en el Memorando Nro. ARCONEL-DAJPJ-2026-1016-ME.',
        conclusiones: 'El evento no califica como fuerza mayor o caso fortuito. La distribuidora deberá incluir la interrupción en el cálculo de los índices de calidad del servicio técnico del mes correspondiente.',
        responsable: { nombre: 'Dr. Ricardo David Medina Velecela', cargo: 'Director Zonal del Azuay' },
        fecha: '2026-11-20T10:00'
      },
      ef: {
        numero: 'ARCONEL-CCSE-2026-1078-O', ciudad: 'Quito, D.M.',
        destinatario: { tratamiento: 'Señor Doctor', nombre: 'Diego Xavier Morales Jadán', cargo: 'Presidente Ejecutivo' },
        firmante: { nombre: 'Ing. Eder Santiago López Bautista', cargo: 'Coordinador de Control del Sector Eléctrico' },
        copias: 'Director Zonal del Azuay; Especialista de Control Técnico de Distribución; Directora de Asesoría Jurídica y Patrocinio Judicial; Directora de Gestión Documental y Archivo',
        fechaEnvio: '2026-11-23T11:00', acuse: null
      },
      historial: []
    };
    const H = (f, perfil, usuario, cargo, accion, detalle, etapa) => exp.historial.push({ f, perfil, usuario, cargo, accion, detalle, etapa });
    H('2026-10-20T15:40', 'DIST', 'Mgs. Enrique Molina Alvarado', 'Director de Distribución (E)', 'Notificación inicial enviada y firmada', `Oficio Nro. ${ofNotif} · 2 incidentes ADMS`, 1);
    H('2026-10-27T12:10', 'DIST', 'Mgs. Enrique Molina Alvarado', 'Director de Distribución (E)', 'Informe detallado y evidencias remitidos', 'Oficio Nro. CENTROSUR-DIDIS-2026-2280-OF · 12 evidencias', 2);
    H('2026-11-04T17:00', 'TEC', 'Ing. Yadyra Ortiz González', 'Especialista de Control Técnico Distrital', 'Informe técnico de respuesta elaborado', 'Informe Nro. INF.DZA.2026.104 (elaborado, revisado y aprobado el 04/11/2026)', 3);
    H('2026-11-10T09:30', 'TEC', 'Dr. Ricardo David Medina Velecela', 'Director Zonal del Azuay', 'Expediente remitido a la Oficina Jurídica', 'Pase electrónico (equivale al Memorando Nro. ARCONEL-DAZ-2026-0215-M)', 3);
    H('2026-11-10T16:20', 'JUR', 'Mgs. Elsa Belén Ampudia Moreno', 'Directora de Asesoría Jurídica y Patrocinio Judicial', 'Pronunciamiento jurídico: CONFORME', 'Informe jurídico Memorando Nro. ARCONEL-DAJPJ-2026-1016-ME · recomienda no aceptar la solicitud', 4);
    H('2026-11-20T10:00', 'TEC', 'Dr. Ricardo David Medina Velecela', 'Director Zonal del Azuay', 'Conclusión registrada: respuesta aprobada', 'Resultado final: No califica como fuerza mayor o caso fortuito', 5);
    H('2026-11-23T11:00', 'TEC', 'Ing. Eder Santiago López Bautista', 'Coordinador de Control del Sector Eléctrico', 'Oficio de respuesta notificado a la distribuidora', 'Oficio Nro. ARCONEL-CCSE-2026-1078-O · adjunta informe técnico e informe jurídico · expediente CONCLUIDO', 6);
    return exp;
  },

  /** Casos ficticios con fechas relativas a hoy (permiten mostrar todas las alertas y etapas) */
  ficticios() {
    const hoy = U.hoyISO();
    const L = [];
    const elemDe = (abbr, i = 0) => {
      const red = (typeof catalogoRed2026 !== 'undefined' && catalogoRed2026[abbr]) || { a: [] };
      const a = red.a[i] || red.a[0] || { n: 'Alimentador 01', s: 'Subestación 01' };
      return { elemento: a.n, subestacion: a.s, codigo: a.c || '' };
    };
    const base = (abbr, opt) => {
      const canton = opt.canton;
      const ocurr = Plazos.restar(hoy, opt.haceDias, canton);
      const notif = Plazos.sumar(ocurr, opt.notifDia, canton);
      const el = elemDe(abbr, opt.alim || 0);
      const seq = (BD.datos.secuencias['EXP_' + abbr] || 0) + 1; BD.datos.secuencias['EXP_' + abbr] = seq;
      const d = credencialesDistribuidoras.find(x => x.abbr === abbr);
      const id = `${d.prefijoCodigo}-${U.pad(seq, 4)}`;
      return {
        id, dist: abbr, etapa: 2, creado: notif + 'T09:15', historial: [],
        e1: {
          notificador: opt.notificador,
          fechaOcurrencia: ocurr, horaOcurrencia: opt.hora, fechaDeteccion: ocurr, horaDeteccion: opt.horaDet,
          provincia: opt.provincia, canton, sector: opt.sector, referencia: opt.referencia || '', coordenadas: opt.coord || '',
          infraTipo: 'Alimentador', subestacion: el.subestacion, elemento: el.elemento, codigoElemento: el.codigo,
          tipo: opt.tipo, descripcion: opt.descripcion, causaPreliminar: opt.causa,
          incidentes: opt.incidentes, fechaNotificacion: notif + 'T' + opt.horaNotif, oficioNro: `${id}-NOT`
        }
      };
    };
    const notificar = (exp) => { exp._etapaAccion = 1; Flujo.registrar(exp, 'Notificación inicial enviada y firmada', `Oficio Nro. ${exp.e1.oficioNro} · ${exp.e1.incidentes.length} incidente(s)`, { nombre: exp.e1.notificador.nombre, perfil: 'DIST', cargo: exp.e1.notificador.cargo }, exp.e1.fechaNotificacion); delete exp._etapaAccion; };

    // A) CENTROSUR — informe detallado POR VENCER (sirve para mostrar alertas al ingresar como CENTROSUR)
    const a = base('CENTROSUR', {
      haceDias: 9, notifDia: 1, canton: 'Cuenca', provincia: 'Azuay', hora: '06:40', horaDet: '06:44', horaNotif: '10:05', alim: 5,
      sector: 'Av. de las Américas y calle del Batán, parroquia Yanuncay', referencia: 'Poste Nro. 112034', coord: '-2.9085, -79.0215',
      tipo: 'e', notificador: { nombre: 'Ing. Pablo Vintimilla Cordero', cargo: 'Jefe del Centro de Operación de la Distribución', resolucion: '', ciudad: 'Cuenca', correo: 'cod@centrosur.gob.ec', telefono: '07 4135 136' },
      descripcion: 'Un vehículo liviano perdió el control e impactó contra el poste Nro. 112034 de la red de medio voltaje, provocando la rotura de la estructura, la caída de conductores y la operación de la protección del alimentador.',
      causa: 'Impacto de vehículo contra estructura de la red (parte policial en trámite).',
      incidentes: [{ adms: '11032001457', equipo: 'Reconectador R-0225', usuarios: '1840', duracion: '215' }]
    });
    notificar(a); L.push(a);

    // B) CNEL Guayaquil — NO presentó el informe en 10 días: plazo vencido
    const b = base('CNEL EP UN Guayaquil', {
      haceDias: 14, notifDia: 2, canton: 'Guayaquil', provincia: 'Guayas', hora: '02:15', horaDet: '02:20', horaNotif: '15:30',
      sector: 'Parroquia Pascuales, km 16 vía a Daule', tipo: 'i',
      notificador: { nombre: 'Ing. Mónica Alvarado Franco', cargo: 'Administradora de la Unidad de Negocio Guayaquil', resolucion: '', ciudad: 'Guayaquil', correo: '', telefono: '' },
      descripcion: 'Durante la madrugada se registró la sustracción de aproximadamente 600 m de conductor de cobre de la red trifásica de medio voltaje, lo que provocó la apertura de la protección y la interrupción del servicio.',
      causa: 'Robo de conductores de la red de medio voltaje (denuncia presentada en Fiscalía).',
      incidentes: [{ adms: 'GYE-2026-118842', equipo: 'Seccionador S-4471', usuarios: '960', duracion: '410' }]
    });
    notificar(b); L.push(b);

    // C) ELEPCOSA — notificación EXTEMPORÁNEA (5.º día hábil), pendiente de informe detallado
    const c = base('ELEPCOSA', {
      haceDias: 7, notifDia: 5, canton: 'Latacunga', provincia: 'Cotopaxi', hora: '17:50', horaDet: '18:02', horaNotif: '11:20',
      sector: 'Barrio San Buenaventura, parroquia Belisario Quevedo', tipo: 'j',
      notificador: { nombre: 'Ing. Luis Guanoluisa Toapanta', cargo: 'Director de Distribución', resolucion: '', ciudad: 'Latacunga', correo: '', telefono: '' },
      descripcion: 'Un incendio forestal aledaño a la red afectó las estructuras del alimentador, quemando crucetas y conductores en un tramo aproximado de 300 m.',
      causa: 'Incendio forestal aledaño a las instalaciones (atendido por el Cuerpo de Bomberos).',
      incidentes: [{ adms: 'ELP-INC-55210', equipo: 'Fusible F-118', usuarios: '320', duracion: '360' }]
    });
    notificar(c); L.push(c);

    // D) EMELNORTE — informe recibido, PENDIENTE DE REVISIÓN TÉCNICA (etapa 3)
    const d = base('EMELNORTE', {
      haceDias: 12, notifDia: 1, canton: 'Ibarra', provincia: 'Imbabura', hora: '15:10', horaDet: '15:12', horaNotif: '09:40',
      sector: 'Sector La Esperanza, vía a Zuleta', tipo: 'f',
      notificador: { nombre: 'Ing. Fernando Pozo Benítez', cargo: 'Director Técnico', resolucion: '', ciudad: 'Ibarra', correo: '', telefono: '' },
      descripcion: 'Una tormenta con granizo y ráfagas de viento superiores a los registros históricos de la zona provocó la caída de dos postes y el desprendimiento de conductores.',
      causa: 'Fenómeno climático extraordinario (vientos y granizo); el GAD provincial declaró emergencia.',
      incidentes: [{ adms: 'EMN-26-30417', equipo: 'Reconectador RC-12', usuarios: '2350', duracion: '290' }]
    });
    notificar(d);
    Semillas.completarE2(d, 6, 'Declaratoria de emergencia del GAD Provincial de Imbabura');
    L.push(d);

    // E) EEASA — informe técnico ARCONEL emitido, PENDIENTE DE PRONUNCIAMIENTO JURÍDICO (etapa 4)
    const e = base('EEASA', {
      haceDias: 20, notifDia: 1, canton: 'Ambato', provincia: 'Tungurahua', hora: '11:30', horaDet: '11:31', horaNotif: '08:50',
      sector: 'Av. Atahualpa, parroquia Huachi Loreto', tipo: 'h',
      notificador: { nombre: 'Ing. Gabriela Núñez Sánchez', cargo: 'Directora de Distribución', resolucion: '', ciudad: 'Ambato', correo: '', telefono: '' },
      descripcion: 'Una retroexcavadora de un contratista municipal que ejecutaba obras de alcantarillado golpeó la red subterránea de medio voltaje, dañando el cable y provocando la operación de la protección.',
      causa: 'Accidente ocasionado por terceros que realizaban obras en espacio público.',
      incidentes: [{ adms: 'EEASA-0098311', equipo: 'Interruptor de cabecera', usuarios: '4120', duracion: '145' }]
    });
    notificar(e);
    Semillas.completarE2(e, 5, 'Parte de la Agencia Municipal de Tránsito');
    Semillas.completarE3(e);
    L.push(e);
    return L;
  },

  completarE2(exp, dia, declaratoria) {
    const e1 = exp.e1, inc = e1.incidentes[0];
    const envio = Plazos.sumar(e1.fechaOcurrencia, dia, e1.canton) + 'T16:10';
    const ini = `${e1.fechaOcurrencia}T${e1.horaOcurrencia}`;
    const finD = U.fecha(ini); finD.setMinutes(finD.getMinutes() + U.num(inc.duracion));
    const fin = `${U.iso(finD)}T${U.pad(finD.getHours())}:${U.pad(finD.getMinutes())}`;
    exp.e2 = {
      antecedentes: `Mediante Oficio Nro. ${e1.oficioNro} de ${U.larga(e1.fechaNotificacion)} se notificó a la ARCONEL el evento ocurrido el ${U.larga(e1.fechaOcurrencia)} en el ${e1.elemento}.`,
      cronologia: [{ f: ini, h: 'Operación de la protección e interrupción del servicio.' }, { f: `${e1.fechaOcurrencia}T${e1.horaDeteccion}`, h: 'Detección en el centro de control y despacho de cuadrilla.' }, { f: fin, h: 'Restitución total del servicio.' }],
      causa: e1.causaPreliminar, literal: e1.tipo,
      justificacion: 'El evento fue imprevisible e irresistible para la distribuidora; las instalaciones cumplían la normativa de construcción vigente.',
      declaratoria,
      incidentes: [{ adms: inc.adms, inicio: ini, fin, clientes: inc.usuarios, equipo: inc.equipo, posteIni: 'P-2041', posteFin: 'P-2047', coordenadas: '-0.35, -78.12', tramo: 'Tramo trifásico entre los postes P-2041 y P-2047' }],
      alcance: `Afectación a ${inc.usuarios} usuarios del ${e1.elemento}.`,
      acciones: '- Aislamiento del tramo afectado y transferencia de carga.\n- Reposición de estructuras y conductores.\n- Normalización del servicio y registro en ADMS.',
      conclusiones: `Se solicita calificar el incidente ${inc.adms} como evento de fuerza mayor o caso fortuito y excluirlo del cálculo de indicadores de calidad del servicio técnico.`,
      elabora: { nombre: 'Ing. Técnico de Operación', cargo: 'Supervisor de Operación y Mantenimiento' },
      aprueba: { nombre: e1.notificador.nombre, cargo: e1.notificador.cargo },
      evidencias: [
        { id: U.uid(), tipo: 'foto', nombre: 'Fotografía frontal del elemento afectado', archivo: 'assets/ejemplo_foto_georreferenciada.jpg', imagen: true, toma: 'Frontal', incidente: inc.adms, meta: `${U.dmy(e1.fechaOcurrencia)} · ${e1.coordenadas || 'coordenadas registradas'} · P-2041` },
        { id: U.uid(), tipo: 'adms', nombre: `Reporte ADMS ${inc.adms} (ejemplo)`, archivo: 'evidencias/caso_0527/03_reporte_ADMS_INC_11031596663.pdf', incidente: inc.adms },
        { id: U.uid(), tipo: 'mapa', nombre: 'Ubicación y alcance (ejemplo)', archivo: 'evidencias/caso_0527/05_ubicacion_referencia.pdf' },
        { id: U.uid(), tipo: 'decl', nombre: declaratoria, archivo: 'evidencias/caso_0527/advertencia_meteorologica_80.jpg', imagen: true }
      ],
      fechaEnvio: envio, oficioNro: `${exp.id}-REM`, informeNro: `${exp.id}-ITD`
    };
    Flujo.registrar(exp, 'Informe detallado y evidencias remitidos', `Oficio Nro. ${exp.e2.oficioNro} · ${exp.e2.evidencias.length} evidencias`, { nombre: e1.notificador.nombre, perfil: 'DIST', cargo: e1.notificador.cargo }, envio);
    exp.etapa = 3;
  },

  completarE3(exp) {
    const e1 = exp.e1, inc = e1.incidentes[0];
    const fecha = Plazos.sumar(exp.e2.fechaEnvio, 4, e1.canton);
    const n = BD.siguiente('IT');
    exp.e3 = {
      numero: `ARCONEL-IT-CF-2026-${U.pad(n, 4)}`, tipificacion: e1.tipo,
      verificacion: { foto: 'si', adms: 'si', mapa: 'si', meteo: 'no', decl: 'si', otro: 'no' },
      incidentes: [{ adms: inc.adms, resultado: 'califica', analisis: 'La documentación permite verificar la ocurrencia, la duración, el tramo afectado (postes P-2041 a P-2047) y la intervención de un tercero ajeno a la distribuidora, conforme el literal h) del art. 20.1.' }],
      analisis: 'La distribuidora presentó la notificación y la documentación probatoria dentro de los plazos. Se verificó la información del ADMS y el parte de la autoridad de tránsito.',
      conclusiones: `1. La notificación y la documentación fueron presentadas dentro de los plazos establecidos.\n2. El incidente ${inc.adms} se enmarca en el literal h) del art. 20.1 de la Reg. Nro. ARCONEL 008/24.`,
      recomJuridica: 'Realizar el análisis y emitir el informe jurídico correspondiente.',
      recomDistribuidora: 'Mantener los registros de coordinación con terceros que ejecutan obras cerca de la red.',
      firmas: { elaborado: { nombre: 'Ing. Andrea Paredes Vega', cargo: 'Especialista de Control Técnico de Distribución', fecha }, revisado: Object.assign({ fecha }, CONFIG.FIRMANTES.revisorTecnico), aprobado: Object.assign({ fecha }, CONFIG.FIRMANTES.aprobadorTecnico) },
      comentarioPase: 'Para análisis y pronunciamiento jurídico.', fechaRemision: fecha + 'T15:00'
    };
    Flujo.registrar(exp, 'Informe técnico de respuesta elaborado y firmado', `Informe Nro. ${exp.e3.numero}`, { nombre: 'Ing. Andrea Paredes Vega', perfil: 'TEC', cargo: 'Especialista de Control Técnico de Distribución' }, fecha + 'T14:30');
    Flujo.registrar(exp, 'Expediente remitido a la Oficina Jurídica', 'Pase electrónico · Para análisis y pronunciamiento jurídico.', { nombre: 'Ing. Andrea Paredes Vega', perfil: 'TEC', cargo: 'Especialista de Control Técnico de Distribución' }, fecha + 'T15:00');
    exp.etapa = 4;
  }
};
