/**
 * What each place of the planet is about. Facts and screenshots come from live projects and the public repositories of
 * github.com/Leoglez10; the data in the screenshots is sample data.
 */
export type PlaceId = 'senal' | 'casa' | 'nexplea' | 'palacio' | 'escuela' | 'banco' | 'nubi' | 'arcade' | 'buzon';
export type Link = { label: string; href: string };
export type Picture = { src: string; width: number; height: number; alt: string };
/** Furniture that stands in a stop without a picture. */
export type Prop = 'desk' | 'shelf' | 'board';

/** One step of the tour inside a building. */
export type Stop = {
  /** Unique among all stops and places: what has been visited is kept in one set. */
  id: string;
  /** Short: it hangs over the stop in the room. */
  name: string;
  title: string;
  text: string[];
  show: Picture | Prop;
  facts?: [string, string][];
  links?: Link[];
};
export type PlaceContent = {
  id: PlaceId;
  /** The name of the place on the planet. */
  place: string;
  title: string;
  lead: string;
  /** Empty for a place without an inside. */
  stops: Stop[];
  links: Link[];
};

const picture = (name: string, alt: string, width = 1200, height = 750): Picture => ({ src: `projects/${name}.webp`, width, height, alt });

export const CONTENT: PlaceContent[] = [
  {
    id: 'senal',
    place: 'Señal',
    title: 'Quién soy',
    lead: 'Soy Leonardo González, desarrollador full-stack y estudiante de Ingeniería en Computación en el CUCEI, Universidad de Guadalajara.',
    links: [],
    stops: [],
  },
  {
    id: 'casa',
    place: 'Casa',
    title: 'Sobre mí',
    lead: 'Soy Leonardo, desarrollador full-stack y estudiante de Ingeniería en Computación en el CUCEI, Universidad de Guadalajara.',
    links: [],
    stops: [
      {
        id: 'quien', name: 'Quién soy', title: 'Quién soy', show: 'shelf',
        text: [
          'Estudio Ingeniería en Computación y convierto procesos lentos o manuales en software simple y rápido, del frontend al backend.',
          'Orquesto flujos completos de desarrollo con agentes de IA (subagentes, MCP, skills y pruebas) y, cuando tiene sentido, los datos se quedan en la computadora de quien usa la app.',
        ],
      },
      {
        id: 'como-trabajo', name: 'Cómo trabajo', title: 'Cómo trabajo', show: 'board',
        text: [
          'Empiezo por entender el problema real antes de elegir herramientas: desde apps de escritorio con Rust, Tauri, React o Svelte hasta sitios rápidos con Astro o backends con Node.js y PostgreSQL.',
          'Prefiero medir antes de prometer y cuidar que lo que construyo funcione bien incluso sin conexión.',
        ],
        facts: [
          ['Desarrollo', 'TypeScript, JavaScript, Rust, Python, React, Next.js, Astro, Svelte, Node.js y Tauri'],
          ['Datos e infra', 'PostgreSQL, SQLite, Supabase, Firebase, Docker, Playwright y CI/CD'],
          ['Orquestación de IA', 'Claude Code, subagentes, MCP, skills y hooks'],
        ],
      },
      {
        id: 'busco', name: 'Qué busco', title: 'Qué busco', show: 'desk',
        text: ['Prácticas profesionales o un puesto junior de desarrollo.'],
        facts: [
          ['Dónde', 'Guadalajara, México. Abierto a trabajo remoto'],
          ['Idiomas', 'Español nativo · Inglés intermedio'],
          ['Certificaciones', 'Bases de Datos con Oracle (40 h) · Intro to Cybersecurity (Cisco)'],
        ],
        links: [{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/leonardo-glez-dev/' }, { label: 'Todos mis proyectos', href: 'https://github.com/Leoglez10?tab=repositories' }],
      },
    ],
  },
  {
    id: 'nexplea',
    place: 'Oficina Nexplea',
    title: 'Nexplea',
    lead: 'Desarrollo full-stack independiente en Nexplea S.A. de C.V. (feb 2026 – presente): generador de reportes con IA, rediseño web y prototipo de CRM.',
    links: [{ label: 'Visitar nexplea.com', href: 'https://nexplea.com' }],
    stops: [
      {
        id: 'reportes', name: 'Reportes IA', title: 'Generador de reportes socioeconómicos', show: 'board',
        text: [
          'Redujo en más del 80% el tiempo de elaboración por cliente, usado para atender entre 10 y 30 clientes por semana.',
          'Combina extracción de datos por IA, dictado por voz y generación automática de reportes en PDF.',
        ],
        facts: [['Impacto', '80% menos tiempo · 10 a 30 clientes por semana'], ['Hecho con', 'React, Node.js, Firebase y Docker']],
      },
      {
        id: 'nexplea-web', name: 'nexplea.com', title: 'Rediseño de nexplea.com',
        show: picture('nexplea-web', 'Portada de nexplea.com: «El talento que necesitas, en tiempo récord» sobre fondo azul marino'),
        text: [
          'Rediseño completo y migración de WordPress a Astro del sitio público de la empresa.',
          'Pensado para simplificar el mantenimiento y mejorar el rendimiento frente a la versión anterior.',
        ],
        facts: [['Migración', 'De WordPress a Astro']],
      },
      {
        id: 'crm', name: 'Prototipo CRM', title: 'Prototipo de CRM de reclutamiento', show: 'desk',
        text: [
          'Prototipo para gestionar vacantes, candidatos y entrevistas en un solo flujo.',
          'Diseñado con tipado estricto y base de datos relacional para centralizar el seguimiento.',
        ],
        facts: [['Hecho con', 'Next.js, TypeScript y PostgreSQL']],
      },
    ],
  },
  {
    id: 'palacio',
    place: 'Palacio',
    title: 'Sitios públicos',
    lead: 'Sitios web en producción para figuras públicas e iniciativas ciudadanas (abr 2026 – presente), desde el diseño hasta la publicación.',
    links: [],
    stops: [
      {
        id: 'gonzalo', name: 'Gonzalo Álvarez', title: 'gonzaloalvarez.mx',
        show: picture('gonzaloalvarez', 'Portada de gonzaloalvarez.mx: diseño de alto contraste en naranja con navegación y botón de accesibilidad'),
        text: [
          'Sitio web oficial diseñado y publicado de principio a fin, con animaciones de scroll, SEO y accesibilidad.',
          'Construido con enfoque en velocidad de carga y claridad en celular y escritorio.',
        ],
        facts: [['Hecho con', 'Astro, TypeScript y GSAP'], ['Alcance', 'Diseño, desarrollo, SEO y publicación']],
        links: [{ label: 'Visitar gonzaloalvarez.mx', href: 'https://gonzaloalvarez.mx' }],
      },
      {
        id: 'guanajuato', name: 'Guanajuato Nos Une', title: 'guanajuatonosune.org',
        show: picture('guanajuatonosune', 'Portada de guanajuatonosune.org: «Guanajuato Nos Une — Sumamos todas las voces»'),
        text: [
          'Sitio desarrollado con Xignis, para Guanajuato Nos Une, con formularios y base de datos de información ciudadana.',
          'Presentado en conferencias de prensa oficiales y cubierto por prensa local.',
        ],
        facts: [['Colaboración', 'Con Xignis, para Guanajuato Nos Une'], ['Incluye', 'Formularios y base de datos ciudadana']],
        links: [{ label: 'Visitar guanajuatonosune.org', href: 'https://guanajuatonosune.org' }],
      },
    ],
  },
  {
    id: 'escuela',
    place: 'Escuela (Servicio social)',
    title: 'Preparatoria 15 · Servicio social',
    lead: 'Dos aplicaciones de escritorio offline hechas durante mi servicio social en la Preparatoria 15 de la UdeG (mar – sep 2026): más de 1,000 equipos, más de 100 profesores y unos 120 alumnos.',
    links: [],
    stops: [
      {
        id: 'prestamos', name: 'Préstamos P15', title: 'App Préstamos P15',
        show: picture('prestamos-p15', 'Inicio de la app: «¿Qué necesitas hacer?», con las opciones Soy Profesor y Préstamo Rápido', 900, 562),
        text: [
          'Sistema de inventario y préstamo de equipo de cómputo hecho desde cero para la Preparatoria 15 de la UdeG. Lo usan más de 100 profesores para gestionar más de 1,000 equipos.',
          'Es una app de escritorio para Windows que funciona sin internet y genera sus reportes en PDF.',
        ],
        facts: [['Uso', 'Más de 100 profesores · más de 1,000 equipos'], ['Hecha con', 'Tauri, Rust, React, TypeScript y SQLite']],
        links: [{ label: 'Ver el código', href: 'https://github.com/Leoglez10/app-prestamos-p15' }],
      },
      {
        id: 'tae-foto', name: 'Tae-Foto P15', title: 'Tae-Foto P15', show: 'desk',
        text: [
          'App de escritorio offline para gestionar préstamos de equipo fotográfico en la Preparatoria 15, usada por unos 120 alumnos.',
          'Lleva el inventario y el historial de préstamos en una base de datos local SQLite, sin depender de conexión a internet.',
        ],
        facts: [['Uso', 'Unos 120 alumnos'], ['Hecha con', 'Tauri, Rust, SQLite y JavaScript']],
        links: [{ label: 'Ver el código', href: 'https://github.com/Leoglez10/Tae-Foto-P15' }],
      },
    ],
  },
  {
    id: 'banco',
    place: 'Banco',
    title: 'Finanzas',
    lead: 'Una app de escritorio con 49 versiones publicadas para saber cuánto dinero queda este mes, sin cuentas en línea ni telemetría.',
    links: [{ label: 'Conocer Finanzas', href: 'https://leoglez10.github.io/finanzas/' }, { label: 'Ver el código', href: 'https://github.com/Leoglez10/finanzas' }],
    stops: [
      {
        id: 'resumen', name: 'La idea', title: '¿Cuánto me queda este mes?',
        show: picture('finanzas-resumen', 'Resumen de Finanzas con datos de ejemplo: lo que sobra este mes, pagos por hacer y gastos por categoría'),
        text: ['Finanzas responde eso en la primera pantalla: resta lo gastado, lo que falta por pagar y lo apartado, y muestra lo que queda libre.', 'Todo se guarda en la computadora. No pide cuenta ni usa la nube.'],
      },
      {
        id: 'presupuesto', name: 'Presupuesto', title: 'Un sobre para cada cosa',
        show: picture('finanzas-presupuesto', 'Presupuesto por categorías, cada una con su avance y lo que le queda disponible'),
        text: ['Cada mes se reparte el dinero entre categorías. Cada una avisa si va en camino, casi al límite o excedida.', 'Los montos aceptan cuentas: +100, -50 o 550*2.'],
      },
      {
        id: 'pagos', name: 'Pagos', title: 'Que ningún pago tome por sorpresa',
        show: picture('finanzas-pagos', 'Próximos pagos en modo oscuro: vencidos, de esta semana y más adelante, con el saldo proyectado'),
        text: ['Los pagos se ordenan en vencidos, de esta semana y más adelante, con el saldo que quedaría después de cada uno.', 'También importa estados de cuenta en CSV, Excel o PDF y detecta los movimientos repetidos.'],
      },
      {
        id: 'finanzas-hecha', name: 'Cómo está hecha', title: 'Cómo está hecha',
        show: picture('finanzas-web', 'Sitio oficial de Finanzas: «App de finanzas personales, sin nube», con descarga para macOS, Windows y Linux'),
        text: ['El núcleo está en Rust y la interfaz en Svelte, unidos con Tauri, con 49 versiones publicadas.', 'Incluye un servidor MCP local, para que un asistente de IA pueda leer y registrar movimientos sin que los datos pasen por un servicio de Finanzas.'],
        facts: [['Versiones', '49 versiones publicadas'], ['Hecha con', 'Rust, Tauri y Svelte'], ['Funciona en', 'macOS, Windows y Linux']],
      },
    ],
  },
  {
    id: 'nubi',
    place: 'Nubi',
    title: 'Nubi',
    lead: 'Una app de escritorio para aprender AWS en español, con laboratorios que corren en tu propia computadora.',
    links: [{ label: 'Conocer Nubi', href: 'https://leoglez10.github.io/nubi/' }, { label: 'Ver el código', href: 'https://github.com/Leoglez10/nubi' }],
    stops: [
      {
        id: 'clase', name: 'Una clase', title: 'Primero, una idea a la vez',
        show: picture('nubi-clase', 'Una clase de Nubi sobre buckets y objetos, con un dibujo y un ejemplo resuelto'),
        text: ['Aprender AWS suele pedir una cuenta y una tarjeta. Nubi no pide ninguna de las dos.', 'Cada clase explica una sola idea, en español, con dibujos y un ejemplo resuelto.'],
      },
      {
        id: 'practica', name: 'La práctica', title: 'Después, equivocarse sin miedo',
        show: picture('nubi-practica', 'Una pregunta de práctica: Nubi da una pista después de una respuesta equivocada'),
        text: ['Hay preguntas de opción múltiple, comandos por escribir, pasos por ordenar y pares por unir.', 'Los intentos no tienen límite, y cada error trae una pista.'],
      },
      {
        id: 'laboratorio', name: 'El laboratorio', title: 'Al final, comandos de verdad',
        show: picture('nubi-laboratorio', 'Un laboratorio: los objetivos a la izquierda y la terminal integrada a la derecha'),
        text: ['La terminal integrada ejecuta comandos reales de AWS contra un emulador local, y los objetivos se marcan al revisar su estado.', 'No genera cobros.'],
      },
      {
        id: 'nubi-hecha', name: 'Cómo está hecha', title: 'Cómo está hecha',
        show: picture('nubi-web', 'Sitio oficial de Nubi Lab Cloud: «Aprende AWS en tu equipo» con vista de la app y estado del entorno local'),
        text: ['Al abrir, la app revisa que Docker, la AWS CLI y el emulador estén listos, y ayuda a arreglar lo que falte.', 'El progreso se guarda en la computadora, con un perfil para cada persona.'],
        facts: [['Hecha con', 'Rust, Tauri, React y TypeScript'], ['Funciona en', 'macOS, Windows y Linux']],
      },
    ],
  },
  {
    id: 'arcade',
    place: 'Arcade',
    title: 'Code Kingdoms',
    lead: 'Un juego en pixel art para aprender a programar resolviendo retos cortos, castillo por castillo.',
    links: [{ label: 'Jugar', href: 'https://leoglez10.github.io/code-kingdoms/' }, { label: 'Ver el código', href: 'https://github.com/Leoglez10/code-kingdoms' }],
    stops: [
      {
        id: 'kingdoms', name: 'El juego', title: 'Aprender programando',
        show: picture('code-kingdoms', 'Mapa del juego en pixel art, con castillos unidos por un camino', 900, 562),
        text: ['Un juego en pixel art para aprender a programar. Cada castillo es un tema y se avanza resolviendo retos cortos.', 'Pensado para practicar lógica y lenguajes jugando, sin quedarse solo en teoría.'],
      },
      {
        id: 'kingdoms-hecho', name: 'Los reinos', title: 'Reino de Java y más',
        show: picture('code-kingdoms-reino', 'Portada de Code Kingdoms: 40 retos de Java y AWS CLI en un mapa de castillos en pixel art'),
        text: ['El reino de Java tiene 3 mundos y 30 niveles. Sigue en desarrollo y ya se puede jugar directo en el navegador.', 'Guarda tu progreso y logros de forma local mientras avanzas por cada castillo.'],
        facts: [['Hecho con', 'React y Vite']],
      },
    ],
  },
  {
    id: 'buzon',
    place: 'Buzón',
    title: 'Contacto',
    lead: '¿Tienes un proyecto, unas prácticas o un puesto junior? Escríbeme.',
    stops: [],
    links: [
      { label: 'Enviar un correo', href: 'mailto:leoeligr10@gmail.com' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/leonardo-glez-dev/' },
      { label: 'GitHub', href: 'https://github.com/Leoglez10' },
    ],
  },
];

export const contentOf = (id: PlaceId) => CONTENT.find((content) => content.id === id)!;
/** The last stop of a tour also carries the links of its project. */
export const linksOf = ({ stops, links }: PlaceContent, stop: Stop) => [...(stop.links ?? []), ...(stop.id === stops.at(-1)?.id ? links : [])];
