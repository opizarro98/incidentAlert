/* =====================================================================
   FORMULARIOS POR ETAPA
   Cada etapa se define con: pestañas, valores iniciales (preparar),
   validación de obligatorios, documentos de vista previa y acción de envío.
   Reglas: no se avanza si faltan campos, documentos o aprobaciones.
   ===================================================================== */

/* ---------- Ayudantes de campos (enlazados por ruta: data-c="e1.campo") ---------- */
const F = {
  v(p) { const x = Etapas.get(p); return x == null ? '' : x; },
  lbl(et, o) { return et ? `<label class="${o.req ? 'req' : ''}">${et}</label>` : ''; },
  pie(o) { return (o.ayuda ? `<span class="ayuda">${o.ayuda}</span>` : '') + (o.contador ? `<span class="contador" data-contador="${o.contador}"></span>` : ''); },
  txt(p, et, o = {}) {
    return `<div class="campo ${o.cls || ''}" data-cc="${p}">${F.lbl(et, o)}<input type="${o.tipo || 'text'}" data-c="${p}" value="${U.esc(F.v(p))}" ${o.ph ? `placeholder="${U.esc(o.ph)}"` : ''} ${o.ro ? 'readonly' : ''} ${o.max ? `max="${o.max}"` : ''} ${o.min != null ? `min="${o.min}"` : ''} ${o.lista ? `list="${o.lista}"` : ''}>${F.pie(o)}</div>`;
  },
  area(p, et, o = {}) {
    return `<div class="campo ${o.cls || ''}" data-cc="${p}">${F.lbl(et, o)}<textarea data-c="${p}" rows="${o.filas || 4}" ${o.ph ? `placeholder="${U.esc(o.ph)}"` : ''} ${o.ro ? 'readonly' : ''}>${U.esc(F.v(p))}</textarea>${F.pie(o)}</div>`;
  },
  sel(p, et, ops, o = {}) {
    const val = String(F.v(p));
    const html = typeof ops === 'string' ? ops : ops.map(x => { const [v, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${U.esc(v)}" ${String(v) === val ? 'selected' : ''}>${U.esc(t)}</option>`; }).join('');
    return `<div class="campo ${o.cls || ''}" data-cc="${p}">${F.lbl(et, o)}<select data-c="${p}" ${o.ro ? 'disabled' : ''}>${o.vacio !== false ? `<option value="">${o.vacio || '— Seleccione —'}</option>` : ''}${html}</select>${F.pie(o)}</div>`;
  },
  radios(p, et, ops, o = {}) {
    const val = String(F.v(p));
    return `<div class="campo ${o.cls || ''}" data-cc="${p}">${F.lbl(et, o)}<div class="opciones-radio">${ops.map(x => `<label class="opcion"><input type="radio" name="r-${p}" data-c="${p}" value="${U.esc(x.v)}" ${String(x.v) === val ? 'checked' : ''}><span><b>${x.t}</b>${x.d ? `<small>${x.d}</small>` : ''}</span></label>`).join('')}</div>${F.pie(o)}</div>`;
  },
  casilla(p, txt) {
    return `<div class="campo" data-cc="${p}"><label class="opcion"><input type="checkbox" data-c="${p}" ${F.v(p) ? 'checked' : ''}><span>${txt}</span></label></div>`;
  },
  seccion(tit, cuerpo, extra) { return `<div class="seccion"><h4>${tit}${extra || ''}</h4>${cuerpo}</div>`; }
};

/* ---------- Catálogos auxiliares ---------- */
const Cat = {
  red(abbr) { return (typeof catalogoRed2026 !== 'undefined' && catalogoRed2026[abbr]) || { s: [], a: [], l: [] }; },
  provincias(abbr, sel) {
    const pri = Object.keys(baseJurisdiccionDistribuidoras[abbr] || {});
    const resto = Object.keys(ecuadorProvinciasCantones).filter(p => !pri.includes(p)).sort((a, b) => a.localeCompare(b, 'es'));
    const op = p => `<option value="${U.esc(p)}" ${p === sel ? 'selected' : ''}>${U.esc(p)}</option>`;
    return (pri.length ? `<optgroup label="★ Zona de concesión (${U.esc(abbr)})">${pri.map(op).join('')}</optgroup>` : '') + `<optgroup label="Otras provincias">${resto.map(op).join('')}</optgroup>`;
  },
  cantones(abbr, prov, sel) {
    const pri = (baseJurisdiccionDistribuidoras[abbr] || {})[prov] || [];
    const resto = (ecuadorProvinciasCantones[prov] || []).filter(c => !pri.includes(c));
    const op = c => `<option value="${U.esc(c)}" ${c === sel ? 'selected' : ''}>${U.esc(c)}</option>`;
    return (pri.length ? `<optgroup label="★ Cantones atendidos por ${U.esc(abbr)}">${pri.map(op).join('')}</optgroup>` : '') + (resto.length ? `<optgroup label="Otros cantones de ${U.esc(prov)}">${resto.map(op).join('')}</optgroup>` : '');
  },
  tiposRadios() {
    return Object.entries(TIPOS_EVENTO).map(([k, t]) => ({ v: k, t: `${t.lit !== '—' ? t.lit + ') ' : ''}${t.nombre}`, d: t.requiereDeclaratoria ? 'Requiere declaratoria de autoridad pública competente (art. 20.1).' : '' }));
  }
};

/* ---------- Lectura de archivos de evidencia ---------- */
function leerImagenReducida(file, max = 1280) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const img = new Image(); img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.78)); }; img.onerror = rej; img.src = r.result; };
    r.onerror = rej; r.readAsDataURL(file);
  });
}

/* =====================================================================
   CONTROLADOR DE FORMULARIOS
   ===================================================================== */
const Etapas = {
  exp: null,   // expediente original (null si es un registro nuevo no guardado)
  w: null,     // copia de trabajo
  n: 1,        // etapa del formulario
  tab: 0,
  intento: false,

  get(p) { return p.split('.').reduce((a, k) => a == null ? undefined : a[k], Etapas.w); },
  set(p, v) {
    const ks = p.split('.'); let a = Etapas.w;
    for (let i = 0; i < ks.length - 1; i++) { if (a[ks[i]] == null) a[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[ks[i]]; }
    a[ks[ks.length - 1]] = v;
  },

  /* ---------- apertura ---------- */
  nuevo() {
    const s = Sesion.actual;
    if (s.perfil !== 'DIST') { App.poner('<div class="alerta alerta-error">Solo las empresas distribuidoras registran incidentes.</div>'); return; }
    Etapas.exp = null;
    Etapas.w = { id: 'BOR-' + U.uid(), dist: s.dist, etapa: 1, creado: U.ahoraISO(), historial: [], e1: {} };
    Etapas.n = 1; Etapas.tab = 0; Etapas.intento = false;
    DEF[1].preparar(Etapas.w);
    Etapas.dibujar();
  },
  abrir(id) {
    const exp = BD.obtener(id);
    if (!exp) { App.poner('<div class="alerta alerta-error">Expediente no encontrado.</div>'); return; }
    if (!Flujo.puedeActuar(exp)) {
      const et = Flujo.etapa(Math.min(exp.etapa, 6));
      App.poner(`<div class="alerta alerta-aviso"><span class="ico">🔒</span><span>La etapa actual del expediente <b>${U.esc(exp.id)}</b> (${exp.etapa > 6 ? 'concluido' : 'E' + exp.etapa + ' · ' + U.esc(et.corto)}) corresponde a: <b>${exp.etapa > 6 ? '—' : U.esc(et.respTxt)}</b>. Su perfil no tiene acciones pendientes aquí. <button class="btn-enlace" onclick="App.ir('expediente','${U.esc(exp.id)}')">Ver el expediente</button></span></div>`);
      return;
    }
    Etapas.exp = exp; Etapas.w = U.copiar(exp); Etapas.n = exp.etapa; Etapas.tab = 0; Etapas.intento = false;
    DEF[Etapas.n].preparar(Etapas.w);
    Etapas.dibujar();
  },

  /* ---------- dibujo ---------- */
  dibujar() {
    const d = DEF[Etapas.n], w = Etapas.w, et = Flujo.etapa(Etapas.n);
    const p = w.e1.fechaOcurrencia && w.etapa > 1 ? Plazos.deExpediente(w) : null;
    const chips = p ? `<div class="fila">${Etapas.n <= 2 ? `<span class="suave" style="font-size:12px">Notificación:</span> ${Vista.plazoBadge(p.notif)} <span class="suave" style="font-size:12px">Informe:</span> ${Vista.plazoBadge(p.doc)}` : ''}</div>` : '';
    App.poner(`
      <div class="miga"><button onclick="App.ir('${Etapas.exp && Etapas.exp.etapa > 1 ? 'expediente' : 'inicio'}'${Etapas.exp && Etapas.exp.etapa > 1 ? `,'${U.esc(w.id)}'` : ''})">← Volver</button></div>
      <div class="titulo-vista"><div><h1>Etapa ${et.n} · ${U.esc(et.nombre)}</h1><p>${w.etapa === 1 ? 'Nuevo registro · el número de expediente se asigna al notificar' : `Expediente <b class="mono">${U.esc(w.id)}</b> · ${U.esc(U.nombreDist(w.dist))}`} · Responsable: <b>${U.esc(et.respTxt)}</b> · Produce: ${U.esc(et.producto)}</p></div>${chips}</div>
      ${d.banner ? d.banner(w) : ''}
      ${w.etapa > 1 ? `<section class="tarjeta" style="padding:14px 20px">${Vista.lineaTiempo(w)}</section>` : ''}
      <section class="tarjeta" id="form-etapa">
        <div class="pestanas" id="pestanas"></div>
        <div id="paneles">${d.tabs.map((t, i) => `<div class="panel-pestana ${i === Etapas.tab ? 'activo' : ''}" data-tab="${i}">${t.html(w)}</div>`).join('')}</div>
        <div class="barra-acciones">
          <span class="estado-guardado" id="estado-guardado">${Etapas.textoGuardado()}</span>
          <button type="button" class="btn btn-ambar btn-chico" onclick="Etapas.ejemplo()" title="Rellena el formulario con datos ficticios para la demostración">✨ Cargar datos de ejemplo</button>
          <button type="button" class="btn btn-claro" onclick="Etapas.guardar()">💾 Guardar avance</button>
          ${(d.previas || []).map(([doc, t]) => `<button type="button" class="btn btn-claro" onclick="Etapas.previa('${doc}')">👁 ${t}</button>`).join('')}
          <button type="button" class="btn btn-claro" id="btn-ant" onclick="Etapas.irTab(Etapas.tab-1)">← Anterior</button>
          <button type="button" class="btn btn-primario" id="btn-sig" onclick="Etapas.irTab(Etapas.tab+1)">Siguiente →</button>
          <button type="button" class="btn btn-verde" id="btn-enviar" onclick="Etapas.enviar()">${d.etiquetaEnviar}</button>
        </div>
      </section>`);
    const cont = document.getElementById('form-etapa');
    cont.addEventListener('input', Etapas.alEditar);
    cont.addEventListener('change', Etapas.alEditar);
    Etapas.actualizarUI();
    if (d.alMostrar) d.alMostrar(w);
  },
  refrescar(i) {
    const el = document.querySelector(`#paneles [data-tab="${i}"]`);
    if (el) el.innerHTML = DEF[Etapas.n].tabs[i].html(Etapas.w);
    Etapas.actualizarUI();
    if (DEF[Etapas.n].alMostrar) DEF[Etapas.n].alMostrar(Etapas.w);
  },
  irTab(i) {
    const d = DEF[Etapas.n]; if (i < 0 || i >= d.tabs.length) return;
    Etapas.tab = i;
    document.querySelectorAll('#paneles .panel-pestana').forEach(p => p.classList.toggle('activo', +p.dataset.tab === i));
    Etapas.actualizarUI();
    document.getElementById('form-etapa').scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
  alEditar(ev) {
    const el = ev.target;
    if (!el.dataset || !el.dataset.c) return;
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.type === 'radio' && !el.checked) return;
    if (el.dataset.grupo) { // grupo de casillas → arreglo
      const arr = (Etapas.get(el.dataset.c) || []).filter(x => x !== el.value);
      if (el.checked) arr.push(el.value);
      v = arr;
    }
    Etapas.set(el.dataset.c, v);
    Etapas.sucio = true;
    const d = DEF[Etapas.n];
    if (d.alCambiar && (ev.type === 'change' || el.dataset.vivo !== undefined)) d.alCambiar(el.dataset.c, Etapas.w, ev.type);
    Etapas.actualizarUI(false);
  },
  /** Marca pestañas completas o con error, contadores y errores (si ya se intentó enviar) */
  actualizarUI(marcar = true) {
    const d = DEF[Etapas.n], errs = d.validar(Etapas.w);
    document.getElementById('pestanas').innerHTML = d.tabs.map((t, i) => {
      const e = errs.filter(x => x.tab === i).length;
      return `<button type="button" class="pestana ${i === Etapas.tab ? 'activo' : ''} ${e ? (Etapas.intento ? 'con-error' : '') : 'completa'}" onclick="Etapas.irTab(${i})"><span class="num">${e ? i + 1 : '✓'}</span>${U.esc(t.titulo)}${e && Etapas.intento ? ` <small style="color:#b91c1c">(${e})</small>` : ''}</button>`;
    }).join('');
    document.getElementById('btn-ant').disabled = Etapas.tab === 0;
    document.getElementById('btn-sig').classList.toggle('oculto', Etapas.tab === d.tabs.length - 1);
    document.querySelectorAll('[data-contador]').forEach(c => { const v = String(Etapas.get(c.dataset.contador) || ''); c.textContent = `${v.length} caracteres`; });
    document.querySelectorAll('#paneles .campo.error').forEach(c => { c.classList.remove('error'); const m = c.querySelector('.msg-error'); if (m) m.remove(); });
    if (Etapas.intento) errs.forEach(e => {
      const c = document.querySelector(`#paneles [data-cc="${CSS.escape(e.c)}"]`);
      if (c && !c.classList.contains('error')) { c.classList.add('error'); c.insertAdjacentHTML('beforeend', `<span class="msg-error">${U.esc(e.msg)}</span>`); }
    });
    return errs;
  },
  textoGuardado() {
    const g = (Etapas.w['e' + (Etapas.n === 6 ? 'f' : Etapas.n)] || {})._guardado;
    return g ? `Avance guardado el ${U.dmyhm(g)}` : 'Sin cambios guardados';
  },

  /* ---------- acciones ---------- */
  clave() { return Etapas.n === 6 ? 'ef' : 'e' + Etapas.n; },
  guardar(silencioso) {
    const w = Etapas.w, k = Etapas.clave();
    w[k] = w[k] || {}; w[k]._guardado = U.ahoraISO();
    if (Etapas.n === 1 && !Etapas.exp) { // primer guardado de un registro nuevo → borrador persistente
      try { localStorage.setItem(`arconel_proto_notif_${w.dist}`, JSON.stringify(w.e1.notificador || {})); } catch (e) { }
      Etapas.exp = U.copiar(w); BD.datos.expedientes.push(Etapas.exp);
      Flujo.registrar(Etapas.exp, 'Borrador de notificación creado', 'Registro inicial guardado sin notificar');
    }
    Etapas.exp[k] = U.copiar(w[k]);
    if (!BD.guardar()) return;
    Etapas.sucio = false;
    document.getElementById('estado-guardado').textContent = Etapas.textoGuardado();
    if (!silencioso) Vista.aviso('Avance guardado. Puede continuar más tarde desde su bandeja.', 'ok');
    if (Etapas.n === 1 && location.hash !== '#etapa/' + Etapas.exp.id) history.replaceState(null, '', location.href.replace(/#.*$/, '') + '#etapa/' + Etapas.exp.id);
  },
  previa(doc) { Docs.abrir(doc, Etapas.w, true); },
  ejemplo() {
    const d = DEF[Etapas.n]; if (!d.ejemplo) return;
    d.ejemplo(Etapas.w);
    const t = Etapas.tab; Etapas.dibujar(); Etapas.irTab(t);
    Vista.aviso('Se cargaron datos de ejemplo. Revíselos y ajústelos si desea.', 'ok');
  },
  async enviar() {
    Etapas.intento = true;
    const errs = Etapas.actualizarUI();
    if (errs.length) {
      Etapas.irTab(errs[0].tab);
      Vista.aviso(`<b>No se puede avanzar:</b> faltan ${errs.length} dato(s) obligatorio(s).<br>• ${errs.slice(0, 4).map(e => U.esc(e.msg)).join('<br>• ')}${errs.length > 4 ? '<br>…' : ''}`, 'error');
      return;
    }
    const d = DEF[Etapas.n];
    const ok = await Vista.confirmar({ titulo: d.tituloConfirmar, html: d.confirmar(Etapas.w), aceptar: d.etiquetaEnviar, casilla: d.declaracion });
    if (!ok) return;
    const w = Etapas.w;
    if (!Etapas.exp) { Etapas.exp = U.copiar(w); BD.datos.expedientes.push(Etapas.exp); }
    const exp = Etapas.exp;
    Object.keys(w).forEach(k => { if (/^e\d$|^ef$|^devuelto$|^revisiones$/.test(k)) exp[k] = U.copiar(w[k]); });
    exp._etapaAccion = Etapas.n;
    const r = d.finalizar(exp);
    delete exp._etapaAccion;
    if (!BD.guardar()) return;
    Vista.aviso(r.mensaje, 'ok');
    App.pestanaExp = 'documentos';
    App.ir('expediente', exp.id);
    if (r.doc) setTimeout(() => Docs.abrir(r.doc, BD.obtener(exp.id)), 350);
  }
};

/* =====================================================================
   DEFINICIONES DE ETAPAS
   ===================================================================== */
const plazoE1Html = (w) => {
  const e1 = w.e1;
  if (!e1.fechaOcurrencia) return '<div class="alerta alerta-info"><span class="ico">⏱</span><span>Ingrese la fecha de ocurrencia para calcular los plazos de notificación y del informe detallado.</span></div>';
  const lim = Plazos.sumar(e1.fechaOcurrencia, CONFIG.PLAZO_NOTIFICACION, e1.canton), limD = Plazos.sumar(e1.fechaOcurrencia, CONFIG.PLAZO_DOCUMENTACION, e1.canton);
  const hoy = U.hoyISO(), ext = hoy > lim, rest = ext ? 0 : Plazos.contar(hoy, lim, e1.canton);
  return ext
    ? `<div class="alerta alerta-error"><span class="ico">⛔</span><span><b>Notificación extemporánea.</b> El plazo de ${CONFIG.PLAZO_NOTIFICACION} ${Plazos.unidad()} venció el <b>${U.larga(lim, true)}</b>. Puede notificar para fines de trazabilidad; el expediente quedará marcado como extemporáneo y la ARCONEL lo considerará en su análisis (art. 20.2).</span></div>`
    : `<div class="alerta alerta-ok"><span class="ico">✓</span><span><b>Dentro del plazo de notificación:</b> tiene hasta el <b>${U.larga(lim, true)}</b> (quedan ${rest} ${Plazos.unidad()}). El informe detallado deberá presentarse hasta el <b>${U.larga(limD, true)}</b>.</span></div>`;
};

const DEF = {};

/* ---------------------------- ETAPA 1 ---------------------------- */
DEF[1] = {
  etiquetaEnviar: '✍ Firmar y notificar a ARCONEL',
  tituloConfirmar: 'Firmar y enviar la notificación inicial',
  declaracion: 'Declaro que la información registrada es veraz y autorizo la firma electrónica del oficio de notificación.',
  previas: [['notificacion', 'Vista previa del oficio']],
  preparar(w) {
    const e1 = w.e1; let notif = {};
    try { notif = JSON.parse(localStorage.getItem(`arconel_proto_notif_${w.dist}`) || '{}'); } catch (e) { }
    e1.notificador = Object.assign({ nombre: '', cargo: '', resolucion: '', ciudad: U.ciudadDist(w.dist), correo: '', telefono: '' }, notif, e1.notificador || {});
    if (!e1.incidentes || !e1.incidentes.length) e1.incidentes = [{ adms: '', equipo: '', usuarios: '', duracion: '' }];
    if (!e1.provincia) e1.provincia = Object.keys(baseJurisdiccionDistribuidoras[w.dist] || {})[0] || 'Azuay';
    if (!e1.infraTipo) e1.infraTipo = 'Alimentador';
  },
  tabs: [
    { titulo: 'Responsable', html: w => {
      const d = credencialesDistribuidoras.find(x => x.abbr === w.dist);
      const prov = `${d.prefijoCodigo}-${U.pad((BD.datos.secuencias['EXP_' + w.dist] || 0) + 1, 4)}`;
      return F.seccion('🏢 Empresa y expediente', `<div class="rejilla c3">${F.txt('_dist', 'Empresa distribuidora', { ro: true }).replace('value=""', `value="${U.esc(U.nombreDist(w.dist))}"`)}${F.txt('_exp', 'Número de expediente', { ro: true, ayuda: 'Se asigna de forma automática al notificar.' }).replace('value=""', `value="${prov} (provisional)"`)}${F.txt('_fn', 'Fecha y hora de notificación', { ro: true, ayuda: 'Se registra de forma automática al enviar.' }).replace('value=""', `value="${U.dmyhm(U.ahoraISO())} (al enviar)"`)}</div>`)
        + F.seccion('✍ Datos de quien notifica (firma el oficio)', `<div class="rejilla c3">${F.txt('e1.notificador.nombre', 'Nombres y apellidos', { req: true, ph: 'Ej.: Ing. Juan Carlos Pérez López' })}${F.txt('e1.notificador.cargo', 'Cargo', { req: true, ph: 'Ej.: Director de Distribución' })}${F.txt('e1.notificador.resolucion', 'Resolución de delegación', { ph: 'Ej.: Resolución Nro. DELG-2026-0296 del 30 de marzo de 2026' })}${F.txt('e1.notificador.ciudad', 'Ciudad del oficio', { req: true })}${F.txt('e1.notificador.correo', 'Correo electrónico', { ph: 'contacto@empresa.gob.ec' })}${F.txt('e1.notificador.telefono', 'Teléfono de contacto')}</div><p class="ayuda mt">Los datos del firmante se recuerdan para próximas notificaciones de su empresa.</p>`);
    } },
    { titulo: 'Ocurrencia y ubicación', html: w => {
      const e1 = w.e1;
      return F.seccion('📅 Fecha y hora', `<div class="rejilla c4">${F.txt('e1.fechaOcurrencia', 'Fecha de ocurrencia', { req: true, tipo: 'date', max: U.hoyISO(), min: '2000-01-01' })}${F.txt('e1.horaOcurrencia', 'Hora de ocurrencia', { req: true, tipo: 'time' })}${F.txt('e1.fechaDeteccion', 'Fecha de detección', { req: true, tipo: 'date', max: U.hoyISO() })}${F.txt('e1.horaDeteccion', 'Hora de detección', { req: true, tipo: 'time' })}</div><div id="caja-plazo-e1" class="mt">${plazoE1Html(w)}</div>`)
        + F.seccion('📍 Ubicación del incidente', `<div class="rejilla c3">${F.sel('e1.provincia', 'Provincia', Cat.provincias(w.dist, e1.provincia), { req: true, vacio: false })}<div id="cont-canton">${F.sel('e1.canton', 'Cantón', Cat.cantones(w.dist, e1.provincia, e1.canton), { req: true, ayuda: 'Define los feriados locales para el cómputo del plazo.' })}</div>${F.txt('e1.sector', 'Parroquia / sector', { req: true, ph: 'Ej.: Comunidad de Caimatán, parroquia Molleturo' })}${F.txt('e1.referencia', 'Referencia (postes, vía, punto conocido)', { cls: 's2', ph: 'Ej.: Ramal entre los postes 349421 y 349454' })}${F.txt('e1.coordenadas', 'Coordenadas (opcional)', { ph: 'Lat, Lon · ej.: -2.7612, -79.4021' })}</div>`);
    } },
    { titulo: 'Instalación y tipo', html: w => {
      const e1 = w.e1, red = Cat.red(w.dist);
      const elems = e1.infraTipo === 'Línea de subtransmisión' ? red.l.map(x => x.n) : red.a.filter(a => !e1.subestacion || a.s === e1.subestacion || !red.s.includes(e1.subestacion)).map(a => a.n);
      return F.seccion('⚡ Instalación afectada', `<div class="rejilla c4">${F.sel('e1.infraTipo', 'Tipo de instalación', ['Alimentador', 'Línea de subtransmisión', 'Subestación', 'Otra instalación'], { req: true, vacio: false })}${F.txt('e1.subestacion', 'Subestación', { req: e1.infraTipo !== 'Línea de subtransmisión', lista: 'dl-sub', ph: 'Escriba o elija del catálogo' })}${F.txt('e1.elemento', e1.infraTipo === 'Línea de subtransmisión' ? 'Línea de subtransmisión' : 'Alimentador / elemento', { req: true, lista: 'dl-elem', ph: 'Escriba o elija del catálogo' })}${F.txt('e1.codigoElemento', 'Código', { ph: 'Opcional' })}</div>
        <datalist id="dl-sub">${red.s.map(s => `<option value="${U.esc(s)}">`).join('')}</datalist><datalist id="dl-elem">${elems.map(s => `<option value="${U.esc(s)}">`).join('')}</datalist>
        <p class="ayuda mt">Sugerencias tomadas del catálogo de subestaciones, alimentadores y líneas 2026 de su empresa (${red.s.length} subestaciones · ${red.a.length} alimentadores · ${red.l.length} líneas). Si la instalación no figura, escríbala.</p>`)
        + F.seccion('🏷 Tipo de incidente según el art. 20.1 de la Reg. Nro. ARCONEL 008/24', F.radios('e1.tipo', '', Cat.tiposRadios(), {}) + `<div class="alerta alerta-info mt"><span class="ico">ℹ</span><span>${U.esc(NORMA.art20_1)} <a href="${CONFIG.ENLACE_REG_008}" target="_blank" rel="noopener">Ver regulación ↗</a></span></div>`);
    } },
    { titulo: 'Incidentes y afectación', html: w => {
      const inc = w.e1.incidentes;
      const total = inc.reduce((a, i) => a + U.num(i.usuarios), 0);
      return `<div class="alerta alerta-info mb"><span class="ico">ℹ</span><span>Registre <b>cada incidente ADMS por separado</b>: ARCONEL analiza y califica cada uno. Un incidente sin datos ni evidencias no podrá calificarse (lección del caso del alimentador 0527).</span></div>`
        + inc.map((i, k) => `<div class="repetible"><h5>Incidente ${k + 1}</h5>${inc.length > 1 ? `<button type="button" class="btn btn-claro btn-chico quitar" onclick="Etapas.w.e1.incidentes.splice(${k},1);Etapas.refrescar(3)">Quitar</button>` : ''}<div class="rejilla c4">${F.txt(`e1.incidentes.${k}.adms`, 'Número de incidente ADMS', { req: true, ph: 'Ej.: 11031596663' })}${F.txt(`e1.incidentes.${k}.equipo`, 'Equipo de protección que actuó', { ph: 'Ej.: Seccionador fusible 22759' })}${F.txt(`e1.incidentes.${k}.usuarios`, 'Usuarios afectados', { req: true, tipo: 'number', min: 0 })}${F.txt(`e1.incidentes.${k}.duracion`, 'Duración estimada (min)', { req: true, tipo: 'number', min: 0, ayuda: i.duracion ? '≈ ' + U.duracionTxt(i.duracion) : '' })}</div></div>`).join('')
        + `<div class="fila entre"><button type="button" class="btn btn-claro" onclick="Etapas.w.e1.incidentes.push({adms:'',equipo:'',usuarios:'',duracion:''});Etapas.refrescar(3)">➕ Agregar otro incidente</button><span><b>Total de usuarios afectados: <span id="total-usuarios">${total}</span></b></span></div>`;
    } },
    { titulo: 'Descripción y causa', html: w => F.seccion('📝 Descripción preliminar', F.area('e1.descripcion', 'Descripción preliminar del evento', { req: true, filas: 5, contador: 'e1.descripcion', ph: 'Qué ocurrió, cómo se produjo la desconexión, qué parte de la red se afectó…', ayuda: 'Mínimo 50 caracteres. No hay máximo rígido: describa lo necesario.' }) + `<div class="mt"></div>` + F.area('e1.causaPreliminar', 'Causa preliminar (si se conoce)', { req: true, filas: 3, ph: 'Ej.: Deslizamiento de tierra que provocó la caída de árboles sobre la red de medio voltaje. Si aún no se conoce, escriba «En investigación».' })) },
    { titulo: 'Revisión y envío', html: w => {
      const e1 = w.e1, t = TIPOS_EVENTO[e1.tipo];
      return `<div id="caja-plazo-e1b">${plazoE1Html(w)}</div>` + F.seccion('🔎 Resumen de la notificación', `<div class="datos">${Vista.dato('Ocurrencia', `${U.dmy(e1.fechaOcurrencia)} ${U.esc(e1.horaOcurrencia || '')}`)}${Vista.dato('Detección', `${U.dmy(e1.fechaDeteccion)} ${U.esc(e1.horaDeteccion || '')}`)}${Vista.dato('Ubicación', `${U.esc(e1.canton || '')} · ${U.esc(e1.sector || '')}`, 'medio')}${Vista.dato('Instalación', `${U.esc(e1.elemento || '')} · ${U.esc(e1.subestacion || '')}`, 'medio')}${Vista.dato('Tipo (art. 20.1)', t ? U.esc(t.nombre) : '—', 'medio')}${Vista.dato('Incidentes ADMS', U.esc(e1.incidentes.map(i => i.adms).filter(Boolean).join(', ')), 'medio')}${Vista.dato('Usuarios afectados', e1.incidentes.reduce((a, i) => a + U.num(i.usuarios), 0))}${Vista.dato('Firma', U.esc(e1.notificador.nombre))}</div>`)
        + `<div class="alerta alerta-info"><span class="ico">📄</span><span>Al notificar, el sistema <b>asigna el número de expediente</b>, registra la <b>fecha y hora de notificación</b>, genera y firma electrónicamente el <b>oficio de notificación</b> y lo envía a ARCONEL. Después no podrá modificar estos datos. <button type="button" class="btn-enlace" onclick="Etapas.previa('notificacion')">Ver vista previa del oficio</button></span></div>`;
    } }
  ],
  /* Al cambiar un campo se actualizan solo los elementos dependientes (sin redibujar la pestaña activa para no perder el foco) */
  alCambiar(p, w) {
    const poner = (c, v) => { const el = document.querySelector(`[data-c="${c}"]`); if (el) el.value = v; };
    if (p === 'e1.provincia') { w.e1.canton = ''; document.getElementById('cont-canton').innerHTML = F.sel('e1.canton', 'Cantón', Cat.cantones(w.dist, w.e1.provincia, ''), { req: true, ayuda: 'Define los feriados locales para el cómputo del plazo.' }); }
    if (p === 'e1.infraTipo') Etapas.refrescar(2);
    if (p === 'e1.subestacion') { // filtra los alimentadores sugeridos por subestación
      const red = Cat.red(w.dist), dl = document.getElementById('dl-elem');
      if (dl && w.e1.infraTipo !== 'Línea de subtransmisión') dl.innerHTML = red.a.filter(a => !red.s.includes(w.e1.subestacion) || a.s === w.e1.subestacion).map(a => `<option value="${U.esc(a.n)}">`).join('');
    }
    if (p === 'e1.elemento') { // completa subestación y código desde el catálogo
      const a = Cat.red(w.dist).a.find(x => x.n === w.e1.elemento);
      if (a) { if (!w.e1.subestacion) { w.e1.subestacion = a.s; poner('e1.subestacion', a.s); } if (!w.e1.codigoElemento && a.c) { w.e1.codigoElemento = a.c; poner('e1.codigoElemento', a.c); } }
    }
    if (p === 'e1.fechaOcurrencia' && !w.e1.fechaDeteccion) { w.e1.fechaDeteccion = w.e1.fechaOcurrencia; poner('e1.fechaDeteccion', w.e1.fechaDeteccion); }
    if (/^e1\.incidentes/.test(p)) { const t = document.getElementById('total-usuarios'); if (t) t.textContent = w.e1.incidentes.reduce((a, i) => a + U.num(i.usuarios), 0); }
    if (/fechaOcurrencia|canton|provincia/.test(p)) { const c = document.getElementById('caja-plazo-e1'); if (c) c.innerHTML = plazoE1Html(w); }
    Etapas.refrescar(5);
  },
  validar(w) {
    const e1 = w.e1, E = [], n = e1.notificador || {}, hoy = U.hoyISO();
    const r = (tab, c, cond, msg) => { if (cond) E.push({ tab, c, msg }); };
    r(0, 'e1.notificador.nombre', !n.nombre || n.nombre.trim().length < 5, 'Ingrese los nombres y apellidos de quien notifica');
    r(0, 'e1.notificador.cargo', !n.cargo, 'Ingrese el cargo de quien notifica');
    r(0, 'e1.notificador.ciudad', !n.ciudad, 'Ingrese la ciudad del oficio');
    r(1, 'e1.fechaOcurrencia', !e1.fechaOcurrencia, 'Ingrese la fecha de ocurrencia');
    r(1, 'e1.fechaOcurrencia', e1.fechaOcurrencia && e1.fechaOcurrencia > hoy, 'La fecha de ocurrencia no puede ser futura');
    r(1, 'e1.horaOcurrencia', !e1.horaOcurrencia, 'Ingrese la hora de ocurrencia');
    r(1, 'e1.fechaDeteccion', !e1.fechaDeteccion, 'Ingrese la fecha de detección');
    r(1, 'e1.fechaDeteccion', e1.fechaDeteccion && e1.fechaOcurrencia && `${e1.fechaDeteccion}T${e1.horaDeteccion || '23:59'}` < `${e1.fechaOcurrencia}T${e1.horaOcurrencia || '00:00'}`, 'La detección no puede ser anterior a la ocurrencia');
    r(1, 'e1.horaDeteccion', !e1.horaDeteccion, 'Ingrese la hora de detección');
    r(1, 'e1.provincia', !e1.provincia, 'Seleccione la provincia');
    r(1, 'e1.canton', !e1.canton, 'Seleccione el cantón');
    r(1, 'e1.sector', !e1.sector, 'Ingrese la parroquia o sector');
    r(2, 'e1.subestacion', e1.infraTipo !== 'Línea de subtransmisión' && !e1.subestacion, 'Indique la subestación');
    r(2, 'e1.elemento', !e1.elemento, 'Indique la instalación afectada');
    r(2, 'e1.tipo', !e1.tipo, 'Seleccione el tipo de incidente (art. 20.1)');
    const vistos = new Set();
    e1.incidentes.forEach((i, k) => {
      r(3, `e1.incidentes.${k}.adms`, !i.adms, `Incidente ${k + 1}: ingrese el número ADMS`);
      r(3, `e1.incidentes.${k}.adms`, i.adms && vistos.has(i.adms), `Incidente ${k + 1}: número ADMS repetido`); vistos.add(i.adms);
      r(3, `e1.incidentes.${k}.usuarios`, i.usuarios === '' || i.usuarios == null || +i.usuarios < 0, `Incidente ${k + 1}: ingrese los usuarios afectados`);
      r(3, `e1.incidentes.${k}.duracion`, i.duracion === '' || i.duracion == null || +i.duracion < 0, `Incidente ${k + 1}: ingrese la duración estimada`);
    });
    r(4, 'e1.descripcion', !e1.descripcion || e1.descripcion.trim().length < 50, 'La descripción debe tener al menos 50 caracteres');
    r(4, 'e1.causaPreliminar', !e1.causaPreliminar, 'Indique la causa preliminar o «En investigación»');
    return E;
  },
  confirmar(w) {
    const lim = Plazos.sumar(w.e1.fechaOcurrencia, CONFIG.PLAZO_NOTIFICACION, w.e1.canton), ext = U.hoyISO() > lim;
    return `<p>Se asignará el número de expediente, se registrará la fecha y hora de notificación (<b>${U.dmyhm(U.ahoraISO())}</b>) y se firmará el oficio de notificación con los datos de <b>${U.esc(w.e1.notificador.nombre)}</b>.</p>${ext ? `<div class="alerta alerta-error"><span class="ico">⛔</span><span>La notificación es <b>extemporánea</b> (el límite fue el ${U.dmy(lim)}). Quedará registrada como tal.</span></div>` : `<div class="alerta alerta-ok"><span class="ico">✓</span><span>Notificación dentro del plazo (límite ${U.dmy(lim)}).</span></div>`}`;
  },
  finalizar(exp) {
    const nuevo = exp.id.startsWith('BOR-');
    if (nuevo) exp.id = BD.numeroExpediente(exp.dist);
    exp.e1.fechaNotificacion = U.ahoraISO();
    exp.e1.oficioNro = `${exp.id}-NOT`;
    delete exp.e1._guardado;
    exp.etapa = 2;
    try { localStorage.setItem(`arconel_proto_notif_${exp.dist}`, JSON.stringify(exp.e1.notificador)); } catch (e) { }
    Flujo.registrar(exp, 'Expediente creado y número asignado', `Expediente ${exp.id}`);
    const p = Plazos.deExpediente(exp);
    Flujo.registrar(exp, 'Notificación inicial enviada y firmada', `Oficio Nro. ${exp.e1.oficioNro} · ${exp.e1.incidentes.length} incidente(s) · ${p.notif.estado === 'cumplido' ? 'dentro del plazo' : 'EXTEMPORÁNEA'}`);
    return { mensaje: `Notificación enviada. Expediente <b>${exp.id}</b> creado. Plazo para el informe detallado: ${U.dmy(p.doc.limite)}.`, doc: 'notificacion' };
  },
  ejemplo(w) {
    const red = Cat.red(w.dist), a = red.a[2] || red.a[0] || { n: 'Alimentador 0321', s: 'Subestación 03' };
    const prov = Object.keys(baseJurisdiccionDistribuidoras[w.dist] || {})[0] || 'Azuay';
    const cantones = (baseJurisdiccionDistribuidoras[w.dist] || {})[prov] || ecuadorProvinciasCantones[prov] || [''];
    const canton = cantones.includes(U.ciudadDist(w.dist)) ? U.ciudadDist(w.dist) : cantones[0];
    const ayer = Plazos.restar(U.hoyISO(), 1, canton);
    Object.assign(w.e1, {
      notificador: Object.assign({}, w.e1.notificador, { nombre: w.e1.notificador.nombre || 'Ing. María José Andrade Ríos', cargo: w.e1.notificador.cargo || 'Directora de Distribución', resolucion: w.e1.notificador.resolucion || 'Resolución Nro. DELG-2026-0310 de 2 de abril de 2026', correo: w.e1.notificador.correo || 'distribucion@empresa.gob.ec', telefono: w.e1.notificador.telefono || '07 400 0000' }),
      fechaOcurrencia: ayer, horaOcurrencia: '14:35', fechaDeteccion: ayer, horaDeteccion: '14:41',
      provincia: prov, canton, sector: 'Vía principal, sector El Descanso', referencia: 'Entre los postes 210455 y 210461, frente a la gasolinera', coordenadas: '-2.8471, -78.9123',
      infraTipo: 'Alimentador', subestacion: a.s, elemento: a.n, codigoElemento: a.c || '',
      tipo: 'e',
      descripcion: 'Un camión de carga pesada perdió el control en la curva de la vía principal e impactó contra el poste Nro. 210458 de la red de medio voltaje, provocando la rotura de la estructura, la caída de las crucetas y el contacto entre fases. Actuó el reconectador de cabecera y, posteriormente, el fusible del ramal derivado.',
      causaPreliminar: 'Impacto de vehículo contra estructura de la red eléctrica (parte policial Nro. 2026-11-04471 en trámite).',
      incidentes: [{ adms: '11032115508', equipo: 'Reconectador de cabecera R-0311', usuarios: '1260', duracion: '95' }, { adms: '11032115531', equipo: 'Seccionador fusible 30412', usuarios: '84', duracion: '310' }]
    });
  }
};

/* ---------------------------- ETAPA 2 ---------------------------- */
DEF[2] = {
  etiquetaEnviar: '✍ Firmar y remitir a ARCONEL',
  tituloConfirmar: 'Firmar y remitir el informe detallado',
  declaracion: 'Declaro que la información y las evidencias son veraces y autorizo la firma electrónica del oficio de remisión y del informe técnico.',
  previas: [['informeDist', 'Vista previa del informe'], ['remision', 'Vista previa del oficio']],
  preparar(w) {
    const e1 = w.e1;
    if (w.e2 && w.e2.incidentes && w.e2.incidentes.length) return;
    const ini = `${e1.fechaOcurrencia}T${e1.horaOcurrencia}`;
    w.e2 = Object.assign({
      antecedentes: `Mediante Oficio Nro. ${e1.oficioNro} de ${U.larga(e1.fechaNotificacion)}, la ${U.nombreDist(w.dist)} notificó a la ARCONEL el evento ocurrido el ${U.larga(e1.fechaOcurrencia)} en el ${Docs.elementoTxt(e1)}${e1.subestacion ? ' de la ' + e1.subestacion : ''}, y solicitó su calificación como fuerza mayor o caso fortuito conforme el artículo 20 de la Regulación Nro. ARCONEL 008/24.`,
      cronologia: [{ f: ini, h: 'Ocurrencia del evento y operación de la protección.' }, { f: `${e1.fechaDeteccion}T${e1.horaDeteccion}`, h: 'Detección del evento en el centro de control.' }],
      causa: e1.causaPreliminar, literal: e1.tipo, justificacion: '', declaratoria: '',
      incidentes: e1.incidentes.map(i => { const f = U.fecha(ini); f.setMinutes(f.getMinutes() + U.num(i.duracion)); return { adms: i.adms, inicio: ini, fin: i.duracion ? `${U.iso(f)}T${U.pad(f.getHours())}:${U.pad(f.getMinutes())}` : '', clientes: i.usuarios, equipo: i.equipo, posteIni: '', posteFin: '', coordenadas: e1.coordenadas || '', tramo: '' }; }),
      alcance: '', acciones: '',
      conclusiones: `Se solicita calificar ${e1.incidentes.length > 1 ? 'los incidentes ' : 'el incidente '}${e1.incidentes.map(i => i.adms).join(', ')} como evento de fuerza mayor o caso fortuito y excluir${e1.incidentes.length > 1 ? 'los' : 'lo'} del cálculo de los indicadores de calidad del servicio técnico.`,
      elabora: { nombre: '', cargo: '' }, aprueba: { nombre: e1.notificador.nombre, cargo: e1.notificador.cargo }, evidencias: []
    }, w.e2 || {});
  },
  banner(w) {
    const p = Plazos.deExpediente(w);
    return p.doc.estado === 'vencido' ? `<div class="alerta alerta-error"><span class="ico">⛔</span><span>El término para presentar el informe venció el <b>${U.larga(p.doc.limite, true)}</b>. Si lo envía, quedará registrado como <b>extemporáneo</b> y la ARCONEL podrá no tramitar la calificación (art. 20.2).</span></div>`
      : `<div class="alerta ${p.doc.estado === 'por_vencer' ? 'alerta-aviso' : 'alerta-info'}"><span class="ico">⏳</span><span>Plazo para presentar el informe detallado: hasta el <b>${U.larga(p.doc.limite, true)}</b> · quedan <b>${p.doc.restantes}</b> ${Plazos.unidad()}. Los datos de la Etapa 1 ya están cargados: no necesita volver a escribirlos.</span></div>`;
  },
  tabs: [
    { titulo: 'Antecedentes', html: w => { const e1 = w.e1; return F.seccion('📌 Datos heredados de la notificación (Etapa 1)', `<div class="datos">${Vista.dato('Oficio de notificación', U.esc(e1.oficioNro))}${Vista.dato('Notificado', U.dmyhm(e1.fechaNotificacion))}${Vista.dato('Ocurrencia', `${U.dmy(e1.fechaOcurrencia)} ${U.esc(e1.horaOcurrencia)}`)}${Vista.dato('Instalación', U.esc(e1.elemento))}${Vista.dato('Ubicación', `${U.esc(e1.sector)}, ${U.esc(e1.canton)}`, 'medio')}${Vista.dato('Incidentes', U.esc(e1.incidentes.map(i => i.adms).join(', ')), 'medio')}</div>`) + F.area('e2.antecedentes', 'Antecedentes', { req: true, filas: 4, ayuda: 'Texto sugerido por el sistema; puede editarlo.' }); } },
    { titulo: 'Cronología', html: w => w.e2.cronologia.map((c, k) => `<div class="repetible"><h5>Hecho ${k + 1}</h5>${w.e2.cronologia.length > 1 ? `<button type="button" class="btn btn-claro btn-chico quitar" onclick="Etapas.w.e2.cronologia.splice(${k},1);Etapas.refrescar(1)">Quitar</button>` : ''}<div class="rejilla" style="grid-template-columns:220px 1fr">${F.txt(`e2.cronologia.${k}.f`, 'Fecha y hora', { req: true, tipo: 'datetime-local' })}${F.txt(`e2.cronologia.${k}.h`, 'Hecho / actuación', { req: true, ph: 'Ej.: Llegada de la cuadrilla y aislamiento del tramo' })}</div></div>`).join('') + `<button type="button" class="btn btn-claro" onclick="Etapas.w.e2.cronologia.push({f:'',h:''});Etapas.refrescar(1)">➕ Agregar hecho</button><p class="ayuda mt">Incluya interrupción, detección, llegada de la cuadrilla, maniobras, reparación y restitución (equivale a la información del reporte ADMS).</p>` },
    { titulo: 'Causa y tipificación', html: w => { const t = TIPOS_EVENTO[w.e2.literal]; return F.area('e2.causa', 'Causa del evento (descripción técnica)', { req: true, filas: 4 }) + '<div class="mt"></div>' + `<div class="rejilla c2">${F.sel('e2.literal', 'Tipificación (literal del art. 20.1)', Object.entries(TIPOS_EVENTO).map(([k, x]) => [k, `${x.lit !== '—' ? x.lit + ') ' : ''}${x.nombre}`]), { req: true })}${F.txt('e2.declaratoria', 'Declaratoria / pronunciamiento de autoridad competente', { req: !!(t && t.requiereDeclaratoria), ph: 'Ej.: Declaratoria de emergencia Nro. … / parte policial Nro. …', ayuda: t && t.requiereDeclaratoria ? 'Obligatoria para los literales f) y g): adjunte el documento en «Evidencias».' : 'Parte policial, denuncia, informe de bomberos, etc.' })}</div><div class="mt"></div>` + F.area('e2.justificacion', 'Justificación: por qué el evento fue imprevisible o irresistible', { req: true, filas: 3, ayuda: 'Considere la exclusión del art. 20.1 b): las fallas por vegetación, lluvia, viento o descargas propias de la zona que pueden mitigarse no son fuerza mayor.' }); } },
    { titulo: 'Afectación por incidente', html: w => w.e2.incidentes.map((i, k) => `<div class="repetible"><h5>Incidente ADMS ${U.esc(i.adms)} ${i.inicio && i.fin ? `· duración ${U.duracionTxt(U.minutosEntre(i.inicio, i.fin))}` : ''}</h5><div class="rejilla c4">${F.txt(`e2.incidentes.${k}.inicio`, 'Inicio de la interrupción', { req: true, tipo: 'datetime-local' })}${F.txt(`e2.incidentes.${k}.fin`, 'Restitución del servicio', { req: true, tipo: 'datetime-local' })}${F.txt(`e2.incidentes.${k}.clientes`, 'Usuarios afectados', { req: true, tipo: 'number', min: 0 })}${F.txt(`e2.incidentes.${k}.equipo`, 'Equipo que actuó', { req: true })}${F.txt(`e2.incidentes.${k}.posteIni`, 'Poste / estructura inicial', { req: true, ph: 'Nro. de poste' })}${F.txt(`e2.incidentes.${k}.posteFin`, 'Poste / estructura final', { req: true, ph: 'Nro. de poste' })}${F.txt(`e2.incidentes.${k}.coordenadas`, 'Coordenadas del punto de falla', { cls: 's2', ph: 'Lat, Lon' })}${F.txt(`e2.incidentes.${k}.tramo`, 'Tramo afectado / punto de falla', { cls: 's4', ph: 'Ej.: Ramal fase C entre los postes … y …; contacto de árbol en el vano …' })}</div></div>`).join('') + `<div class="alerta alerta-aviso mb"><span class="ico">⚠</span><span>ARCONEL observó en casos anteriores la <b>falta de numeración de postes</b> y de delimitación del tramo y del punto de falla: por eso estos campos son obligatorios.</span></div>` + F.area('e2.alcance', 'Alcance geográfico y afectación a la red', { req: true, filas: 3 }) },
    { titulo: 'Acciones y conclusiones', html: w => F.area('e2.acciones', 'Acciones ejecutadas o por ejecutar para la reposición del servicio', { req: true, filas: 5, ph: '- Revisión del alimentador…\n- Reparación…' }) + '<div class="mt"></div>' + F.area('e2.conclusiones', 'Conclusiones y petición', { req: true, filas: 4 }) },
    { titulo: 'Evidencias', html: w => {
      const ev = w.e2.evidencias;
      const chk = Object.entries(TIPOS_EVIDENCIA).map(([k, t]) => { const n = ev.filter(v => v.tipo === k).length; const lit = TIPOS_EVENTO[w.e2.literal]; const ob = t.oblig || (k === 'decl' && lit && lit.requiereDeclaratoria); return `<div class="verif ${n ? 'si' : 'no'} ${ob ? 'oblig' : ''}"><span class="marca">${n ? '✓' : ob ? '!' : '–'}</span><span><b>${t.ico} ${U.esc(t.nombre)}</b>${ob ? ' <span class="est est-rojo" style="font-size:9.5px">obligatorio</span>' : ''}<br><small>${n} archivo(s)</small></span></div>`; }).join('');
      const sin = w.e2.incidentes.filter(i => !ev.some(v => v.incidente === i.adms));
      return F.seccion('✅ Evidencias requeridas', `<div class="lista-verif">${chk}</div>${sin.length ? `<div class="alerta alerta-aviso mt"><span class="ico">⚠</span><span>Sin evidencias asociadas: incidente(s) <b>${sin.map(i => U.esc(i.adms)).join(', ')}</b>. ARCONEL no podrá verificarlos.</span></div>` : ''}`)
        + F.seccion('⬆ Adjuntar archivos', `<div class="zona-carga"><div class="rejilla c4" style="text-align:left"><div class="campo"><label>Tipo de evidencia</label><select id="ev-tipo">${Object.entries(TIPOS_EVIDENCIA).map(([k, t]) => `<option value="${k}">${U.esc(t.nombre)}</option>`).join('')}</select></div><div class="campo"><label>Incidente asociado</label><select id="ev-inc"><option value="">General (todos)</option>${w.e2.incidentes.map(i => `<option>${U.esc(i.adms)}</option>`).join('')}</select></div><div class="campo"><label>Toma (fotografías)</label><select id="ev-toma"><option value="">—</option><option>Frontal</option><option>Panorámica</option><option>Detalle</option></select></div><div class="campo"><label>Fecha, coordenadas, poste</label><input type="text" id="ev-meta" placeholder="Ej.: 18/10/2026 11:40 · -2.76,-79.40 · P-349430"></div><div class="campo s4"><label>Archivos (imágenes JPG/PNG o PDF, hasta 20 MB)</label><input type="file" id="ev-arch" multiple accept="image/*,.pdf,application/pdf"></div></div>
          <div class="fila mt" style="justify-content:center"><button type="button" class="btn btn-azul" onclick="DEF[2].agregarEvidencias()">⬆ Agregar evidencias</button><button type="button" class="btn btn-claro" onclick="DEF[2].evidenciasEjemplo()">📎 Adjuntar evidencias de ejemplo (demo)</button><button type="button" class="btn btn-claro" onclick="App.verImagen('assets/ejemplo_foto_georreferenciada.jpg','Ejemplo de fotografía técnica georreferenciada: datos de fecha, coordenadas, sector y número de índice visibles')">ℹ Ver ejemplo de foto georreferenciada</button></div></div>`)
        + F.seccion(`🗂 Evidencias cargadas (${ev.length})`, ev.length ? `<div class="galeria">${ev.map((v, k) => App.tarjetaEvidencia(v, `Etapas.w.e2.evidencias.splice(${k},1);Etapas.refrescar(5)`)).join('')}</div>` : '<p class="suave">Aún no hay evidencias.</p>');
    } },
    { titulo: 'Firmas y envío', html: w => F.seccion('✍ Responsables del informe técnico', `<div class="rejilla c2">${F.txt('e2.elabora.nombre', 'Elaborado por (nombre)', { req: true })}${F.txt('e2.elabora.cargo', 'Cargo', { req: true })}${F.txt('e2.aprueba.nombre', 'Aprobado por (nombre)', { req: true })}${F.txt('e2.aprueba.cargo', 'Cargo', { req: true })}</div>`)
      + `<div class="alerta alerta-info"><span class="ico">📄</span><span>Al remitir se generan y firman <b>2 documentos</b>: el <b>oficio de remisión</b> (firmado por ${U.esc(w.e1.notificador.nombre)}) y el <b>informe técnico detallado</b> con el registro fotográfico y la lista de anexos. El oficio de notificación no se vuelve a adjuntar porque ya consta en el expediente.</span></div>` }
  ],
  async agregarEvidencias() {
    const inp = document.getElementById('ev-arch'), files = Array.from(inp.files || []);
    if (!files.length) { Vista.aviso('Seleccione uno o más archivos.', 'aviso'); return; }
    const tipo = document.getElementById('ev-tipo').value, inc = document.getElementById('ev-inc').value, toma = document.getElementById('ev-toma').value, meta = document.getElementById('ev-meta').value.trim();
    if (tipo === 'foto' && !toma) { Vista.aviso('Indique el tipo de toma (frontal o panorámica) de la fotografía.', 'aviso'); return; }
    for (const f of files) {
      if (f.size > 20 * 1024 * 1024) { Vista.aviso(`«${U.esc(f.name)}» supera 20 MB.`, 'error'); continue; }
      const esImg = /^image\//.test(f.type), esPdf = /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name);
      if (!esImg && !esPdf) { Vista.aviso(`«${U.esc(f.name)}»: solo se admiten imágenes o PDF.`, 'error'); continue; }
      const archivo = esImg ? await leerImagenReducida(f) : URL.createObjectURL(f);
      Etapas.w.e2.evidencias.push({ id: U.uid(), tipo, nombre: f.name.replace(/\.[^.]+$/, ''), archivo, imagen: esImg, temporal: !esImg, toma, incidente: inc, meta });
    }
    Etapas.refrescar(5);
    Vista.aviso('Evidencias agregadas. Las imágenes se guardan reducidas; los PDF están disponibles durante esta sesión (prototipo sin servidor).', 'ok');
  },
  evidenciasEjemplo() {
    const ev = Etapas.w.e2.evidencias, inc = Etapas.w.e2.incidentes, i1 = (inc[0] || {}).adms || '', i2 = (inc[1] || inc[0] || {}).adms || '';
    const base = 'evidencias/caso_0527/';
    const meta = `${U.dmy(Etapas.w.e1.fechaOcurrencia)} · ${Etapas.w.e1.coordenadas || '-2.8471, -78.9123'}`;
    [
      { tipo: 'foto', nombre: 'Estructura afectada — vista frontal', archivo: base + 'foto_campo_04.jpg', imagen: true, toma: 'Frontal', incidente: i1, meta: meta + ' · poste ' + ((inc[0] || {}).posteIni || 'P-1') },
      { tipo: 'foto', nombre: 'Tramo afectado — vista panorámica', archivo: base + 'foto_campo_07.jpg', imagen: true, toma: 'Panorámica', incidente: i1, meta },
      { tipo: 'foto', nombre: 'Ramal derivado — punto de falla', archivo: base + 'foto_campo_05.jpg', imagen: true, toma: 'Panorámica', incidente: i2, meta },
      { tipo: 'adms', nombre: `Reporte ADMS (ejemplo) INC. ${i1}`, archivo: base + '03_reporte_ADMS_INC_11031596663.pdf', incidente: i1 },
      { tipo: 'adms', nombre: `Reporte ADMS (ejemplo) INC. ${i2}`, archivo: base + '03_reporte_ADMS_INC_11031596663.pdf', incidente: i2 },
      { tipo: 'mapa', nombre: 'Ubicación de referencia (geovisor)', archivo: base + '05_ubicacion_referencia.pdf' },
      { tipo: 'mapa', nombre: 'Esquema del alcance de la afectación', archivo: base + 'esquema_alcance.jpg', imagen: true },
      { tipo: 'decl', nombre: 'Documento de autoridad competente (ejemplo)', archivo: base + 'advertencia_meteorologica_80.jpg', imagen: true }
    ].forEach(x => { if (!ev.some(v => v.archivo === x.archivo && v.incidente === x.incidente)) ev.push(Object.assign({ id: U.uid() }, x)); });
    Etapas.refrescar(5);
    Vista.aviso('Se adjuntaron evidencias de ejemplo (archivos del caso real 0527).', 'ok');
  },
  validar(w) {
    const e2 = w.e2, E = [], r = (tab, c, cond, msg) => { if (cond) E.push({ tab, c, msg }); };
    r(0, 'e2.antecedentes', !e2.antecedentes, 'Ingrese los antecedentes');
    e2.cronologia.forEach((c, k) => { r(1, `e2.cronologia.${k}.f`, !c.f, `Cronología ${k + 1}: fecha y hora`); r(1, `e2.cronologia.${k}.h`, !c.h, `Cronología ${k + 1}: describa el hecho`); });
    r(1, 'e2.cronologia.0.h', e2.cronologia.length < 3, 'Registre al menos 3 hechos (interrupción, atención, restitución)');
    r(2, 'e2.causa', !e2.causa || e2.causa.length < 30, 'Describa la causa del evento (mín. 30 caracteres)');
    r(2, 'e2.literal', !e2.literal, 'Seleccione la tipificación');
    const t = TIPOS_EVENTO[e2.literal];
    r(2, 'e2.declaratoria', t && t.requiereDeclaratoria && !e2.declaratoria, 'Los literales f) y g) requieren declaratoria de autoridad competente');
    r(2, 'e2.justificacion', !e2.justificacion || e2.justificacion.length < 30, 'Justifique la imprevisibilidad o irresistibilidad (mín. 30 caracteres)');
    e2.incidentes.forEach((i, k) => {
      const n = `INC. ${i.adms}`;
      r(3, `e2.incidentes.${k}.inicio`, !i.inicio, `${n}: inicio de la interrupción`);
      r(3, `e2.incidentes.${k}.fin`, !i.fin, `${n}: hora de restitución`);
      r(3, `e2.incidentes.${k}.fin`, i.inicio && i.fin && i.fin <= i.inicio, `${n}: la restitución debe ser posterior al inicio`);
      r(3, `e2.incidentes.${k}.clientes`, i.clientes === '' || i.clientes == null, `${n}: usuarios afectados`);
      r(3, `e2.incidentes.${k}.equipo`, !i.equipo, `${n}: equipo que actuó`);
      r(3, `e2.incidentes.${k}.posteIni`, !i.posteIni, `${n}: poste inicial del tramo`);
      r(3, `e2.incidentes.${k}.posteFin`, !i.posteFin, `${n}: poste final del tramo`);
    });
    r(3, 'e2.alcance', !e2.alcance, 'Describa el alcance de la afectación');
    r(4, 'e2.acciones', !e2.acciones, 'Describa las acciones ejecutadas');
    r(4, 'e2.conclusiones', !e2.conclusiones, 'Ingrese las conclusiones');
    ['foto', 'adms', 'mapa'].forEach(k => r(5, '_ev_' + k, !e2.evidencias.some(v => v.tipo === k), `Falta evidencia obligatoria: ${TIPOS_EVIDENCIA[k].nombre}`));
    r(5, '_ev_decl', t && t.requiereDeclaratoria && !e2.evidencias.some(v => v.tipo === 'decl'), 'Adjunte la declaratoria de autoridad competente');
    r(6, 'e2.elabora.nombre', !(e2.elabora || {}).nombre, 'Nombre de quien elabora el informe');
    r(6, 'e2.elabora.cargo', !(e2.elabora || {}).cargo, 'Cargo de quien elabora');
    r(6, 'e2.aprueba.nombre', !(e2.aprueba || {}).nombre, 'Nombre de quien aprueba');
    r(6, 'e2.aprueba.cargo', !(e2.aprueba || {}).cargo, 'Cargo de quien aprueba');
    return E;
  },
  confirmar(w) {
    const p = Plazos.deExpediente(w), sin = w.e2.incidentes.filter(i => !w.e2.evidencias.some(v => v.incidente === i.adms));
    const pano = w.e2.evidencias.some(v => v.tipo === 'foto' && v.toma === 'Panorámica');
    return `<p>Se generarán y firmarán el <b>oficio de remisión</b> y el <b>informe técnico detallado</b> con ${w.e2.evidencias.length} anexos, y se enviarán a ARCONEL.</p>
      ${p.doc.estado === 'vencido' ? `<div class="alerta alerta-error"><span class="ico">⛔</span><span>El término venció el ${U.dmy(p.doc.limite)}: el envío quedará como <b>extemporáneo</b>.</span></div>` : `<div class="alerta alerta-ok"><span class="ico">✓</span><span>Dentro del término (límite ${U.dmy(p.doc.limite)}).</span></div>`}
      ${sin.length ? `<div class="alerta alerta-aviso mt"><span class="ico">⚠</span><span>Los incidentes <b>${sin.map(i => U.esc(i.adms)).join(', ')}</b> no tienen evidencia asociada: ARCONEL no podrá calificarlos.</span></div>` : ''}
      ${!pano ? '<div class="alerta alerta-aviso mt"><span class="ico">⚠</span><span>No hay fotografías panorámicas del tramo afectado.</span></div>' : ''}`;
  },
  finalizar(exp) {
    exp.e2.fechaEnvio = U.ahoraISO(); exp.e2.oficioNro = `${exp.id}-REM`; exp.e2.informeNro = `${exp.id}-ITD`;
    delete exp.e2._guardado; exp.etapa = 3;
    const p = Plazos.deExpediente(exp);
    Flujo.registrar(exp, 'Informe detallado y evidencias remitidos', `Oficio Nro. ${exp.e2.oficioNro} · Informe Nro. ${exp.e2.informeNro} · ${exp.e2.evidencias.length} evidencias · ${p.doc.estado === 'cumplido' ? 'dentro del término' : 'EXTEMPORÁNEO'}`);
    return { mensaje: `Informe remitido a ARCONEL. El expediente pasa a revisión técnica (Etapa 3).`, doc: 'informeDist' };
  },
  ejemplo(w) {
    const e2 = w.e2, e1 = w.e1, f0 = `${e1.fechaOcurrencia}T`;
    e2.cronologia = [
      { f: f0 + e1.horaOcurrencia, h: 'Impacto del vehículo contra el poste; operación del reconectador de cabecera.' },
      { f: f0 + e1.horaDeteccion, h: 'Alarma en el ADMS y llamadas de usuarios; despacho de cuadrilla.' },
      { f: f0 + '15:20', h: 'Llegada de la cuadrilla; Policía Nacional en el sitio; aislamiento del tramo afectado.' },
      { f: f0 + '16:10', h: 'Transferencia de carga y restitución del troncal principal.' },
      { f: f0 + '19:45', h: 'Reposición del poste y de las crucetas; cierre del fusible del ramal y restitución total.' }
    ];
    e2.causa = e1.causaPreliminar + ' El impacto provocó la rotura del poste de hormigón de 12 m y el contacto entre fases.';
    e2.literal = 'e';
    e2.justificacion = 'Hecho de un tercero, súbito e imprevisible: la estructura cumplía las distancias de seguridad a la calzada y contaba con señalización reflectiva; no era posible prever ni resistir el impacto.';
    e2.declaratoria = 'Parte policial Nro. 2026-11-04471 de la Policía Nacional';
    e2.incidentes.forEach((i, k) => Object.assign(i, { posteIni: k ? '210470' : '210455', posteFin: k ? '210476' : '210461', coordenadas: e1.coordenadas || '-2.8471, -78.9123', tramo: k ? 'Ramal monofásico derivado; el fusible actuó por la sobrecorriente de la falla' : 'Troncal trifásico; poste 210458 colapsado por el impacto' }));
    e2.alcance = `Afectación a ${e1.incidentes.reduce((a, i) => a + U.num(i.usuarios), 0)} usuarios del ${e1.elemento}; tramo de 350 m entre los postes 210455 y 210461.`;
    e2.acciones = '- Aislamiento del tramo y transferencia de carga.\n- Reposición del poste de hormigón y de las crucetas.\n- Reemplazo del tirafusible del ramal derivado.\n- Normalización del servicio y cierre del incidente en el ADMS.';
    e2.elabora = { nombre: 'Ing. Diego Vázquez Peña', cargo: 'Supervisor de Operación y Mantenimiento' };
    if (!e2.evidencias.length) setTimeout(() => DEF[2].evidenciasEjemplo(), 50);
  }
};

/* ---------------------------- ETAPA 3 ---------------------------- */
const VERIF_OPS = [['si', 'Presentado y suficiente'], ['parcial', 'Presentado parcialmente'], ['insuficiente', 'Presentado, insuficiente'], ['no', 'No presentado']];
DEF[3] = {
  etiquetaEnviar: '✍ Firmar informe y remitir a Jurídica',
  tituloConfirmar: 'Firmar el informe técnico y remitir a la Oficina Jurídica',
  declaracion: 'Confirmo el análisis técnico y autorizo la firma electrónica del informe y su remisión a la Oficina Jurídica.',
  previas: [['informeTec', 'Vista previa del informe']],
  preparar(w) {
    const s = Sesion.actual, e2 = w.e2 || { evidencias: [] }, ev = e2.evidencias || [];
    const incs = (e2.incidentes && e2.incidentes.length ? e2.incidentes : w.e1.incidentes);
    w.e3 = Object.assign({
      tipificacion: e2.literal || w.e1.tipo,
      verificacion: Object.fromEntries(Object.keys(TIPOS_EVIDENCIA).map(k => [k, ev.some(v => v.tipo === k) ? 'si' : 'no'])),
      incidentes: incs.map(i => ({ adms: i.adms, resultado: '', analisis: '' })),
      analisis: '', conclusiones: '',
      recomJuridica: 'Dentro del ámbito de sus atribuciones, realizar el análisis y emitir el informe jurídico correspondiente al caso fortuito o fuerza mayor.',
      recomDistribuidora: '', comentarioPase: 'Se solicita el análisis y la emisión del informe jurídico referente a si el evento se enmarca o no como caso fortuito o fuerza mayor.',
      firmas: {}
    }, w.e3 || {});
    w.e3.firmas = Object.assign({ revisado: Object.assign({}, CONFIG.FIRMANTES.revisorTecnico), aprobado: Object.assign({}, CONFIG.FIRMANTES.aprobadorTecnico) }, w.e3.firmas || {});
    w.e3.firmas.elaborado = { nombre: s.nombre, cargo: s.cargo };
  },
  banner(w) {
    if (!w.devuelto) return '';
    return `<div class="alerta alerta-aviso"><span class="ico">↺</span><span><b>Expediente devuelto por ${w.devuelto.desde === 4 ? 'la Oficina Jurídica' : 'la conclusión técnica (Etapa 5)'}</b> el ${U.dmyhm(w.devuelto.f)} (${U.esc(w.devuelto.por)}).<br><b>Observaciones a atender:</b> ${U.esc(w.devuelto.obs)}<br>Corrija el informe y vuelva a remitirlo.</span></div>`;
  },
  tabs: [
    { titulo: 'Expediente recibido', html: w => {
      const e1 = w.e1, e2 = w.e2 || {}, docs = Flujo.documentos(w).filter(d => d.etapa <= 2);
      return F.seccion('📥 Notificación e informe de la distribuidora', `<div class="datos">${Vista.dato('Distribuidora', U.esc(U.nombreDist(w.dist)), 'medio')}${Vista.dato('Ocurrencia', `${U.dmy(e1.fechaOcurrencia)} ${U.esc(e1.horaOcurrencia)}`)}${Vista.dato('Instalación', `${U.esc(e1.elemento)} · ${U.esc(e1.subestacion)}`)}${Vista.dato('Tipificación propuesta', U.esc((TIPOS_EVENTO[e2.literal || e1.tipo] || TIPOS_EVENTO.k).nombre), 'medio')}${Vista.dato('Incidentes', U.esc(e1.incidentes.map(i => i.adms).join(', ')), 'medio')}${Vista.dato('Causa', U.esc(e2.causa || e1.causaPreliminar), 'ancho')}${e2.justificacion ? Vista.dato('Justificación de la distribuidora', U.esc(e2.justificacion), 'ancho') : ''}${e2.declaratoria ? Vista.dato('Declaratoria / autoridad', U.esc(e2.declaratoria), 'ancho') : ''}</div>`)
        + F.seccion('📄 Documentos recibidos', `<div class="docs-lista">${docs.map(d => `<div class="doc-item"><span class="ico">📄</span><div><b>${U.esc(d.tipo)}</b><small>${U.esc(d.numero)} · ${U.dmyhm(d.fecha)}</small></div><button type="button" class="btn btn-claro btn-chico" onclick="Docs.abrir('${d.id}', Etapas.w)">Ver</button></div>`).join('') || '<p class="suave">La distribuidora no presentó el informe detallado (etapa cerrada por vencimiento).</p>'}</div>`)
        + ((e2.evidencias || []).length ? F.seccion(`🗂 Evidencias (${e2.evidencias.length})`, `<div class="galeria">${e2.evidencias.map(v => App.tarjetaEvidencia(v)).join('')}</div>`) : '');
    } },
    { titulo: 'Plazos y verificación documental', html: w => {
      const p = Plazos.deExpediente(w), ev = (w.e2 || {}).evidencias || [];
      return F.seccion('⏱ Verificación automática de plazos (art. 20.2)', Vista.panelPlazos(w))
        + F.seccion('📋 Verificación documental', `<div class="rejilla c2">${Object.entries(TIPOS_EVIDENCIA).map(([k, t]) => F.sel(`e3.verificacion.${k}`, `${t.ico} ${t.nombre}`, VERIF_OPS, { req: true, vacio: false, ayuda: `${ev.filter(v => v.tipo === k).length} archivo(s) recibido(s)${k === 'foto' ? ` · ${ev.filter(v => v.tipo === 'foto' && v.toma === 'Panorámica').length} panorámica(s)` : ''}` })).join('')}</div>`);
    } },
    { titulo: 'Análisis por incidente', html: w => {
      const ops = Object.entries(RESULTADOS).map(([k, r]) => ({ v: k, t: r.txt }));
      return `<div class="rejilla c2">${F.sel('e3.tipificacion', 'Tipificación verificada (art. 20.1)', Object.entries(TIPOS_EVENTO).map(([k, x]) => [k, `${x.lit !== '—' ? x.lit + ') ' : ''}${x.nombre}`]), { req: true })}</div><div class="mt"></div>` + F.area('e3.analisis', 'Análisis técnico general', { req: true, filas: 3, ph: 'Valoración general de la solicitud y de la documentación presentada' })
        + w.e3.incidentes.map((i, k) => `<div class="repetible mt"><h5>Incidencia Nro. ${U.esc(i.adms)}</h5><button type="button" class="btn btn-claro btn-chico quitar" onclick="DEF[3].sugerir(${k})">✨ Texto sugerido</button>${F.radios(`e3.incidentes.${k}.resultado`, 'Resultado', ops, { req: true })}<div class="mt"></div>${F.area(`e3.incidentes.${k}.analisis`, 'Análisis del incidente', { req: true, filas: 4 })}</div>`).join('');
    } },
    { titulo: 'Conclusiones y recomendaciones', html: w => `<div class="fila mb"><button type="button" class="btn btn-claro btn-chico" onclick="DEF[3].generarConclusiones()">✨ Generar conclusiones a partir del análisis</button></div>` + F.area('e3.conclusiones', 'Conclusiones', { req: true, filas: 6 }) + '<div class="mt"></div>' + F.area('e3.recomJuridica', 'Recomendación al Área Jurídica', { req: true, filas: 2 }) + '<div class="mt"></div>' + F.area('e3.recomDistribuidora', 'Recomendación a la distribuidora', { req: true, filas: 3 }) },
    { titulo: 'Firmas y remisión', html: w => F.seccion('✍ Firmas de responsabilidad (elaborado, revisado, aprobado)', `<div class="rejilla c3">${F.txt('e3.firmas.elaborado.nombre', 'Elaborado por', { ro: true })}${F.txt('e3.firmas.revisado.nombre', 'Revisado por', { req: true })}${F.txt('e3.firmas.aprobado.nombre', 'Aprobado por', { req: true })}${F.txt('e3.firmas.elaborado.cargo', 'Cargo', { ro: true })}${F.txt('e3.firmas.revisado.cargo', 'Cargo', { req: true })}${F.txt('e3.firmas.aprobado.cargo', 'Cargo', { req: true })}</div>`)
      + F.seccion('➡ Pase electrónico a la Oficina Jurídica', F.area('e3.comentarioPase', 'Comentario del pase', { req: true, filas: 2, ayuda: 'Reemplaza al memorando de remisión: queda en el historial con fecha y responsable.' })) }
  ],
  sugerir(k) {
    const w = Etapas.w, i = w.e3.incidentes[k], e2 = w.e2 || {}, ev = (e2.evidencias || []).filter(v => v.incidente === i.adms);
    const d = (e2.incidentes || []).find(x => x.adms === i.adms) || {};
    if (!ev.length || !d.inicio) { i.resultado = 'no_aplica'; i.analisis = 'No se adjunta información técnica de la interrupción. No se cuenta con elementos para verificar la ocurrencia, duración, causa ni alcance de la interrupción, por lo que no aplica análisis de calificación como fuerza mayor o caso fortuito.'; }
    else {
      const pano = ev.some(v => v.toma === 'Panorámica'), postes = d.posteIni && d.posteFin;
      i.analisis = `Desde las ${U.hm(d.inicio)} hasta las ${U.hm(d.fin)} del ${U.dmy(d.inicio)}, con una duración de ${U.duracionTxt(U.minutosEntre(d.inicio, d.fin))} (afectación a ${d.clientes} usuarios). La distribuidora atribuye la interrupción a: ${(e2.causa || '').split('.')[0]}. ${postes ? `La documentación identifica el tramo afectado entre los postes ${d.posteIni} y ${d.posteFin}` : 'La documentación no identifica los postes ni delimita el tramo afectado'}${pano ? ' e incluye registro fotográfico panorámico.' : ', y no incluye registro fotográfico panorámico.'} ${e2.declaratoria ? `Se presenta: ${e2.declaratoria}.` : ''}`;
      i.resultado = postes && pano ? 'califica' : 'no_califica';
    }
    Etapas.refrescar(2); Vista.aviso('Texto sugerido insertado: revíselo y ajuste el resultado.', 'ok');
  },
  generarConclusiones() {
    const w = Etapas.w, p = Plazos.deExpediente(w), L = [];
    L.push(`La ${U.nombreDist(w.dist)} notificó el evento ${p.notif.estado === 'cumplido' ? 'dentro' : 'fuera'} del plazo de ${CONFIG.PLAZO_NOTIFICACION} ${Plazos.unidad()} y ${p.doc.presentado ? `presentó la documentación probatoria ${p.doc.estado === 'cumplido' ? 'dentro' : 'fuera'} del término de ${CONFIG.PLAZO_DOCUMENTACION} ${Plazos.unidad()}` : 'no presentó la documentación probatoria'}, conforme la Regulación Nro. ARCONEL 008/24.`);
    w.e3.incidentes.forEach(i => L.push(`Incidencia Nro. ${i.adms}: ${(RESULTADOS[i.resultado] || { txt: 'pendiente de resultado' }).txt.toLowerCase()}. ${(i.analisis || '').split('. ').slice(-1)[0]}`));
    w.e3.conclusiones = L.map((x, k) => `${k + 1}. ${x}`).join('\n');
    if (!w.e3.recomDistribuidora) w.e3.recomDistribuidora = 'Para futuras solicitudes, proporcionar toda la documentación de respaldo por incidente (numeración de postes, punto de falla y registro fotográfico frontal y panorámico georreferenciado) y cumplir los plazos del artículo 20 de la Regulación Nro. ARCONEL 008/24.';
    Etapas.refrescar(3);
  },
  validar(w) {
    const e3 = w.e3, E = [], r = (tab, c, cond, msg) => { if (cond) E.push({ tab, c, msg }); };
    Object.keys(TIPOS_EVIDENCIA).forEach(k => r(1, `e3.verificacion.${k}`, !e3.verificacion[k], `Verifique: ${TIPOS_EVIDENCIA[k].nombre}`));
    r(2, 'e3.tipificacion', !e3.tipificacion, 'Indique la tipificación verificada');
    r(2, 'e3.analisis', !e3.analisis || e3.analisis.length < 20, 'Ingrese el análisis técnico general');
    e3.incidentes.forEach((i, k) => { r(2, `e3.incidentes.${k}.resultado`, !i.resultado, `INC. ${i.adms}: seleccione el resultado`); r(2, `e3.incidentes.${k}.analisis`, !i.analisis || i.analisis.length < 30, `INC. ${i.adms}: análisis (mín. 30 caracteres)`); });
    r(3, 'e3.conclusiones', !e3.conclusiones || e3.conclusiones.length < 30, 'Ingrese las conclusiones');
    r(3, 'e3.recomJuridica', !e3.recomJuridica, 'Ingrese la recomendación al Área Jurídica');
    r(3, 'e3.recomDistribuidora', !e3.recomDistribuidora, 'Ingrese la recomendación a la distribuidora');
    ['revisado', 'aprobado'].forEach(k => { r(4, `e3.firmas.${k}.nombre`, !(e3.firmas[k] || {}).nombre, `Nombre de quien ha ${k === 'revisado' ? 'revisado' : 'aprobado'} el informe`); r(4, `e3.firmas.${k}.cargo`, !(e3.firmas[k] || {}).cargo, `Cargo de quien ha ${k}`); });
    r(4, 'e3.comentarioPase', !e3.comentarioPase, 'Ingrese el comentario del pase a Jurídica');
    return E;
  },
  confirmar(w) {
    return `<p>Se firmará el <b>informe técnico de respuesta</b> (elaborado, revisado y aprobado) y el expediente pasará a la <b>Oficina Jurídica (Etapa 4)</b> con pase electrónico.</p><div class="tabla-env"><table class="tabla"><tr><th>Incidente</th><th>Resultado técnico</th></tr>${w.e3.incidentes.map(i => `<tr><td class="mono">${U.esc(i.adms)}</td><td>${Vista.est(RESULTADOS[i.resultado].corto, RESULTADOS[i.resultado].cls)}</td></tr>`).join('')}</table></div>`;
  },
  finalizar(exp) {
    const e3 = exp.e3, hoy = U.hoyISO();
    if (!e3.numero) e3.numero = `ARCONEL-IT-CF-2026-${U.pad(BD.siguiente('IT'), 4)}`;
    ['elaborado', 'revisado', 'aprobado'].forEach(k => { e3.firmas[k].fecha = hoy; });
    e3.fechaRemision = U.ahoraISO(); delete e3._guardado;
    const eraDevuelto = !!exp.devuelto; exp.devuelto = null; exp.etapa = 4;
    Flujo.registrar(exp, eraDevuelto ? 'Informe técnico corregido y firmado' : 'Informe técnico de respuesta elaborado y firmado', `Informe Nro. ${e3.numero} · ${e3.incidentes.map(i => i.adms + ': ' + RESULTADOS[i.resultado].corto).join(' · ')}`);
    Flujo.registrar(exp, 'Expediente remitido a la Oficina Jurídica', 'Pase electrónico · ' + e3.comentarioPase);
    return { mensaje: `Informe ${e3.numero} firmado y remitido a la Oficina Jurídica.`, doc: 'informeTec' };
  },
  ejemplo(w) {
    w.e3.analisis = 'La distribuidora presentó la notificación y el informe con evidencias por incidente. Se verificó la información del ADMS, el registro fotográfico y el parte policial.';
    w.e3.incidentes.forEach((i, k) => {
      if (k === 0) { i.resultado = 'califica'; i.analisis = 'La documentación identifica el tramo afectado y el poste colapsado, e incluye fotografías frontal y panorámica georreferenciadas y el parte policial que acredita el hecho de un tercero. El evento se enmarca en el literal e) del art. 20.1.'; }
      else { i.resultado = 'no_califica'; i.analisis = 'La operación del fusible del ramal derivado obedece a la falta de coordinación de protecciones con el reconectador de cabecera, condición propia de la operación de la red y atribuible a la distribuidora; no corresponde a fuerza mayor o caso fortuito.'; }
    });
    setTimeout(() => DEF[3].generarConclusiones(), 30);
  }
};

/* ---------------------------- ETAPA 4 ---------------------------- */
DEF[4] = {
  etiquetaEnviar: '✍ Firmar pronunciamiento jurídico',
  tituloConfirmar: 'Firmar el informe jurídico',
  declaracion: 'Confirmo el pronunciamiento jurídico y autorizo la firma electrónica del informe.',
  previas: [['informeJur', 'Vista previa del informe jurídico']],
  preparar(w) {
    if (w.e4 && w.e4.decision === 'devolver') { w.e4.decision = ''; w.e4.numero = null; w.e4.fecha = null; }
    w.e4 = Object.assign({ normas: NORMAS_JURIDICAS.map(n => n.id), analisis: '', decision: '', observaciones: '', recomendacion: '', firmante: Object.assign({}, CONFIG.FIRMANTES.directorJuridico) }, w.e4 || {});
  },
  tabs: [
    { titulo: 'Antecedentes técnicos', html: w => {
      const e3 = w.e3;
      return F.seccion(`🛠️ Pronunciamiento técnico — Informe ${U.esc(e3.numero)}`, `<div class="tabla-env"><table class="tabla"><tr><th>Incidente</th><th>Resultado técnico</th><th>Análisis</th></tr>${e3.incidentes.map(i => `<tr><td class="mono">${U.esc(i.adms)}</td><td>${Vista.est(RESULTADOS[i.resultado].corto, RESULTADOS[i.resultado].cls)}</td><td style="font-size:12px">${U.esc(i.analisis)}</td></tr>`).join('')}</table></div><p class="mt"><b>Conclusiones:</b></p><div class="texto-largo">${U.esc(e3.conclusiones)}</div><p class="mt"><b>Pase:</b> ${U.esc(e3.comentarioPase)} (${U.dmyhm(e3.fechaRemision)})</p>`)
        + F.seccion('📄 Documentos del expediente', `<div class="docs-lista">${Flujo.documentos(w).map(d => `<div class="doc-item"><span class="ico">📄</span><div><b>${U.esc(d.tipo)}</b><small>${U.esc(d.numero)} · ${U.dmyhm(d.fecha)}</small></div><button type="button" class="btn btn-claro btn-chico" onclick="Docs.abrir('${d.id}', Etapas.w)">Ver</button></div>`).join('')}</div>`)
        + F.seccion('⏱ Plazos', Vista.panelPlazos(w));
    } },
    { titulo: 'Base normativa', html: w => `<p class="ayuda mb">Seleccione las normas que sustentan el pronunciamiento. Su texto se transcribe de forma automática en la sección II del informe.</p><div class="campo" data-cc="e4.normas"><div class="opciones-radio">${NORMAS_JURIDICAS.map(n => `<label class="opcion"><input type="checkbox" data-c="e4.normas" data-grupo="1" value="${n.id}" ${(w.e4.normas || []).includes(n.id) ? 'checked' : ''}><span><b>${U.esc(n.titulo)}</b><small>${U.esc(n.texto.slice(0, 190))}…</small></span></label>`).join('')}</div></div>` },
    { titulo: 'Análisis y pronunciamiento', html: w => `<div class="fila mb"><button type="button" class="btn btn-claro btn-chico" onclick="DEF[4].sugerir()">✨ Texto sugerido a partir del informe técnico</button></div>` + F.area('e4.analisis', 'III. Análisis jurídico', { req: true, filas: 6 }) + '<div class="mt"></div>'
      + F.radios('e4.decision', 'Pronunciamiento', [{ v: 'conforme', t: 'Conforme: la respuesta institucional puede continuar', d: 'El expediente pasa a la Etapa 5 (conclusión técnica).' }, { v: 'devolver', t: 'Devolver con observaciones para corrección', d: 'El expediente regresa a la Etapa 3 con sus observaciones.' }], { req: true })
      + '<div class="mt"></div>' + (w.e4.decision === 'devolver' ? F.area('e4.observaciones', 'Observaciones al informe técnico', { req: true, filas: 4 }) : F.area('e4.recomendacion', 'IV. Recomendación', { req: true, filas: 4 })) },
    { titulo: 'Firma y envío', html: w => F.seccion('✍ Firma del informe jurídico', `<div class="rejilla c3">${F.txt('e4.firmante.nombre', 'Firmado por', { req: true })}${F.txt('e4.firmante.cargo', 'Cargo', { req: true })}${F.txt('_analista', 'Analista responsable', { ro: true }).replace('value=""', `value="${U.esc(Sesion.actual.nombre)}"`)}</div>`) + `<div class="alerta alerta-info"><span class="ico">📄</span><span>El informe jurídico incluye de forma automática el pronunciamiento técnico (sección I) y la base normativa seleccionada (sección II): no es necesario transcribirlos.</span></div>` }
  ],
  alCambiar(p) { if (p === 'e4.decision') Etapas.refrescar(2); },
  sugerir() {
    const w = Etapas.w, e3 = w.e3, incs = e3.incidentes, cal = incs.filter(i => i.resultado === 'califica');
    w.e4.analisis = `3.1 Del análisis del artículo 30 del Código Civil, la fuerza mayor o caso fortuito se configura por hechos imprevisibles e irresistibles. Conforme el art. 20.1 de la Regulación Nro. ARCONEL 008/24, el acontecimiento debe ser concreto, inmediato, imprevisto, probado y objetivo.\n3.2 Sobre los aspectos de índole técnica no se emite pronunciamiento por no ser materia de competencia; con base en el principio de legalidad se acogen las consideraciones del Informe Técnico Nro. ${e3.numero}.`;
    w.e4.recomendacion = !cal.length ? `Se recomienda no aceptar la solicitud presentada por la ${U.nombreDist(w.dist)}, por cuanto el evento no se sitúa jurídicamente dentro de lo establecido como fuerza mayor o caso fortuito. Asimismo, se recomienda acatar los plazos y términos establecidos en la normativa aplicable.`
      : cal.length === incs.length ? `Se recomienda aceptar la solicitud presentada por la ${U.nombreDist(w.dist)} y calificar como fuerza mayor o caso fortuito el evento referido, al haberse acreditado los elementos exigidos por el art. 20.1 de la Regulación Nro. ARCONEL 008/24.`
      : `Se recomienda aceptar parcialmente la solicitud: calificar como fuerza mayor o caso fortuito la(s) incidencia(s) ${cal.map(i => i.adms).join(', ')} y no calificar la(s) incidencia(s) ${incs.filter(i => i.resultado !== 'califica').map(i => i.adms).join(', ')}, conforme el Informe Técnico Nro. ${e3.numero}.`;
    if (!w.e4.decision) w.e4.decision = 'conforme';
    Etapas.refrescar(2);
  },
  validar(w) {
    const e4 = w.e4, E = [], r = (tab, c, cond, msg) => { if (cond) E.push({ tab, c, msg }); };
    r(1, 'e4.normas', !(e4.normas || []).length, 'Seleccione al menos una norma');
    r(2, 'e4.analisis', !e4.analisis || e4.analisis.length < 30, 'Ingrese el análisis jurídico (mín. 30 caracteres)');
    r(2, 'e4.decision', !e4.decision, 'Seleccione el pronunciamiento');
    r(2, 'e4.recomendacion', e4.decision === 'conforme' && !e4.recomendacion, 'Ingrese la recomendación');
    r(2, 'e4.observaciones', e4.decision === 'devolver' && (!e4.observaciones || e4.observaciones.length < 15), 'Detalle las observaciones');
    r(3, 'e4.firmante.nombre', !(e4.firmante || {}).nombre, 'Nombre del firmante');
    r(3, 'e4.firmante.cargo', !(e4.firmante || {}).cargo, 'Cargo del firmante');
    return E;
  },
  confirmar(w) {
    return w.e4.decision === 'conforme'
      ? '<p>Se firmará el informe jurídico con pronunciamiento <b>CONFORME</b>. El expediente pasará a la <b>Etapa 5 · Conclusión</b> (técnico ARCONEL).</p>'
      : `<p>Se firmará el informe jurídico con <b>observaciones</b> y el expediente se <b>devolverá a la Etapa 3</b> para corrección.</p><div class="alerta alerta-aviso"><span class="ico">↺</span><span>${U.esc(w.e4.observaciones)}</span></div>`;
  },
  finalizar(exp) {
    const e4 = exp.e4, s = Sesion.actual;
    e4.numero = `ARCONEL-DAJPJ-IJ-2026-${U.pad(BD.siguiente('IJ'), 4)}`; e4.fecha = U.ahoraISO(); delete e4._guardado;
    if (e4.decision === 'conforme') {
      exp.etapa = 5;
      Flujo.registrar(exp, 'Pronunciamiento jurídico: CONFORME', `Informe jurídico Nro. ${e4.numero}`);
      return { mensaje: `Informe jurídico ${e4.numero} firmado. El expediente pasa a la conclusión (Etapa 5).`, doc: 'informeJur' };
    }
    exp.devuelto = { desde: 4, obs: e4.observaciones, f: e4.fecha, por: s.nombre };
    exp.revisiones = (exp.revisiones || []).concat([{ desde: 4, obs: e4.observaciones, f: e4.fecha, por: s.nombre, numero: e4.numero }]);
    exp.etapa = 3;
    Flujo.registrar(exp, 'Expediente devuelto a la Etapa 3 con observaciones', `Informe jurídico Nro. ${e4.numero}: ${e4.observaciones}`);
    return { mensaje: `Expediente devuelto al área técnica con observaciones.`, doc: 'informeJur' };
  },
  ejemplo() { DEF[4].sugerir(); }
};

/* ---------------------------- ETAPA 5 ---------------------------- */
DEF[5] = {
  etiquetaEnviar: '✔ Registrar conclusión',
  tituloConfirmar: 'Registrar la conclusión del procedimiento',
  declaracion: 'Confirmo la decisión final y que queda registrada a mi nombre.',
  previas: [['informeTec', 'Informe técnico'], ['informeJur', 'Informe jurídico']],
  preparar(w) {
    const incs = w.e3.incidentes, c = incs.filter(i => i.resultado === 'califica').length;
    const res = c === 0 ? 'no_califica' : c === incs.length ? 'califica' : 'parcial';
    if (w.e5 && w.e5.decision === 'rechazar') w.e5.decision = '';
    w.e5 = Object.assign({ decision: '', resultado: res, observaciones: '', conclusiones: '' }, w.e5 || {});
    if (!w.e5.conclusiones) w.e5.conclusiones = DEF[5].textoConclusion(w.e5.resultado, w);
    w.e5.responsable = { nombre: Sesion.actual.nombre, cargo: Sesion.actual.cargo };
  },
  textoConclusion(r, w) {
    return r === 'califica' ? 'El evento califica como fuerza mayor o caso fortuito; las interrupciones podrán excluirse del cálculo de los índices de calidad del servicio técnico.'
      : r === 'parcial' ? 'El evento califica parcialmente: solo las incidencias con sustento técnico suficiente se excluyen del cálculo de los índices de calidad; las demás deben incluirse.'
      : `El evento no califica como fuerza mayor o caso fortuito. La ${U.nombreDist(w.dist)} deberá incluir la interrupción en el cálculo de los índices de calidad del servicio técnico del mes correspondiente.`;
  },
  tabs: [
    { titulo: 'Revisión de informes', html: w => F.seccion('📑 Resultados técnico y jurídico', `<div class="tabla-env"><table class="tabla"><tr><th>Incidente</th><th>Resultado técnico (E3)</th></tr>${w.e3.incidentes.map(i => `<tr><td class="mono">${U.esc(i.adms)}</td><td>${Vista.est(RESULTADOS[i.resultado].txt, RESULTADOS[i.resultado].cls)}</td></tr>`).join('')}</table></div>
        <p class="mt">${Vista.est('Pronunciamiento jurídico: CONFORME', 'verde')} Informe ${U.esc(w.e4.numero)} del ${U.dmy(w.e4.fecha)}</p><div class="texto-largo">${U.esc(w.e4.recomendacion)}</div>
        <div class="fila mt"><button type="button" class="btn btn-claro" onclick="Docs.abrir('informeTec', Etapas.w)">📄 Ver informe técnico</button><button type="button" class="btn btn-claro" onclick="Docs.abrir('informeJur', Etapas.w)">⚖️ Ver informe jurídico</button><button type="button" class="btn btn-claro" onclick="Docs.abrir('hojaRuta', Etapas.w)">🧾 Hoja de ruta</button></div>`) },
    { titulo: 'Decisión final', html: w => F.radios('e5.decision', 'Decisión sobre la respuesta institucional', [{ v: 'aprobar', t: 'Aprobar la respuesta: pasa a la notificación final', d: 'Se habilita el oficio de respuesta a la distribuidora.' }, { v: 'rechazar', t: 'Rechazar: requiere correcciones', d: 'El expediente regresa a la Etapa 3 con las observaciones registradas.' }], { req: true })
      + '<div class="mt"></div>' + `<div class="rejilla c2">${F.sel('e5.resultado', 'Resultado final de la calificación', [['califica', 'Califica como fuerza mayor o caso fortuito'], ['no_califica', 'No califica como fuerza mayor o caso fortuito'], ['parcial', 'Califica parcialmente (por incidente)']], { req: true, ayuda: 'Propuesto según los resultados por incidente de la Etapa 3.' })}${F.txt('_resp', 'Responsable del registro', { ro: true }).replace('value=""', `value="${U.esc(Sesion.actual.nombre)} — ${U.esc(Sesion.actual.cargo)}"`)}</div><div class="mt"></div>`
      + F.area('e5.observaciones', w.e5.decision === 'rechazar' ? 'Observaciones / correcciones requeridas' : 'Observaciones', { req: w.e5.decision === 'rechazar', filas: 3 }) + '<div class="mt"></div>' + F.area('e5.conclusiones', 'Conclusión del procedimiento (se transcribe en el oficio de respuesta)', { req: true, filas: 3 }) }
  ],
  alCambiar(p, w) {
    if (p === 'e5.resultado') { w.e5.conclusiones = DEF[5].textoConclusion(w.e5.resultado, w); Etapas.refrescar(1); }
    if (p === 'e5.decision') Etapas.refrescar(1);
  },
  validar(w) {
    const e5 = w.e5, E = [], r = (tab, c, cond, msg) => { if (cond) E.push({ tab, c, msg }); };
    r(0, '_cond', !(w.e4 && w.e4.decision === 'conforme'), 'Falta el pronunciamiento jurídico conforme');
    r(1, 'e5.decision', !e5.decision, 'Seleccione la decisión');
    r(1, 'e5.resultado', !e5.resultado, 'Seleccione el resultado final');
    r(1, 'e5.observaciones', e5.decision === 'rechazar' && (!e5.observaciones || e5.observaciones.length < 15), 'Detalle las correcciones requeridas');
    r(1, 'e5.conclusiones', !e5.conclusiones, 'Ingrese la conclusión');
    return E;
  },
  confirmar(w) {
    const r = Docs.resultadoFinal(w);
    return w.e5.decision === 'aprobar' ? `<p>Se registrará la <b>aprobación de la respuesta</b> con resultado ${Vista.est(r.txt, r.cls)} y se habilitará la <b>notificación final</b>.</p>` : '<p>Se registrará el <b>rechazo</b> y el expediente regresará a la <b>Etapa 3</b> para correcciones.</p>';
  },
  finalizar(exp) {
    const e5 = exp.e5, s = Sesion.actual;
    e5.fecha = U.ahoraISO(); e5.responsable = { nombre: s.nombre, cargo: s.cargo }; delete e5._guardado;
    if (e5.decision === 'aprobar') {
      exp.etapa = 6;
      Flujo.registrar(exp, 'Conclusión registrada: respuesta aprobada', `Resultado final: ${Docs.resultadoFinal(exp).txt}`);
      return { mensaje: 'Conclusión registrada. Continúe con la notificación final (oficio de respuesta).', doc: null };
    }
    exp.devuelto = { desde: 5, obs: e5.observaciones, f: e5.fecha, por: s.nombre };
    exp.revisiones = (exp.revisiones || []).concat([{ desde: 5, obs: e5.observaciones, f: e5.fecha, por: s.nombre }]);
    exp.etapa = 3;
    Flujo.registrar(exp, 'Respuesta rechazada: devuelta a la Etapa 3', e5.observaciones);
    return { mensaje: 'Respuesta rechazada. El expediente regresó a la Etapa 3 para correcciones.', doc: null };
  },
  ejemplo(w) { w.e5.decision = 'aprobar'; w.e5.observaciones = `Se acoge el Informe Técnico Nro. ${w.e3.numero} y el informe jurídico Nro. ${w.e4.numero}.`; }
};

/* ---------------------- ETAPA FINAL (6) ---------------------- */
DEF[6] = {
  etiquetaEnviar: '✍ Firmar y notificar a la distribuidora',
  tituloConfirmar: 'Firmar y notificar el oficio de respuesta',
  declaracion: 'Autorizo la firma electrónica del oficio de respuesta y su notificación a la empresa distribuidora.',
  previas: [['oficioResp', 'Vista previa del oficio']],
  preparar(w) {
    const real = w.dist === 'CENTROSUR' ? { tratamiento: 'Señor Doctor', nombre: 'Diego Xavier Morales Jadán', cargo: 'Presidente Ejecutivo' } : { tratamiento: 'Señor(a)', nombre: '', cargo: 'Gerente General' };
    w.ef = Object.assign({ ciudad: 'Quito, D.M.', destinatario: real, firmante: Object.assign({}, CONFIG.FIRMANTES.coordinador), copias: 'Dirección Técnica de Control de la Distribución; Dirección de Asesoría Jurídica y Patrocinio Judicial; Dirección de Gestión Documental y Archivo' }, w.ef || {});
  },
  tabs: [
    { titulo: 'Datos del oficio', html: w => F.seccion('📬 Destinatario (representante legal de la distribuidora)', `<div class="rejilla c3">${F.sel('ef.destinatario.tratamiento', 'Tratamiento', ['Señor(a)', 'Señor', 'Señora', 'Señor Doctor', 'Señora Doctora', 'Señor Ingeniero', 'Señora Ingeniera', 'Señor Magíster', 'Señora Magíster'], { req: true, vacio: false })}${F.txt('ef.destinatario.nombre', 'Nombres y apellidos', { req: true })}${F.txt('ef.destinatario.cargo', 'Cargo', { req: true })}${F.txt('_emp', 'Empresa', { ro: true, cls: 's2' }).replace('value=""', `value="${U.esc(U.nombreDist(w.dist))}"`)}${F.txt('ef.ciudad', 'Lugar de emisión', { req: true })}</div>`)
      + F.seccion('✍ Firma y copias', `<div class="rejilla c2">${F.txt('ef.firmante.nombre', 'Firmado por', { req: true })}${F.txt('ef.firmante.cargo', 'Cargo', { req: true })}${F.area('ef.copias', 'Con copia a', { cls: 's2', filas: 2 })}</div>`) },
    { titulo: 'Documentos y envío', html: w => {
      const c = [['Informe de respuesta ARCONEL remitido (E3)', !!(w.e3 && w.e3.fechaRemision), w.e3 && w.e3.numero], ['Pronunciamiento jurídico conforme (E4)', !!(w.e4 && w.e4.decision === 'conforme'), w.e4 && w.e4.numero], ['Conclusión aprobada (E5)', !!(w.e5 && w.e5.decision === 'aprobar'), Docs.resultadoFinal(w).txt]];
      return F.seccion('✅ Condiciones para notificar', `<div class="lista-verif">${c.map(([t, ok, d]) => `<div class="verif ${ok ? 'si' : 'no oblig'}"><span class="marca">${ok ? '✓' : '!'}</span><span><b>${t}</b><br><small>${U.esc(d || '')}</small></span></div>`).join('')}</div>`)
        + F.seccion('📎 Documentos que se adjuntan al oficio', `<div class="docs-lista"><div class="doc-item"><span class="ico">🛠️</span><div><b>Informe técnico de respuesta</b><small>${U.esc(w.e3.numero)}</small></div><button type="button" class="btn btn-claro btn-chico" onclick="Docs.abrir('informeTec', Etapas.w)">Ver</button></div><div class="doc-item"><span class="ico">⚖️</span><div><b>Informe jurídico</b><small>${U.esc(w.e4.numero)}</small></div><button type="button" class="btn btn-claro btn-chico" onclick="Docs.abrir('informeJur', Etapas.w)">Ver</button></div></div>`)
        + `<div class="alerta alerta-info"><span class="ico">ℹ</span><span>Esta etapa no genera informes nuevos: el oficio consolida la decisión, identifica el expediente, la empresa y el incidente, y adjunta los documentos finales. Al notificar se registra la fecha de envío y el expediente queda <b>concluido</b>.</span></div>`;
    } }
  ],
  validar(w) {
    const ef = w.ef, E = [], r = (tab, c, cond, msg) => { if (cond) E.push({ tab, c, msg }); };
    r(0, 'ef.destinatario.nombre', !(ef.destinatario || {}).nombre, 'Nombre del destinatario');
    r(0, 'ef.destinatario.cargo', !(ef.destinatario || {}).cargo, 'Cargo del destinatario');
    r(0, 'ef.ciudad', !ef.ciudad, 'Lugar de emisión');
    r(0, 'ef.firmante.nombre', !(ef.firmante || {}).nombre, 'Nombre del firmante');
    r(0, 'ef.firmante.cargo', !(ef.firmante || {}).cargo, 'Cargo del firmante');
    r(1, '_cond', !(w.e3 && w.e3.fechaRemision && w.e4 && w.e4.decision === 'conforme' && w.e5 && w.e5.decision === 'aprobar'), 'No se cumplen las condiciones previas para notificar');
    return E;
  },
  confirmar(w) { const r = Docs.resultadoFinal(w); return `<p>Se firmará el <b>oficio de respuesta</b> dirigido a <b>${U.esc(w.ef.destinatario.nombre)}</b> (${U.esc(U.nombreDist(w.dist))}) con resultado ${Vista.est(r.txt, r.cls)}, adjuntando el informe técnico y el informe jurídico.</p><p>El expediente quedará <b>CONCLUIDO</b>.</p>`; },
  finalizar(exp) {
    const ef = exp.ef;
    ef.numero = `ARCONEL-CCSE-2026-${U.pad(BD.siguiente('OF'), 4)}-O`; ef.fechaEnvio = U.ahoraISO(); ef.acuse = null; delete ef._guardado;
    exp.etapa = 7;
    Flujo.registrar(exp, 'Oficio de respuesta notificado a la distribuidora', `Oficio Nro. ${ef.numero} · adjunta informe técnico ${exp.e3.numero} e informe jurídico ${exp.e4.numero} · expediente CONCLUIDO`);
    return { mensaje: `Oficio ${ef.numero} notificado. Expediente <b>${exp.id}</b> concluido.`, doc: 'oficioResp' };
  },
  ejemplo(w) { if (!w.ef.destinatario.nombre) w.ef.destinatario = { tratamiento: 'Señor Ingeniero', nombre: 'Andrés Salinas Correa', cargo: 'Gerente General' }; }
};
