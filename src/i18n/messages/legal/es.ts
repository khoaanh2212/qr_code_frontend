import type { LegalContent } from ".";

export const legal: LegalContent = {
  privacy: {
    title: "Política de privacidad",
    description: "Qué recoge ProofQR sobre los titulares de cuentas y sobre quienes escanean un código, para qué, durante cuánto tiempo y cómo ejercer tus derechos.",
    intro:
      "ProofQR crea códigos QR. Esta política explica qué recogemos, por qué, cuánto tiempo lo guardamos, quién lo trata por nosotros y cómo ejercer tus derechos. Se aplica a dos grupos de personas: los titulares de cuentas y quienes escanean un código creado con ProofQR.",
    sections: [
      {
        id: "accounts",
        heading: "Si tienes una cuenta",
        paragraphs: [
          "Guardamos tu correo electrónico, tu nombre visible, tu contraseña (solo como hash irreversible), el correo y el identificador de tu cuenta de Google si inicias sesión con Google, tu configuración de verificación en dos pasos y tus sesiones.",
          "Guardamos lo que creas: tus códigos, adónde llevan y adónde llevaron antes, tus páginas alojadas y los archivos que subes, tus diseños, carpetas y datos de campaña, y un registro de las acciones de seguridad de tu cuenta.",
          "Lo usamos para prestar el servicio, proteger tu cuenta y responderte. No lo vendemos ni lo usamos para publicidad.",
        ],
      },
      {
        id: "scans",
        heading: "Si escaneas un código",
        paragraphs: [
          "Cuando se escanea un código dinámico registramos la hora (al minuto), el país y la ciudad que nuestro proveedor de red deduce de la conexión, y el tipo de dispositivo, sistema operativo y navegador, leídos de un user agent acortado.",
          "Nunca guardamos tu dirección IP, tu ubicación precisa ni la página de la que vienes. Para contar escaneos únicos guardamos un hash con clave de tu dirección de red; la clave cambia cada día y se borra a los dos días, de modo que después el hash no puede vincularse contigo.",
          "Si envías un formulario en una página alojada (opinión o valoración), guardamos lo que escribes, con tu nombre y tu correo si decides dejarlos, para el propietario del código y un hash con clave de tu dirección de red durante 30 días para limitar abusos.",
        ],
      },
      {
        id: "visits",
        heading: "Si visitas nuestro sitio web",
        paragraphs: [
          "Nuestras páginas públicas (la página de inicio, los precios, las políticas y similares) cuentan las visitas como totales diarios anónimos por página. Solo se envía la dirección de la página, sin su consulta; no se usa ninguna cookie, no se guarda tu dirección IP ni ningún identificador del dispositivo, y se ignoran los bots. Si tu navegador envía Do Not Track o Global Privacy Control, no se cuenta nada.",
        ],
      },
      {
        id: "retention",
        heading: "Cuánto tiempo lo guardamos",
        paragraphs: [
          "Los escaneos individuales se borran a los 13 meses; los totales diarios y por ciudad se conservan mientras exista el código.",
          "Los envíos de formularios se borran a los 24 meses. Las denuncias conservan el hash de red de quien denuncia hasta 30 días después de resolverse.",
          "Si eliminas tu cuenta, tus sesiones terminan al instante, tus códigos dejan de funcionar y tus datos personales se borran a los 30 días.",
        ],
      },
      {
        id: "processors",
        heading: "Quién trata datos por nosotros",
        paragraphs: [
          "Cloudflare transporta nuestro tráfico, almacena los archivos subidos, comprueba los formularios contra bots (Turnstile) y protege nuestras herramientas de administración. Un proveedor de correo envía nuestros correos. Google ofrece el inicio de sesión con Google y comprueba destinos con Safe Browsing. Cuando lleguen los planes de pago, Stripe gestionará los pagos; nunca vemos el número completo de la tarjeta.",
          "Nuestros servidores y estos proveedores pueden almacenar y tratar datos fuera de Vietnam. Elegimos proveedores que los protegen con un nivel comparable al nuestro.",
        ],
      },
      {
        id: "cookies",
        heading: "Cookies y almacenamiento del navegador",
        paragraphs: [
          "Solo usamos las cookies que el sitio necesita para funcionar: una que mantiene tu sesión, otras de corta duración para la verificación en dos pasos y el inicio de sesión con Google, y las que nuestro proveedor de seguridad pone para proteger los formularios. No hay cookies de publicidad ni de seguimiento.",
          "Tu navegador también recuerda que viste nuestro aviso de cookies, el correo con el que iniciaste sesión por última vez si así lo eliges, y el trabajo en curso mientras creas un código. Esto se queda en tu dispositivo.",
        ],
      },
      {
        id: "rights",
        heading: "Tus derechos",
        paragraphs: [
          "Puedes ver y corregir tus datos en tu cuenta, eliminar tu cuenta cuando quieras desde la configuración y pedirnos una copia de tus datos, una corrección, una eliminación o una limitación del tratamiento.",
          "Escribe a {email}. También puedes reclamar ante la autoridad de protección de datos de donde vives.",
        ],
      },
      {
        id: "changes",
        heading: "Cambios",
        paragraphs: [
          "La fecha de arriba indica la versión vigente. Cuando un cambio sea importante, avisaremos a los titulares de cuentas antes de que se aplique.",
        ],
      },
    ],
  },
  terms: {
    title: "Términos del servicio",
    description: "Las reglas para usar ProofQR: a qué puedes enlazar, qué podemos hacer ante abusos y los límites de nuestra responsabilidad.",
    intro:
      "Estos términos se aplican cuando usas ProofQR, con o sin cuenta. Al crear una cuenta o continuar con Google los aceptas.",
    sections: [
      {
        id: "service",
        heading: "El servicio",
        paragraphs: [
          "ProofQR crea códigos QR estáticos, que funcionan sin nosotros, y códigos dinámicos y páginas alojadas, que pasan por nuestros servidores para que puedas cambiarlos después de imprimir y ver sus escaneos.",
        ],
      },
      {
        id: "account",
        heading: "Tu cuenta",
        paragraphs: [
          "Usa un correo real y protege tus datos de acceso. Eres responsable de lo que ocurra en tu cuenta. Avísanos de inmediato si crees que otra persona tiene acceso.",
        ],
      },
      {
        id: "use",
        heading: "Lo que no puedes hacer",
        paragraphs: [
          "No uses ProofQR para nada ilegal, engañoso o dañino: nada de phishing, malware, estafas, páginas falsas de inicio de sesión o de pago, contenido que infrinja derechos de otros ni contenido ilegal en Vietnam o donde se muestre.",
          "No intentes romper, sobrecargar ni eludir los límites y protecciones del servicio.",
        ],
      },
      {
        id: "enforcement",
        heading: "Lo que podemos hacer",
        paragraphs: [
          "Comprobamos los destinos con Google Safe Browsing y cualquiera puede denunciar un código. Podemos bloquear un código o una página, sin aviso, cuando incumpla estos términos o ponga a personas en riesgo; un código bloqueado muestra un aviso en lugar de su destino.",
          "Cuando una autoridad competente nos pide retirar contenido ilegal, actuamos, normalmente en 24 horas. Podemos cerrar cuentas que incumplan estos términos de forma repetida o grave.",
        ],
      },
      {
        id: "content",
        heading: "Tu contenido",
        paragraphs: [
          "Lo que subes y escribes sigue siendo tuyo. Nos permites almacenarlo, mostrarlo a quienes escanean tus códigos y tratarlo en lo necesario para prestar el servicio. Confirmas que tienes derecho a usarlo.",
        ],
      },
      {
        id: "warranty",
        heading: "Sin garantía, responsabilidad limitada",
        paragraphs: [
          "Trabajamos para que ProofQR esté disponible y tus códigos funcionen, pero prestamos el servicio tal cual, sin garantías. Revisa cada código antes de imprimirlo.",
          "En la medida en que la ley lo permita, no respondemos de pérdidas indirectas, lucro cesante ni costes de impresión, y nuestra responsabilidad total se limita a lo que nos pagaste en los últimos doce meses.",
        ],
      },
      {
        id: "changes",
        heading: "Cambios y ley aplicable",
        paragraphs: [
          "Podemos cambiar estos términos; cuando un cambio sea importante, avisaremos a los titulares de cuentas antes de que se aplique. Estos términos se rigen por la ley de Vietnam.",
        ],
      },
      {
        id: "trademark",
        heading: "Marca",
        paragraphs: ["QR Code es una marca registrada de DENSO WAVE INCORPORATED."],
      },
    ],
  },
};
