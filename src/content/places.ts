/** What each place of the planet is about. Facts come from the public READMEs of github.com/Leoglez10. */
export type PlaceId = 'casa' | 'banco' | 'gym' | 'nubi' | 'pulse' | 'buzon';
type Link = { label: string; href: string };
export type PlaceContent = {
  id: PlaceId;
  /** The name of the place on the planet. */
  place: string;
  title: string;
  lead: string;
  body: string[];
  facts: [string, string][];
  links: Link[];
};

export const CONTENT: PlaceContent[] = [
  {
    id: 'casa',
    place: 'Casa',
    title: 'Sobre mí',
    lead: 'Soy Leonardo, desarrollador full-stack y estudiante de Ingeniería en Computación en el CUCEI, Universidad de Guadalajara.',
    body: [
      'Hago aplicaciones web, móviles y de escritorio que resuelven problemas concretos. Cuando tiene sentido, los datos se quedan en la computadora de quien las usa.',
      'También me interesan la inteligencia artificial aplicada y las herramientas para desarrolladores.',
    ],
    facts: [['Dónde', 'Guadalajara, México. Abierto a trabajo remoto'], ['Busco', 'Prácticas profesionales o un puesto junior de desarrollo']],
    links: [{ label: 'GitHub', href: 'https://github.com/Leoglez10' }],
  },
  {
    id: 'banco',
    place: 'Banco',
    title: 'Finanzas',
    lead: 'Una app de escritorio para saber cuánto dinero queda este mes, sin cuentas en línea ni telemetría.',
    body: [
      'Lleva el presupuesto por sobres, avisa antes de cada pago programado e importa estados de cuenta en CSV, Excel o PDF. También trae un servidor MCP local para que un asistente de IA pueda leer y registrar movimientos.',
      'En el banco del planeta puedes probar la idea de su captura rápida: escribes una línea y se vuelve un movimiento.',
    ],
    facts: [['Hecha con', 'Rust, Tauri y Svelte'], ['Funciona en', 'macOS, Windows y Linux']],
    links: [{ label: 'Conocer Finanzas', href: 'https://leoglez10.github.io/finanzas/' }, { label: 'Ver el código', href: 'https://github.com/Leoglez10/finanzas' }],
  },
  {
    id: 'gym',
    place: 'Gym',
    title: 'Sistema de Disciplina',
    lead: 'Tres preguntas al día sobre entreno, cardio y comida, y una racha que no quieres romper.',
    body: [
      'No es una app de rutinas ni cuenta calorías: solo hace visible cuántos días seguidos has cumplido. Se instala en el celular desde el navegador, funciona sin internet y guarda todo en el dispositivo.',
      'El gym del planeta usa sus mismas reglas para decidir si un día cuenta.',
    ],
    facts: [['Hecha con', 'HTML, CSS y JavaScript, en un solo archivo'], ['Funciona en', 'El navegador del celular o la computadora, también sin conexión']],
    links: [{ label: 'Ver el código', href: 'https://github.com/Leoglez10/habit-tracker-gym' }],
  },
  {
    id: 'nubi',
    place: 'Nubi',
    title: 'Nubi',
    lead: 'Una app de escritorio para aprender AWS en español, con laboratorios que corren en tu propia computadora.',
    body: [
      'Cada clase explica una idea, la practicas con preguntas cortas y después ejecutas comandos reales de AWS contra un emulador local. No hace falta una cuenta de AWS y no genera cobros.',
      'En la nube del planeta hay una versión mínima de su primer laboratorio, crear un bucket. Ahí el comando es simulado; en Nubi es real.',
    ],
    facts: [['Hecha con', 'Rust, Tauri, React y TypeScript'], ['Funciona en', 'macOS, Windows y Linux']],
    links: [{ label: 'Conocer Nubi', href: 'https://leoglez10.github.io/nubi/' }, { label: 'Ver el código', href: 'https://github.com/Leoglez10/nubi' }],
  },
  {
    id: 'pulse',
    place: 'Laboratorio',
    title: 'Pulse',
    lead: 'Una investigación: ¿se puede cambiar el backend de una app de escritorio sin perder lo que tenías escrito en la ventana?',
    body: [
      'La idea es dejar la ventana abierta y reemplazar solo el backend, escrito en Blood. Si la nueva versión falla, la última que funcionaba debe seguir respondiendo.',
      'Todavía no es una herramienta para instalar: hay un worker probado, mediciones con sus datos y un diseño propuesto. En el laboratorio del planeta puedes ver la idea simulada.',
    ],
    facts: [['Hecho con', 'Blood, Python para medir y Astro para el sitio'], ['Medido', '72.1 ms de mediana para tener listo un worker ya compilado, en un M1 Pro']],
    links: [{ label: 'Leer la investigación', href: 'https://leoglez10.github.io/pulse/' }, { label: 'Ver el código', href: 'https://github.com/Leoglez10/pulse' }],
  },
  {
    id: 'buzon',
    place: 'Buzón',
    title: 'Contacto',
    lead: '¿Tienes un proyecto, unas prácticas o un puesto junior? Escríbeme.',
    body: [],
    facts: [],
    links: [
      { label: 'Enviar un correo', href: 'mailto:leoeligr10@gmail.com' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/leonardo-glez-dev/' },
      { label: 'GitHub', href: 'https://github.com/Leoglez10' },
    ],
  },
];

export const contentOf = (id: PlaceId) => CONTENT.find((content) => content.id === id)!;
