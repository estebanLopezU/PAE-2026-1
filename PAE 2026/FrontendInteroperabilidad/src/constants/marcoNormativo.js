// Normas que aplica la plataforma de Interoperabilidad y cómo las cumple.
// Se muestran en «Auditoría de seguridad» y en el informe PDF.
export const MARCO_NORMATIVO = [
  {
    norma: 'Ley 1581 de 2012 y Decreto 1377 de 2013 (compilado en el Decreto 1074 de 2015)',
    tema: 'Protección de datos personales (habeas data)',
    exige: 'Finalidad legítima, mínimo de datos, acceso restringido y medidas de seguridad para los datos personales.',
    aplica: 'La API pública no entrega correos ni teléfonos; los datos de contacto solo se ven con sesión; el asistente de IA no envía datos personales; contraseñas cifradas con bcrypt.',
  },
  {
    norma: 'Ley 1712 de 2014 y Resolución 1519 de 2020 (MinTIC)',
    tema: 'Transparencia y acceso a la información pública',
    exige: 'Publicar la información pública de forma proactiva, accesible y verificable.',
    aplica: 'API pública de solo lectura con las entidades y su madurez; cada evidencia oficial (FURAG, ITA, datos.gov.co) enlaza a su registro original; se muestra el ITA de la Procuraduría, que mide esta ley.',
  },
  {
    norma: 'Decreto 620 de 2020 (Servicios Ciudadanos Digitales)',
    tema: 'Interoperabilidad, X-Road y Carpeta Ciudadana',
    exige: 'Que las entidades intercambien información a través de los Servicios Ciudadanos Digitales, articulados por la Agencia Nacional Digital.',
    aplica: 'Caracteriza el estado de conexión a X-Road, los servicios y la red de intercambio de las entidades, y genera las solicitudes a la AND.',
  },
  {
    norma: 'Decreto 767 de 2022 (Política de Gobierno Digital) y Decreto 1078 de 2015',
    tema: 'Gobierno Digital y Marco de Interoperabilidad del MinTIC',
    exige: 'Medir y mejorar las capacidades digitales de las entidades, incluida la interoperabilidad.',
    aplica: 'Evalúa la madurez en los 4 dominios del Marco de Interoperabilidad (legal, organizacional, semántico y técnico) y muestra el puntaje FURAG de Gobierno Digital.',
  },
  {
    norma: 'Resolución 500 de 2021 (MinTIC) y Modelo de Seguridad y Privacidad de la Información (MSPI)',
    tema: 'Seguridad digital',
    exige: 'Gestionar riesgos de seguridad, controlar accesos, proteger la información en tránsito y atender incidentes.',
    aplica: 'Roles usuario y administrador, sesión con vencimiento, bloqueo por intentos fallidos, límite de peticiones, HTTPS y cabeceras de seguridad, auditoría de accesos y protocolo de incidentes.',
  },
  {
    norma: 'CONPES 3995 de 2020',
    tema: 'Confianza y seguridad digital',
    exige: 'Fortalecer las capacidades de seguridad digital y la gestión de vulnerabilidades.',
    aplica: 'Pruebas de seguridad periódicas (dos rondas de ataque controlado documentadas) y revisión semanal automática de dependencias.',
  },
  {
    norma: 'Ley 1273 de 2009',
    tema: 'Delitos informáticos',
    exige: 'Sanciona el acceso abusivo a sistemas y la violación de datos personales.',
    aplica: 'Registro de quién ingresa y qué cambia, para poder demostrar un acceso indebido.',
  },
  {
    norma: 'Ley 1755 de 2015',
    tema: 'Derecho de petición',
    exige: 'Plazos de respuesta: 15 días hábiles en general y 10 para documentos e información.',
    aplica: 'El generador de derechos de petición cita esta ley y sus plazos al pedir información a la AND y al MinTIC.',
  },
]
