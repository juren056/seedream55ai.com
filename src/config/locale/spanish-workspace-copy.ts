export const esModelCopy = {
  input: 'Configurar entrada',
  result: 'Revisar resultado',
  generate: 'Generar',
  edit: 'Editar',
  fromText: 'Texto a imagen',
  fromImage: 'Edición con referencias',
  identity: 'Modelo del proveedor',
  references: (count: number) => `Referencias (máximo ${count})`,
  upload: 'Sube la imagen o los materiales de referencia que quieras editar.',
  describe: 'Describe la imagen que quieres crear',
  change: 'Describe los cambios',
  generationExample:
    'Un producto sobre piedra cálida, con luz suave de estudio…',
  editExample: 'Conserva el sujeto y la etiqueta; cambia el fondo a…',
  shape: 'Proporción',
  quality: 'Calidad',
  credits: (count: number | undefined) => `${count ?? '—'} créditos`,
  signIn: 'Inicia sesión para continuar',
  checking: 'Comprobando disponibilidad…',
  checkError: 'No se pudo comprobar la conexión del modelo.',
  unavailable: 'Este modelo no está disponible ahora.',
  retry: 'Volver a comprobar',
  provider: (name: string) =>
    `Esta página utiliza ${name}. El servidor comprueba disponibilidad y coste antes de ejecutar.`,
  ready: 'Listo para descargar',
  preview: 'Vista previa',
  download: 'Descargar resultado',
  demo: 'Ilustración editorial del flujo de trabajo',
  demoNote:
    'Imagen de referencia editorial. Revisa por separado los resultados de tus propias generaciones.',
  recipe: 'Prompt de ejemplo',
  useExample: 'Usar ejemplo',
  failed: 'La tarea de imagen ha fallado.',
};
export const esToolCopy = {
  controls: 'Configurar entrada',
  stage: 'Revisar resultado',
  upload: 'Subir imagen',
  uploadMany: 'Subir imágenes',
  fileHint: 'PNG, JPG o WebP; máximo 10 MB por imagen.',
  example: 'Usar imagen de ejemplo',
  inspect: 'Revisa el resultado antes de descargarlo o continuar editando.',
  open: 'Abrir el espacio de trabajo',
  run: 'Ejecutar',
  cost: (count: number) => `${count} créditos`,
  fromCost: (count: number) => `Desde ${count} créditos`,
  offline: 'Esta función no está disponible ahora.',
  checking: 'Comprobando disponibilidad…',
  signIn: 'Inicia sesión para continuar',
  localNote:
    'La vista previa funciona en el navegador. Antes de ejecutar una operación de pago, comprueba el modelo y los créditos indicados.',
};
export const esLaunchCopy = {
  release: 'Seedream 5.5: lanzamiento, novedades y guía de uso',
  releaseH1: 'Seedream 5.5: novedades y cómo empezar',
  releaseIntro:
    'ByteDance Seed presentó Seedream 5.5 el 9 de noviembre de 2026. El lanzamiento se centra en la edición sucesiva, la salida RGBA nativa y mejoras de texto y materiales. Usa los ejemplos para preparar tu encargo y probar el flujo disponible en Seedream55ai.',
  features: [
    'ByteDance Seed mostró 100 ediciones sucesivas utilizando cada resultado como entrada de la siguiente ronda. Conserva las versiones anteriores y revisa lo que permanece sin cambios.',
    'El modelo publicado admite transparencia total y parcial. Antes de usar un PNG en un diseño, comprueba el canal alfa y sus bordes sobre varios fondos.',
    'ByteDance Seed informa de mejoras en texto denso en inglés y chino. Especifica las palabras exactas, su jerarquía y posición y revísalas al tamaño final.',
  ],
  labels: [
    'Edición sucesiva',
    'Comprobar transparencia',
    'Revisar el texto pequeño',
  ],
  workshop: 'Pruébalo en Seedream55ai',
  steps: 'Pasos de uso',
  prompt: 'Usar este prompt',
  example: 'Ejemplo creativo',
  faq: 'Preguntas frecuentes',
  next: 'Abrir el espacio de trabajo',
  sources: 'Fuentes y lecturas relacionadas',
  other: 'Flujos creativos relacionados',
  change: 'Cambiar y conservar',
  download: 'Descargar PNG',
};
export const esGptCopy = {
  comparison: [
    'GPT Image 2.5: Flare frente a Sunburst',
    'Compara composición, edición y detalles ejecutando Flare y Sunburst por separado con la misma entrada.',
    'Mantén prompt, proporción y calidad. Anota los créditos y revisa texto, contornos y área editada en recortes equivalentes.',
  ],
  'product-photo': [
    'Editor de fotos de producto GPT Image 2.5',
    'Cambia fondo o luz usando una referencia y pide conservar etiqueta, forma y materiales.',
    'Usa una foto con contorno y etiqueta claros. Separa cambios y elementos que conservar y revisa logotipo, color y texto al tamaño original.',
  ],
  poster: [
    'Generador de carteles GPT Image 2.5',
    'Especifica composición, texto exacto y jerarquía para crear un concepto de cartel de evento o producto.',
    'Cita titular y fecha entre comillas. Amplía cada línea y conserva una versión editable de precios, horarios y datos de contacto.',
  ],
  'four-k': [
    'Guía de imágenes 4K con GPT Image 2.5',
    'Consulta proporciones y calidad compatibles y decide si el resultado sirve para una entrega de gran tamaño.',
    'Define anchura y altura y verifica los píxeles del archivo guardado. Si hace falta, usa el ampliador de imágenes y revisa texto y bordes.',
  ],
  'api-pricing': [
    'Precios de API y créditos de GPT Image 2.5',
    'Distingue la facturación del proveedor y los créditos del sitio. Comprueba el presupuesto del modelo y los parámetros antes de ejecutar.',
    'Consulta tarifas y unidades actuales en la documentación del proveedor. Aquí revisa los créditos junto al botón de generar y vuelve a comprobarlos si cambias edición, proporción o calidad.',
  ],
} as const;
export const esModelsDirectoryCopy = {
  label: 'Modelos de imagen',
  title: 'Elige un modelo según tu tarea',
  intro:
    'Compara generación, edición con referencias y formatos disponibles. En cada espacio de trabajo puedes consultar límites de entrada y créditos antes de ejecutar.',
  product: 'Prompts de productos',
  poster: 'Prompts de carteles',
  preview: 'Vista previa de API',
  soon: 'Próximamente',
  open: 'Probar',
  openPreview: 'Ver vista previa',
  summaries: {
    'seedream-5.5':
      'Genera imágenes y edita referencias con Seedream 5.5. Guarda cada ronda para comparar las ediciones sucesivas.',
    'seedream-5-pro':
      'Generación y edición de imágenes con opciones de salida de mayor tamaño.',
    'gpt-image-2.5-flare':
      'Prepara conceptos de campaña detallados y revisa estructura, texto y composición.',
    'gpt-image-2.5-sunburst':
      'Explora y edita imágenes mediante su endpoint independiente. Comprueba los créditos antes de ejecutar.',
    'flux-2-pro':
      'Controla composición y dirección artística mediante instrucciones y referencias.',
  },
  pro: 'Información confirmada sobre Seedream 5.5 Pro',
};
