(function () {
  'use strict';

  const CLAVE = 'santoua.demo.v2';
  const ZONA_HORARIA = 'America/Mexico_City';
  const DURACION = 90;
  const horarios = Array.from({ length: 11 }, (_, indice) => 1080 + indice * 30);
  const turnos = { primero: [1080, 1110, 1140, 1170, 1200, 1230], segundo: [1260, 1290, 1320, 1350, 1380, 1410, 1440] };
  const zonas = { todas: 'Cualquier zona', salon: 'Salón', terraza: 'Terraza' };
  const mesas = [
    { id: 'S01', zona: 'salon', capacidad: 2 }, { id: 'S02', zona: 'salon', capacidad: 2 },
    { id: 'S03', zona: 'salon', capacidad: 4 }, { id: 'S04', zona: 'salon', capacidad: 4 },
    { id: 'S05', zona: 'salon', capacidad: 4 }, { id: 'S06', zona: 'salon', capacidad: 6 },
    { id: 'T01', zona: 'terraza', capacidad: 2 }, { id: 'T02', zona: 'terraza', capacidad: 2 },
    { id: 'T03', zona: 'terraza', capacidad: 4 }, { id: 'T04', zona: 'terraza', capacidad: 4 }
  ];
  const estadosReserva = { confirmada: 'Confirmada', llegada: 'En puerta', sentada: 'Sentada', finalizada: 'Finalizada', cancelada: 'Cancelada', ausente: 'No llegó' };
  const cambiosReserva = {
    confirmada: ['llegada', 'sentada', 'cancelada', 'ausente'], llegada: ['sentada', 'cancelada'],
    sentada: ['finalizada'], finalizada: [], cancelada: [], ausente: []
  };
  const estadosEspera = { pendiente: 'En espera', asignada: 'Mesa asignada', retirada: 'Retirada' };
  const estadosPedido = { nuevo: 'Nuevo', preparando: 'En preparación', listo: 'Listo', entregado: 'Entregado', cancelado: 'Cancelado' };
  const cambiosPedido = { nuevo: ['preparando', 'cancelado'], preparando: ['listo', 'cancelado'], listo: ['entregado', 'cancelado'], entregado: [], cancelado: [] };
  const ocupan = ['confirmada', 'llegada', 'sentada'];

  // Platillos y precios tomados de su carta publicada (COMIDA_01, marzo 2026) en santouagastrobar.com. Bebidas sin precio: la imagen no se lee con seguridad.
  // Alérgenos deducidos de la descripción publicada; confirmar con cocina.
  const carta = [
    { id: 'carpaccio-res', categoria: 'Entradas', nombre: 'Carpaccio de res', precio: 235, texto: 'Finas láminas de lomo de res con mix de hongos de la casa, olivas negras, alcaparras y láminas de queso parmesano; con pan tostado con ajo.', tags: [], alergenos: ['Lácteos', 'Gluten'] },
    { id: 'chicharron-atun', categoria: 'Entradas', nombre: 'Chicharrón de atún', precio: 235, texto: 'Dados de atún marinado con un toque picante, cremoso guacamole y crujiente chicharrón de parmesano.', tags: ['Picante'], alergenos: ['Pescado', 'Lácteos'] },
    { id: 'formaggio', categoria: 'Entradas', nombre: 'Formaggio de la casa', precio: 285, texto: 'Combinación de quesos ricotta, mascarpone y parmesano con champiñones; servido con pan tostado de queso con ajo.', tags: [], alergenos: ['Lácteos', 'Gluten'] },
    { id: 'tortellinis', categoria: 'Entradas', nombre: 'Tortellinis de pera y espinaca', precio: 145, texto: 'Servidos con salsa de queso y vino blanco; acompañados de jamón serrano horneado.', tags: [], alergenos: ['Gluten', 'Lácteos', 'Sulfitos'] },
    { id: 'pan-ajo', categoria: 'Entradas', nombre: 'Pan con ajo', precio: 135, texto: 'Pan artesanal al ajo y mantequilla, bañado con salsa marinara y gratinado con mix de quesos.', tags: [], alergenos: ['Gluten', 'Lácteos'] },
    { id: 'tataki', categoria: 'Entradas', nombre: 'Tataki de atún', precio: 215, texto: 'Medallón de atún marinado al estilo oriental, sellado y servido en espejo de aguachile de maracuyá, con naranja, pepino, cebolla morada y cilantro criollo.', tags: [], alergenos: ['Pescado'] },
    { id: 'chalupas', categoria: 'Entradas', nombre: 'Chalupas de uva', precio: 155, texto: 'Seis piezas. Tradicionales chalupas servidas con una salsa de uva y habanero.', tags: ['Picante'], alergenos: [] },
    { id: 'carpaccio-pulpo', categoria: 'Entradas', nombre: 'Carpaccio de pulpo a la gallega', precio: 245, texto: 'Láminas de pulpo marinado en limón valenciano y paprika con aceite de oliva, acompañado de papas estilo paja.', tags: [], alergenos: [] },
    { id: 'tacos-jamaica', categoria: 'Entradas', nombre: 'Tacos de flor de jamaica', precio: 145, texto: 'Cuatro piezas. Tortilla de espinaca y betabel con flor de jamaica caramelizada y toques de queso azul.', tags: [], alergenos: ['Lácteos'] },
    { id: 'sopes', categoria: 'Entradas', nombre: 'Trilogía de sopes', precio: 185, texto: 'Tres sopes de la casa elaborados a mano: camarón, sirloin con guacamole y pork belly con salsa macha de arándano.', tags: [], alergenos: [] },
    { id: 'hendricks', categoria: 'Bebidas', nombre: "Hendrick's", precio: null, texto: 'Ginebra. Copa o botella.', tags: [], alergenos: [] },
    { id: 'zacapa', categoria: 'Bebidas', nombre: 'Zacapa 23', precio: null, texto: 'Ron. Copa o botella.', tags: [], alergenos: [] },
    { id: 'don-julio-70', categoria: 'Bebidas', nombre: 'Don Julio 70', precio: null, texto: 'Tequila. Copa o botella.', tags: [], alergenos: [] },
    { id: 'montelobos', categoria: 'Bebidas', nombre: 'Montelobos Espadín', precio: null, texto: 'Mezcal. Copa o botella.', tags: [], alergenos: [] }
  ];


  const trazos = {
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>', diagonal: '<path d="M6 18 18 6M7 6h11v11"/>', down: '<path d="M12 4v15m-6-6 6 6 6-6"/>', up: '<path d="M12 20V5m-6 6 6-6 6 6"/>',
    search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>', bag: '<path d="M5 8h14l1 12H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', close: '<path d="m6 6 12 12M6 18 18 6"/>',
    grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
    calendar: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 10h16"/>', clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
    chart: '<path d="M4 4v16h16M8 16v-4m4 4V8m4 8V6"/>',
    check: '<path d="m5 12 4 4L19 6"/>', libre: '<circle cx="12" cy="12" r="7"/>',
    llegada: '<path d="M14 4h5v16h-5M4 12h11m-4-4 4 4-4 4"/>',
    silla: '<path d="M6 13V5h9v8m-9 0h13v4H6zm2 4v3m9-3v3"/>',
    entregado: '<path d="m3 12 4 4 8-8m-5 8 2 2 9-9"/>',
    ausente: '<circle cx="12" cy="12" r="8"/><path d="m6 18 12-12"/>'
  };
  const iconosEstado = {
    libre: 'libre', reservada: 'calendar', confirmada: 'calendar', llegada: 'llegada', ocupada: 'silla', sentada: 'silla',
    finalizada: 'check', cancelada: 'close', ausente: 'ausente', pendiente: 'clock', asignada: 'check', retirada: 'close',
    nuevo: 'bag', preparando: 'clock', listo: 'check', entregado: 'entregado', cancelado: 'close'
  };
  const $ = (selector, raiz = document) => raiz.querySelector(selector);
  const $$ = (selector, raiz = document) => Array.from(raiz.querySelectorAll(selector));
  const entidades = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const html = valor => String(valor ?? '').replace(/[&<>"']/g, signo => entidades[signo]);
  const normalizar = valor => valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-MX');
  const icono = nombre => `<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${trazos[nombre] || ''}</svg>`;
  const aplicarIconos = () => $$('[data-icon]').forEach(nodo => nodo.insertAdjacentHTML('afterbegin', icono(nodo.dataset.icon)));

  const reloj = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA_HORARIA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const calendario = new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });

  function ahora() {
    const partes = Object.fromEntries(reloj.formatToParts().map(parte => [parte.type, parte.value]));
    return { fecha: `${partes.year}-${partes.month}-${partes.day}`, minuto: Number(partes.hour) * 60 + Number(partes.minute) };
  }

  function siguienteFecha(fecha, dias) {
    const dia = new Date(`${fecha}T12:00:00Z`);
    dia.setUTCDate(dia.getUTCDate() + dias);
    return dia.toISOString().slice(0, 10);
  }

  function fechaValida(fecha) {
    return typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && Number.isFinite(Date.parse(`${fecha}T12:00:00Z`)) && siguienteFecha(fecha, 0) === fecha;
  }

  function fechaTexto(fecha) {
    return fechaValida(fecha) ? calendario.format(new Date(`${fecha}T12:00:00Z`)) : 'Fecha de ejemplo';
  }

  function hora(minuto) {
    return `${String(Math.floor(minuto / 60) % 24).padStart(2, '0')}:${String(minuto % 60).padStart(2, '0')}`;
  }

  function turno(minuto) { return minuto < 1260 ? 'primero' : 'segundo'; }
  function personas(numero) { return `${numero} ${numero === 1 ? 'persona' : 'personas'}`; }
  function folio(prefijo) { return `${prefijo}-${Date.now().toString(36).slice(-5).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`; }
  function error(mensaje) { return new Error(mensaje); }
  function estado(clave, estados) { return `<span class="estado ${html(clave)}">${icono(iconosEstado[clave])}${html(estados[clave])}</span>`; }

  function avisos(region, anuncio) {
    return (mensaje, deshacer, recuperarFoco) => {
      const aviso = document.createElement('div');
      aviso.className = 'aviso-hecho';
      aviso.innerHTML = `<div><strong>Hecho</strong> <span aria-hidden="true">·</span> <button type="button" class="boton-texto">Deshacer</button></div><p>${html(mensaje)}</p>`;
      const boton = $('button', aviso);
      const cerrar = () => {
        const enfocado = aviso.contains(document.activeElement);
        aviso.remove();
        if (enfocado) recuperarFoco?.();
      };
      const vencimiento = setTimeout(cerrar, 8000);
      boton.addEventListener('click', async () => {
        if (boton.getAttribute('aria-disabled') === 'true') return;
        boton.setAttribute('aria-disabled', 'true');
        clearTimeout(vencimiento);
        try {
          await deshacer();
          cerrar();
          anuncio.textContent = `Cambio deshecho. ${mensaje}`;
        } catch (fallo) {
          anuncio.textContent = fallo.message || 'No se pudo deshacer. Consulta el estado actual.';
          aviso.innerHTML = `<p>${html(anuncio.textContent)}</p>`;
          recuperarFoco?.();
          setTimeout(cerrar, 8000);
        }
      });
      region.prepend(aviso);
      anuncio.textContent = `Hecho. ${mensaje} Puedes deshacer durante ocho segundos.`;
    };
  }

  function datosIniciales() {
    const { fecha } = ahora();
    const reservas = [
      ['R-101', 'Lucía Prado', 2, 1080, 'S01', 'sentada', 'Mesa tranquila'],
      ['R-102', 'Mateo Lira', 4, 1110, 'S03', 'llegada', ''],
      ['R-103', 'Elena Vidal', 4, 1140, 'S04', 'confirmada', 'Celebración de ejemplo'],
      ['R-104', 'Diego Valle', 2, 1140, 'T01', 'sentada', ''],
      ['R-105', 'Marina Canto', 6, 1140, 'S06', 'confirmada', ''],
      ['R-106', 'Nora Albor', 3, 1170, 'T03', 'confirmada', ''],
      ['R-107', 'Adrián Niebla', 2, 1260, 'S02', 'confirmada', ''],
      ['R-108', 'Inés Montal', 4, 1290, 'S05', 'confirmada', '']
    ].map(([id, nombre, grupo, minuto, mesa, estado, nota]) => ({ id, nombre, personas: grupo, fecha, minuto, mesa, estado, nota, origen: 'Ejemplo' }));
    const espera = [
      { id: 'E-201', nombre: 'Pilar Costa', personas: 2, fecha, minuto: 1200, zona: 'todas', estado: 'pendiente', nota: '', origen: 'Ejemplo' },
      { id: 'E-202', nombre: 'Bruno Olmedo', personas: 4, fecha, minuto: 1170, zona: 'terraza', estado: 'pendiente', nota: 'Prefiere terraza', origen: 'Ejemplo' }
    ];
    const pedidos = [
      { id: 'P-301', nombre: 'Sara Oliva', fecha, minuto: 1120, estado: 'nuevo', items: [{ id: 'pan-ajo', cantidad: 2 }, { id: 'chalupas', cantidad: 1 }] },
      { id: 'P-302', nombre: 'Hugo Río', fecha, minuto: 1115, estado: 'preparando', items: [{ id: 'tacos-jamaica', cantidad: 2 }, { id: 'tataki', cantidad: 1 }] },
      { id: 'P-303', nombre: 'Ana Abril', fecha, minuto: 1105, estado: 'listo', items: [{ id: 'formaggio', cantidad: 1 }, { id: 'carpaccio-res', cantidad: 1 }] }
    ];
    return { reservas, espera, pedidos };
  }

  let memoria = datosIniciales();
  let persistente = true;

  function soloMemoria() {
    persistente = false;
    $$('.aviso-almacen').forEach(aviso => {
      aviso.textContent = 'Almacenamiento local no disponible. Los cambios duran mientras esta página esté abierta.';
      aviso.hidden = false;
    });
  }

  function validarDatos(datos) {
    const baseValida = entrada => entrada && typeof entrada.id === 'string' && typeof entrada.nombre === 'string' && fechaValida(entrada.fecha) && Number.isInteger(entrada.minuto);
    const grupoValido = entrada => baseValida(entrada) && horarios.includes(entrada.minuto) && Number.isInteger(entrada.personas) && entrada.personas >= 1 && entrada.personas <= 6;
    return datos && Array.isArray(datos.reservas) && Array.isArray(datos.espera) && Array.isArray(datos.pedidos)
      && datos.reservas.every(r => grupoValido(r) && Object.hasOwn(estadosReserva, r.estado) && mesas.some(mesa => mesa.id === r.mesa))
      && datos.espera.every(e => grupoValido(e) && Object.hasOwn(estadosEspera, e.estado) && Object.hasOwn(zonas, e.zona))
      && datos.pedidos.every(p => baseValida(p) && p.minuto >= 0 && p.minuto < 1440 && Object.hasOwn(estadosPedido, p.estado)
        && Array.isArray(p.items) && p.items.every(item => item && carta.some(plato => plato.id === item.id) && Number.isInteger(item.cantidad) && item.cantidad > 0));
  }

  function leer() {
    if (persistente) {
      try {
        const guardado = localStorage.getItem(CLAVE);
        if (guardado === null) {
          const inicio = datosIniciales();
          localStorage.setItem(CLAVE, JSON.stringify(inicio));
          memoria = inicio;
        } else {
          const datos = JSON.parse(guardado);
          if (validarDatos(datos)) memoria = datos;
          else throw error('Datos locales inválidos');
        }
      } catch {
        soloMemoria();
      }
    }
    return memoria;
  }

  async function cambiar(mutacion) {
    function aplicar() {
      const datos = JSON.parse(JSON.stringify(leer()));
      const resultado = mutacion(datos);
      if (persistente) {
        try { localStorage.setItem(CLAVE, JSON.stringify(datos)); }
        catch { soloMemoria(); }
      }
      memoria = datos;
      return resultado;
    }

    if (persistente) {
      let ejecutada = false;
      try {
        const bloqueo = navigator.locks;
        if (bloqueo) return await bloqueo.request(CLAVE, () => { ejecutada = true; return aplicar(); });
      } catch (fallo) {
        if (ejecutada) throw fallo;
      }
    }
    return aplicar();
  }

  async function cambiarConDeshacer(mutacion) {
    let cambios;
    const resultado = await cambiar(datos => {
      const anteriores = Object.fromEntries(['reservas', 'espera', 'pedidos'].map(clave =>
        [clave, new Map(datos[clave].map(entrada => [entrada.id, JSON.stringify(entrada)]))]));
      const valor = mutacion(datos);
      cambios = Object.keys(anteriores).flatMap(clave => datos[clave].flatMap(entrada => {
        const antes = anteriores[clave].get(entrada.id);
        const despues = JSON.stringify(entrada);
        return antes === despues ? [] : [{ clave, id: entrada.id, antes, despues }];
      }));
      return valor;
    });

    function deshacer() {
      return cambiar(datos => {
        cambios.forEach(({ clave, id, antes, despues }) => {
          const lista = datos[clave];
          const indice = lista.findIndex(entrada => entrada.id === id);
          if (JSON.stringify(lista[indice]) !== despues) throw error('No se pudo deshacer porque este registro ya cambió. Consulta su estado actual.');
          if (antes) lista[indice] = JSON.parse(antes);
          else lista.splice(indice, 1);
        });
        for (const { clave, antes, id } of cambios) {
          if (clave !== 'reservas' || !antes) continue;
          const reserva = datos.reservas.find(entrada => entrada.id === id);
          if (ocupan.includes(reserva.estado) && datos.reservas.some(otra => otra.id !== id && otra.fecha === reserva.fecha
            && otra.mesa === reserva.mesa && ocupan.includes(otra.estado) && seCruzan(reserva.minuto, otra.minuto))) {
            throw error('No se pudo deshacer porque esa mesa ya tiene otra reserva. Consulta el plano.');
          }
        }
      });
    }

    return { resultado, deshacer };
  }

  function observar(actualizar) {
    window.addEventListener('storage', evento => {
      if (persistente && (evento.key === CLAVE || evento.key === null)) actualizar();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') actualizar();
    });
    window.addEventListener('pageshow', evento => { if (evento.persisted) actualizar(); });
  }

  function seCruzan(a, b) { return a < b + DURACION && b < a + DURACION; }

  function mesaDisponible(datos, { fecha, minuto, personas, zona }) {
    const bloqueadas = new Set(datos.reservas.filter(reserva => reserva.fecha === fecha && ocupan.includes(reserva.estado)
      && seCruzan(reserva.minuto, minuto)).map(reserva => reserva.mesa));
    return mesas.filter(mesa => mesa.capacidad >= personas && (zona === 'todas' || mesa.zona === zona) && !bloqueadas.has(mesa.id))
      .sort((a, b) => a.capacidad - b.capacidad)[0];
  }

  function crearReserva(datos, solicitud, origen, estado = 'confirmada') {
    const mesa = mesaDisponible(datos, solicitud);
    if (!mesa) throw error('Ya no hay una mesa para ese horario y zona. Consulta otro horario.');
    const { fecha, minuto, personas, nombre, nota } = solicitud;
    const reserva = { id: folio('R'), fecha, minuto, personas, nombre, nota, mesa: mesa.id, estado, origen };
    datos.reservas.push(reserva);
    return reserva;
  }

  window.Santoua = { $, $$, html, normalizar, icono, aplicarIconos, carta, zonas, mesas, horarios, turnos, DURACION, estadosReserva,
    estadosEspera, estadosPedido, cambiosReserva, cambiosPedido, ocupan, ahora, siguienteFecha, fechaValida, fechaTexto, hora,
    turno, personas, folio, error, estado, avisos, leer, cambiar, cambiarConDeshacer, observar, mesaDisponible, crearReserva, enMemoria: () => !persistente };
}());
