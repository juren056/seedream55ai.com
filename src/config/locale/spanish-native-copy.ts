export const esComparisonChecks = {
  heading: 'Seis aspectos para comparar en las mismas condiciones',
  setup:
    'Usa la misma referencia, el mismo prompt, la misma proporción y el mismo número de resultados. Registra el modelo, los ajustes, el tiempo, los créditos y los reintentos. Conserva también los intentos fallidos.',
  note: 'Estos son criterios de comparación; todavía no se han medido resultados equivalentes en las mismas condiciones.',
  rows: [
    [
      'Fotos de producto',
      'Usa un diseño de envase original y revisa al 100 % el contorno, la etiqueta, el tapón y los materiales.',
    ],
    [
      'Exactitud del texto',
      'Pide exactamente «FIELD NOTES / VOL. 02 / 18:45». Transcribe el resultado y cuenta errores, omisiones y palabras añadidas.',
    ],
    [
      'Fidelidad a la referencia',
      'Cambia solo el fondo del mismo producto. Compara proporciones, uniones y color con la imagen original.',
    ],
    [
      'Detalles del personaje',
      'Usa una ilustración original y cambia solo la luz. Revisa ojos, línea del pelo, expresión y accesorios.',
    ],
    [
      'Bordes transparentes',
      'Usa vidrio con bordes suaves. Comprueba los píxeles semitransparentes del archivo guardado sobre fondos claros y oscuros. Anota por separado cualquier recorte posterior.',
    ],
    [
      'Edición sucesiva',
      'Cambia luz, fondo, recorte, base y un detalle en cinco rondas, uno cada vez. Guarda cada entrada y anota cuándo cambia por primera vez un detalle que debía conservarse.',
    ],
  ],
};
export const esComparisonInstructions = {
  heading: 'Compara con el mismo encargo',
  setup:
    'Usa la misma imagen de referencia y el mismo prompt. Iguala el recorte y el presupuesto de resultados cuando ambas herramientas lo permitan. Guarda todas las salidas y anota modelo, ajustes, créditos y fecha.',
  review:
    'Comprueba por separado ortografía, detalles de la referencia y recorte. En PNG, revisa el canal alfa. En ediciones sucesivas, compara las zonas que debían conservarse con la entrada. Así podrás identificar diferencias aunque las herramientas ofrezcan ajustes distintos.',
  tryModel: (name: string) => `Usar este prompt con ${name}`,
  docs: (name: string) => `Documentación de ${name}`,
};
export const esMarketplaceOutput = [
  'Preparar la imagen principal de producto',
  'Empieza con un formato 1:1 y una foto original que tengas permiso para usar. Muestra el producto completo, deja alrededor de un 10 % de margen y utiliza un fondo limpio, sin texto ni accesorios añadidos.',
  'Antes de exportar, compara color, etiqueta, cantidad y accesorios con el producto original. Guarda la imagen principal cuadrada y las fotos de uso o explicativas como archivos separados. Comprueba dimensiones y requisitos de la plataforma de venta.',
];
export const esCaseQuestions = [
  '¿Puedo empezar con una referencia?',
  '¿Cómo reviso el resultado?',
  '¿Cuántos créditos cuesta una imagen?',
  '¿Puedo seguir editando el resultado?',
  '¿Qué archivos conviene guardar?',
];
export const esCaseAnswers = [
  'Sí. Selecciona edición de imágenes y sube una imagen que tengas permiso para usar.',
  'El generador muestra el total antes de enviar. La generación estándar parte de 12 créditos y una edición estándar con una referencia parte de 14 créditos.',
  'Abre un resultado anterior, elige «Editar este resultado» y describe qué cambiar y qué conservar.',
  'Guarda la referencia original y el resultado elegido. Conserva una versión editable aparte de los textos que deban ser exactos.',
];
export const esLocalSteps = {
  product: [
    'Usa una referencia nítida con el producto completo y la etiqueta legible. Empieza con una foto de estudio sencilla.',
    'Describe por separado superficie, dirección de la luz y materiales. Conserva los reflejos y bordes del vidrio o la textura de la tela.',
    'Compara color, uniones y etiqueta al tamaño original antes de probar otra escena.',
  ],
  sticker: [
    'Define primero un personaje reconocible y después prepara sus expresiones o poses.',
    'Especifica contorno y margen para cada pose. Si usarás cada pegatina por separado, prepara formatos cuadrados.',
    'Revisa tanto al tamaño de chat como al original. Para imprimir, confirma sangrado y color.',
  ],
  logo: [
    'Prepara letras o símbolos originales y cita las palabras exactas.',
    'Describe por separado la forma tipográfica y el material, como cerámica o metal.',
    'Prueba el diseño como icono pequeño y en grande. Revisa marcas existentes y utiliza un flujo vectorial si necesitas contornos escalables.',
  ],
  portrait: [
    'Sube un retrato adulto autorizado con el rostro visible. Enumera los rasgos que quieras conservar.',
    'Describe un solo cambio de ropa, fondo o luz, separado de los detalles de identidad.',
    'Compara cara, pelo, manos y accesorios con la referencia antes de seguir editando.',
  ],
  edit: [
    'Parte de una referencia autorizada o de un resultado anterior. Define un cambio concreto.',
    'Separa qué cambiar de qué conservar: identidad, forma, material, luz o encuadre. Consulta los créditos de cada solicitud.',
    'Compara con la referencia, guarda las versiones anteriores y utiliza el resultado elegido como entrada para la siguiente ronda.',
  ],
  alpha: [
    'Elige un sujeto fácil de aislar, como un producto, una pegatina o un logotipo, y define su destino y formato.',
    'Activa el fondo transparente y describe los bordes o detalles translúcidos que deban conservarse.',
    'Comprueba el PNG sobre fondos claros y oscuros y verifica que existan píxeles transparentes. Si hace falta, usa la herramienta de eliminación de fondos.',
  ],
  poster: [
    'Separa titular, subtítulo, fecha y pie e indica posición y tamaño de cada línea.',
    'Cita el texto exacto, coloca inglés y chino en líneas propias y limita la letra pequeña.',
    'Amplía y coteja cada carácter. Añade precios, condiciones y datos de contacto como texto editable si deben ser exactos.',
  ],
  listing: [
    'Sube una referencia nítida con el producto completo. Empieza con una imagen cuadrada sobre fondo limpio.',
    'Prepara por separado imagen principal, escenas de uso y detalles. Compara color, estructura y proporciones con la referencia.',
    'Antes de publicar en plataformas como Taobao, JD o Pinduoduo, consulta los requisitos actuales de tu categoría: fondo, márgenes, texto y dimensiones.',
  ],
};
