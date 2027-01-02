# Guía de instalación de LegajoHYS

> **Borrador (en desarrollo).** Todavía no hay una versión para instalar. Estos pasos se van a probar de punta a punta, y a corregir si hace falta, antes de que salga la primera versión (v1) de LegajoHYS.

No hace falta saber programar para instalar LegajoHYS: solo tenés que crear cuentas en los servicios donde van a vivir tus datos, copiar algunas claves y pegarlas en tu hosting.

### Servicios recomendados (y libertad para elegir otros)

Esta guía usa una combinación que ya probamos:

- **Hosting de la aplicación:** **Netlify**
- **Base de datos PostgreSQL:** **Neon**
- **Almacenamiento de archivos (API S3):** **Cloudflare R2**

Además vas a necesitar una **casilla de correo (SMTP)** para los avisos, las invitaciones y las contraseñas. Cuáles sirven está en el Paso 4.

**Podés usar cualquier otro proveedor compatible** sin cambiar el código. También podés instalarlo en tu propio servidor, pero esta guía no lo explica: es para quien ya sabe administrar uno. Vos elegís tus servicios y sos responsable de sus condiciones de uso, límites y planes.

---

## Paso 1 — Copiar LegajoHYS a tu cuenta de GitHub («Fork»)

1. Si todavía no tenés cuenta, creá una cuenta gratis en [github.com](https://github.com).
2. Entrá al repositorio oficial de LegajoHYS en GitHub.
3. Arriba a la derecha, hacé clic en **Fork** → **Create fork**.

> **¿Por qué hacer un «Fork»?** Porque así tu copia queda vinculada al proyecto original. Cuando salga una versión nueva, vas a poder traer las mejoras con un solo botón (**«Sync fork»**).

> **Tu copia es pública,** y GitHub no deja volverla privada. No subas ahí claves, documentos ni datos de tus clientes: LegajoHYS nunca te lo va a pedir.

---

## Paso 2 — Crear la base de datos PostgreSQL (recomendado: Neon)

1. Creá una cuenta en [neon.tech](https://neon.tech) *(o usá cualquier otra base PostgreSQL estándar)*.
2. Creá un proyecto nuevo (por ejemplo `legajohys`) y elegí **la misma región que tu hosting**, no la más cercana a tu país. Si vas a usar Netlify, como en esta guía, elegí **AWS US East (Ohio)**: es donde corre hoy tu aplicación.
   - **Por qué:** cada pantalla le pide datos a la base varias veces. Si están lejos, todo anda más lento.
   - **Elegila bien ahora:** en Neon, la región de un proyecto no se puede cambiar después.
3. Copiá la dirección de conexión (**Connection string**), que empieza con `postgresql://...`.
   - En Neon, **apagá la opción Connection pooling** antes de copiarla, porque viene prendida: LegajoHYS necesita la dirección directa para preparar y actualizar la base. Si quedó bien, la dirección no dice `-pooler`.
   - Guardala aparte: será tu variable **`DATABASE_URL`**.
   - **Nunca la compartas públicamente.**

> **Importante:** si usás otro proveedor con plan gratis, revisá que no pause ni borre la base por falta de uso.

> **Tus datos pueden quedar fuera de tu país.** La base y los archivos quedan donde estén los servicios que elijas.

---

## Paso 3 — Crear el almacenamiento de archivos S3 y configurar CORS (recomendado: Cloudflare R2)

1. Entrá a [dash.cloudflare.com](https://dash.cloudflare.com), creá una cuenta y abrí **R2 Object Storage** *(o usá cualquier otro almacenamiento compatible con la API S3)*.
   - *Nota: Cloudflare pide cargar un medio de pago para activar el cupo gratuito; revisá los límites vigentes de tu plan antes de cargar muchos archivos. Mantené la tarjeta al día: si falla un cobro, podés perder los archivos.*
2. Creá un depósito (**Create bucket**), por ejemplo `legajohys`. Nace privado, y tiene que seguir así: no actives **Public Development URL** ni **Custom Domains**, porque cualquiera con la dirección podría abrir los archivos.
3. Creá una clave de acceso: en la página de R2, buscá **Account Details**, tocá **Manage** al lado de **API Tokens** y después **Create Account API token**:
   - Permisos: **Object Read & Write**, restringido al bucket `legajohys` si te da la opción.
   - Copiá y guardá aparte estos tres datos (algunos se muestran una sola vez):
     - **Access Key ID** → **`S3_ACCESS_KEY_ID`**
     - **Secret Access Key** → **`S3_SECRET_ACCESS_KEY`**
     - **Endpoint URL** (tiene la forma `https://<TU_ID>.r2.cloudflarestorage.com`, **sin** el nombre del bucket al final) → **`S3_ENDPOINT`**
   - Para Cloudflare R2, la región es **`auto`** → **`S3_REGION`**.

### Regla CORS del depósito (necesaria para subir PDF grandes)

Los archivos PDF se suben **directo desde tu navegador al almacenamiento** (para no chocar con los límites de tamaño del hosting). Para que el navegador tenga permiso de subirlos, tenés que guardar una regla **CORS** en el bucket:

1. Entrá a tu bucket en R2 → **Settings** → **CORS Policy** → **Add CORS policy** (o **Edit**).
2. Pegá este bloque *(en el Paso 6 vas a reemplazar `https://tu-sitio.netlify.app` por la dirección real de tu sitio, **sin barra `/` al final**)*:

```json
[
  {
    "AllowedOrigins": [
      "https://tu-sitio.netlify.app"
    ],
    "AllowedMethods": [
      "GET",
      "PUT",
      "HEAD"
    ],
    "AllowedHeaders": [
      "content-type",
      "Content-Type"
    ],
    "ExposeHeaders": [
      "ETag"
    ],
    "MaxAgeSeconds": 3600
  }
]
```

3. Guardá los cambios (**Save**).

> **Consejo:** el error más común en este paso es dejar una barra `/` al final de la URL en `AllowedOrigins` o no incluir `content-type` en minúsculas. Si algo queda mal, el botón **«Probar conexión»** del Paso 6 te lo va a avisar y te va a dar el bloque listo para copiar.

---

## Paso 4 — Datos de tu correo (SMTP)

LegajoHYS manda por correo los avisos de vencimiento, las invitaciones a tu equipo, el enlace para recuperar la contraseña y, cuando vos lo pedís, la constancia de una visita a tu cliente. Para eso necesita los datos SMTP de tu casilla (puede ser la tuya o una casilla dedicada de cualquier proveedor). Tenelos a mano: no van en el hosting, los vas a cargar desde la aplicación en el Paso 6.

**Qué casillas sirven:** las que aceptan usuario y contraseña. Gmail sirve con una *contraseña de aplicación*, que pide tener activada la verificación en dos pasos. **Outlook y Hotmail no sirven,** porque ya no lo aceptan, y Microsoft 365 lo empieza a apagar a fines de enero de 2027.

- **Servidor SMTP** (host, por ejemplo `smtp.tuproveedor.com`)
- **Puerto** (habitualmente `465` o `587`)
- **Usuario** (tu dirección de correo; si tu proveedor usa otro usuario, la pantalla te pide también la dirección)
- **Contraseña** (en muchos proveedores conviene generar una *contraseña de aplicación*)

Los correos salen desde esa casilla, con el nombre de tu consultora. Si en los datos de contacto de la consultora cargás otro correo, las respuestas llegan a ese.

Si más adelante cambiás de proveedor de correo, los cambiás desde la misma pantalla, sin tocar el hosting.

---

## Paso 5 — Publicar la aplicación (recomendado: Netlify)

1. Entrá a [netlify.com](https://netlify.com) e iniciá sesión con tu cuenta de GitHub *(o usá otro hosting que soporte Next.js, o tu propio servidor)*.
2. Hacé clic en **Add new site → Import an existing project → GitHub** y elegí **tu copia (fork)** de `legajohys`.
3. Configurá las variables de entorno (**Environment variables**) con los datos que guardaste en los pasos anteriores:

| Variable | Qué va | De dónde sale |
|---|---|---|
| `DATABASE_URL` | Dirección `postgresql://...` | Paso 2 (Neon u otro PostgreSQL) |
| `S3_ENDPOINT` | Dirección del servicio S3 | Paso 3 (R2 u otro S3) |
| `S3_REGION` | `auto` en R2 (o la región de tu proveedor) | Paso 3 |
| `S3_BUCKET` | Nombre de tu bucket (ej. `legajohys`) | Paso 3 |
| `S3_ACCESS_KEY_ID` | Tu clave de acceso | Paso 3 |
| `S3_SECRET_ACCESS_KEY` | Tu clave secreta | Paso 3 |
| `S3_FORCE_PATH_STYLE` | `false` en R2/S3; `true` en algunos servidores propios (como MinIO) | Paso 3 |
| `BETTER_AUTH_SECRET` | Una clave de 32 caracteres o más: protege los ingresos y cifra la contraseña de tu correo | La generás vos (abajo) |
| `CRON_SECRET` | Otra clave de 32 caracteres o más, distinta de la anterior: protege la tarea diaria y la pantalla del primer ingreso. Si es más corta, LegajoHYS no la acepta | La generás vos (abajo) |
| `ENCABEZADO_IP` | En Netlify, `x-nf-client-connection-ip`. Le dice a LegajoHYS desde qué conexión entra cada persona, para frenar a quien prueba contraseñas | En otro hosting, buscá en su documentación en qué encabezado informa la IP del visitante |

   - **Cómo generar las dos claves:** con el generador de contraseñas de tu navegador o de tu gestor de contraseñas, solo con letras y números. Si te las da más cortas, pegá dos o tres seguidas hasta llegar a 32 caracteres. No uses palabras ni fechas. Guardalas aparte, como las demás.
   - **Marcá como secretas** (**Contains secret values**) `DATABASE_URL`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `BETTER_AUTH_SECRET` y `CRON_SECRET`. Después Netlify no te las vuelve a mostrar: por eso hay que tenerlas guardadas aparte.
   - **No cambies `BETTER_AUTH_SECRET` después.** Si la cambiás, todos tienen que volver a ingresar y vos tenés que escribir de nuevo la contraseña de tu correo.
   - **No cambies el depósito de archivos por uno vacío** cuando ya estés usando LegajoHYS: los documentos van a seguir en la lista, pero ninguno se va a poder abrir.
   - Falta una más, `BETTER_AUTH_URL`: la agregás en el punto 6, cuando ya sepas la dirección de tu sitio.

4. Hacé clic en **Deploy site**.
   - El hosting arma la aplicación y después **prepara solo la base de datos**: no tenés que correr comandos a mano.
5. Cuando termine, Netlify te va a mostrar la dirección de tu sitio (por ejemplo `https://mi-legajohys.netlify.app`). **Todavía no entres:** primero terminá los puntos que siguen.
6. Volvé a las variables de entorno, agregá **`BETTER_AUTH_URL`** con **tu dirección real**, **sin barra `/` al final**, y volvé a publicar el sitio. LegajoHYS la usa para armar los enlaces que manda por correo.
7. Volvé a tu bucket S3 → **CORS Policy** (Paso 3) y reemplazá `https://tu-sitio.netlify.app` por **tu dirección real**, **sin barra `/` al final**. Guardá y esperá unos 20 segundos.
8. Apagá las **versiones de prueba**. Netlify puede publicar una copia de prueba de tu sitio cuando alguien propone un cambio en tu copia de GitHub, y esa copia usaría tu base de datos real. En la página de tu proyecto en Netlify, entrá a **Manage → Versions and previews → Previews**, apagá **Pull request previews** y fijate que **Branch previews** diga **No other branches**. Más abajo, en **Collaboration tools**, hay dos opciones que se llaman **Deploy Previews** y **Branch deploys**: son de una barra para comentar, y apagarlas no alcanza.
   - Si tu Netlify todavía tiene el menú anterior, está en **Project configuration → Developer settings → Continuous deployment → Branches and deploy contexts → Configure**: desactivá los **Deploy Previews**, dejá **Branch deploys** en **None** y guardá (**Save**).
   - Si usás otro hosting, fijate si hace lo mismo.

---

## Paso 6 — Primer ingreso y prueba de conexión

1. Abrí la dirección de tu sitio recién publicado, en el mismo navegador donde entraste a tu hosting.
2. En el primer ingreso vas a ver la pantalla para crear tu usuario **propietario** (administrador). Te pide:
   - **Tu `CRON_SECRET`,** la clave que creaste en el Paso 5. Así nadie más puede adelantarse a tomar tu instalación.
   - Tu nombre, tu apellido, tu correo y una contraseña de 8 caracteres o más. Te conviene una frase de tres o cuatro palabras.
   - El **nombre de tu consultora** (si trabajás solo, poné tu propio nombre: es el que sale en el encabezado de los PDF).

   **Si estás instalando por primera vez y esa pantalla no aparece,** la base que conectaste ya tiene un propietario. Creá una base nueva (Paso 2), cambiá `DATABASE_URL` en tu hosting por la dirección nueva y volvé a publicar. No borres las tablas a mano: la aplicación no las vuelve a crear.
3. **Hacé público el sitio.** En las cuentas nuevas de Netlify, el sitio nace visible solo para vos: tu equipo y tus clientes verían una página de Netlify, y la tarea diaria del Paso 7 no llegaría. En la página de tu proyecto en Netlify, tocá **Make public**. Si no ves el botón, entrá a **Manage → General → Visitor access → Project visibility → Edit visibility** (en el menú anterior, **Manage** se llama **Project configuration**): **Production visibility** tiene que decir **Public**. Tus datos siguen protegidos: sin un usuario no se puede entrar. Para comprobarlo, abrí la dirección desde el celular con sus datos: tiene que aparecer el ingreso de LegajoHYS.
4. Una vez adentro, entrá a **Configuración** y tocá **«Probar conexión»**:
   - Verifica en orden: **(1) Base de datos**, **(2) Almacenamiento S3 desde el servidor** y **(3) Subida directa desde el navegador** (sube y borra un archivo diminuto de prueba).
   - Si los dos primeros dan bien y falla el tercero, te va a mostrar el aviso de CORS junto con el **bloque JSON ya armado con la dirección exacta de tu sitio**, listo para copiar y pegar en tu bucket.
5. En **Configuración**, cargá los datos de tu correo (Paso 4). Al guardarlos te llega un correo de prueba; si no sale, la pantalla te dice qué falló. Hasta que lo hagas, LegajoHYS no puede mandar avisos ni invitaciones, ni ayudarte a recuperar la contraseña.
6. *(Opcional)* Desde **Configuración** también podés ajustar:
   - El **logo, el eslogan y los datos de contacto** de tu consultora (salen en los PDF que genera LegajoHYS).
   - El **sello de tiempo**: viene activado con FreeTSA. Podés elegir otro servicio compatible (RFC 3161), con su dirección y su certificado raíz, que LegajoHYS prueba antes de guardar. También podés apagarlo, aunque sin sello lo que cargues no tiene prueba frente a terceros, ni de la fecha ni de que no cambió.
   - La **zona horaria** (por defecto Argentina, `UTC-3`).
   - El **tamaño máximo por PDF** (por defecto **50 MB**, configurable hasta **100 MB** con aviso de seguridad sobre tiempos de espera y espacio).
7. Desde **Mi perfil** cargá tu matrícula **antes de crear la primera empresa**: quien crea una empresa queda como su responsable del servicio de HyS, y tiene que tener una. Después podés pedirle a otro propietario con matrícula que lo sea, y lo tiene que aceptar. De cada matrícula van el nombre (el colegio, el consejo o la provincia) y el número. Si tenés más de una, elegí la predeterminada. Ahí también podés apagar tus avisos por correo.
8. **Si podés, sumá otro propietario de confianza,** como un socio. Si un día no podés entrar, esa persona puede seguir con el legajo. Tené en cuenta que un propietario ve y maneja todo.

---

## Paso 7 — Activar la tarea diaria (avisos de vencimiento y reintento de sellos)

Una vez por día, algún servicio externo gratuito (o el programador de tu hosting/servidor) tiene que visitar una dirección protegida de tu instalación. Con esa llamada diaria, LegajoHYS:

- Manda los correos de aviso de vencimiento (10 días antes y el día que vence) y, una vez por mes, la lista de lo que sigue vencido.
- Reintenta el sello de tiempo de los documentos que hayan quedado «sin sellar» si el servicio de sellos falló al subirlos.

Para programarla necesitás un servicio que llame a una dirección web a una hora fija y que permita agregar un **encabezado** (*header*). Si tu hosting no lo trae, hay servicios gratuitos: buscá «cron job online». Cargá estos datos:

| Dato | Qué va |
|---|---|
| Dirección (URL) | `https://tu-sitio.netlify.app/api/tarea-diaria`, con la dirección real de tu sitio |
| Método | `GET` |
| Nombre del encabezado | `Authorization` |
| Valor del encabezado | `Bearer ` seguido de tu `CRON_SECRET`, con un espacio en el medio |
| Frecuencia | Una vez por día, a la mañana. Mejor que no sea a la hora en punto, cuando se llaman todas a la vez: por ejemplo, a las 7:40. Fijate qué zona horaria usa el servicio: las 7:40 de Argentina son las 10:40 en `UTC` |

Después probala con el botón de prueba del servicio, si lo tiene:

- **Responde `200`:** quedó bien.
- **Responde una página de Netlify, o no llega:** el sitio sigue privado. Hacelo público (Paso 6, punto 3).
- **Responde `401`:** la clave no coincide. Revisá que sea la misma que en el hosting y que esté la palabra `Bearer` con el espacio.

**No pongas la clave en la dirección:** las direcciones quedan guardadas en los registros de los servicios por los que pasan. Si se llama más de una vez el mismo día, los avisos no se repiten. Si un día falla, los avisos de ese día salen en la llamada siguiente.

Hasta que la tarea corra por primera vez, y cada vez que pasen más de 48 horas sin que termine, el propietario ve un aviso en la pantalla de LegajoHYS. Si no se va, revisá los datos que cargaste en el servicio.

---

## Paso 8 — En el celular

No hay que bajar nada de una tienda. LegajoHYS se usa desde el navegador o, si lo agregás a la pantalla de inicio, en su propia ventana, como una aplicación más. De las dos formas necesita conexión a internet. Cada persona del equipo entra desde su propio celular, con su propio usuario.

1. Abrí en el celular la dirección de tu sitio e ingresá con tu correo y tu contraseña. Si el celular es tuyo, marcá **No cerrar sesión**: si no, te la vuelve a pedir al cerrarlo o a las 12 horas sin uso.
2. Si querés tenerlo a mano, agregalo a la pantalla de inicio. Desde ese ícono se abre sin la barra del navegador. Tocá tus iniciales, arriba a la derecha, y después **Instalar en el celular**. También podés hacerlo desde el navegador:
   - **iPhone:** en Safari, tocá **Compartir → Agregar a inicio**. Si te ofrece abrirlo como aplicación web, dejalo activado. La primera vez que lo abras desde el ícono te va a pedir que ingreses de nuevo.
   - **Android:** en Chrome, abrí el menú de los tres puntos y tocá **Agregar a la pantalla principal**. Si te da a elegir, tocá **Instalar**.
   - **Los enlaces que te llegan por correo,** en el iPhone, se abren en el navegador y no en la aplicación: ahí también puede pedirte que ingreses.
3. Ponele bloqueo de pantalla al celular: si marcaste **No cerrar sesión**, queda abierta.

**Si vas a un lugar sin señal,** bajá antes los checklists y la constancia de visita en blanco, e imprimilos: ya traen los datos de la empresa y del lugar. Al volver, subilos completados en PDF, o cargalos en LegajoHYS con el día en que los hiciste.

**Si se corta la conexión mientras completás un checklist,** no cierres la pantalla: lo último que contestaste se guarda solo cuando vuelve. Para firmar hace falta conexión.

---

## Cómo actualizar cuando salga una versión nueva

1. Si no lo desactivaste, LegajoHYS te va a avisar en pantalla (solo al propietario) cuando haya una versión nueva.
2. **Antes de actualizar,** bajá la copia de las empresas que la lista marca con cambios (abajo, «Copias de seguridad»).
3. Entrá a tu copia (**fork**) de `legajohys` en GitHub.
4. Si hay novedades, hacé clic en **Sync fork → Update branch**. Te trae solo versiones terminadas.
5. Tu hosting detecta el cambio, vuelve a publicar la aplicación y **actualiza sola la base de datos**. Tus documentos y datos no se borran. Si algo falla, sigue andando la versión que tenías.

---

## Si olvidaste tu contraseña y el correo no funciona

Normalmente la contraseña se recupera por correo. Si además el correo dejó de funcionar, el propietario puede volver a entrar desde el hosting:

1. Entrá a tu cuenta del hosting y abrí la lista de variables de entorno (la misma del Paso 5).
2. Agregá la variable **`CLAVE_DE_EMERGENCIA`** y, como valor, una clave nueva de 20 caracteres o más. Si es más corta, LegajoHYS no la acepta. Cada clave sirve **una sola vez**.
3. Volvé a publicar el sitio, para que LegajoHYS lea la variable nueva.
4. En la pantalla de ingreso, tocá **Entrar con la clave de emergencia**. Escribí tu correo y esa clave, y elegí una contraseña nueva.
5. Ya adentro, arreglá los datos del correo en **Configuración** y volvé a dibujar tu firma en **Mi perfil**: por seguridad, al entrar con esta clave se borra la que tenías guardada.
6. **Borrá la variable del hosting y volvé a publicar.** Mientras siga ahí, LegajoHYS te lo recuerda en pantalla.

**Si el único propietario ya no está,** quien maneje la cuenta del hosting puede seguir estos mismos pasos con el correo de esa persona. Una vez adentro, invitate con tu propio correo como propietario, entrá con tu usuario y desactivá el anterior. Lo que esa persona hizo y firmó sigue con su nombre. No firmes nada con su usuario.

---

## Copias de seguridad

Los planes gratuitos no suelen garantizar respaldos automáticos. **Cada tanto bajá la copia de seguridad** desde **Configuración → Copias de seguridad** (solo entran los propietarios, y hay que escribir la contraseña) y guardala en un lugar seguro fuera del hosting: los ZIP no van cifrados y tienen los datos de los trabajadores. Si alguna vez perdés la base o querés mudarte de proveedor, los volvés a cargar en una instalación nueva y seguís donde estabas.

Bajan dos clases de ZIP:

- **Uno por cada empresa,** con todo lo suyo y un índice que se abre con doble clic. También sirve para entregárselo al cliente.
- **Uno general,** que baja siempre junto con los otros. Lleva los usuarios, la configuración, las plantillas y el registro de actividad. **Sin él no se puede recuperar nada, y no es para entregar:** nombra a todos tus clientes.

Se baja **de a una empresa por vez**. La lista te muestra la fecha de la última copia de cada una y cuánto pesa, y marca las que cambiaron desde entonces: bajá esas. La primera vez son todas.

**Una empresa con un PDF pendiente no se puede bajar, archivar ni eliminar.** Por ejemplo, si una visita espera la firma del responsable. La pantalla te dice qué falta. Si el responsable no puede firmar, podés sacar el PDF con la firma de quien hizo la visita.

**Para recuperar todo** hacen falta el último ZIP de cada empresa y el último general. Elegilos todos juntos: LegajoHYS te dice si falta alguno antes de empezar. Los más viejos los podés borrar.

Lo que borres en LegajoHYS sigue en los ZIP que ya bajaste. Si tenés que eliminarlo del todo, borrá también esos ZIP.

Si una empresa tuvo cambios y pasan 30 días sin una copia nueva, LegajoHYS te lo recuerda en la pantalla. En **Configuración** podés elegir 15, 30, 60 o 90 días, o 0 para que no avise.

**Si te mudás de proveedor, antes de bajar la copia** pedile a todo tu equipo que no cargue nada más en la instalación vieja: lo que se cargue después no pasa a la nueva. Después de cargar los ZIP, las páginas de consulta quedan apagadas: volvé a activarlas y pasá el código nuevo, y también el enlace si cambió la dirección. En la instalación nueva, `BETTER_AUTH_URL` y la regla CORS llevan la dirección nueva. La contraseña de tu correo tampoco va en la copia: escribila de nuevo en **Configuración**.

**Apagá la instalación vieja** recién cuando hayas comprobado que en la nueva está todo. Si quedan las dos andando, alguien puede seguir cargando en la vieja, y los avisos llegan repetidos.
