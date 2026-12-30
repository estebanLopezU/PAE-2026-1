# Borradores de correos y peticiones del PAE

**Fecha:** 29 de diciembre de 2026
**Estado:** borradores. Nada se ha enviado. Revisa los datos entre corchetes antes de enviar.

Orden de envío:
1. Al profesor (primero).
2. A la Agencia Nacional Digital (después de hablar con el profesor).
3. Al MinTIC (después de hablar con el profesor).
4. A 5 o más personas para la validación (se puede enviar ya).
5. A un líder o gestor para GOVStake (se puede enviar ya).

Con las peticiones 2 y 3 adjunta las plantillas CSV. Se descargan en la página «Metodología y fuentes» de la plataforma: «Plantilla inventario X-Road» y «Plantilla madurez».

---

## 1. Al profesor

**Para:** prof. Martín Alonso Pantoja Ospina
**Asunto:** PAE Interoperabilidad y GOVStake 360: avance y solicitud de reunión

Profesor Martín, buen día.

Le escribo para contarle el avance del PAE y pedirle una reunión corta.

Las dos plataformas están construidas, probadas y publicadas, en español, inglés y portugués:
- Portal: https://pae-portal.vercel.app
- Interoperabilidad X-Road: https://pae-interop.vercel.app (la página «Metodología y fuentes» explica qué mide, de dónde sale cada dato y qué falta verificar)
- GOVStake 360: https://pae-govstake.vercel.app

Ya usan los datos oficiales públicos (FURAG, ITA, Directorio del MinTIC y datos.gov.co), que se actualizan solos cada día. Lo que falta para que todo sea real son datos que solo tienen la Agencia Nacional Digital (AND) y el MinTIC. La plataforma ya está lista para conectarse a ellos.

En la reunión le quisiera pedir:
1. Que revise la metodología de evaluación de madurez.
2. Que respalde, con un oficio de la Universidad, los derechos de petición a la AND y al MinTIC (le adjunto los borradores). Con ese respaldo suelen responder mejor, sobre todo si se pide acceso técnico a los datos.
3. Su orientación sobre la constancia de la práctica y la validación con usuarios.

Quedo atento a su disponibilidad.

Cordialmente,
[Tu nombre completo]
[Programa] · Universidad Nacional de Colombia
[Correo institucional] · [Teléfono]

---

## 2. Derecho de petición a la Agencia Nacional Digital (AND)

**Cómo enviarlo:** formulario PQRSD del sitio web de la AND, o correo de atención al ciudadano. Guarda el número de radicado.
**Plazo de respuesta:** 10 días hábiles para solicitudes de información (Ley 1755 de 2015).

**Asunto:** Derecho de petición de información: inventario de entidades vinculadas a X-Road Colombia (uso académico)

Señores
Agencia Nacional Digital
Ciudad

[Tu nombre completo], identificado(a) con [tipo y número de documento], estudiante de [programa] de la Universidad Nacional de Colombia, en ejercicio del derecho de petición (artículo 23 de la Constitución, Ley 1755 de 2015) y del derecho de acceso a la información pública (Ley 1712 de 2014), respetuosamente solicito:

**Objeto.** En el marco de la Práctica Académica Especial «Interoperabilidad X-Road», dirigida por el profesor Martín Alonso Pantoja Ospina, se construyó una plataforma abierta que mide la interoperabilidad de las entidades públicas con el Modelo de Madurez del MinTIC. Para que sus cifras se apoyen en datos oficiales y se mantengan al día, solicito la siguiente información, **agregada y sin datos personales ni contenido de los mensajes**:

1. El listado de entidades miembro de X-Road Colombia, con NIT, código de miembro, estado (en producción, en pruebas o en trámite) y fecha de vinculación.
2. Los servicios publicados en X-Road por cada entidad: nombre, protocolo (REST o SOAP) y fecha de publicación.
3. Los servicios consumidos: qué entidad consume qué servicio y de qué entidad proveedora.
4. Si es posible, el volumen mensual agregado de transacciones por servicio.

**Forma de entrega, en orden de preferencia:**
- a) Publicar la información como conjunto de datos abiertos en datos.gov.co. Así la plataforma, y cualquier ciudadano, la consulta y la mantiene actualizada sin trámites adicionales.
- b) Si no es posible, un acceso de solo lectura a una API o a los servicios de información de X-Road (por ejemplo, `listClients` y `listMethods`), con las condiciones de seguridad que la Agencia determine.
- c) En su defecto, un archivo CSV o Excel con corte periódico (por ejemplo, mensual).

Adjunto una plantilla con el formato sugerido; puede entregarse en el formato que la Agencia ya tenga.

La información se usará solo con fines académicos y de transparencia, citando a la Agencia como fuente.

Recibo notificaciones en: [correo institucional] · [dirección] · [teléfono].

Atentamente,
[Tu nombre completo]
[Documento]
Con el aval del profesor Martín Alonso Pantoja Ospina, Universidad Nacional de Colombia

---

## 3. Derecho de petición al MinTIC (Dirección de Gobierno Digital)

**Cómo enviarlo:** formulario PQRSD del sitio web del MinTIC. Guarda el número de radicado.

**Asunto:** Derecho de petición de información: resultados del Modelo de Madurez de Interoperabilidad por entidad (uso académico)

Señores
Ministerio de Tecnologías de la Información y las Comunicaciones
Dirección de Gobierno Digital
Ciudad

[Tu nombre completo], identificado(a) con [documento], estudiante de [programa] de la Universidad Nacional de Colombia, con fundamento en el artículo 23 de la Constitución, la Ley 1755 de 2015 y la Ley 1712 de 2014, respetuosamente solicito, para la Práctica Académica Especial «Interoperabilidad X-Road»:

1. Los resultados por entidad del Modelo de Madurez de Interoperabilidad: puntaje por dominio (político-legal, organizacional, semántico y técnico), puntaje total y nivel, de la última medición disponible.
2. Si existen, los resultados de mediciones posteriores al informe técnico de 2022.
3. La versión vigente del instrumento de autodiagnóstico, para aplicar exactamente los mismos criterios.

**Forma de entrega:** preferiblemente como conjunto de datos abiertos en datos.gov.co; si no, en archivo CSV o Excel. Adjunto una plantilla con el formato sugerido.

La información se usará solo con fines académicos, citando al Ministerio como fuente.

Recibo notificaciones en: [correo institucional] · [dirección] · [teléfono].

Atentamente,
[Tu nombre completo]
[Documento]
Con el aval del profesor Martín Alonso Pantoja Ospina, Universidad Nacional de Colombia

---

## 4. A 5 o más personas: validación de la plataforma

**Para:** compañeros, profesores o funcionarios (mínimo 5)
**Asunto:** ¿Me ayudas 5 minutos a evaluar mi plataforma del PAE?

Hola, [nombre]:

Estoy terminando mi práctica en la Universidad Nacional y necesito que al menos 5 personas evalúen la plataforma que construí. Te toma unos 5 minutos:

1. Entra a https://pae-portal.vercel.app y explora Interoperabilidad X-Road o GOVStake 360 (no necesitas cuenta).
2. Responde el cuestionario de validación de la plataforma: [enlace al cuestionario].

Tus respuestas son anónimas y solo se usan para el informe académico. ¡Muchas gracias!

[Tu nombre]

---

## 5. A un líder o gestor real: valoración en GOVStake 360

**Para:** [funcionario, líder comunitario o gestor de relacionamiento]
**Asunto:** Invitación: valorar grupos de interés en GOVStake 360 (proyecto académico)

Hola, [nombre]:

En mi práctica en la Universidad Nacional construí GOVStake 360, una plataforma que ayuda a las entidades públicas a priorizar sus grupos de interés (modelo de Mitchell: poder, legitimidad y urgencia).

Hoy funciona con un caso piloto simulado. Para validarla necesito la percepción de alguien con experiencia real. Te pido:
1. Valorar las entidades o grupos que conozcas con el cuestionario de la plataforma (unos 15 minutos).
2. Contarme si los resultados te parecen útiles.

Tus respuestas se tratan según el plan de tratamiento de datos del proyecto y solo con fines académicos. Si aceptas, te envío el enlace y una guía corta.

Gracias,
[Tu nombre]
