/* =====================================================================
   VISTAS: inicio de sesión, estructura por perfil, panel principal,
   listado y detalle de expedientes, reportes, ayuda y panel de demostración
   ===================================================================== */

const Vista = {
  /* ---------- componentes comunes ---------- */
  aviso(msg, tipo) {
    const el = document.createElement('div');
    el.className = 'aviso ' + ({ ok: 'ok', error: 'error', aviso: 'aviso-ambar' }[tipo] || '');
    el.innerHTML = msg;
    document.getElementById('avisos').appendChild(el);
    setTimeout(() => el.remove(), tipo === 'error' ? 7000 : 4500);
  },
  /** Diálogo modal de confirmación. Devuelve Promise<boolean>. Si opt.casilla, exige marcarla. */
  confirmar(opt) {
    return new Promise(res => {
      const m = document.getElementById('dialogo');
      document.getElementById('dialogo-titulo').textContent = opt.titulo || 'Confirmar';
      document.getElementById('dialogo-cuerpo').innerHTML = (opt.html || '') + (opt.casilla ? `<label class="opcion mt"><input type="checkbox" id="dialogo-casilla"><span>${opt.casilla}</span></label>` : '');
      const ok = document.getElementById('dialogo-aceptar'), no = document.getElementById('dialogo-cancelar');
      ok.textContent = opt.aceptar || 'Aceptar';
      ok.className = 'btn ' + (opt.peligro ? 'btn-rojo' : 'btn-primario');
      no.classList.toggle('oculto', !!opt.soloAceptar);
      const cerrar = v => { m.classList.add('oculto'); ok.onclick = no.onclick = null; res(v); };
      ok.onclick = () => {
        if (opt.casilla && !document.getElementById('dialogo-casilla').checked) { Vista.aviso('Debe marcar la declaración para continuar.', 'aviso'); return; }
        cerrar(true);
      };
      no.onclick = () => cerrar(false);
      m.classList.remove('oculto');
    });
  },
  est(txt, cls) { return `<span class="est est-${cls || 'gris'}">${U.esc(txt)}</span>`; },
  miniEtapas(exp) {
    return `<span class="mini-etapas" title="Etapa actual: ${exp.etapa > 6 ? 'concluido' : 'E' + exp.etapa}">${ETAPAS.map(et => { const s = Flujo.estadoEtapa(exp, et.n); return `<i class="${s === 'ok' ? 'ok' : s === 'act' ? 'act' : s === 'dev' ? 'dev' : ''}"></i>`; }).join('')}</span>`;
  },
  plazoBadge(pz) { return pz ? Vista.est(pz.txt, pz.cls) : ''; },
  lineaTiempo(exp) {
    return `<div class="linea-tiempo">${ETAPAS.map(et => {
      const s = Flujo.estadoEtapa(exp, et.n), f = Flujo.fechaEtapa(exp, et.n);
      return `<div class="lt-paso ${s}"><div class="lt-circulo">${s === 'ok' ? '✓' : s === 'dev' ? '↺' : et.n}</div><b>${U.esc(et.corto)}</b><small>${U.esc(et.respTxt)}</small>${f && s === 'ok' ? `<span class="lt-fecha">${U.dmy(f)}</span>` : s === 'act' ? '<span class="lt-fecha" style="color:#1D4ED8">En curso</span>' : s === 'dev' ? '<span class="lt-fecha" style="color:#b45309">Devuelta</span>' : ''}</div>`;
    }).join('')}</div>`;
  },
  tarjetaPlazo(titulo, pz, presentadoTxt) {
    const pct = Math.min(100, Math.round(pz.usados / pz.total * 100));
    const barra = pz.estado === 'cumplido' ? 'verde' : (pz.estado === 'por_vencer' ? 'ambar' : (pz.estado === 'vencido' || pz.estado === 'extemporaneo') ? 'rojo' : '');
    return `<div class="plazo"><h4>${titulo} ${Vista.est(pz.txt, pz.cls)}</h4>
      <dl><dt>Plazo</dt><dd>${pz.total} ${Plazos.unidad()} desde la ocurrencia</dd>
      <dt>Fecha de vencimiento</dt><dd>${U.larga(pz.limite, true)}</dd>
      <dt>${presentadoTxt}</dt><dd>${pz.presentado ? U.dmyhm(pz.presentado) : (pz.restantes != null && pz.restantes >= 0 ? `Pendiente · quedan ${pz.restantes} ${Plazos.unidad()}` : 'No presentado')}</dd>
      <dt>Días computados</dt><dd>${pz.usados} de ${pz.total}</dd></dl>
      <div class="barra ${barra}"><i style="width:${pct}%"></i></div></div>`;
  },
  panelPlazos(exp) {
    const p = Plazos.deExpediente(exp); if (!p) return '';
    return `<div class="plazos">${Vista.tarjetaPlazo('Notificación inicial', p.notif, 'Notificado el')}${Vista.tarjetaPlazo('Informe detallado', p.doc, 'Presentado el')}</div>`;
  },
  dato(k, v, cls) { return `<div class="dato ${cls || ''}"><small>${U.esc(k)}</small><span>${v == null || v === '' ? '—' : v}</span></div>`; }
};

/* =====================================================================
   APLICACIÓN
   ===================================================================== */
const App = {
  ruta: 'inicio', param: null, filtro: {},

  iniciar() {
    const tp = localStorage.getItem('arconel_proto_tipo_plazo'); if (tp) CONFIG.TIPO_PLAZO = tp;
    BD.cargar();
    Sesion.cargar();
    window.addEventListener('hashchange', () => App.desdeHash());
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { Docs.cerrar(); document.getElementById('visor-img').classList.add('oculto'); } });
    if (!document.querySelector('.boton-demo')) {
      const b = document.createElement('button'); b.className = 'boton-demo'; b.textContent = '⚙ Panel de demostración';
      b.onclick = () => App.panelDemo(); document.body.appendChild(b);
    }
    Sesion.actual ? App.desdeHash() : App.login();
  },
  desdeHash() {
    if (!Sesion.actual) return App.login();
    const h = (location.hash || '#inicio').slice(1).split('/');
    App.ruta = h[0] || 'inicio'; App.param = h[1] ? decodeURIComponent(h[1]) : null;
    App.dibujar();
  },
  ir(ruta, param) {
    const h = '#' + ruta + (param ? '/' + encodeURIComponent(param) : '');
    if (location.hash === h) App.desdeHash(); else location.hash = h;
    window.scrollTo({ top: 0 });
  },

  /* ---------- INICIO DE SESIÓN ---------- */
  perfilLogin: 'DIST',
  login() {
    document.getElementById('cabecera-usuario').innerHTML = '';
    const opDist = credencialesDistribuidoras.map(d => `<option value="${U.esc(d.abbr)}">${U.esc(d.nombre)}</option>`).join('');
    document.getElementById('app').innerHTML = `
    <main class="login"><div class="login-caja">
      <div class="login-izq">
        <div><span class="pildora">SISTEMA NACIONAL DE CONTROL · 2026</span><h2 style="margin-top:14px">ARCONEL</h2><p style="color:#bfdbfe;font-size:12.5px">Notificación y control de incidentes de las empresas distribuidoras</p></div>
        <div><p style="color:#fff;font-weight:700;font-size:13px;margin-bottom:6px">Flujo del proceso</p>
          <ol><li>Notificación inicial · ≤ ${CONFIG.PLAZO_NOTIFICACION} ${Plazos.unidad()}</li><li>Informe detallado · ≤ ${CONFIG.PLAZO_DOCUMENTACION} ${Plazos.unidad()}</li><li>Informe de respuesta ARCONEL</li><li>Pronunciamiento jurídico</li><li>Conclusión del proceso</li><li>Notificación de la respuesta</li></ol></div>
        <p style="font-size:11px;color:#93c5fd;margin:0">Por un Ecuador con energía segura · Trazabilidad técnica, control de plazos y calificación regulatoria</p>
      </div>
      <div class="login-der">
        <h1>Iniciar sesión</h1><p class="suave" style="font-size:12.5px">Seleccione su perfil e ingrese sus credenciales institucionales.</p>
        <div class="perfiles">
          ${['DIST', 'TEC', 'JUR'].map(p => `<button type="button" class="perfil-op ${App.perfilLogin === p ? 'activo' : ''}" onclick="App.perfilLogin='${p}';App.login()"><span class="ico">${PERFILES[p].ico}</span><b>${PERFILES[p].nombre}</b><span>${p === 'DIST' ? 'Registra y notifica incidentes' : p === 'TEC' ? 'Revisa, analiza y responde' : 'Emite pronunciamiento jurídico'}</span></button>`).join('')}
        </div>
        <form id="form-login" class="rejilla" autocomplete="off">
          ${App.perfilLogin === 'DIST' ? `<div class="campo"><label class="req" for="l-dist">Empresa distribuidora</label><select id="l-dist">${opDist}</select></div>` : ''}
          <div class="rejilla c2">
            <div class="campo"><label class="req" for="l-usuario">Usuario institucional</label><input type="text" id="l-usuario" placeholder="${App.perfilLogin === 'DIST' ? 'ej. centrosur_cf' : App.perfilLogin === 'TEC' ? 'tecnico.arconel' : 'juridico.arconel'}"></div>
            <div class="campo"><label class="req" for="l-clave">Contraseña</label><input type="password" id="l-clave" placeholder="••••••••"></div>
          </div>
          <div id="l-error" class="alerta alerta-error oculto"></div>
          <button type="submit" class="btn btn-primario" style="justify-content:center;padding:11px">Ingresar al sistema →</button>
        </form>
        <div class="accesos-rapidos">
          <p><b>Usuarios de prueba (autenticación simulada).</b> Un clic ingresa directamente con el perfil indicado:</p>
          <div class="fila">
            <button type="button" class="btn btn-claro btn-chico" onclick="App.entrar(Sesion.paraDistribuidora('CENTROSUR'))">🏢 CENTROSUR · centrosur_cf</button>
            <button type="button" class="btn btn-claro btn-chico" onclick="App.entrar(Sesion.paraArconel('tecnico.arconel'))">🛠️ Técnico · tecnico.arconel</button>
            <button type="button" class="btn btn-claro btn-chico" onclick="App.entrar(Sesion.paraArconel('juridico.arconel'))">⚖️ Jurídico · juridico.arconel</button>
          </div>
          <details style="margin-top:8px;font-size:11.5px"><summary style="cursor:pointer;color:#78350f;font-weight:600">Ver credenciales de las 20 distribuidoras y de ARCONEL</summary>
            <div class="tabla-env" style="max-height:200px;margin-top:6px"><table class="tabla"><tr><th>Entidad</th><th>Usuario</th><th>Contraseña</th></tr>
            ${USUARIOS_ARCONEL.map(u => `<tr><td>${PERFILES[u.perfil].nombre}</td><td class="mono">${u.usuario}</td><td class="mono">${u.clave}</td></tr>`).join('')}
            ${credencialesDistribuidoras.map(d => `<tr><td>${U.esc(d.abbr)}</td><td class="mono">${d.user}</td><td class="mono">${d.pass}</td></tr>`).join('')}</table></div></details>
        </div>
      </div>
    </div></main>`;
    document.getElementById('form-login').onsubmit = e => {
      e.preventDefault();
      const u = document.getElementById('l-usuario').value.trim(), c = document.getElementById('l-clave').value;
      const err = document.getElementById('l-error');
      let s = null;
      if (App.perfilLogin === 'DIST') {
        const abbr = document.getElementById('l-dist').value, d = credencialesDistribuidoras.find(x => x.abbr === abbr);
        if (d && d.user === u && d.pass === c) s = Sesion.paraDistribuidora(abbr);
        else { err.textContent = `Credenciales incorrectas para ${d ? d.nombre : ''}. Usuario de prueba: ${d ? d.user : ''}`; }
      } else {
        const x = USUARIOS_ARCONEL.find(z => z.usuario === u && z.clave === c && z.perfil === App.perfilLogin);
        if (x) s = Sesion.paraArconel(u); else err.textContent = 'Usuario o contraseña incorrectos para el perfil seleccionado.';
      }
      if (!s) { err.classList.remove('oculto'); return; }
      App.entrar(s);
    };
  },
  entrar(s) {
    Sesion.iniciar(s);
    document.getElementById('panel-demo').classList.add('oculto');
    Vista.aviso(`Bienvenido(a), <b>${U.esc(s.nombre)}</b> · ${PERFILES[s.perfil].nombre}`, 'ok');
    App.ir('inicio');
  },
  salir() { Sesion.cerrar(); location.hash = ''; App.login(); },

  /* ---------- ESTRUCTURA ---------- */
  menu() {
    const s = Sesion.actual, vis = BD.visibles();
    const pend = vis.filter(e => Flujo.pendienteDe(e)).length;
    const it = (r, ico, txt, cnt) => `<button class="nav-btn ${App.ruta === r ? 'activo' : ''}" onclick="App.ir('${r}')"><span>${ico}</span><span>${txt}</span>${cnt ? `<span class="cnt">${cnt}</span>` : ''}</button>`;
    let items = it('inicio', '🏠', 'Panel principal');
    if (s.perfil === 'DIST') items += it('nuevo', '➕', 'Registrar incidente') + it('bandeja', '📥', 'Pendientes de mi empresa', pend) + it('expedientes', '📁', 'Mis expedientes') + it('respuestas', '📨', 'Respuestas de ARCONEL', vis.filter(e => e.etapa > 6 && !(e.ef || {}).acuse).length);
    else items += it('bandeja', '📥', 'Bandeja de trabajo', pend) + it('expedientes', '📁', 'Todos los expedientes');
    items += '<div class="nav-sep"></div>' + it('reportes', '📊', 'Reportes y plazos') + it('ayuda', '❔', 'Proceso y ayuda');
    const ent = s.perfil === 'DIST' ? `<b>${U.esc(s.dist)}</b><small>${U.esc(U.nombreDist(s.dist))}</small>` : `<b>ARCONEL</b><small>Agencia de Regulación y Control de Electricidad</small>`;
    return `<aside class="lateral"><div class="ent">${ent}<span class="rol">${PERFILES[s.perfil].ico} ${PERFILES[s.perfil].nombre}</span></div>${items}<div class="nav-sep"></div><button class="nav-btn" onclick="App.salir()"><span>⏻</span><span>Cerrar sesión</span></button></aside>`;
  },
  dibujar() {
    const s = Sesion.actual;
    document.getElementById('cabecera-usuario').innerHTML = `<div class="chip-usuario"><span class="avatar" style="background:${PERFILES[s.perfil].color}">${U.esc(s.nombre.replace(/^(Ing\.|Abg\.|Mgs\.|Dr\.|Operador)\s*/, '').slice(0, 1))}</span><div><b>${U.esc(s.nombre)}</b><span>${U.esc(PERFILES[s.perfil].nombre)} · ${U.esc(s.usuario)}</span></div></div><button class="btn btn-claro btn-chico" onclick="App.salir()">Salir</button>`;
    const vistas = { inicio: App.vInicio, bandeja: App.vBandeja, expedientes: App.vExpedientes, respuestas: App.vRespuestas, expediente: App.vExpediente, nuevo: () => Etapas.nuevo(), etapa: () => Etapas.abrir(App.param), reportes: App.vReportes, ayuda: App.vAyuda };
    document.getElementById('app').innerHTML = `<div class="marco">${App.menu()}<main class="contenido" id="contenido"></main></div>`;
    (vistas[App.ruta] || App.vInicio)();
  },
  poner(html) { document.getElementById('contenido').innerHTML = html; },

  /* ---------- PANEL PRINCIPAL ---------- */
  vInicio() {
    const s = Sesion.actual, vis = BD.visibles(), activos = vis.filter(e => e.etapa > 1);
    const pend = vis.filter(e => Flujo.pendienteDe(e));
    const fuera = activos.filter(Flujo.fueraDePlazo);
    const revision = activos.filter(e => e.etapa >= 3 && e.etapa <= 6);
    const concl = activos.filter(e => e.etapa > 6);
    const ent = s.perfil === 'DIST' ? U.nombreDist(s.dist) : 'ARCONEL — vista nacional';
    const kpi = (ico, fondo, n, t, accion) => `<button class="kpi" onclick="${accion}"><span class="ico" style="background:${fondo}">${ico}</span><span><b>${n}</b><span>${t}</span></span></button>`;
    const cnt = n => activos.filter(e => e.etapa === n).length;
    // Alertas de plazo: E2 pendientes o fuera de plazo
    const alertas = activos.map(e => ({ e, p: Plazos.deExpediente(e) }))
      .filter(x => x.e.etapa === 2 || (x.p.notif.estado === 'extemporaneo' && x.e.etapa <= 3))
      .map(x => {
        const doc = x.p.doc;
        if (x.e.etapa === 2) return { e: x.e, sev: doc.estado === 'vencido' ? 0 : doc.estado === 'por_vencer' ? 1 : 3, cls: doc.estado === 'vencido' ? 'rojo' : doc.estado === 'por_vencer' ? 'ambar' : 'azul', dias: doc.estado === 'vencido' ? '!' : doc.restantes, sub: doc.estado === 'vencido' ? 'vencido' : 'días', txt: `Informe detallado ${doc.estado === 'vencido' ? 'NO presentado; venció el ' : 'vence el '}${U.dmy(doc.limite)}${x.p.notif.estado === 'extemporaneo' ? ' · notificación extemporánea' : ''}` };
        return { e: x.e, sev: 2, cls: 'rojo', dias: '!', sub: 'extemp.', txt: `Notificación extemporánea: límite ${U.dmy(x.p.notif.limite)}, notificado ${U.dmy(x.p.notif.presentado)}` };
      }).sort((a, b) => a.sev - b.sev);
    const borradores = s.perfil === 'DIST' ? vis.filter(e => e.etapa === 1) : [];
    App.poner(`
      <div class="titulo-vista"><div><h1>Panel principal</h1><p>${U.esc(ent)} · Fecha del sistema: <b>${U.larga(U.hoyISO(), true)}</b>${U.desfase() ? ` <span class="est est-ambar">fecha simulada ${U.desfase() > 0 ? '+' : ''}${U.desfase()} días</span>` : ''}</p></div>
        ${s.perfil === 'DIST' ? `<button class="btn btn-primario" onclick="App.ir('nuevo')">➕ Registrar nuevo incidente</button>` : `<button class="btn btn-primario" onclick="App.ir('bandeja')">📥 Ir a mi bandeja (${pend.length})</button>`}</div>
      <div class="kpis">
        ${kpi('📋', '#DBEAFE', activos.length, 'Incidentes registrados', "App.filtro={};App.ir('expedientes')")}
        ${kpi('⏳', '#FEF3C7', pend.length, 'Pendientes de mi acción', "App.ir('bandeja')")}
        ${kpi('⚠️', '#FEE2E2', fuera.length, 'Fuera de plazo', "App.filtro={plazo:'fuera'};App.ir('expedientes')")}
        ${kpi('🔍', '#EDE9FE', revision.length, 'En revisión ARCONEL', "App.filtro={etapa:'rev'};App.ir('expedientes')")}
        ${kpi('✅', '#D1FAE5', concl.length, 'Expedientes concluidos', "App.filtro={etapa:'7'};App.ir('expedientes')")}
      </div>
      <section class="tarjeta"><div class="tarjeta-tit"><div><h3>Expedientes por etapa del proceso</h3><p>Cinco etapas principales y la notificación final · clic para filtrar</p></div></div>
        <div class="proceso-resumen">
          ${ETAPAS.map(et => `<button class="pr-paso" onclick="App.filtro={etapa:'${et.n}'};App.ir('expedientes')"><small>E${et.n}</small><b>${et.n === 1 ? borradores.length : cnt(et.n)}</b><span>${et.n === 1 ? 'Borradores sin notificar' : U.esc(et.corto)}</span><small style="color:#64748b">${U.esc(et.respTxt)}</small></button>`).join('')}
          <button class="pr-paso" style="background:#ecfdf5" onclick="App.filtro={etapa:'7'};App.ir('expedientes')"><small>FIN</small><b>${concl.length}</b><span>Concluidos</span><small style="color:#64748b">Notificados</small></button>
        </div></section>
      <div class="rejilla c2">
        <section class="tarjeta"><div class="tarjeta-tit"><div><h3>⏰ Alertas de vencimiento de plazos</h3><p>Notificación ≤ ${CONFIG.PLAZO_NOTIFICACION} y documentación ≤ ${CONFIG.PLAZO_DOCUMENTACION} ${Plazos.unidad()} desde la ocurrencia</p></div></div>
          <div class="lista-alertas">${alertas.length ? alertas.map(a => `<div class="alerta-plazo ${a.cls}"><div class="dias" style="color:${a.cls === 'rojo' ? '#dc2626' : a.cls === 'ambar' ? '#b45309' : '#1D4ED8'}">${a.dias}<small>${a.sub}</small></div><div><b class="mono" style="font-size:12px">${U.esc(a.e.id)}</b><br><span style="font-size:12px">${U.esc(a.txt)}</span></div><button class="btn btn-claro btn-chico" onclick="App.ir('expediente','${U.esc(a.e.id)}')">Ver</button></div>`).join('') : '<p class="suave">No hay alertas de plazo.</p>'}</div>
        </section>
        <section class="tarjeta"><div class="tarjeta-tit"><div><h3>📥 Requieren mi acción</h3><p>Expedientes cuya etapa actual corresponde a su perfil</p></div></div>
          ${App.tablaCorta(pend, true)}
          ${borradores.length ? `<div class="alerta alerta-aviso mt"><span class="ico">📝</span><span>Tiene ${borradores.length} borrador(es) de notificación sin enviar. ${borradores.map(b => `<button class="btn-enlace" onclick="App.ir('etapa','${b.id}')">${U.esc(b.e1.elemento || 'Borrador')} (${U.dmy(b.e1.fechaOcurrencia)})</button>`).join(' · ')}</span></div>` : ''}
        </section>
      </div>
      <section class="tarjeta"><div class="tarjeta-tit"><div><h3>Últimos expedientes</h3></div><button class="btn btn-claro btn-chico" onclick="App.filtro={};App.ir('expedientes')">Ver todos →</button></div>${App.tabla(activos.slice(0, 6))}</section>`);
  },
  tablaCorta(lista, conAccion) {
    if (!lista.length) return '<p class="suave">No hay expedientes pendientes. ✔</p>';
    return `<div class="tabla-env"><table class="tabla"><tr><th>Expediente</th><th>Etapa</th><th>Estado</th><th></th></tr>${lista.map(e => {
      const et = Flujo.etapa(Math.min(e.etapa, 6)), est = Flujo.estado(e);
      const accion = Flujo.puedeActuar(e) ? `<button class="btn btn-azul btn-chico" onclick="App.ir('${e.etapa === 1 ? 'etapa' : 'etapa'}','${U.esc(e.id)}')">Atender E${e.etapa}</button>` : `<button class="btn btn-claro btn-chico" onclick="App.ir('expediente','${U.esc(e.id)}')">Revisar</button>`;
      return `<tr><td><b class="mono">${U.esc(e.id)}</b><br><small>${U.esc(U.nombreDist(e.dist))}</small></td><td>E${et.n} · ${U.esc(et.corto)}</td><td>${Vista.est(est.txt, est.cls)}</td><td>${conAccion ? accion : ''}</td></tr>`;
    }).join('')}</table></div>`;
  },
  tabla(lista) {
    if (!lista.length) return '<div class="tabla-env"><table class="tabla"><tr><td class="vacio">No hay expedientes que coincidan.</td></tr></table></div>';
    return `<div class="tabla-env"><table class="tabla"><tr><th>Expediente</th><th>Distribuidora</th><th>Evento</th><th>Instalación</th><th>Etapas</th><th>Notificación</th><th>Informe</th><th>Estado</th><th></th></tr>
      ${lista.map(e => {
        const p = Plazos.deExpediente(e), est = Flujo.estado(e), tp = TIPOS_EVENTO[e.e1.tipo] || TIPOS_EVENTO.k;
        return `<tr><td><b class="mono">${U.esc(e.id)}</b>${e.casoReal ? '<br><span class="est est-morado">caso real</span>' : ''}</td><td>${U.esc(e.dist)}</td><td>${U.dmy(e.e1.fechaOcurrencia)} ${U.esc(e.e1.horaOcurrencia || '')}<br><small>${tp.lit !== '—' ? 'lit. ' + tp.lit + ') ' : ''}${U.esc(tp.nombre.split(' (')[0])}</small></td><td>${U.esc(e.e1.elemento || '—')}<br><small>${U.esc(e.e1.canton || '')}</small></td><td>${Vista.miniEtapas(e)}</td><td>${Vista.plazoBadge(p && p.notif)}</td><td>${Vista.plazoBadge(p && p.doc)}</td><td>${Vista.est(est.txt, est.cls)}</td>
        <td><div class="fila" style="flex-wrap:nowrap"><button class="btn btn-claro btn-chico" onclick="App.ir('expediente','${U.esc(e.id)}')">Ver</button>${Flujo.puedeActuar(e) ? `<button class="btn btn-azul btn-chico" onclick="App.ir('etapa','${U.esc(e.id)}')">Atender</button>` : ''}</div></td></tr>`;
      }).join('')}</table></div>`;
  },

  /* ---------- BANDEJA / LISTADO ---------- */
  vBandeja() {
    const s = Sesion.actual, pend = BD.visibles().filter(e => Flujo.pendienteDe(e));
    const desc = s.perfil === 'DIST' ? 'Notificaciones en borrador e informes detallados pendientes de su empresa.' : s.perfil === 'TEC' ? 'Expedientes en Etapa 3 (informe de respuesta), Etapa 5 (conclusión) y notificación final; incluye informes vencidos que puede cerrar.' : 'Expedientes remitidos por el área técnica para pronunciamiento jurídico (Etapa 4).';
    App.poner(`<div class="titulo-vista"><div><h1>${s.perfil === 'DIST' ? 'Pendientes de mi empresa' : 'Bandeja de trabajo'}</h1><p>${desc}</p></div></div><section class="tarjeta">${App.tabla(pend)}</section>`);
  },
  vRespuestas() {
    const lista = BD.visibles().filter(e => e.etapa > 6);
    App.poner(`<div class="titulo-vista"><div><h1>Respuestas de ARCONEL</h1><p>Expedientes concluidos con oficio de respuesta notificado a su empresa.</p></div></div>
      <section class="tarjeta"><div class="tabla-env"><table class="tabla"><tr><th>Expediente</th><th>Evento</th><th>Oficio de respuesta</th><th>Resultado</th><th>Recepción</th><th></th></tr>
      ${lista.length ? lista.map(e => { const r = Docs.resultadoFinal(e); return `<tr><td class="mono"><b>${U.esc(e.id)}</b></td><td>${U.dmy(e.e1.fechaOcurrencia)} · ${U.esc(e.e1.elemento)}</td><td>${U.esc(e.ef.numero)}<br><small>${U.dmy(e.ef.fechaEnvio)}</small></td><td>${Vista.est(r.txt, r.cls)}</td><td>${e.ef.acuse ? Vista.est('Recibido ' + U.dmy(e.ef.acuse.f), 'verde') : Vista.est('Pendiente de confirmar', 'ambar')}</td><td><div class="fila"><button class="btn btn-claro btn-chico" onclick="Docs.abrir('oficioResp', BD.obtener('${U.esc(e.id)}'))">Ver oficio</button><button class="btn btn-claro btn-chico" onclick="App.ir('expediente','${U.esc(e.id)}')">Expediente</button></div></td></tr>`; }).join('') : '<tr><td colspan="6" class="vacio">Aún no hay respuestas.</td></tr>'}</table></div></section>`);
  },
  vExpedientes() {
    const s = Sesion.actual, f = App.filtro || {};
    const dists = [...new Set(BD.visibles().map(e => e.dist))].sort();
    App.poner(`<div class="titulo-vista"><div><h1>${s.perfil === 'DIST' ? 'Mis expedientes' : 'Todos los expedientes'}</h1><p>Listado con estado de etapas y cumplimiento de plazos.</p></div>${s.perfil === 'DIST' ? `<button class="btn btn-primario" onclick="App.ir('nuevo')">➕ Registrar incidente</button>` : ''}</div>
      <section class="tarjeta">
        <div class="filtros">
          <input type="text" id="f-q" placeholder="Buscar por expediente, incidente ADMS, instalación, cantón…" value="${U.esc(f.q || '')}">
          <select id="f-dist" ${s.perfil === 'DIST' ? 'disabled' : ''}><option value="">Todas las distribuidoras</option>${dists.map(d => `<option ${f.dist === d ? 'selected' : ''}>${U.esc(d)}</option>`).join('')}</select>
          <select id="f-etapa"><option value="">Todas las etapas</option>${ETAPAS.map(et => `<option value="${et.n}" ${f.etapa == et.n ? 'selected' : ''}>E${et.n} · ${et.corto}</option>`).join('')}<option value="rev" ${f.etapa === 'rev' ? 'selected' : ''}>En revisión ARCONEL (E3–E6)</option><option value="7" ${f.etapa === '7' ? 'selected' : ''}>Concluidos</option></select>
          <select id="f-plazo"><option value="">Todos los plazos</option><option value="fuera" ${f.plazo === 'fuera' ? 'selected' : ''}>Fuera de plazo</option><option value="vencer" ${f.plazo === 'vencer' ? 'selected' : ''}>Por vencer</option><option value="cumple" ${f.plazo === 'cumple' ? 'selected' : ''}>Plazos cumplidos</option></select>
        </div>
        <div id="lista-exp"></div>
      </section>`);
    const aplicar = () => {
      const q = document.getElementById('f-q').value.trim().toLowerCase();
      App.filtro = { q, dist: document.getElementById('f-dist').value, etapa: document.getElementById('f-etapa').value, plazo: document.getElementById('f-plazo').value };
      const F = App.filtro;
      const lista = BD.visibles().filter(e => {
        if (e.etapa === 1 && F.etapa !== '1') return false;
        if (F.dist && e.dist !== F.dist) return false;
        if (F.etapa === 'rev' && !(e.etapa >= 3 && e.etapa <= 6)) return false;
        if (F.etapa && F.etapa !== 'rev' && String(e.etapa) !== F.etapa) return false;
        const p = Plazos.deExpediente(e);
        if (F.plazo === 'fuera' && !Flujo.fueraDePlazo(e)) return false;
        if (F.plazo === 'vencer' && !(p && (p.doc.estado === 'por_vencer' || p.notif.estado === 'por_vencer'))) return false;
        if (F.plazo === 'cumple' && !(p && p.notif.estado === 'cumplido' && p.doc.estado === 'cumplido')) return false;
        if (q) { const t = [e.id, e.dist, e.e1.elemento, e.e1.canton, e.e1.sector, e.e1.subestacion, (e.e1.incidentes || []).map(i => i.adms).join(' '), Flujo.estado(e).txt].join(' ').toLowerCase(); if (!t.includes(q)) return false; }
        return true;
      });
      document.getElementById('lista-exp').innerHTML = `<p class="suave" style="font-size:12px">${lista.length} expediente(s)</p>` + App.tabla(lista);
    };
    ['f-q', 'f-dist', 'f-etapa', 'f-plazo'].forEach(id => document.getElementById(id).addEventListener(id === 'f-q' ? 'input' : 'change', aplicar));
    aplicar();
  },

  /* ---------- DETALLE DEL EXPEDIENTE ---------- */
  pestanaExp: 'resumen',
  vExpediente() {
    const exp = BD.obtener(App.param), s = Sesion.actual;
    if (!exp || (s.perfil === 'DIST' && exp.dist !== s.dist)) { App.poner('<div class="alerta alerta-error">Expediente no encontrado o sin permiso de acceso.</div>'); return; }
    if (exp.etapa === 1) { App.ir('etapa', exp.id); return; }
    const e1 = exp.e1, est = Flujo.estado(exp), tp = TIPOS_EVENTO[e1.tipo] || TIPOS_EVENTO.k;
    const docs = Flujo.documentos(exp), evid = (exp.e2 && exp.e2.evidencias) || [];
    let acciones = `<button class="btn btn-claro" onclick="Docs.abrir('hojaRuta', BD.obtener('${U.esc(exp.id)}'))">🧾 Hoja de ruta</button>`;
    if (Flujo.puedeActuar(exp)) acciones += `<button class="btn btn-azul" onclick="App.ir('etapa','${U.esc(exp.id)}')">▶ Atender etapa ${exp.etapa}: ${U.esc(Flujo.etapa(exp.etapa).corto)}</button>`;
    if (Flujo.puedeCerrarPorVencimiento(exp)) acciones += `<button class="btn btn-rojo" onclick="App.cerrarPorVencimiento('${U.esc(exp.id)}')">Cerrar E2 por vencimiento y pasar a revisión</button>`;
    if (exp.etapa > 6 && s.perfil === 'DIST' && !exp.ef.acuse) acciones += `<button class="btn btn-verde" onclick="App.acusar('${U.esc(exp.id)}')">✔ Confirmar recepción de la respuesta</button>`;
    let banner = '';
    if (exp.etapa > 6) { const r = Docs.resultadoFinal(exp); banner = `<div class="alerta ${r.cls === 'verde' ? 'alerta-ok' : r.cls === 'rojo' ? 'alerta-error' : 'alerta-aviso'}"><span class="ico">📨</span><span><b>Expediente concluido — ${U.esc(r.txt)}.</b> Oficio de respuesta Nro. ${U.esc(exp.ef.numero)} notificado el ${U.dmyhm(exp.ef.fechaEnvio)}, con el informe técnico y el informe jurídico adjuntos. ${exp.ef.acuse ? `Recepción confirmada el ${U.dmyhm(exp.ef.acuse.f)} por ${U.esc(exp.ef.acuse.usuario)}.` : ''} <button class="btn-enlace" onclick="Docs.abrir('oficioResp', BD.obtener('${U.esc(exp.id)}'))">Ver oficio de respuesta</button></span></div>`; }
    else if (exp.devuelto) banner = `<div class="alerta alerta-aviso"><span class="ico">↺</span><span><b>Devuelto a la Etapa 3 por ${exp.devuelto.desde === 4 ? 'la Oficina Jurídica' : 'la conclusión técnica (Etapa 5)'}</b> el ${U.dmyhm(exp.devuelto.f)} · ${U.esc(exp.devuelto.por)}<br>Observaciones: ${U.esc(exp.devuelto.obs)}</span></div>`;
    else if (exp.etapa === 2) { const p = Plazos.deExpediente(exp); banner = p.doc.estado === 'vencido' ? `<div class="alerta alerta-error"><span class="ico">⛔</span><span><b>El término de ${CONFIG.PLAZO_DOCUMENTACION} ${Plazos.unidad()} para presentar el informe detallado venció el ${U.dmy(p.doc.limite)}.</b> Conforme el art. 20.2, si la documentación no se remite en el término, la ARCONEL no tramitará la calificación. ${s.perfil === 'TEC' ? 'Puede cerrar la Etapa 2 y emitir la respuesta.' : 'La distribuidora aún puede remitirlo; quedará registrado como extemporáneo.'}</span></div>` : `<div class="alerta alerta-info"><span class="ico">⏳</span><span>La distribuidora tiene hasta el <b>${U.larga(p.doc.limite, true)}</b> para presentar el informe detallado (quedan ${p.doc.restantes} ${Plazos.unidad()}).</span></div>`; }
    const tabs = [['resumen', 'Resumen'], ['documentos', `Documentos (${docs.length})`], ['evidencias', `Evidencias (${evid.length})`], ['historial', `Historial (${(exp.historial || []).length})`]];
    App.poner(`
      <div class="miga"><button onclick="App.ir('expedientes')">← Expedientes</button></div>
      <div class="titulo-vista"><div><h1 class="mono">${U.esc(exp.id)} ${Vista.est(est.txt, est.cls)} ${exp.casoReal ? Vista.est('Caso real reconstruido (alim. 0527)', 'morado') : ''}</h1><p>${U.esc(U.nombreDist(exp.dist))} · ${tp.lit !== '—' ? 'Literal ' + tp.lit + ') ' : ''}${U.esc(tp.nombre)} · ${U.dmy(e1.fechaOcurrencia)} ${U.esc(e1.horaOcurrencia || '')}</p></div><div class="fila">${acciones}</div></div>
      ${banner}
      <section class="tarjeta"><div class="tarjeta-tit"><h3>Línea de tiempo del expediente</h3><small>Responsable actual: <b>${exp.etapa > 6 ? '— (concluido)' : U.esc(Flujo.etapa(exp.etapa).respTxt)}</b></small></div>${Vista.lineaTiempo(exp)}</section>
      <section class="tarjeta"><div class="tarjeta-tit"><h3>Control de plazos</h3><small>Reg. Nro. ARCONEL 008/24, art. 20.2 · cómputo en ${Plazos.unidad()} (excluye fines de semana y feriados nacionales y locales)</small></div>${Vista.panelPlazos(exp)}</section>
      <section class="tarjeta">
        <div class="pestanas">${tabs.map(([k, t]) => `<button class="pestana ${App.pestanaExp === k ? 'activo' : ''}" onclick="App.pestanaExp='${k}';App.vExpediente()">${t}</button>`).join('')}</div>
        ${App['exp_' + App.pestanaExp](exp)}
      </section>`);
  },
  exp_resumen(exp) {
    const e1 = exp.e1, e3 = exp.e3, e4 = exp.e4, e5 = exp.e5;
    const totalUs = (e1.incidentes || []).reduce((a, i) => a + U.num(i.usuarios), 0);
    let h = `<div class="seccion"><h4>📍 Etapa 1 · Notificación inicial</h4><div class="datos">
      ${Vista.dato('Ocurrencia', `${U.dmy(e1.fechaOcurrencia)} ${U.esc(e1.horaOcurrencia || '')}`)}${Vista.dato('Detección', `${U.dmy(e1.fechaDeteccion)} ${U.esc(e1.horaDeteccion || '')}`)}${Vista.dato('Notificación', U.dmyhm(e1.fechaNotificacion))}${Vista.dato('Oficio', U.esc(e1.oficioNro))}
      ${Vista.dato('Provincia / Cantón', `${U.esc(e1.provincia)} / ${U.esc(e1.canton)}`)}${Vista.dato('Sector', U.esc(e1.sector), 'medio')}${Vista.dato('Coordenadas', U.esc(e1.coordenadas))}
      ${Vista.dato('Instalación', `${U.esc(e1.infraTipo)}: ${U.esc(e1.elemento)} ${e1.codigoElemento ? '(' + U.esc(e1.codigoElemento) + ')' : ''}`, 'medio')}${Vista.dato('Subestación', U.esc(e1.subestacion))}${Vista.dato('Usuarios afectados (total)', totalUs || '—')}
      ${Vista.dato('Notificado por', `${U.esc(e1.notificador.nombre)} — ${U.esc(e1.notificador.cargo)}`, 'medio')}${Vista.dato('Causa preliminar', U.esc(e1.causaPreliminar), 'medio')}
      ${Vista.dato('Descripción preliminar', U.esc(e1.descripcion), 'ancho')}</div>
      <div class="tabla-env mt"><table class="tabla"><tr><th>Incidente ADMS</th><th>Equipo que actuó</th><th>Usuarios afectados</th><th>Duración estimada</th></tr>${(e1.incidentes || []).map(i => `<tr><td class="mono">${U.esc(i.adms)}</td><td>${U.esc(i.equipo || '—')}</td><td>${U.esc(i.usuarios || '—')}</td><td>${i.duracion ? U.duracionTxt(i.duracion) : '—'}</td></tr>`).join('')}</table></div></div>`;
    if (exp.e2 && exp.e2.fechaEnvio) {
      const sin = (exp.e2.incidentes || []).filter(i => !(exp.e2.evidencias || []).some(v => v.incidente === i.adms));
      h += `<div class="seccion"><h4>📑 Etapa 2 · Informe detallado</h4><div class="datos">${Vista.dato('Oficio de remisión', U.esc(exp.e2.oficioNro))}${Vista.dato('Presentado', U.dmyhm(exp.e2.fechaEnvio))}${Vista.dato('Tipificación', U.esc((TIPOS_EVENTO[exp.e2.literal] || TIPOS_EVENTO.k).nombre), 'medio')}${Vista.dato('Causa', U.esc(exp.e2.causa), 'ancho')}${Vista.dato('Declaratoria / autoridad', U.esc(exp.e2.declaratoria), 'ancho')}</div>${sin.length ? `<div class="alerta alerta-aviso mt"><span class="ico">⚠</span><span>Incidentes sin evidencia asociada: <b>${sin.map(i => U.esc(i.adms)).join(', ')}</b></span></div>` : ''}</div>`;
    } else if (exp.e2 && exp.e2.sinInforme) h += `<div class="seccion"><h4>📑 Etapa 2 · Informe detallado</h4><div class="alerta alerta-error"><span class="ico">⛔</span><span>Etapa cerrada por vencimiento del término el ${U.dmyhm(exp.e2.fechaCierre)} por ${U.esc(exp.e2.cerradoPor)}. La distribuidora no presentó documentación probatoria.</span></div></div>`;
    if (e3 && e3.fechaRemision) h += `<div class="seccion"><h4>🛠️ Etapa 3 · Informe de respuesta ARCONEL — ${U.esc(e3.numero)}</h4><div class="tabla-env"><table class="tabla"><tr><th>Incidente</th><th>Resultado técnico</th><th>Análisis</th></tr>${e3.incidentes.map(i => `<tr><td class="mono">${U.esc(i.adms)}</td><td>${Vista.est((RESULTADOS[i.resultado] || {}).corto || '—', (RESULTADOS[i.resultado] || {}).cls)}</td><td style="font-size:12px">${U.esc(i.analisis)}</td></tr>`).join('')}</table></div></div>`;
    if (e4 && e4.fecha) h += `<div class="seccion"><h4>⚖️ Etapa 4 · Pronunciamiento jurídico — ${U.esc(e4.numero)}</h4><p>${Vista.est(e4.decision === 'conforme' ? 'Conforme' : 'Devuelto con observaciones', e4.decision === 'conforme' ? 'verde' : 'ambar')} ${U.esc(e4.decision === 'conforme' ? e4.recomendacion : e4.observaciones)}</p></div>`;
    if (e5 && e5.fecha) h += `<div class="seccion"><h4>🏁 Etapa 5 · Conclusión</h4><p>${Vista.est(e5.decision === 'aprobar' ? 'Respuesta aprobada' : 'Rechazada · requiere correcciones', e5.decision === 'aprobar' ? 'verde' : 'ambar')} ${Vista.est(Docs.resultadoFinal(exp).txt, Docs.resultadoFinal(exp).cls)}</p><p>${U.esc(e5.conclusiones)}</p><small>Registrado por ${U.esc(e5.responsable.nombre)} (${U.esc(e5.responsable.cargo)}) el ${U.dmyhm(e5.fecha)}</small></div>`;
    (exp.revisiones || []).forEach(r => { h += `<div class="seccion"><h4>↺ Devolución registrada (Etapa ${r.desde})</h4><p style="font-size:12.5px">${U.dmyhm(r.f)} · ${U.esc(r.por)}: ${U.esc(r.obs)}</p></div>`; });
    return h;
  },
  exp_documentos(exp) {
    const docs = Flujo.documentos(exp);
    const ico = { notificacion: '📨', remision: '📤', informeDist: '📑', informeTec: '🛠️', informeJur: '⚖️', oficioResp: '📬' };
    const originales = exp.casoReal ? `<div class="seccion mt"><h4>📂 Documentos originales del caso real (PDF de referencia)</h4><p class="ayuda">Se conservan para comparar los documentos dispersos del proceso actual con la estructura consolidada que genera el sistema.</p><div class="docs-lista">${[['01_oficio_notificacion_CENTROSUR-DIDIS-2026-2208-OF.pdf', 'Oficio de notificación (original)'], ['02_oficio_remision_CENTROSUR-DIDIS-2026-2280-OF.pdf', 'Oficio de remisión, fase probatoria (original)'], ['04_informe_evento_INC_11031596663.pdf', 'Informe del evento (original)'], ['07_informacion_meteorologica_y_fotos.pdf', 'Información meteorológica y anexos (original)'], ['08_INF.DZA.2026.104.pdf', 'Informe técnico INF.DZA.2026.104 (original)'], ['09_ARCONEL-DAZ-2026-0215-M.pdf', 'Memorando de remisión a Jurídica (reemplazado por pase electrónico)'], ['10_ARCONEL-DAJPJ-2026-1016-ME.pdf', 'Informe jurídico (original)'], ['11_ARCONEL-CCSE-2026-1078-O.pdf', 'Oficio de respuesta (original)']].map(([f, t]) => `<div class="doc-item"><span class="ico">📄</span><div><b>${t}</b><small class="mono">${f}</small></div><a class="btn btn-claro btn-chico" href="evidencias/caso_0527/${f}" target="_blank" rel="noopener">Abrir PDF</a></div>`).join('')}</div></div>` : '';
    return `<div class="docs-lista">${docs.length ? docs.map(d => `<div class="doc-item"><span class="ico">${ico[d.id]}</span><div><b>${U.esc(d.tipo)}</b><small>Nro. <span class="mono">${U.esc(d.numero || '')}</span> · ${U.dmyhm(d.fecha)} · Etapa ${d.etapa} · ${U.esc(d.emisor)} · Firmado: ${U.esc(d.firma || '—')}</small></div><button class="btn btn-claro btn-chico" onclick="Docs.abrir('${d.id}', BD.obtener('${U.esc(exp.id)}'))">Ver / imprimir</button></div>`).join('') : '<p class="suave">Aún no hay documentos.</p>'}
      <div class="doc-item"><span class="ico">🧾</span><div><b>Hoja de ruta y trazabilidad</b><small>Resumen del expediente, plazos, etapas, documentos e historial</small></div><button class="btn btn-claro btn-chico" onclick="Docs.abrir('hojaRuta', BD.obtener('${U.esc(exp.id)}'))">Ver / imprimir</button></div></div>${originales}`;
  },
  exp_evidencias(exp) {
    const ev = (exp.e2 && exp.e2.evidencias) || [];
    if (!ev.length) return '<p class="suave">No hay evidencias cargadas.</p>';
    return `<div class="galeria">${ev.map(v => App.tarjetaEvidencia(v)).join('')}</div>`;
  },
  tarjetaEvidencia(v, quitar) {
    const t = TIPOS_EVIDENCIA[v.tipo] || TIPOS_EVIDENCIA.otro;
    const mini = v.imagen ? `<div class="mini" style="background-image:url('${v.archivo}')" onclick="App.verImagen('${U.esc(v.archivo)}', '${U.esc(v.nombre).replace(/'/g, '')}')"></div>` : `<div class="mini" onclick="window.open('${U.esc(v.archivo)}','_blank')">${t.ico}</div>`;
    return `<div class="evid">${mini}<div class="inf"><b>${U.esc(v.nombre)}</b><span>${U.esc(t.nombre.split(' (')[0])}${v.toma ? ' · ' + U.esc(v.toma) : ''}</span>${v.incidente ? `<span class="mono">INC. ${U.esc(v.incidente)}</span>` : ''}${v.meta ? `<small>${U.esc(v.meta)}</small>` : ''}${v.temporal ? '<small style="color:#b45309">Archivo disponible solo en esta sesión</small>' : ''}</div>
      <div class="acciones">${v.imagen ? `<button class="btn btn-claro btn-chico" onclick="App.verImagen('${U.esc(v.archivo)}','${U.esc(v.nombre).replace(/'/g, '')}')">Ver</button>` : `<a class="btn btn-claro btn-chico" href="${U.esc(v.archivo)}" target="_blank" rel="noopener">Abrir</a>`}${quitar ? `<button class="btn btn-claro btn-chico" onclick="${quitar}">Quitar</button>` : ''}</div></div>`;
  },
  verImagen(src, pie) { document.getElementById('visor-img-src').src = src; document.getElementById('visor-img-pie').textContent = pie || ''; document.getElementById('visor-img').classList.remove('oculto'); },
  exp_historial(exp) {
    const h = (exp.historial || []).slice().reverse();
    return `<div class="tabla-env"><table class="tabla"><tr><th>Fecha y hora</th><th>Etapa</th><th>Responsable</th><th>Perfil</th><th>Actuación</th></tr>${h.map(x => `<tr><td class="mono" style="white-space:nowrap">${U.dmyhm(x.f)}</td><td>E${x.etapa > 6 ? 'F' : x.etapa}</td><td><b>${U.esc(x.usuario)}</b><br><small>${U.esc(x.cargo || '')}</small></td><td>${x.perfil === 'SYS' ? 'Sistema' : Vista.est(PERFILES[x.perfil].nombre, x.perfil === 'DIST' ? 'gris' : x.perfil === 'TEC' ? 'azul' : 'morado')}</td><td><b>${U.esc(x.accion)}</b>${x.detalle ? `<br><small>${U.esc(x.detalle)}</small>` : ''}</td></tr>`).join('')}</table></div>`;
  },
  async acusar(id) {
    const exp = BD.obtener(id);
    if (!await Vista.confirmar({ titulo: 'Confirmar recepción', html: `<p>Se registrará que <b>${U.esc(U.nombreDist(exp.dist))}</b> recibió el oficio de respuesta <b>${U.esc(exp.ef.numero)}</b> y sus anexos.</p>`, aceptar: 'Confirmar recepción' })) return;
    exp.ef.acuse = { f: U.ahoraISO(), usuario: Sesion.actual.nombre };
    Flujo.registrar(exp, 'Recepción de la respuesta confirmada por la distribuidora', `Oficio Nro. ${exp.ef.numero}`);
    BD.guardar(); Vista.aviso('Recepción confirmada y registrada en el historial.', 'ok'); App.dibujar();
  },
  async cerrarPorVencimiento(id) {
    const exp = BD.obtener(id), p = Plazos.deExpediente(exp);
    const ok = await Vista.confirmar({ titulo: 'Cerrar Etapa 2 por vencimiento', html: `<p>El término para presentar la documentación probatoria venció el <b>${U.dmy(p.doc.limite)}</b> sin que la distribuidora la remitiera.</p><p>El expediente pasará a la <b>Etapa 3</b> para emitir el informe de respuesta (sin documentación probatoria). La distribuidora ya no podrá cargar el informe.</p>`, aceptar: 'Cerrar etapa y continuar', peligro: true });
    if (!ok) return;
    exp.e2 = { sinInforme: true, fechaCierre: U.ahoraISO(), cerradoPor: Sesion.actual.nombre, incidentes: exp.e1.incidentes.map(i => ({ adms: i.adms })), evidencias: [] };
    Flujo.registrar(exp, 'Etapa 2 cerrada por vencimiento del término', `Documentación no presentada hasta el ${U.dmy(p.doc.limite)} (art. 20.2)`);
    exp.etapa = 3;
    BD.guardar(); Vista.aviso('Etapa 2 cerrada. El expediente está en su bandeja para la Etapa 3.', 'ok'); App.ir('etapa', id);
  },

  /* ---------- REPORTES ---------- */
  vReportes() {
    const lista = BD.visibles().filter(e => e.etapa > 1), s = Sesion.actual;
    const filas = lista.map(e => { const p = Plazos.deExpediente(e), r = e.etapa > 6 ? Docs.resultadoFinal(e).txt : ''; return { e, p, r }; });
    const porDist = {};
    lista.forEach(e => { const d = porDist[e.dist] = porDist[e.dist] || { total: 0, fuera: 0, curso: 0, concl: 0, califica: 0 }; d.total++; if (Flujo.fueraDePlazo(e)) d.fuera++; if (e.etapa > 6) { d.concl++; if ((e.e5 || {}).resultado === 'califica') d.califica++; } else d.curso++; });
    App.poner(`<div class="titulo-vista"><div><h1>Reportes y control de plazos</h1><p>Matriz de cumplimiento generada con los datos del sistema. Se puede exportar a Excel (CSV).</p></div>
      <div class="fila"><button class="btn btn-primario" onclick="App.exportarCSV()">⬇ Exportar matriz (CSV / Excel)</button></div></div>
      ${s.perfil !== 'DIST' ? `<section class="tarjeta"><div class="tarjeta-tit"><h3>Resumen por distribuidora</h3></div><div class="tabla-env"><table class="tabla"><tr><th>Distribuidora</th><th>Expedientes</th><th>En curso</th><th>Concluidos</th><th>Calificados FM/CF</th><th>Fuera de plazo</th><th>% cumplimiento de plazos</th></tr>${Object.entries(porDist).map(([d, x]) => `<tr><td><b>${U.esc(d)}</b></td><td>${x.total}</td><td>${x.curso}</td><td>${x.concl}</td><td>${x.califica}</td><td>${x.fuera ? Vista.est(x.fuera, 'rojo') : '0'}</td><td>${Math.round((x.total - x.fuera) / x.total * 100)} %</td></tr>`).join('')}</table></div></section>` : ''}
      <section class="tarjeta"><div class="tarjeta-tit"><h3>Matriz de cumplimiento de plazos</h3><small>Plazos en ${Plazos.unidad()} desde la ocurrencia</small></div>
        <div class="tabla-env"><table class="tabla"><tr><th>Expediente</th><th>Ocurrencia</th><th>Límite notif.</th><th>Notificado</th><th>Estado</th><th>Límite informe</th><th>Presentado</th><th>Estado</th><th>Etapa</th><th>Resultado</th></tr>
        ${filas.map(({ e, p, r }) => `<tr><td class="mono"><button class="btn-enlace" onclick="App.ir('expediente','${U.esc(e.id)}')">${U.esc(e.id)}</button></td><td>${U.dmy(e.e1.fechaOcurrencia)}</td><td>${U.dmy(p.notif.limite)}</td><td>${U.dmy(p.notif.presentado)}</td><td>${Vista.plazoBadge(p.notif)}</td><td>${U.dmy(p.doc.limite)}</td><td>${U.dmy(p.doc.presentado)}</td><td>${Vista.plazoBadge(p.doc)}</td><td>${e.etapa > 6 ? 'Concluido' : 'E' + e.etapa}</td><td>${U.esc(r)}</td></tr>`).join('')}</table></div></section>`);
  },
  exportarCSV() {
    const lista = BD.visibles().filter(e => e.etapa > 1);
    const cab = ['Expediente', 'Distribuidora', 'Tipo (art. 20.1)', 'Fecha ocurrencia', 'Hora', 'Provincia', 'Cantón', 'Instalación', 'Subestación', 'Incidentes ADMS', 'Usuarios afectados', 'Límite notificación', 'Fecha notificación', 'Estado notificación', 'Límite informe', 'Fecha informe', 'Estado informe', 'Etapa', 'Estado', 'Resultado final', 'Oficio respuesta'];
    const filas = lista.map(e => { const p = Plazos.deExpediente(e); return [e.id, U.nombreDist(e.dist), (TIPOS_EVENTO[e.e1.tipo] || TIPOS_EVENTO.k).nombre, U.dmy(e.e1.fechaOcurrencia), e.e1.horaOcurrencia, e.e1.provincia, e.e1.canton, e.e1.elemento, e.e1.subestacion, (e.e1.incidentes || []).map(i => i.adms).join(' / '), (e.e1.incidentes || []).reduce((a, i) => a + U.num(i.usuarios), 0), U.dmy(p.notif.limite), U.dmyhm(p.notif.presentado), p.notif.txt, U.dmy(p.doc.limite), U.dmyhm(p.doc.presentado), p.doc.txt, e.etapa > 6 ? 'Concluido' : 'E' + e.etapa, Flujo.estado(e).txt, e.etapa > 6 ? Docs.resultadoFinal(e).txt : '', (e.ef || {}).numero || '']; });
    const csv = '﻿' + [cab].concat(filas).map(f => f.map(v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `Matriz_plazos_ARCONEL_${U.hoyISO()}.csv`; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 300);
    Vista.aviso(`Matriz exportada (${filas.length} expedientes). Ábrala con Excel.`, 'ok');
  },

  /* ---------- AYUDA ---------- */
  vAyuda() {
    const detalle = {
      1: ['Registra fecha/hora de ocurrencia y detección, ubicación, instalación, tipo (art. 20.1), incidentes ADMS, usuarios y duración.', 'El sistema asigna el número de expediente y la fecha y hora de notificación.', 'Genera y firma el <b>oficio de notificación</b>.', `Plazo: ${CONFIG.PLAZO_NOTIFICACION} ${Plazos.unidad()}.`],
      2: ['Formulario por pestañas: antecedentes, cronología, causa y tipificación, afectación por incidente, acciones, evidencias.', 'Genera <b>2 documentos</b>: oficio de remisión e informe técnico detallado.', 'Verifica las evidencias obligatorias y avisa si algún incidente no tiene sustento.', `Plazo: ${CONFIG.PLAZO_DOCUMENTACION} ${Plazos.unidad()}.`],
      3: ['Consulta la notificación, el informe y las evidencias.', 'Plazos verificados de forma automática; verificación documental por tipo.', 'Análisis y resultado por incidente; conclusiones y recomendaciones.', 'Genera el <b>informe técnico de respuesta</b> y lo remite a Jurídica con un <b>pase electrónico</b> (reemplaza al memorando).'],
      4: ['Antecedentes y pronunciamiento técnico cargados de forma automática.', 'Selección de la base normativa aplicable.', 'Análisis jurídico: <b>conforme</b> o <b>devolver con observaciones</b> (regresa a la Etapa 3).', 'Genera el <b>informe jurídico</b>.'],
      5: ['Revisa los informes técnico y jurídico.', 'Registra la decisión final: aprobar la respuesta o rechazarla y pedir correcciones.', 'Define el resultado: califica, no califica o califica parcialmente.', 'Deja registro del responsable y de la fecha.'],
      6: ['Genera el <b>oficio de respuesta</b>, que identifica el expediente, la empresa, el incidente y los documentos.', 'Adjunta el informe técnico y el informe jurídico.', 'Registra la fecha de envío y marca el expediente como <b>concluido</b>.', 'La distribuidora confirma la recepción.']
    };
    App.poner(`<div class="titulo-vista"><div><h1>Proceso y ayuda</h1><p>Cinco etapas principales y la notificación final · Reg. Nro. ARCONEL 008/24, art. 20.</p></div></div>
      <section class="tarjeta"><div class="tarjeta-tit"><h3>Etapas, responsables y documentos</h3></div>
        <div class="flujo-ayuda">${ETAPAS.map(et => `<div class="paso"><h4><span class="n">${et.n}</span>${U.esc(et.nombre)}</h4><small><b>Responsable:</b> ${U.esc(et.respTxt)} · <b>Produce:</b> ${U.esc(et.producto)}</small><ul>${detalle[et.n].map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div></section>
      <section class="tarjeta"><div class="tarjeta-tit"><h3>Guion sugerido para la demostración</h3><small>Use el «Panel de demostración» (abajo a la izquierda) para cambiar de usuario sin cerrar sesión</small></div>
        <ol style="font-size:13px;line-height:1.8;margin:0;padding-left:20px">
          <li>Ingrese como <b>CENTROSUR</b> (centrosur_cf / CfCentrosur2026!). Revise el panel, las alertas de plazo y el caso real <span class="mono">CENTROSUR-CF-2026-0001</span> (concluido, con sus documentos).</li>
          <li><b>Registrar incidente</b>: use «Cargar datos de ejemplo», revise la vista previa del oficio y pulse «Firmar y notificar». Se asignan el número de expediente y la fecha de notificación.</li>
          <li>En el expediente creado, <b>Atender etapa 2</b>: complete o cargue el ejemplo, adjunte las evidencias de ejemplo y remita (genera el oficio de remisión y el informe detallado).</li>
          <li>Cambie al <b>Técnico ARCONEL</b>: en la bandeja, atienda la Etapa 3 (verificación de plazos y documentos, análisis por incidente) y remita a Jurídica.</li>
          <li>Cambie al <b>Jurídico ARCONEL</b>: emita el pronunciamiento. Puede probar «devolver con observaciones» para ver el regreso a la Etapa 3.</li>
          <li>Vuelva al <b>Técnico</b>: registre la conclusión (Etapa 5) y genere y notifique el <b>oficio de respuesta</b>.</li>
          <li>Vuelva a <b>CENTROSUR</b>: en «Respuestas de ARCONEL» abra el oficio y los anexos y confirme la recepción. Revise la <b>hoja de ruta</b>.</li>
        </ol></section>
      <section class="tarjeta"><div class="tarjeta-tit"><h3>Diagrama de flujo del proceso (material del prototipo v20)</h3></div><video class="video-flujo" src="assets/diagrama_flujo.mp4" controls muted loop playsinline preload="metadata"></video></section>
      <section class="tarjeta"><div class="tarjeta-tit"><h3>Base normativa</h3><a href="${CONFIG.ENLACE_REG_008}" target="_blank" rel="noopener" class="btn btn-claro btn-chico">Regulación ARCONEL 008/24 ↗</a></div>
        <p><b>Art. 20.1</b> — ${U.esc(NORMA.art20_1)}</p><p><b>Art. 20.2</b> — ${U.esc(NORMA.art20_2)}</p><p><b>Reg. 009/24, num. 13.3</b> — ${U.esc(NORMA.art13_3)}</p>
        <div class="alerta alerta-info"><span class="ico">ℹ</span><span>Plazos calculados en <b>${Plazos.unidad()}</b>, contados desde el día siguiente a la ocurrencia y sin fines de semana ni feriados nacionales y locales de 2026. El criterio se puede cambiar en el Panel de demostración.</span></div></section>`);
  },

  /* ---------- PANEL DE DEMOSTRACIÓN ---------- */
  panelDemo() {
    const p = document.getElementById('panel-demo');
    if (!p.classList.contains('oculto')) { p.classList.add('oculto'); return; }
    const s = Sesion.actual;
    const btnU = (txt, js, activo) => `<button class="btn ${activo ? 'btn-azul' : 'btn-claro'} btn-chico" onclick="${js}">${txt}</button>`;
    p.innerHTML = `<div class="fila entre"><h4>⚙ Panel de demostración</h4><button class="btn-enlace" onclick="document.getElementById('panel-demo').classList.add('oculto')">cerrar</button></div>
      <p class="ayuda">Cambiar de usuario (inicio de sesión simulado):</p>
      <div class="usuarios-demo">
        ${btnU('🏢 Distribuidora · CENTROSUR', "App.entrar(Sesion.paraDistribuidora('CENTROSUR'))", s && s.dist === 'CENTROSUR')}
        ${btnU('🏢 Distribuidora · EMELNORTE', "App.entrar(Sesion.paraDistribuidora('EMELNORTE'))", s && s.dist === 'EMELNORTE')}
        ${btnU('🛠️ Técnico ARCONEL', "App.entrar(Sesion.paraArconel('tecnico.arconel'))", s && s.perfil === 'TEC')}
        ${btnU('⚖️ Jurídico ARCONEL', "App.entrar(Sesion.paraArconel('juridico.arconel'))", s && s.perfil === 'JUR')}
      </div>
      <p class="ayuda">Fecha del sistema: <b>${U.dmy(U.hoyISO())}</b> ${U.desfase() ? `(desfase ${U.desfase()} días)` : '(real)'}</p>
      <div class="fila" style="margin-bottom:10px">${btnU('−1 día', 'App.desfasar(-1)')}${btnU('+1 día', 'App.desfasar(1)')}${btnU('+5 días', 'App.desfasar(5)')}${btnU('Hoy real', 'App.desfasar(0, true)')}</div>
      <p class="ayuda">Cómputo de plazos:</p>
      <div class="fila" style="margin-bottom:10px">${btnU('Días hábiles (norma)', "App.tipoPlazo('habiles')", CONFIG.TIPO_PLAZO === 'habiles')}${btnU('Días calendario', "App.tipoPlazo('calendario')", CONFIG.TIPO_PLAZO === 'calendario')}</div>
      <button class="btn btn-rojo btn-chico" onclick="App.restablecer()">↺ Restablecer datos de demostración</button>`;
    p.classList.remove('oculto');
  },
  desfasar(n, reset) {
    const v = reset ? 0 : U.desfase() + n;
    localStorage.setItem(CONFIG.CLAVE_DESFASE, String(v));
    document.getElementById('panel-demo').classList.add('oculto');
    Vista.aviso(`Fecha del sistema: ${U.dmy(U.hoyISO())}${v ? ' (simulada)' : ''}. Plazos y alertas recalculados.`, 'ok');
    Sesion.actual ? App.dibujar() : App.login(); App.panelDemo();
  },
  tipoPlazo(t) {
    CONFIG.TIPO_PLAZO = t; localStorage.setItem('arconel_proto_tipo_plazo', t);
    document.getElementById('panel-demo').classList.add('oculto');
    Vista.aviso(`Plazos calculados en ${Plazos.unidad()}.`, 'ok');
    Sesion.actual ? App.dibujar() : App.login(); App.panelDemo();
  },
  async restablecer() {
    if (!await Vista.confirmar({ titulo: 'Restablecer datos', html: '<p>Se eliminarán los expedientes creados en esta demostración y se volverán a cargar los datos iniciales (caso real y casos de ejemplo).</p>', aceptar: 'Restablecer', peligro: true })) return;
    localStorage.removeItem(CONFIG.CLAVE_DESFASE);
    BD.restablecer();
    document.getElementById('panel-demo').classList.add('oculto');
    Vista.aviso('Datos de demostración restablecidos.', 'ok');
    Sesion.actual ? App.ir('inicio') : App.login();
  }
};
