# LegajoHYS

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="logos/logo-completo-oscuro.svg">
  <img src="logos/logo-completo-claro.svg" alt="Logo de LegajoHYS: una carpeta abierta en dos verdes, con una hoja amarilla adentro" width="360">
</picture>

**El legajo de Higiene y Seguridad de tus clientes, ordenado, con su historial y sus vencimientos.**

LegajoHYS es un programa de código abierto y gratuito para profesionales de Higiene y Seguridad. Guarda los PDF de tu gestión, conserva el historial de cada documento, te avisa antes de que algo venza y deja constancia firmada de tus visitas y tus checklists.

Lo instalás donde quieras, con tu propia base de datos y tu propio almacenamiento de archivos. Tus documentos quedan en tus servicios, no en los de quien hizo LegajoHYS.

> **Estado: en desarrollo.** Todavía no hay una versión para instalar. Este README describe lo que va a hacer la primera versión.

## Qué hace

- **Ordena por cliente.** Cada empresa tiene sus establecimientos y sus obras, y cada documento queda donde corresponde. Cuando un cliente se va o termina una obra, la archivás: deja de avisarte y su historial queda para consultar. También podés bajar el legajo completo de un cliente que se va, para entregárselo, y después eliminar sus datos.
- **Guarda cada documento con su historial.** Los PDF se guardan tal como los subís: LegajoHYS no los modifica. Cuando subís uno nuevo, elegís si es un documento nuevo, si reemplaza a uno anterior (que queda guardado como reemplazado) o si es un anexo de otro, como una prórroga. Podés subir varios a la vez. Si subiste uno por error, lo podés borrar; y si lo cargaste en el lugar equivocado, moverlo sin perder su sello.
- **Prueba que un archivo ya existía en una fecha, y que no cambió desde entonces.** Cada documento lleva su huella digital (SHA-256) y un sello de tiempo de un servicio externo (RFC 3161), que viene activado.
- **Te avisa de los vencimientos.** Si un documento vence, cargás la fecha y entra solo al cronograma. Recibís un correo 10 días antes, otro el día que vence y, una vez por mes, la lista de lo que sigue vencido (cada usuario puede apagar los suyos). En la agenda, lo vencido queda siempre arriba hasta que lo resuelvas. Cuando subís un certificado de recarga de matafuegos, marcás cuáles cubre, y la agenda te muestra los que faltan. También podés cargar vencimientos sueltos, como «pedir la nómina actualizada», y repetirlos cada tantos meses o años.
- **Plan de acción.** Cada acción lleva el riesgo que la motiva, evaluado con la matriz de la IRAM 3801, y de ahí sale su prioridad. También su responsable, su plazo y su estado, y puede ir vinculada a un documento. El plazo de cada acción entra al cronograma. El responsable del servicio de HyS aprueba las acciones que cargan los demás. Podés bajar el plan de cada lugar en PDF: cuando no queda nada por aprobar, el responsable y los propietarios lo bajan con la firma del responsable.
- **Checklists en el lugar.** Viene con cinco plantillas para empezar (matafuegos, arnés, tablero eléctrico, botiquín de primeros auxilios y autoelevador), y podés armar las tuyas. Los completás desde el celular, con conexión a internet, y lo que vas contestando se guarda solo. Un ítem que no cumple genera una acción en el plan de acción. Al terminar, quien lo completó lo firma con la firma que guardó en su perfil, y queda un PDF firmado entre los documentos del lugar. Si algo salió mal, lo anulás y lo rehacés sin cargar todo de nuevo. Si en un lugar no hay señal, bajás antes el checklist en blanco, con los datos de la empresa y del lugar ya puestos, y lo completás a mano. Después lo subís en PDF, o lo cargás con el día en que lo hiciste, y también cuenta.
- **Constancia de visita.** Cada visita a un lugar queda registrada: qué checklists se hicieron, qué informes se cargaron o faltan cargar y qué acciones salieron. Termina en una constancia en PDF, firmada por quien hizo la visita y, si querés, también por el responsable del servicio de HyS. Al firmarla podés mandársela por correo a la empresa, con el PDF adjunto. Si la hiciste afuera y la subiste, también. Para completarla a mano, la bajás en blanco.
- **Nómina y capacitaciones.** Cargás los trabajadores de cada empresa y los de sus contratistas, a mano o desde una planilla, y marcás quiénes figuran en cada planilla de capacitación, habilitación de autoelevador y constancia de entrega de EPP. Bajás todo en un Excel por empresa, para armar tus informes. También armás el programa anual de capacitación de cada lugar: cada tema entra a la agenda en su mes, y lo bajás en PDF.
- **Página de consulta.** Cada establecimiento y cada obra puede tener una página que se abre sin usuario, con un enlace y un código de 6 letras y números, para tu cliente, la ART o un inspector. Muestra los documentos actuales, con los checklists y las capacitaciones en partes separadas, tu matrícula, los datos de la ART de la empresa y el programa de capacitación. Desde ahí se descargan los documentos y el programa. No se puede cargar ni cambiar nada. No muestra tu agenda. Tampoco el plan de acción, la nómina, las investigaciones de accidentes, las no conformidades, las auditorías, la evaluación de cumplimiento legal, la revisión por la dirección ni tu contrato: esos los mandás vos a quien corresponda. Con un botón copiás el enlace para pasarlo. Si el código circula de más, generás otro.
- **Registro de actividad.** Queda anotado quién hizo qué y cuándo, también los ingresos y las descargas. No anota quién abre o lee un documento.
- **Copia de seguridad por empresa.** Bajás el ZIP de cada empresa, de a una, con sus datos, sus archivos en carpetas que se entienden y un índice que se abre sin LegajoHYS: te sirve de copia y también para entregárselo al cliente. Junto con él baja uno general, chico, con lo que no es de ningún cliente (usuarios, configuración, plantillas y registro de actividad). Una lista te marca cuáles cambiaron desde tu última copia, y si pasa un tiempo sin que las bajes, LegajoHYS te lo recuerda. Si perdés la base o cambiás de hosting, los cargás en una instalación nueva y seguís donde estabas.
- **Tu equipo, con permisos.** Sumás a tu equipo como colaboradores, cada uno con los grupos de empresas que le toquen. Nadie tiene usuario sin tu invitación. Si alguien deja tu equipo, lo desactivás: lo que hizo y firmó sigue con su nombre.

## Qué no hace

LegajoHYS **guarda**. Los únicos PDF que genera son los de lo que registrás en él: el checklist firmado, la constancia de visita, el plan de acción y el programa anual de capacitación. El checklist y la constancia los bajás también en blanco, para completar a mano.

No arma documentos técnicos ni informes: IPERC, matriz legal, procedimientos, el programa de prevención, mediciones ni el material de las capacitaciones. Si los tenés en PDF, los guardás acá con su vencimiento. El Excel de la nómina trae los datos, no un informe armado.

## Qué vas a necesitar

| Qué | Para qué |
|---|---|
| Un lugar donde correr la aplicación | Un hosting que acepte aplicaciones Next.js, o tu propio servidor si sabés administrarlo |
| Una base de datos PostgreSQL | Guardar los datos |
| Un almacenamiento de archivos compatible con S3 | Guardar los PDF |
| Una casilla de correo con SMTP, que acepte usuario y contraseña | Mandar los avisos de vencimiento, las invitaciones a tu equipo, la recuperación de la contraseña y las constancias de visita a tus clientes. La cargás desde la configuración, y la podés cambiar cuando quieras |
| Una matrícula profesional | Quien crea una empresa queda como su responsable del servicio de HyS, y para eso hace falta una matrícula. Después puede pedirle a otro propietario con matrícula que lo sea |

La combinación que ya probamos es **Netlify** (hosting), **Neon** (base de datos PostgreSQL) y **Cloudflare R2** (almacenamiento compatible con S3). También podés usar cualquier otro proveedor compatible o tu propio servidor.

Para los avisos, vas a programar una llamada diaria a tu instalación.

Vos elegís los servicios y sos responsable de sus condiciones de uso. Si usás planes gratis, fijate que permitan el uso profesional, que no pausen la base por falta de uso y qué pasa si se agota el cupo del mes.

Los planes gratis no suelen garantizar copias de seguridad: **bajá la copia cada tanto** y guardá los ZIP en otro lado.

La guía paso a paso para instalarlo y actualizarlo (pensada para personas sin conocimientos técnicos) está en [INSTALL.md](INSTALL.md) (borrador en desarrollo hasta que salga la primera versión). Explica cómo hacerlo en un hosting, no en un servidor propio.

## Qué prueba y qué no

- La **huella** te sirve para comprobar que el archivo no cambió desde que lo subiste. Sola no alcanza frente a terceros, porque la guarda tu propia base.
- El **sello de tiempo** prueba que el archivo ya existía ese día y que no cambió desde entonces. No prueba cuándo se hizo el trabajo ni que lo que dice sea cierto: si en diciembre subís una medición de marzo, prueba diciembre. Lo pone un servicio externo (FreeTSA) porque el servidor y la base son tuyos: la fecha que guarda LegajoHYS, por sí sola, no prueba nada frente a terceros. FreeTSA es gratuito y no garantiza el servicio. Si no responde, el documento se guarda igual y el sello se pide más tarde. Desde la configuración podés elegir otro servicio RFC 3161 o apagar el sello. Si lo apagás, lo que cargues mientras tanto no tiene prueba frente a terceros, ni de la fecha ni de que no cambió, y no se puede sellar después con su fecha original.
- La **firma de los checklists y de las constancias de visita** es siempre una firma electrónica, no una firma digital (Ley 25.506), aunque se dibuje y se guarde su imagen. Junto con la imagen, el PDF firmado dice quién firmó, su matrícula, si la cargó, y a qué hora, según el reloj del servidor. El sello de tiempo cubre el PDF entero. Se firma con un toque, con la sesión abierta: si quien firmó lo niega, hay que probar que fue esa persona. Por eso, que cada uno use su propio usuario.
- **La fecha de un checklist o de una visita la ponés vos,** y puede ser anterior al día en que lo cargás. En ese caso, el PDF muestra las dos.
- **La constancia de visita dice qué recomendaste, no que la empresa lo recibió.** Para dejar prueba de eso hay dos formas, y conviene usar las dos. Si la mandás por correo desde LegajoHYS, queda registrado a quién y cuándo, y el correo pide que contesten «Recibido»: guardá esa respuesta. También podés imprimirla, hacerla firmar en el espacio «Recibido por la empresa» y subir ese papel como anexo. Si eso alcanza como notificación fehaciente en tu caso, consultalo con un abogado.
- **Podés mostrar la prueba de un solo documento.** Desde cada uno, comprobás que el archivo no cambió y descargás el PDF con su sello, su certificado y un texto que explica cómo verificarlo sin LegajoHYS.
- **Si el papel tiene firmas a mano, guardá el original.** La copia digital no lo reemplaza: la huella y el sello prueban que el escaneo no cambió, no que la firma de la hoja sea auténtica.
- LegajoHYS no firma ni modifica los PDF que subís.

LegajoHYS no reemplaza el asesoramiento legal sobre el valor de tus documentos.

## Tus datos

Cada uno es responsable de su instalación, de lo que carga y de cumplir las leyes que le correspondan. LegajoHYS se entrega como está, sin garantía: un aviso puede no llegar, y las copias de seguridad las hacés vos.

- Los datos viven en tu base de datos y los archivos en tu almacenamiento. Los correos salen por la casilla que conectes, sin archivos adjuntos, salvo la constancia de visita cuando elegís mandársela a la empresa. Aparte de eso, lo único que LegajoHYS manda a otro servicio son las huellas de los documentos, y de los checklists y las constancias firmados, que van al servicio de sellos (FreeTSA, salvo que elijas otro o lo apagues): los archivos no salen.
- Los datos y los archivos quedan donde estén los servicios que elijas, y eso puede ser fuera de tu país.
- Si no lo desactivás en la configuración, la aplicación consulta el repositorio público para avisarte si hay una versión nueva. Solo lee información pública, no envía ningún dato de tu instalación y ese aviso lo ve únicamente el propietario.
- LegajoHYS guarda la nómina de cada empresa: apellido, nombre, DNI (o el documento de un extranjero que no lo tiene) y puesto de cada trabajador, en qué lugares estuvo y desde cuándo y, si es de una contratista, de cuál. Nunca datos de salud. Los PDF que subas también pueden tener datos de trabajadores. Una lista con nombres y DNI expone a los trabajadores si se filtra: cuidá quién tiene acceso a tu instalación. La responsable de esos datos es la empresa. Vos los cuidás por encargo suyo, y también respondés por su seguridad.
- LegajoHYS no guarda en tu celular datos de tus clientes ni tu firma. Quedan ahí solo los archivos que descargues. Ponele igual bloqueo de pantalla, porque la sesión queda abierta. Si lo perdés, un propietario puede cerrar tu sesión.
- También guarda los contactos que cargues de cada empresa y de cada lugar: nombre, cargo, teléfono y correo. Son datos personales, y también quedan bajo tu responsabilidad.
- Quien tenga el enlace y el código de una página de consulta ve todo lo que muestra, también los nombres y los DNI que haya en los documentos. Es lo mismo para tu cliente, la ART o un inspector. Cuidá a quién se los pasás.
- El registro de actividad guarda, de cada acción y de cada intento de entrar a una página de consulta, el navegador, el sistema, la IP y, si el hosting la informa, la región. La página de consulta avisa que el acceso queda registrado, quién guarda esos datos y para qué. La IP es un dato personal: también queda bajo tu responsabilidad, y va en el ZIP general de la copia de seguridad, no en el de cada empresa. A los 12 meses, la IP, el navegador, el sistema y la región se borran solos, salvo los de las firmas, que ayudan a probar quién firmó.

## Cómo está hecho

Next.js 16, PostgreSQL con Drizzle ORM, Better Auth para el ingreso de usuarios, la API S3 para los archivos y SMTP para el correo. No depende de ningún proveedor en particular.

## Licencia

[AGPL-3.0](LICENSE). En la práctica:

- Podés usarlo, instalarlo y modificarlo gratis, sin pedir permiso.
- Si lo instalás sin modificar el código, no tenés que hacer nada más. Cambiar el logo, los colores o tus datos no es modificarlo.
- Si modificás el código y otras personas usan tu instalación por internet (tu equipo, o un cliente que entra a su página de consulta), tenés que ofrecerles tu código, gratis y con la misma licencia. Alcanza con un enlace visible a tu copia en GitHub, si es pública.
- La licencia es del código, no del nombre ni del logo. Si lo modificás para tu propio trabajo, podés dejarlos. Si ofrecés tu versión para que otros la usen o la instalen, ponele otro nombre y otro logo: podés decir que está basada en LegajoHYS. Las condiciones están en [logos/README.md](logos/README.md).

## Soporte y contribuciones

LegajoHYS es un proyecto gratuito y no tiene soporte garantizado. Podés abrir un *issue* para informar un error o proponer una idea. Antes de mandar código, abrí un *issue* para conversarlo: cómo colaborar está en [CONTRIBUTING.md](CONTRIBUTING.md).

**Próximamente:** el sitio del proyecto, en `legajohys.ar`, y un foro abierto a cualquier persona, en `foro.legajohys.ar`, para consultar, debatir y presentar propuestas. Todavía no están en línea.

Las funciones que arman documentos técnicos o informes quedan fuera del alcance.
