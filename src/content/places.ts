/**
 * What each place of the planet is about. Facts and screenshots come from the public repositories of github.com/Leoglez10;
 * the data in the screenshots is sample data.
 */
export type PlaceId = 'senal' | 'casa' | 'banco' | 'gym' | 'nubi' | 'pulse' | 'escuela' | 'arcade' | 'buzon';
export type Link = { label: string; href: string };
export type Picture = { src: string; width: number; height: number; alt: string };
/** Furniture that stands in a stop without a picture. */
export type Prop = 'desk' | 'shelf' | 'board' | 'ranks';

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
          'Estudio Ingeniería en Computación y hago aplicaciones web, móviles y de escritorio que resuelven problemas concretos. Cuando tiene sentido, los datos se quedan en la computadora de quien las usa.',
          'También me interesan la inteligencia artificial aplicada y las herramientas para desarrolladores.',
        ],
      },
      {
        id: 'como-trabajo', name: 'Cómo trabajo', title: 'Cómo trabajo', show: 'board',
        text: [
          'Empiezo por entender el problema real antes de elegir herramientas: desde apps de escritorio con Rust, Tauri, React o Svelte hasta sitios rápidos con Astro.',
          'Prefiero medir antes de prometer y cuidar que lo que construyo funcione bien incluso sin conexión.',
        ],
        facts: [['Stack habitual', 'TypeScript, React, Svelte, Rust, Tauri, SQLite y Astro']],
      },
      {
        id: 'busco', name: 'Qué busco', title: 'Qué busco', show: 'desk',
        text: ['Prácticas profesionales o un puesto junior de desarrollo.'],
        facts: [['Dónde', 'Guadalajara, México. Abierto a trabajo remoto']],
        links: [{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/leonardo-glez-dev/' }, { label: 'Todos mis proyectos', href: 'https://github.com/Leoglez10?tab=repositories' }],
      },
    ],
  },
  {
    id: 'banco',
    place: 'Banco',
    title: 'Finanzas',
    lead: 'Una app de escritorio para saber cuánto dinero queda este mes, sin cuentas en línea ni telemetría.',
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
        id: 'finanzas-hecha', name: 'Cómo está hecha', title: 'Cómo está hecha', show: 'desk',
        text: ['El núcleo está en Rust y la interfaz en Svelte, unidos con Tauri.', 'Incluye un servidor MCP local, para que un asistente de IA pueda leer y registrar movimientos sin que los datos pasen por un servicio de Finanzas.'],
        facts: [['Hecha con', 'Rust, Tauri y Svelte'], ['Funciona en', 'macOS, Windows y Linux']],
      },
    ],
  },
  {
    id: 'gym',
    place: 'Gym',
    title: 'Sistema de Disciplina',
    lead: 'Una app que hace tres preguntas al día: si entrenaste, si hiciste cardio y si comiste limpio. Con eso calcula tu racha, tu récord y tu rango.',
    links: [{ label: 'Ver el código', href: 'https://github.com/Leoglez10/habit-tracker-gym' }],
    stops: [
      {
        id: 'preguntas', name: 'La idea', title: 'Tres preguntas al día',
        show: picture('disciplina-celular', 'La app en el celular: racha actual, rango Recluta y la pregunta «¿Entrenaste hoy?»', 600, 1298),
        text: ['¿Entrenaste? ¿Hiciste cardio? ¿Comiste limpio? Responder toma segundos, y cada respuesta se guarda al momento.', 'No es una app de rutinas ni cuenta calorías: hace visible cuántos días seguidos has cumplido.'],
      },
      {
        id: 'regla', name: 'La regla', title: 'Cuándo cuenta un día', show: 'board',
        text: ['Un día suma a la racha si comiste limpio y además entrenaste, hiciste cardio o era tu día de descanso.', 'El descanso planeado no rompe la racha. Un día sin comida limpia, sí.'],
      },
      {
        id: 'rangos', name: 'Los rangos', title: 'De Recluta a Dios', show: 'ranks',
        text: ['La racha sube de rango sola: Guerrero a los 4 días, Espartano a los 11, y así hasta Dios a los 100.', 'La app avisa cuando la racha está en peligro o cuando falta poco para igualar el récord.'],
      },
      {
        id: 'disciplina-hecha', name: 'Cómo está hecha', title: 'Cómo está hecha',
        show: picture('disciplina-escritorio', 'La app en la computadora, con el tema oscuro y verde'),
        text: ['Es una página web que se instala en el celular desde el navegador y funciona sin internet.', 'Toda la app cabe en un solo archivo HTML, y los datos se quedan en el dispositivo.'],
        facts: [['Hecha con', 'HTML, CSS y JavaScript'], ['Funciona en', 'El navegador del celular o la computadora']],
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
        id: 'nubi-hecha', name: 'Cómo está hecha', title: 'Cómo está hecha', show: 'desk',
        text: ['Al abrir, la app revisa que Docker, la AWS CLI y el emulador estén listos, y ayuda a arreglar lo que falte.', 'El progreso se guarda en la computadora, con un perfil para cada persona.'],
        facts: [['Hecha con', 'Rust, Tauri, React y TypeScript'], ['Funciona en', 'macOS, Windows y Linux']],
      },
    ],
  },
  {
    id: 'pulse',
    place: 'Laboratorio',
    title: 'Pulse',
    lead: 'Una investigación: ¿se puede cambiar el backend de una app de escritorio sin perder lo que tenías escrito en la ventana?',
    links: [{ label: 'Leer la investigación', href: 'https://leoglez10.github.io/pulse/' }, { label: 'Ver el código', href: 'https://github.com/Leoglez10/pulse' }],
    stops: [
      {
        id: 'pregunta', name: 'La pregunta', title: 'La pregunta', show: 'board',
        text: ['Al programar una app de escritorio, cambiar el backend suele obligar a reiniciarla, y se pierde el formulario a medio llenar.', 'Pulse estudia otra forma: dejar la ventana abierta y reemplazar solo el backend. Si la nueva versión falla, la anterior debería seguir respondiendo.'],
      },
      {
        id: 'mediciones', name: 'Las mediciones', title: 'Medir antes de prometer',
        show: picture('pulse-mediciones', 'Gráfica de tiempos de compilación de Blood 0.0.22 en cuatro escenarios', 1200, 806),
        text: ['Un worker ya compilado tardó 72.1 ms de mediana en estar listo, en un M1 Pro y bajo carga.', 'En 30 reemplazos no se perdió ni se repitió ninguna petición. Los datos completos son públicos.'],
      },
      {
        id: 'pulse-hecha', name: 'En qué va', title: 'En qué va', show: 'desk',
        text: ['Todavía no hay nada que instalar: hay un worker probado, mediciones y un diseño propuesto.', 'El siguiente paso es probarlo con una ventana real.'],
        facts: [['Hecho con', 'Blood, Python para medir y Astro para el sitio']],
      },
    ],
  },
  {
    id: 'escuela',
    place: 'Escuela (Servicio social)',
    title: 'Preparatoria 15 · Servicio social',
    lead: 'Dos aplicaciones de escritorio offline hechas durante mi servicio social en la Preparatoria 15 de la Universidad de Guadalajara.',
    links: [],
    stops: [
      {
        id: 'prestamos', name: 'Préstamos P15', title: 'App Préstamos P15',
        show: picture('prestamos-p15', 'Inicio de la app: «¿Qué necesitas hacer?», con las opciones Soy Profesor y Préstamo Rápido', 900, 562),
        text: ['Control de inventario y préstamos de equipo audiovisual para la Preparatoria 15 de la UdeG. La usan más de 100 profesores.', 'Es una app de escritorio para Windows que funciona sin internet y genera sus reportes en PDF.'],
        facts: [['Hecha con', 'Tauri, Rust, React, TypeScript y SQLite']],
        links: [{ label: 'Ver el código', href: 'https://github.com/Leoglez10/app-prestamos-p15' }],
      },
      {
        id: 'tae-foto', name: 'Tae-Foto P15', title: 'Tae-Foto P15', show: 'desk',
        text: ['App de escritorio offline para gestionar préstamos de equipo fotográfico y audiovisual en la Preparatoria 15.', 'Lleva el inventario y el historial de préstamos en una base de datos local SQLite, sin depender de conexión a internet.'],
        facts: [['Hecha con', 'Tauri, Rust, SQLite y JavaScript']],
        links: [{ label: 'Ver el código', href: 'https://github.com/Leoglez10/Tae-Foto-P15' }],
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
        id: 'kingdoms-hecho', name: 'Los reinos', title: 'Reino de Java y más', show: 'board',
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
