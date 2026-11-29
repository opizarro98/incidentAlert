/* =====================================================================
   DOCUMENTOS INSTITUCIONALES
   Seis documentos formales + hoja de ruta, generados a partir del mismo
   expediente (una sola fuente de datos → sin transcripciones ni errores).
     1. Oficio de notificación ............ Distribuidora · Etapa 1
     2. Oficio de remisión ................ Distribuidora · Etapa 2
     3. Informe técnico detallado ......... Distribuidora · Etapa 2
     4. Informe técnico de respuesta ...... ARCONEL técnico · Etapa 3
     5. Informe jurídico .................. ARCONEL jurídico · Etapa 4
     6. Oficio de respuesta ............... ARCONEL · Notificación final
     +  Hoja de ruta del expediente (trazabilidad)
   ===================================================================== */

const DOC_CSS = `
.hoja{background:#fff;width:794px;max-width:100%;min-height:1060px;margin:0 auto 18px;padding:0 0 26px;box-shadow:0 6px 24px rgba(15,23,42,.22);position:relative;font-family:"Times New Roman",Times,serif;font-size:14px;line-height:1.45;color:#111;overflow:hidden}
.hoja .enc-img{display:block;width:100%;height:auto}
.hoja .enc-texto{margin:28px 70px 6px 90px;border-bottom:2px solid #0B2545;padding-bottom:6px;font-family:Arial,sans-serif;font-weight:700;color:#0B2545;font-size:15px;text-align:center}
.hoja .enc-arconel{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:18px 60px 4px 80px;border-bottom:2px solid #0B2545;padding-bottom:8px}
.hoja .enc-arconel img{height:58px}
.hoja .enc-arconel div{text-align:right;font-family:Arial,sans-serif;font-size:10.5px;color:#334155;line-height:1.35}
.hoja .enc-arconel b{color:#0B2545;font-size:11px}
.hoja .pie-img{display:block;width:100%;margin-top:26px}
.hoja .cuerpo{padding:12px 70px 0 90px;position:relative;z-index:1}
.hoja p{margin:0 0 10px;text-align:justify}
.hoja .der{text-align:right;font-weight:700;margin:0}
.hoja .titulo-doc{text-align:center;font-weight:700;font-size:15px;margin:6px 0 4px;text-transform:uppercase;color:#0B2545}
.hoja .subtitulo-doc{text-align:center;font-size:12.5px;margin:0 0 14px;color:#334155}
.hoja h5{font-size:13.5px;margin:16px 0 6px;color:#0B2545;text-transform:uppercase;border-bottom:1px solid #94a3b8;padding-bottom:2px}
.hoja h6{font-size:13px;margin:10px 0 4px}
.hoja table.dt{width:100%;border-collapse:collapse;font-size:12px;margin:4px 0 12px;font-family:Arial,sans-serif}
.hoja table.dt th{background:#0B2545;color:#fff;padding:4px 6px;border:1px solid #475569;text-align:left;font-weight:700}
.hoja table.dt td{border:1px solid #64748b;padding:4px 6px;vertical-align:top}
.hoja table.dt td.k{background:#f1f5f9;font-weight:700;width:34%}
.hoja .cita{font-style:italic;margin:0 0 10px 26px}
.hoja .memo{display:grid;grid-template-columns:90px 1fr;gap:2px 8px;margin:10px 0 16px}
.hoja .memo b{font-weight:700}
.hoja .firmas{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:14px;font-family:Arial,sans-serif;font-size:11px}
.hoja .firma{margin-top:22px;font-family:Arial,sans-serif}
.hoja .firma-caja{display:flex;align-items:center;gap:10px;border:1px solid #94a3b8;border-radius:6px;padding:6px 8px;width:max-content;max-width:100%;background:#f8fafc}
.hoja .firma-caja svg{width:52px;height:52px;flex-shrink:0}
.hoja .firma-caja small{display:block;font-size:9px;color:#475569;line-height:1.3}
.hoja .firma-caja b{font-size:11px;color:#0B2545}
.hoja .firma-pend{border:1px dashed #b91c1c;color:#b91c1c;padding:10px 12px;font-size:11px;border-radius:6px;width:max-content}
.hoja .firma-nombre{font-weight:700;margin:6px 0 0;font-family:"Times New Roman",serif;font-size:14px}
.hoja .firma-cargo{margin:0;font-family:"Times New Roman",serif;font-size:14px}
.hoja .borrador{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2}
.hoja .borrador span{transform:rotate(-32deg);font-size:120px;font-weight:800;color:rgba(220,38,38,.09);letter-spacing:14px;font-family:Arial,sans-serif}
.hoja .fotos{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:6px 0 12px}
.hoja .fotos figure{margin:0;border:1px solid #94a3b8;padding:4px;font-family:Arial,sans-serif;font-size:9.5px;break-inside:avoid}
.hoja .fotos img{width:100%;height:140px;object-fit:cover;display:block}
.hoja .nota-sistema{margin:22px 70px 0 90px;border-top:1px solid #cbd5e1;padding-top:6px;font-family:Arial,sans-serif;font-size:9.5px;color:#64748b;display:flex;justify-content:space-between;gap:10px}
.hoja .resaltado{background:#fef9c3;padding:0 3px}
.hoja .alerta-doc{border:1px solid #b91c1c;background:#fef2f2;color:#7f1d1d;font-family:Arial,sans-serif;font-size:11.5px;padding:6px 9px;border-radius:5px;margin:0 0 10px}
.hoja ol,.hoja ul{margin:0 0 10px;padding-left:22px}
.hoja li{margin-bottom:3px;text-align:justify}
@page{size:A4;margin:10mm}
@media print{body{background:#fff;margin:0}.hoja{box-shadow:none;width:auto;min-height:0;margin:0}.no-imprimir{display:none}}
`;

const Docs = {
  actual: null,

  /* ---------- utilidades de composición ---------- */
  t(s) { return U.esc(s).replace(/\n/g, '<br>'); },
  base() { return location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, ''); },

  encDist(abbr) {
    const m = typeof MEMBRETES !== 'undefined' && MEMBRETES[abbr];
    if (m && m.head) return `<img class="enc-img" src="${m.head}" alt="Membrete ${U.esc(abbr)}">`;
    return `<div class="enc-texto">${U.esc(U.nombreDist(abbr))}</div>`;
  },
  pieDist(abbr) {
    const m = typeof MEMBRETES !== 'undefined' && MEMBRETES[abbr];
    return (m && m.foot) ? `<img class="pie-img" src="${m.foot}" alt="Pie de página">` : '';
  },
  encArconel(unidad) {
    return `<div class="enc-arconel"><img src="assets/banner_arconel.png" alt="ARCONEL"><div><b>AGENCIA DE REGULACIÓN Y CONTROL DE ELECTRICIDAD</b><br>${U.esc(unidad)}<br>Sistema de Notificación y Control de Incidentes</div></div>`;
  },
  marca(borrador) { return borrador ? '<div class="borrador"><span>BORRADOR</span></div>' : ''; },
  notaSistema(exp, txt) {
    const id = String(exp.id || '').startsWith('BOR-') ? '(número por asignar)' : exp.id;
    return `<div class="nota-sistema"><span>Expediente ${U.esc(id)} · ${U.esc(txt || '')}</span><span>Generado por el Sistema de Notificación y Control de Incidentes — ARCONEL (prototipo)</span></div>`;
  },
  /** Código gráfico tipo QR (simulado, determinístico a partir del texto) */
  qr(seed) {
    let h = 2166136261; for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    const n = 13; let r = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const borde = (x < 3 && y < 3) || (x > n - 4 && y < 3) || (x < 3 && y > n - 4);
      h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
      if (borde ? !(x % 2 === 1 && y % 2 === 1 && (x === 1 || x === n - 2) && (y === 1 || y === n - 2)) : (h & 1)) r += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
    return `<svg viewBox="0 0 ${n} ${n}" fill="#0B2545" shape-rendering="crispEdges">${r}</svg>`;
  },
  firma(p, fecha, firmado, sinNombre) {
    if (!p || !p.nombre) p = { nombre: '[Nombre del firmante]', cargo: '[Cargo]' };
    const caja = firmado
      ? `<div class="firma-caja">${Docs.qr(p.nombre + (fecha || ''))}<div><small>Firmado electrónicamente por:</small><b>${U.esc(p.nombre.toUpperCase())}</b><small>${U.dmyhm(fecha)} · firma simulada (prototipo)</small></div></div>`
      : `<div class="firma-pend">Pendiente de firma electrónica</div>`;
    return `<div class="firma">${caja}${sinNombre ? '' : `<p class="firma-nombre">${U.esc(p.nombre)}</p><p class="firma-cargo">${U.esc(p.cargo || '')}</p>`}</div>`;
  },
  destinatarioArconel() {
    const d = CONFIG.DESTINATARIO_ARCONEL;
    return `<p style="margin:0 0 20px;text-align:left">${U.esc(d[0])}<br>${U.esc(d[1])}<br><b>${U.esc(d[2])}</b><br><b>${U.esc(d[3])}</b><br>${U.esc(d[4])}</p>`;
  },
  elementoTxt(e1) {
    const el = e1.elemento || '[instalación]';
    return /^(alimentador|l[ií]nea|subestaci)/i.test(el) ? el.charAt(0).toLowerCase() + el.slice(1) : `${(e1.infraTipo || 'elemento').toLowerCase()} ${el}`;
  },
  provinciaTxt(p) { return ({ Azuay: 'del Azuay', Cañar: 'del Cañar', Carchi: 'del Carchi', Guayas: 'del Guayas', Oro: 'de El Oro' })[p] || `de ${p || '—'}`; },
  incidentesTxt(e1) { const l = (e1.incidentes || []).map(i => i.adms).filter(Boolean); return l.length ? l.join(', ') : '[sin número ADMS]'; },
  resultadoFinal(exp) {
    const r = (exp.e5 || {}).resultado;
    return r === 'parcial' ? { txt: 'Califica parcialmente', cls: 'ambar' } : (RESULTADOS[r] || { txt: '—', cls: 'gris' });
  },
  num(v, falta) { return v ? U.esc(v) : `<span class="resaltado">${falta || '(se asigna al enviar)'}</span>`; },

  /* ---------- 1. OFICIO DE NOTIFICACIÓN (Etapa 1) ---------- */
  notificacion(exp, borrador) {
    const e1 = exp.e1, n = e1.notificador || {};
    const tipo = TIPOS_EVENTO[e1.tipo] || TIPOS_EVENTO.k;
    const fNotif = e1.fechaNotificacion || U.ahoraISO();
    const limDoc = e1.fechaOcurrencia ? Plazos.sumar(e1.fechaOcurrencia, CONFIG.PLAZO_DOCUMENTACION, e1.canton) : null;
    const plural = (e1.incidentes || []).length > 1;
    const filas = (e1.incidentes || []).map((i, k) => `<tr><td>${k + 1}</td><td>${U.esc(i.adms)}</td><td>${U.dmy(e1.fechaOcurrencia)}</td><td>${U.esc(e1.horaOcurrencia || '')}</td><td>${U.esc(e1.elemento || '')}</td><td>${U.esc(i.equipo || '—')}</td><td>${U.esc(e1.subestacion || '—')}</td><td style="text-align:center">${U.esc(i.usuarios || '—')}</td><td>${i.duracion ? U.duracionTxt(i.duracion) : '—'}</td></tr>`).join('');
    const p1 = n.resolucion
      ? `En ejercicio de las facultades delegadas mediante ${U.esc(n.resolucion)}, en mi calidad de ${U.esc(n.cargo || '[cargo]')}, le comunico que:`
      : `En mi calidad de ${U.esc(n.cargo || '[cargo]')} de la ${U.esc(U.nombreDist(exp.dist))}, le comunico que:`;
    return `${Docs.marca(borrador)}${Docs.encDist(exp.dist)}<div class="cuerpo">
      <p class="der">Oficio Nro. ${Docs.num(e1.oficioNro)}</p>
      <p class="der" style="margin-bottom:22px">${U.esc(n.ciudad || U.ciudadDist(exp.dist))}, ${U.larga(fNotif)}</p>
      <p><b>Asunto:</b> FASE NOTIFICACIÓN: Evento de fuerza mayor o caso fortuito ocurrido el ${U.larga(e1.fechaOcurrencia)}, en el ${U.esc(Docs.elementoTxt(e1))}.</p>
      ${Docs.destinatarioArconel()}
      <p>De mi consideración:</p>
      <p>${p1}</p>
      <p>De conformidad con lo establecido en la Regulación Nro. ARCONEL 008/24, «Distribución y comercialización de energía eléctrica», artículo 20.2, Procedimiento para la declaración; y la Regulación Nro. ARCONEL 009/24, «Calidad del servicio de distribución y comercialización de energía eléctrica», numeral 13.3, Interrupciones a ser consideradas, que en la parte pertinente indica:</p>
      <p class="cita">«${U.esc(NORMA.art13_3)}»</p>
      <p>Hago de su conocimiento que el ${U.larga(e1.fechaOcurrencia, true)}, aproximadamente a las ${U.esc(e1.horaOcurrencia || '--:--')}, se ${plural ? 'generaron los incidentes' : 'generó el incidente'} identificado${plural ? 's' : ''} en el sistema ADMS con ${plural ? 'los números' : 'el número'} ${U.esc(Docs.incidentesTxt(e1))}, que afectó el suministro de energía eléctrica en ${U.esc(e1.sector || '[sector]')}, cantón ${U.esc(e1.canton || '')}, provincia ${U.esc(Docs.provinciaTxt(e1.provincia))}. La instalación afectada corresponde al ${U.esc(Docs.elementoTxt(e1))}${e1.subestacion ? ', asociado a la ' + U.esc(e1.subestacion) : ''}${e1.referencia ? ' (' + U.esc(e1.referencia) + ')' : ''}. El evento fue detectado el ${U.dmy(e1.fechaDeteccion)} a las ${U.esc(e1.horaDeteccion || '--:--')}.</p>
      <p><b>Descripción preliminar:</b> ${Docs.t(e1.descripcion || '')}</p>
      <p><b>Causa preliminar:</b> ${Docs.t(e1.causaPreliminar || 'En investigación.')}</p>
      <p>La afectación registrada se detalla a continuación:</p>
      <table class="dt"><tr><th>Ítem</th><th>Incidente ADMS</th><th>Fecha</th><th>Hora</th><th>Instalación</th><th>Equipo que actuó</th><th>Subestación</th><th>Usuarios afectados</th><th>Duración estimada</th></tr>${filas}</table>
      <p>Considerando que el origen del evento estaría relacionado con ${U.esc(tipo.origen)}${tipo.lit !== '—' ? ` (literal ${tipo.lit}) del artículo 20.1 de la Regulación Nro. ARCONEL 008/24)` : ''}, agradeceré disponer el análisis de este pedido para que ${plural ? 'los incidentes descritos sean calificados' : 'el incidente descrito sea calificado'} como evento de fuerza mayor o caso fortuito. Dentro del término establecido${limDoc ? ` (hasta el ${U.dmy(limDoc)})` : ''} haremos llegar la documentación probatoria.</p>
      <p>Con sentimientos de distinguida consideración.</p>
      <p style="margin:0">Atentamente,</p>
      ${Docs.firma(n, fNotif, !borrador)}
      <p style="font-size:11.5px;margin-top:14px;font-family:Arial,sans-serif">Contacto: ${U.esc(n.correo || '—')} · ${U.esc(n.telefono || '—')}</p>
    </div>${Docs.notaSistema(exp, 'Oficio de notificación · Etapa 1')}${Docs.pieDist(exp.dist)}`;
  },

  /* ---------- 2. OFICIO DE REMISIÓN (Etapa 2) ---------- */
  remision(exp, borrador) {
    const e1 = exp.e1, e2 = exp.e2 || {}, n = e1.notificador || {};
    const f = e2.fechaEnvio || U.ahoraISO();
    const anexos = [`Informe técnico detallado del incidente Nro. ${e2.informeNro || '(se asigna al enviar)'}`]
      .concat((e2.evidencias || []).map(v => `${(TIPOS_EVIDENCIA[v.tipo] || TIPOS_EVIDENCIA.otro).nombre.split(' (')[0]}: ${v.nombre}${v.incidente ? ' (INC. ' + v.incidente + ')' : ''}`));
    return `${Docs.marca(borrador)}${Docs.encDist(exp.dist)}<div class="cuerpo">
      <p class="der">Oficio Nro. ${Docs.num(e2.oficioNro)}</p>
      <p class="der" style="margin-bottom:22px">${U.esc(n.ciudad || U.ciudadDist(exp.dist))}, ${U.larga(f)}</p>
      <p><b>Asunto:</b> FASE PROBATORIA: Evento de fuerza mayor o caso fortuito ocurrido el ${U.larga(e1.fechaOcurrencia, true)}, ${U.esc(Docs.elementoTxt(e1))}.</p>
      ${Docs.destinatarioArconel()}
      <p>De mi consideración:</p>
      <p>Como alcance al Oficio Nro. ${U.esc(e1.oficioNro)} de ${U.larga(e1.fechaNotificacion)}, mediante el cual se notificó el evento de fuerza mayor o caso fortuito ocurrido el ${U.larga(e1.fechaOcurrencia)} en el ${U.esc(Docs.elementoTxt(e1))} (incidente${(e1.incidentes || []).length > 1 ? 's' : ''} ADMS ${U.esc(Docs.incidentesTxt(e1))}), y en cumplimiento del artículo 20.2 de la Regulación Nro. ARCONEL 008/24, remito el informe técnico detallado y la documentación probatoria que se detalla en los anexos.</p>
      <p>Con los antecedentes expuestos, solicito comedidamente emitir el pronunciamiento respecto del pedido de calificación del evento como fuerza mayor o caso fortuito.</p>
      <p>Con sentimientos de distinguida consideración.</p>
      <p style="margin:0">Atentamente,</p>
      ${Docs.firma(n, f, !borrador)}
      <h6 style="margin-top:18px">Anexos:</h6>
      <ol style="font-size:12.5px">${anexos.map(a => `<li>${U.esc(a)}</li>`).join('')}</ol>
      <p style="font-size:11px;color:#475569;font-family:Arial,sans-serif">El oficio de notificación ya consta en el expediente ${U.esc(exp.id)}; no es necesario adjuntarlo nuevamente.</p>
    </div>${Docs.notaSistema(exp, 'Oficio de remisión · Etapa 2')}${Docs.pieDist(exp.dist)}`;
  },

  /* ---------- 3. INFORME TÉCNICO DETALLADO (Etapa 2) ---------- */
  informeDist(exp, borrador) {
    const e1 = exp.e1, e2 = exp.e2 || {};
    const tipo = TIPOS_EVENTO[e2.literal || e1.tipo] || TIPOS_EVENTO.k;
    const f = e2.fechaEnvio || U.ahoraISO();
    const crono = (e2.cronologia || []).map(c => `<tr><td style="white-space:nowrap">${U.dmyhm(c.f)}</td><td>${U.esc(c.h)}</td></tr>`).join('') || '<tr><td colspan="2">—</td></tr>';
    const inc = (e2.incidentes || []).map(i => {
      const dur = U.minutosEntre(i.inicio, i.fin);
      return `<tr><td>${U.esc(i.adms)}</td><td>${U.dmyhm(i.inicio)}</td><td>${U.dmyhm(i.fin)}</td><td>${U.duracionTxt(dur)}</td><td style="text-align:center">${U.esc(i.clientes || '—')}</td><td>${U.esc(i.equipo || '—')}</td><td>${U.esc([i.posteIni, i.posteFin].filter(Boolean).join(' – ') || '—')}</td><td>${U.esc(i.coordenadas || '—')}</td></tr>${i.tramo ? `<tr><td colspan="8" style="background:#f8fafc;font-size:11px">Tramo / observación: ${U.esc(i.tramo)}</td></tr>` : ''}`;
    }).join('');
    const sinSustento = (e2.incidentes || []).filter(i => !(e2.evidencias || []).some(v => v.incidente === i.adms));
    const fotos = (e2.evidencias || []).filter(v => v.imagen && v.tipo === 'foto');
    const otrasImg = (e2.evidencias || []).filter(v => v.imagen && v.tipo !== 'foto');
    const anexos = (e2.evidencias || []).map((v, k) => `<tr><td>${k + 1}</td><td>${U.esc((TIPOS_EVIDENCIA[v.tipo] || TIPOS_EVIDENCIA.otro).nombre)}</td><td>${U.esc(v.nombre)}</td><td>${U.esc(v.incidente || 'General')}</td></tr>`).join('');
    const fig = v => `<figure><img src="${U.esc(v.archivo)}" alt=""><div><b>${U.esc(v.nombre)}</b><br>${U.esc(v.toma ? 'Toma: ' + v.toma : '')}${v.meta ? '<br>' + U.esc(v.meta) : ''}</div></figure>`;
    return `${Docs.marca(borrador)}${Docs.encDist(exp.dist)}<div class="cuerpo">
      <p class="titulo-doc">Informe técnico detallado del incidente</p>
      <p class="subtitulo-doc">Solicitud de calificación de evento de fuerza mayor o caso fortuito · Reg. Nro. ARCONEL 008/24, art. 20.3<br>Informe Nro. ${Docs.num(e2.informeNro)} · ${U.larga(f)}</p>
      <h5>1. Datos generales</h5>
      <table class="dt">
        <tr><td class="k">Empresa distribuidora</td><td>${U.esc(U.nombreDist(exp.dist))}</td></tr>
        <tr><td class="k">Expediente ARCONEL</td><td>${U.esc(exp.id)}</td></tr>
        <tr><td class="k">Fecha y hora de ocurrencia</td><td>${U.dmy(e1.fechaOcurrencia)} ${U.esc(e1.horaOcurrencia || '')}</td></tr>
        <tr><td class="k">Fecha y hora de detección</td><td>${U.dmy(e1.fechaDeteccion)} ${U.esc(e1.horaDeteccion || '')}</td></tr>
        <tr><td class="k">Ubicación</td><td>${U.esc(e1.sector || '')}, cantón ${U.esc(e1.canton || '')}, provincia ${U.esc(Docs.provinciaTxt(e1.provincia))}${e1.coordenadas ? ' · ' + U.esc(e1.coordenadas) : ''}</td></tr>
        <tr><td class="k">Instalación afectada</td><td>${U.esc(e1.infraTipo || '')}: ${U.esc(e1.elemento || '')}${e1.codigoElemento ? ' (' + U.esc(e1.codigoElemento) + ')' : ''} · ${U.esc(e1.subestacion || '')}</td></tr>
        <tr><td class="k">Tipificación (art. 20.1)</td><td>${tipo.lit !== '—' ? 'Literal ' + tipo.lit + ') ' : ''}${U.esc(tipo.nombre)}</td></tr>
        <tr><td class="k">Oficio de notificación</td><td>${U.esc(e1.oficioNro || '')} de ${U.dmy(e1.fechaNotificacion)}</td></tr>
      </table>
      <h5>2. Antecedentes</h5><p>${Docs.t(e2.antecedentes || '')}</p>
      <h5>3. Descripción cronológica del evento</h5>
      <table class="dt"><tr><th style="width:130px">Fecha y hora</th><th>Hecho</th></tr>${crono}</table>
      <h5>4. Causas del evento y justificación</h5>
      <p>${Docs.t(e2.causa || '')}</p>
      <p><b>Imprevisibilidad / irresistibilidad:</b> ${Docs.t(e2.justificacion || '')}</p>
      <p><b>Declaratoria o pronunciamiento de autoridad competente:</b> ${Docs.t(e2.declaratoria || 'No aplica / no se dispone.')}</p>
      <h5>5. Afectación por incidente</h5>
      <table class="dt"><tr><th>Incidente</th><th>Inicio</th><th>Restitución</th><th>Duración</th><th>Usuarios</th><th>Equipo que actuó</th><th>Postes</th><th>Coordenadas</th></tr>${inc}</table>
      <p><b>Alcance geográfico y de la red:</b> ${Docs.t(e2.alcance || '')}</p>
      ${sinSustento.length ? `<div class="alerta-doc">Atención: los incidentes ${sinSustento.map(i => U.esc(i.adms)).join(', ')} no tienen evidencia asociada.</div>` : ''}
      <h5>6. Acciones ejecutadas para la reposición del servicio</h5><p>${Docs.t(e2.acciones || '')}</p>
      <h5>7. Conclusiones y petición</h5><p>${Docs.t(e2.conclusiones || '')}</p>
      <h5>8. Registro fotográfico</h5>
      ${fotos.length ? `<div class="fotos">${fotos.map(fig).join('')}</div>` : '<p>No se incluyen fotografías en formato de imagen.</p>'}
      ${otrasImg.length ? `<h6>Mapas, esquemas e información de soporte</h6><div class="fotos">${otrasImg.map(fig).join('')}</div>` : ''}
      <h5>9. Anexos</h5>
      <table class="dt"><tr><th>#</th><th>Tipo</th><th>Documento</th><th>Incidente</th></tr>${anexos || '<tr><td colspan="4">—</td></tr>'}</table>
      <div class="firmas" style="grid-template-columns:1fr 1fr">
        <div><b>Elaborado por:</b>${Docs.firma(e2.elabora, f, !borrador)}</div>
        <div><b>Aprobado por:</b>${Docs.firma(e2.aprueba, f, !borrador)}</div>
      </div>
    </div>${Docs.notaSistema(exp, 'Informe técnico detallado · Etapa 2')}${Docs.pieDist(exp.dist)}`;
  },

  /* ---------- 4. INFORME TÉCNICO DE RESPUESTA ARCONEL (Etapa 3) ---------- */
  informeTec(exp, borrador) {
    const e1 = exp.e1, e2 = exp.e2 || {}, e3 = exp.e3 || {};
    const tipo = TIPOS_EVENTO[e3.tipificacion || e2.literal || e1.tipo] || TIPOS_EVENTO.k;
    const p = Plazos.deExpediente(exp);
    const fa = ((e3.firmas || {}).aprobado || {}).fecha;
    const f = fa ? fa + 'T12:00' : (e3.fechaRemision || U.ahoraISO());
    const verif = Object.keys(TIPOS_EVIDENCIA).map(k => {
      const v = (e3.verificacion || {})[k] || '—';
      const txt = { si: 'Presentado y suficiente', parcial: 'Presentado parcialmente', insuficiente: 'Presentado, insuficiente', no: 'No presentado' }[v] || '—';
      return `<tr><td>${U.esc(TIPOS_EVIDENCIA[k].nombre)}</td><td>${txt}</td></tr>`;
    }).join('');
    const analisis = (e3.incidentes || []).map(i => `<p><b>Incidencia Nro. ${U.esc(i.adms)} — ${U.esc((RESULTADOS[i.resultado] || {}).txt || 'Sin resultado')}:</b> ${Docs.t(i.analisis || '')}</p>`).join('');
    const fm = (e3.firmas || {});
    return `${Docs.marca(borrador)}${Docs.encArconel('Dirección Técnica de Control de la Distribución')}<div class="cuerpo">
      <p class="titulo-doc">Informe técnico de caso fortuito o fuerza mayor</p>
      <p class="subtitulo-doc">Análisis del evento que provocó la interrupción del servicio eléctrico<br>Informe Nro. ${Docs.num(e3.numero)} · ${U.larga(f)}</p>
      <table class="dt">
        <tr><td class="k">Empresa eléctrica de distribución</td><td>${U.esc(U.nombreDist(exp.dist))}</td></tr>
        <tr><td class="k">Instalación / Subestación</td><td>${U.esc(e1.elemento || '')} · ${U.esc(e1.subestacion || '')}</td></tr>
        <tr><td class="k">Descripción del evento</td><td>${U.esc(e1.causaPreliminar || '')}</td></tr>
        <tr><td class="k">Tipificación</td><td>${tipo.lit !== '—' ? 'Literal ' + tipo.lit + ') ' : ''}${U.esc(tipo.nombre)}</td></tr>
        <tr><td class="k">Fecha y hora de inicio de la desconexión</td><td>${U.dmy(e1.fechaOcurrencia)} · ${U.esc(e1.horaOcurrencia || '')}</td></tr>
        <tr><td class="k">Incidentes solicitados</td><td>${U.esc(Docs.incidentesTxt(e1))}</td></tr>
      </table>
      <h5>1. Antecedentes</h5>
      <p>Mediante Oficio Nro. ${U.esc(e1.oficioNro)} de ${U.larga(e1.fechaNotificacion)}, la ${U.esc(U.nombreDist(exp.dist))} solicitó a la ARCONEL registrar como evento de fuerza mayor o caso fortuito la desconexión ocurrida el ${U.larga(e1.fechaOcurrencia)} en el ${U.esc(Docs.elementoTxt(e1))}, argumentando: ${U.esc(e1.causaPreliminar || '')}${e2.fechaEnvio ? ` Posteriormente, mediante Oficio Nro. ${U.esc(e2.oficioNro)} de ${U.larga(e2.fechaEnvio)}, remitió el informe técnico detallado y ${(e2.evidencias || []).length} documentos de respaldo.` : ' La distribuidora no remitió la documentación probatoria.'}</p>
      <h5>2. Marco normativo</h5>
      <p><b>Regulación Nro. ARCONEL 008/24, numeral 20.1.</b> «${U.esc(NORMA.art20_1)}»</p>
      <p class="cita">${U.esc(NORMA.art20_1_excl_b)}</p>
      <p><b>Regulación Nro. ARCONEL 008/24, numeral 20.2.</b> «${U.esc(NORMA.art20_2)}»</p>
      <p><b>Regulación Nro. ARCONEL 009/24, numeral 13.3, literal b).</b> Exclusión de interrupciones por eventos de fuerza mayor o caso fortuito del cálculo de índices de calidad.</p>
      <h5>3. Desarrollo · verificación de plazos</h5>
      <table class="dt">
        <tr><th>Actuación</th><th>Documento y fecha</th><th>Límite (${Plazos.unidad()})</th><th>Fuera de fecha</th></tr>
        <tr><td>Notificación (${CONFIG.PLAZO_NOTIFICACION} ${Plazos.unidad()})</td><td>${U.esc(e1.oficioNro)} · ${U.dmy(e1.fechaNotificacion)}</td><td>${U.dmy(p.notif.limite)}</td><td>${p.notif.estado === 'cumplido' ? 'No' : 'Sí'}</td></tr>
        <tr><td>Documentación probatoria (${CONFIG.PLAZO_DOCUMENTACION} ${Plazos.unidad()})</td><td>${e2.fechaEnvio ? U.esc(e2.oficioNro) + ' · ' + U.dmy(e2.fechaEnvio) : 'No presentada'}</td><td>${U.dmy(p.doc.limite)}</td><td>${p.doc.estado === 'cumplido' ? 'No' : 'Sí'}</td></tr>
      </table>
      <h6>Verificación documental</h6>
      <table class="dt"><tr><th>Documento requerido</th><th>Resultado de la verificación</th></tr>${verif}</table>
      <table class="dt">
        <tr><td class="k">Ubicación del evento</td><td>${U.esc(e1.sector || '')}, cantón ${U.esc(e1.canton || '')}, provincia ${U.esc(Docs.provinciaTxt(e1.provincia))}</td></tr>
        <tr><td class="k">Alcance de la afectación</td><td>${U.esc(e2.alcance || '—')}</td></tr>
        <tr><td class="k">Acciones realizadas para la reposición</td><td>${Docs.t(e2.acciones || '—')}</td></tr>
      </table>
      <h5>4. Análisis técnico</h5>
      <p>${Docs.t(e3.analisis || '')}</p>
      ${analisis}
      <h5>5. Conclusiones</h5><p>${Docs.t(e3.conclusiones || '')}</p>
      <h5>6. Recomendaciones</h5>
      <p><b>Al Área Jurídica:</b> ${Docs.t(e3.recomJuridica || '')}</p>
      <p><b>A la ${U.esc(U.nombreDist(exp.dist))}:</b> ${Docs.t(e3.recomDistribuidora || '')}</p>
      <h5>7. Firmas de responsabilidad</h5>
      <div class="firmas">
        <div><b>Elaborado por:</b>${Docs.firma(fm.elaborado, fm.elaborado && fm.elaborado.fecha ? fm.elaborado.fecha + 'T09:00' : f, !borrador)}</div>
        <div><b>Revisado por:</b>${Docs.firma(fm.revisado, fm.revisado && fm.revisado.fecha ? fm.revisado.fecha + 'T11:00' : f, !borrador)}</div>
        <div><b>Aprobado por:</b>${Docs.firma(fm.aprobado, fm.aprobado && fm.aprobado.fecha ? fm.aprobado.fecha + 'T12:00' : f, !borrador)}</div>
      </div>
    </div>${Docs.notaSistema(exp, 'Informe técnico de respuesta · Etapa 3')}`;
  },

  /* ---------- 5. INFORME JURÍDICO (Etapa 4) ---------- */
  informeJur(exp, borrador) {
    const e1 = exp.e1, e3 = exp.e3 || {}, e4 = exp.e4 || {};
    const f = e4.fecha || U.ahoraISO();
    const para = (e3.firmas || {}).aprobado || {};
    const normas = NORMAS_JURIDICAS.filter(n => (e4.normas || []).includes(n.id))
      .map((n, k) => `<p><b>2.${k + 1} ${U.esc(n.titulo)}:</b> «${U.esc(n.texto)}»</p>`).join('');
    const devolver = e4.decision === 'devolver';
    return `${Docs.marca(borrador)}${Docs.encArconel('Dirección de Asesoría Jurídica y Patrocinio Judicial')}<div class="cuerpo">
      <p class="der">Memorando Nro. ${Docs.num(e4.numero)}</p>
      <p class="der" style="margin-bottom:12px">Quito, D.M., ${U.larga(f)}</p>
      <div class="memo">
        <b>PARA:</b><span>${U.esc(para.nombre || '')}<br>${U.esc(para.cargo || '')}</span>
        <b>ASUNTO:</b><span>Análisis e informe jurídico referente a si el evento que provocó la desconexión del ${U.esc(Docs.elementoTxt(e1))}${e1.subestacion ? ' de la ' + U.esc(e1.subestacion) : ''}, ocurrida el ${U.larga(e1.fechaOcurrencia)}, se enmarca o no como caso fortuito o fuerza mayor.</span>
      </div>
      <p>En atención al pase electrónico del expediente ${U.esc(exp.id)}, mediante el cual se remitió el Informe Técnico Nro. ${U.esc(e3.numero || '')} y se solicitó a esta Dirección un pronunciamiento sobre la pertinencia de calificar como fuerza mayor o caso fortuito el evento referido, esta Unidad Asesora determina:</p>
      <h5>I. Pronunciamiento técnico</h5>
      <p>La unidad técnica emitió el Informe Técnico Nro. ${U.esc(e3.numero || '')}, que en su análisis y conclusiones señala:</p>
      ${(e3.incidentes || []).map(i => `<p class="cita">«Incidencia Nro. ${U.esc(i.adms)}: ${Docs.t(i.analisis || '')}»</p>`).join('')}
      <p class="cita">«${Docs.t(e3.conclusiones || '')}»</p>
      <h5>II. Consideraciones jurídicas</h5>
      ${normas || '<p>—</p>'}
      <h5>III. Análisis jurídico</h5>
      <p>${Docs.t(e4.analisis || '')}</p>
      ${devolver ? `<h5>Observaciones al informe técnico</h5><div class="alerta-doc">${Docs.t(e4.observaciones || '')}</div>` : ''}
      <h5>IV. ${devolver ? 'Disposición' : 'Recomendación'}</h5>
      <p>${devolver ? 'Se devuelve el expediente a la unidad técnica para que atienda las observaciones señaladas, previo a continuar con la notificación.' : Docs.t(e4.recomendacion || '')}</p>
      <p style="margin:14px 0 0">Atentamente,</p>
      ${Docs.firma(e4.firmante, f, !borrador)}
      <p style="font-size:12px;margin-top:12px"><b>Referencias:</b> Informe Técnico Nro. ${U.esc(e3.numero || '')} · Expediente ${U.esc(exp.id)}</p>
    </div>${Docs.notaSistema(exp, 'Informe jurídico · Etapa 4')}`;
  },

  /* ---------- 6. OFICIO DE RESPUESTA (Notificación final) ---------- */
  oficioResp(exp, borrador) {
    const e1 = exp.e1, e3 = exp.e3 || {}, e4 = exp.e4 || {}, e5 = exp.e5 || {}, ef = exp.ef || {};
    const f = ef.fechaEnvio || U.ahoraISO();
    const emp = U.nombreDist(exp.dist);
    const d = ef.destinatario || {};
    const incs = e3.incidentes || [];
    const cal = incs.filter(i => i.resultado === 'califica'), noCal = incs.filter(i => i.resultado !== 'califica');
    let decision;
    if (e5.resultado === 'califica') decision = `la ARCONEL <b>califica como fuerza mayor o caso fortuito</b> el evento referido${incs.length ? ` (incidente${incs.length > 1 ? 's' : ''} ${incs.map(i => U.esc(i.adms)).join(', ')})` : ''}.`;
    else if (e5.resultado === 'parcial') decision = `la ARCONEL <b>califica como fuerza mayor o caso fortuito</b> el incidente ${cal.map(i => U.esc(i.adms)).join(', ')} y <b>no califica</b> el incidente ${noCal.map(i => U.esc(i.adms)).join(', ')}.`;
    else decision = `la ARCONEL <b>no califica como fuerza mayor o caso fortuito</b> el evento referido.`;
    const consec = [];
    if (e5.resultado === 'califica' || e5.resultado === 'parcial') consec.push(`La${e5.resultado === 'parcial' ? 's interrupciones calificadas' : ' interrupción'} podrá${e5.resultado === 'parcial' ? 'n' : ''} excluirse del cálculo de los índices de calidad del servicio técnico, conforme el numeral 13.3, literal b) de la Regulación Nro. ARCONEL 009/24.`);
    if (e5.resultado !== 'califica') consec.push(`Por lo tanto, la ${U.esc(emp)} deberá incluir ${e5.resultado === 'parcial' ? 'las interrupciones no calificadas' : 'esta interrupción'} en el cálculo de los índices de calidad de servicio técnico del mes correspondiente, para el respectivo reporte a esta Agencia.`);
    return `${Docs.marca(borrador)}${Docs.encArconel('Coordinación de Control del Sector Eléctrico')}<div class="cuerpo">
      <p class="der">Oficio Nro. ${Docs.num(ef.numero)}</p>
      <p class="der" style="margin-bottom:20px">${U.esc(ef.ciudad || 'Quito, D.M.')}, ${U.larga(f)}</p>
      <p><b>Asunto:</b> Atención al oficio Nro. ${U.esc(e1.oficioNro)} — Solicitud de calificación de caso fortuito o fuerza mayor: evento de desconexión en el ${U.esc(Docs.elementoTxt(e1))}${e1.subestacion ? ' de la ' + U.esc(e1.subestacion) : ''}, ocurrido el ${U.larga(e1.fechaOcurrencia)}.</p>
      <p style="margin:0 0 20px;text-align:left">${U.esc(d.tratamiento || 'Señor(a)')}<br>${U.esc(d.nombre || '[Nombre del representante legal]')}<br><b>${U.esc(d.cargo || '[Cargo]')}</b><br><b>${U.esc(emp.toUpperCase())}</b><br>Ciudad</p>
      <p>De mi consideración:</p>
      <p>Mediante oficio Nro. ${U.esc(e1.oficioNro)} de ${U.larga(e1.fechaNotificacion)}, la ${U.esc(emp)} solicitó a la Agencia de Regulación y Control de Electricidad (ARCONEL) considerar como «fuerza mayor o caso fortuito» el evento de desconexión en el ${U.esc(Docs.elementoTxt(e1))}${e1.subestacion ? ' de la ' + U.esc(e1.subestacion) : ''}, ocurrido el ${U.larga(e1.fechaOcurrencia)}.</p>
      <p>Al respecto, sobre la base de la normativa vigente, del Informe técnico Nro. ${U.esc(e3.numero || '')} y del informe jurídico contenido en el Memorando Nro. ${U.esc(e4.numero || '')} de ${U.larga(e4.fecha)}, ${decision}</p>
      ${incs.length > 1 ? `<table class="dt"><tr><th>Incidente ADMS</th><th>Resultado</th></tr>${incs.map(i => `<tr><td>${U.esc(i.adms)}</td><td>${U.esc((RESULTADOS[i.resultado] || {}).txt || '')}</td></tr>`).join('')}</table>` : ''}
      ${consec.map(c => `<p>${c}</p>`).join('')}
      ${e5.conclusiones ? `<p>${Docs.t(e5.conclusiones)}</p>` : ''}
      <p>Se adjuntan al presente el informe técnico y el informe jurídico que sustentan esta decisión; la documentación completa se encuentra en el expediente electrónico ${U.esc(exp.id)}.</p>
      <p style="margin:0">Atentamente,</p>
      ${Docs.firma(ef.firmante, f, !borrador)}
      <h6 style="margin-top:16px">Anexos:</h6>
      <ol style="font-size:12.5px"><li>Informe técnico Nro. ${U.esc(e3.numero || '')}</li><li>Informe jurídico — Memorando Nro. ${U.esc(e4.numero || '')}</li></ol>
      ${ef.copias ? `<p style="font-size:12px"><b>Copia:</b> ${U.esc(ef.copias)}</p>` : ''}
    </div>${Docs.notaSistema(exp, 'Oficio de respuesta · Notificación final')}`;
  },

  /* ---------- HOJA DE RUTA (trazabilidad completa) ---------- */
  hojaRuta(exp) {
    const e1 = exp.e1, p = Plazos.deExpediente(exp), est = Flujo.estado(exp);
    const etapas = ETAPAS.map(et => `<tr><td>E${et.n}</td><td>${U.esc(et.nombre)}</td><td>${U.esc(et.respTxt)}</td><td>${({ ok: 'Completada', act: 'En curso', dev: 'Devuelta', pend: 'Pendiente' })[Flujo.estadoEtapa(exp, et.n)]}</td><td>${U.dmyhm(Flujo.fechaEtapa(exp, et.n))}</td></tr>`).join('');
    const docs = Flujo.documentos(exp).map(d => `<tr><td>${U.esc(d.tipo)}</td><td>${U.esc(d.numero || '')}</td><td>${U.dmy(d.fecha)}</td><td>${U.esc(d.firma || '')}</td></tr>`).join('') || '<tr><td colspan="4">—</td></tr>';
    const hist = (exp.historial || []).map(h => `<tr><td style="white-space:nowrap">${U.dmyhm(h.f)}</td><td>${h.etapa > 6 ? 'Final' : 'E' + h.etapa}</td><td>${U.esc(h.usuario)}<br><small>${U.esc(h.cargo || '')}</small></td><td><b>${U.esc(h.accion)}</b>${h.detalle ? '<br>' + U.esc(h.detalle) : ''}</td></tr>`).join('');
    return `${Docs.encArconel('Hoja de ruta del expediente')}<div class="cuerpo">
      <p class="titulo-doc">Hoja de ruta y trazabilidad del expediente</p>
      <p class="subtitulo-doc">${U.esc(exp.id)} · Estado: ${U.esc(est.txt)} · Emitida el ${U.dmyhm(U.ahoraISO())}</p>
      <table class="dt">
        <tr><td class="k">Distribuidora</td><td>${U.esc(U.nombreDist(exp.dist))}</td></tr>
        <tr><td class="k">Evento</td><td>${U.esc((TIPOS_EVENTO[e1.tipo] || TIPOS_EVENTO.k).nombre)} · ${U.dmy(e1.fechaOcurrencia)} ${U.esc(e1.horaOcurrencia || '')}</td></tr>
        <tr><td class="k">Instalación</td><td>${U.esc(e1.elemento || '')} · ${U.esc(e1.subestacion || '')}</td></tr>
        <tr><td class="k">Ubicación</td><td>${U.esc(e1.sector || '')}, ${U.esc(e1.canton || '')}, ${U.esc(e1.provincia || '')}</td></tr>
        <tr><td class="k">Incidentes</td><td>${U.esc(Docs.incidentesTxt(e1))}</td></tr>
        ${exp.etapa > 6 ? `<tr><td class="k">Resultado final</td><td><b>${U.esc(Docs.resultadoFinal(exp).txt)}</b></td></tr>` : ''}
      </table>
      <h5>Control de plazos (${Plazos.unidad()})</h5>
      <table class="dt"><tr><th>Plazo</th><th>Vence</th><th>Presentado</th><th>Estado</th></tr>
        <tr><td>Notificación (${CONFIG.PLAZO_NOTIFICACION})</td><td>${U.dmy(p.notif.limite)}</td><td>${U.dmyhm(p.notif.presentado)}</td><td>${U.esc(p.notif.txt)}</td></tr>
        <tr><td>Informe detallado (${CONFIG.PLAZO_DOCUMENTACION})</td><td>${U.dmy(p.doc.limite)}</td><td>${U.dmyhm(p.doc.presentado)}</td><td>${U.esc(p.doc.txt)}</td></tr></table>
      <h5>Etapas</h5><table class="dt"><tr><th></th><th>Etapa</th><th>Responsable</th><th>Estado</th><th>Fecha</th></tr>${etapas}</table>
      <h5>Documentos del expediente</h5><table class="dt"><tr><th>Documento</th><th>Número</th><th>Fecha</th><th>Firmado por</th></tr>${docs}</table>
      <h5>Historial de actuaciones</h5><table class="dt"><tr><th>Fecha</th><th>Etapa</th><th>Responsable</th><th>Actuación</th></tr>${hist}</table>
    </div>${Docs.notaSistema(exp, 'Hoja de ruta')}`;
  },

  /* ---------- Catálogo y visor ---------- */
  CATALOGO: {
    notificacion: { tipo: 'Oficio de notificación', fn: 'notificacion', numero: e => e.e1.oficioNro },
    remision: { tipo: 'Oficio de remisión', fn: 'remision', numero: e => e.e2 && e.e2.oficioNro },
    informeDist: { tipo: 'Informe técnico detallado', fn: 'informeDist', numero: e => e.e2 && e.e2.informeNro },
    informeTec: { tipo: 'Informe técnico de respuesta ARCONEL', fn: 'informeTec', numero: e => e.e3 && e.e3.numero },
    informeJur: { tipo: 'Informe jurídico', fn: 'informeJur', numero: e => e.e4 && e.e4.numero },
    oficioResp: { tipo: 'Oficio de respuesta', fn: 'oficioResp', numero: e => e.ef && e.ef.numero },
    hojaRuta: { tipo: 'Hoja de ruta', fn: 'hojaRuta', numero: e => 'Hoja de ruta ' + e.id }
  },
  /** Abre un documento en el visor. 'borrador' = vista previa desde un formulario no enviado */
  abrir(docId, exp, borrador) {
    const c = Docs.CATALOGO[docId];
    const cuerpo = Docs[c.fn](exp, !!borrador);
    const numero = c.numero(exp) || '(sin número)';
    Docs.actual = { cuerpo, titulo: `${c.tipo} ${numero}`, archivo: `${c.tipo} ${numero}`.replace(/[^\wÁÉÍÓÚáéíóúñÑ.-]+/g, '_') };
    document.getElementById('visor-tipo').textContent = c.tipo + (borrador ? ' · vista previa (borrador)' : '');
    document.getElementById('visor-titulo').textContent = numero;
    document.getElementById('visor-cuerpo').innerHTML = `<div class="hoja">${cuerpo}</div>`;
    document.getElementById('visor').classList.remove('oculto');
    document.body.style.overflow = 'hidden';
  },
  cerrar() { document.getElementById('visor').classList.add('oculto'); document.body.style.overflow = ''; },
  documentoCompleto() {
    const a = Docs.actual;
    return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><base href="${Docs.base()}"><title>${U.esc(a.titulo)}</title><style>body{margin:0;background:#e2e8f0;padding:16px}${DOC_CSS}</style></head><body><div class="hoja">${a.cuerpo}</div></body></html>`;
  },
  imprimirActual() {
    if (!Docs.actual) return;
    const ifr = document.createElement('iframe');
    ifr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(ifr);
    const d = ifr.contentWindow.document; d.open(); d.write(Docs.documentoCompleto()); d.close();
    const imprimir = () => { try { ifr.contentWindow.focus(); ifr.contentWindow.print(); } catch (e) { Vista.aviso('No se pudo abrir la impresión: ' + e.message, 'error'); } setTimeout(() => ifr.remove(), 4000); };
    if (d.readyState === 'complete') setTimeout(imprimir, 350); else ifr.onload = () => setTimeout(imprimir, 350);
  },
  descargarActual() {
    if (!Docs.actual) return;
    const blob = new Blob([Docs.documentoCompleto()], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = Docs.actual.archivo + '.html';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    Vista.aviso('Documento descargado. Ábralo en el navegador o en Word; para PDF use «Imprimir / Guardar PDF».', 'ok');
  }
};

// Inyecta los estilos de documento en la página (los mismos que se usan al imprimir o descargar)
(function () { const s = document.createElement('style'); s.textContent = DOC_CSS; document.head.appendChild(s); })();
