/** Only these reviewed workflows are published in Spanish in the first release. */
export const spanishWorkflows = {
  '/seedream-5-5-transparent-png': {
    key: 'alpha',
    title: 'PNG transparente con IA | Seedream 5.5',
    h1: 'Crea PNG transparentes con Seedream 5.5',
    description:
      'Genera recursos con fondo transparente y revisa los bordes y el canal alfa antes de descargar el PNG para tu diseño.',
    steps: [
      'Empieza con un solo objeto bien separado: un producto, una pegatina o un logotipo. Elige el encuadre y el tamaño según dónde lo vayas a colocar.',
      'Activa el fondo transparente e indica los detalles que deben conservarse, como el borde de un cristal, los huecos entre plumas o una tela translúcida.',
      'Comprueba el PNG sobre fondos claros y oscuros. Una cuadrícula dibujada no equivale a transparencia real: revisa los píxeles alfa y los posibles halos.',
    ],
  },
  '/seedream-5-5-multi-turn-editing': {
    key: 'edit',
    title: 'Editar imágenes con IA en varias rondas | Seedream 5.5',
    h1: 'Edita una imagen paso a paso con Seedream 5.5',
    description:
      'Genera varios candidatos, elige uno y úsalo como referencia para la siguiente edición. Conserva las versiones anteriores y cambia un detalle en cada ronda.',
    steps: [
      'Sube una referencia que tengas permiso para editar o elige un resultado anterior. Empieza con un objetivo concreto, como cambiar el color o suavizar las sombras.',
      'Describe por separado qué cambiar y qué conservar: reflejos, textura, logotipo, identidad o ángulo de cámara. Revisa el coste antes de cada envío.',
      'Compara los candidatos con la referencia. Selecciona el mejor resultado y continúa editándolo; guarda las versiones anteriores para poder recuperar una de ellas.',
    ],
  },
  '/seedream-5-5-product-photo': {
    key: 'product',
    title: 'Fotos de productos con IA | Seedream 5.5',
    h1: 'Crea fotos de productos con Seedream 5.5',
    description:
      'Convierte una referencia de producto en una escena de estudio o de campaña. Revisa la forma, el color y la etiqueta antes de publicar.',
    steps: [
      'Usa una referencia nítida que muestre el producto completo y la cara legible del envase. Empieza con una toma de estudio sencilla.',
      'Describe la superficie, la dirección de la luz y el material. Distingue entre metal pulido y cepillado, conserva los reflejos del cristal y especifica la textura de la tela.',
      'Compara la imagen al tamaño real con el producto original. Revisa tapa, uniones, etiqueta, sombra de contacto y color antes de usarla en una ficha comercial.',
    ],
  },
  '/seedream-5-5-poster-generator': {
    key: 'poster',
    title: 'Crear carteles con IA | Seedream 5.5',
    h1: 'Crea carteles con texto con Seedream 5.5',
    description:
      'Diseña carteles con títulos, subtítulos y texto pequeño. Especifica las palabras exactas y comprueba cada línea antes de exportar.',
    steps: [
      'Separa título, subtítulo, fecha y pie de cartel. Asigna una prioridad y una posición a cada bloque.',
      'Pon entre comillas el texto exacto e indica los saltos de línea, la alineación y el contraste. Para un cartel bilingüe, reserva una línea para cada idioma.',
      'Amplía la imagen y coteja cada línea con el original. Mantén breve el texto pequeño y usa texto editable para precios, datos de contacto o avisos que deban ser exactos.',
    ],
  },
} as const;

export const spanishPageLinks = [
  {
    href: '/tools',
    label: 'Todas las herramientas',
    description: 'Generación, edición, fondos, capas y exportación.',
  },
  {
    href: '/models',
    label: 'Modelos de imagen',
    description: 'Consulta operaciones, referencias y ajustes compatibles.',
  },
  {
    href: '/blog',
    label: 'Guías de creación',
    description: 'Aprende a preparar, generar y revisar tus imágenes.',
  },
  {
    href: '/examples',
    label: 'Ejemplos creativos',
    description: 'Explora recetas que puedes adaptar.',
  },
  {
    href: '/prompts/transparent-assets',
    label: 'Prompts de transparencia',
    description: 'Prepara recursos aislados y comprueba los bordes alfa.',
  },
  {
    href: '/prompts/multi-round-editing',
    label: 'Prompts de edición sucesiva',
    description: 'Separa cambios y detalles que conservar.',
  },
  {
    href: '/prompts/small-text',
    label: 'Prompts para texto pequeño',
    description: 'Especifica las palabras exactas y revísalas.',
  },

  {
    href: '/',
    label: 'Generador de imágenes',
    description: 'Crea y edita con Seedream 5.5.',
  },
  {
    href: '/free',
    label: 'Prueba gratis',
    description: 'Consulta los créditos de bienvenida y sus condiciones.',
  },
  {
    href: '/pricing',
    label: 'Precios',
    description: 'Compara paquetes de créditos y suscripciones.',
  },
  {
    href: '/prompts',
    label: 'Prompts para Seedream 5.5',
    description: 'Elige un ejemplo para empezar.',
  },
  ...Object.entries(spanishWorkflows).map(([href, page]) => ({
    href,
    label: page.h1,
    description: page.description,
  })),
];

export function spanishWorkflowFaq(key: string) {
  const page = Object.values(spanishWorkflows).find(
    (item) => item.key === key
  )!;
  return [
    { question: '¿Cómo empiezo?', answer: page.steps[0] },
    { question: '¿Qué debo comprobar en el resultado?', answer: page.steps[2] },
    {
      question: '¿Cuántos créditos cuesta?',
      answer:
        'El generador muestra el presupuesto antes de enviar la solicitud. El coste depende del modelo, la resolución y la cantidad de imágenes. Cada nueva ronda de edición es una solicitud independiente.',
    },
  ];
}
