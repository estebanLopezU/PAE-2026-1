// Normas que aplica GOVStake 360 y cómo las cumple.
// Se muestran en «Fundamentos» y en el Informe ejecutivo (PDF).
export const MARCO_NORMATIVO = [
  {
    norma: 'Ley 1581 de 2012 y Decreto 1377 de 2013 (compilado en el Decreto 1074 de 2015)',
    tema: 'Protección de datos personales (habeas data)',
    exige: 'Autorización previa e informada, finalidad legítima, mínimo de datos y derecho a conocer, corregir y suprimir los propios datos.',
    aplica: 'El cuestionario pide autorización expresa antes de enviar; cada persona ve, corrige y borra sus propias respuestas; la API pública no entrega correos ni teléfonos; contraseñas cifradas con bcrypt.',
  },
  {
    norma: 'Ley 1757 de 2015',
    tema: 'Participación democrática',
    exige: 'Promover y garantizar la participación ciudadana en la gestión pública y la rendición de cuentas.',
    aplica: 'Mapa de grupos de interés, voz ciudadana (evaluación de entidades), compromisos con seguimiento y alertas, y protocolo de relacionamiento.',
  },
  {
    norma: 'Ley 850 de 2003',
    tema: 'Veedurías ciudadanas',
    exige: 'Reconoce a las veedurías como mecanismo de control social de la gestión pública.',
    aplica: 'El protocolo de relacionamiento trata a las veedurías como grupo de interés, con sus requisitos y canales recomendados.',
  },
  {
    norma: 'Ley 1712 de 2014',
    tema: 'Transparencia y acceso a la información pública',
    exige: 'Publicar la información pública de forma proactiva y verificable.',
    aplica: 'API pública de solo lectura con los actores institucionales y sus indicadores, sin datos personales.',
  },
  {
    norma: 'Decreto 767 de 2022 (Política de Gobierno Digital)',
    tema: 'Estado abierto y decisiones basadas en datos',
    exige: 'Que las entidades usen la tecnología para relacionarse con la ciudadanía y decidir con datos.',
    aplica: 'Tablero, matriz de poder, legitimidad e influencia, semáforo de riesgo e informe ejecutivo calculados con datos registrados y trazables.',
  },
  {
    norma: 'Resolución 500 de 2021 (MinTIC) y Modelo de Seguridad y Privacidad de la Información (MSPI)',
    tema: 'Seguridad digital',
    exige: 'Gestionar riesgos de seguridad, controlar accesos, proteger la información en tránsito y atender incidentes.',
    aplica: 'Roles usuario y administrador, sesión con vencimiento, bloqueo por intentos fallidos, límite de peticiones, HTTPS y cabeceras de seguridad, registro de accesos y protocolo de incidentes.',
  },
  {
    norma: 'Ley 1273 de 2009',
    tema: 'Delitos informáticos',
    exige: 'Sanciona el acceso abusivo a sistemas y la violación de datos personales.',
    aplica: 'Registro de accesos para poder demostrar un uso indebido.',
  },
]
