# LA SÉPTIMA TROMPETA
### Unidos en la fe, firmes en Cristo

Aplicación de la iglesia para organizar vigilias, reuniones, cultos, pedidos de oración, avisos, estudios bíblicos y miembros. Funciona como **APK de Android** y también como **página web instalable** desde el navegador.

Todo es **gratis**: Firebase (plan Spark, sin tarjeta) para la base de datos y las cuentas, y GitHub para generar el APK y publicar la web.

---

## 1. Qué incluye

| Sección | Qué hace |
|---|---|
| Inicio | Saludo personalizado, versículo del día, próxima vigilia, semana, próximas actividades, avisos importantes, accesos rápidos |
| Calendario | Vista mensual y semanal con todas las actividades y vigilias; detalle de cada una |
| Vigilias | Crear vigilias, generar turnos automáticamente, asignar responsables, cupo por turno, anotarse, confirmar asistencia, registrar hermanos, editar/cancelar/eliminar turnos, compartir cronograma |
| Ayunos | Convocar ayunos de uno o varios días (total, parcial, de Daniel, sólo líquidos o libre), con horario, motivos de oración, versículo y cierre. Los hermanos se unen eligiendo su modalidad (pueden ayunar en privado sin mostrar su nombre) y marcan cada día cumplido. Recordatorios al comenzar y al terminar |
| Reuniones y cultos | Cultos, oración, estudios, líderes, encuentros especiales, campañas, jóvenes. Fecha, horario, lugar, descripción, responsable. Confirmación de asistencia (sí / tal vez / no) |
| Oración | Pedidos, testimonios, «Oraré por esto», marcar respondido (con testimonio), publicación anónima y **pedidos privados** que sólo ven pastores/líderes autorizados |
| Avisos | Avisos generales, cambios de horario, anuncios, nuevas actividades, comunicados pastorales. Importantes y fijados |
| Estudios bíblicos | Estudios, reflexiones, versículos, enseñanzas y material (con enlace). Buscador |
| Miembros | Directorio con foto, función, ministerio y grupo. Teléfono protegido |
| Notificaciones | Avisos nuevos, nuevas actividades, cambios, confirmaciones y recordatorios antes de cada actividad y de tus turnos |
| Mi perfil | Foto, datos, teléfono (público o sólo líderes), modo claro/oscuro/automático, preferencias de notificaciones, mis turnos, cerrar sesión |
| Servidores del culto | Quién dirige, predica, toca, hace la ofrenda, recibe o limpia en cada actividad. A cada uno le llega su servicio y confirma o pide cambio |
| Alabanza | Repertorio de canciones (tono, enlace) y la lista de cada culto para los músicos |
| Predicaciones | Mensajes con predicador, cita, serie, enlace a YouTube y resumen, con buscador |
| Encuestas | Preguntas rápidas con resultados en vivo, sin mostrar quién votó |
| Ministerios y grupos | Espacio de cada ministerio con integrantes, agenda propia y mensajes que sólo ven sus integrantes y los líderes |
| Eventos con inscripción | Retiros, campamentos o congresos con cupo, requisitos, lista de inscriptos y notas |
| Asistencia con código | El encargado muestra un código de 4 números en el culto y cada hermano lo escribe en su teléfono. Estadísticas por actividad y aviso de hermanos que no vienen hace 3 semanas |
| Cuidado pastoral | Pedir visita o cita con el pastor (privado) y seguimiento de visitas y nuevos creyentes con acompañante e historial de contactos |
| Ayuda práctica | «Necesito» y «Ofrezco»: mudanzas, ropa, trámites, con contacto por WhatsApp |
| Cumpleaños | Cada uno carga día y mes (sin año); en el inicio aparece quién cumple, con saludo por WhatsApp |
| Crecer en la fe | Devocional diario de los pastores, la Biblia en un año con racha, versículo semanal para memorizar, diario de oración privado y cadena de oración 24/7 con recordatorio semanal |
| Ofrendas | Alias, CBU y datos de la iglesia para copiar con un toque |
| Compartir | Por WhatsApp, o como imagen lista para estados (versículo, actividades, vigilias, ayunos, avisos) |
| Modo proyector | Pantalla completa para la TV del templo: versículo, devocional, vigilia con turnos, ayuno, actividades y avisos |
| Administración | Resumen, aprobación de cuentas, roles y permisos, ministerios y grupos, asistencia, versículos programados |

**Niveles de acceso**

- **Administrador**: control total.
- **Pastor / Líder**: el administrador le habilita lo que puede hacer: organizar reuniones, organizar vigilias, publicar avisos, gestionar pedidos privados, publicar estudios. Además puede asignar ministerio y grupo a los hermanos.
- **Miembro**: consulta actividades, se anota en vigilias, confirma asistencia, publica pedidos y testimonios.

La seguridad no depende sólo de la pantalla: las **reglas de Firestore** (`firestore.rules`) bloquean en el servidor cualquier acción que el usuario no tenga permitida.

---

## 2. Estructura del proyecto

```
index.html                 Página principal
manifest.webmanifest       Datos para instalar como app web
sw.js                      Funcionamiento sin conexión y notificaciones web
css/app.css                Diseño (azul oscuro, dorado, blanco; claro y oscuro)
img/                       Logo e íconos
js/config.js               ← ACÁ VAN LOS DATOS DE TU FIREBASE
js/data.js                 Conexión con la base de datos (Firebase o modo prueba)
js/store.js                Sincronización en tiempo real y permisos
js/notificaciones.js       Notificaciones y recordatorios
js/versiculos.js           Versículos del día (RVR1960)
js/ui.js, js/tema.js       Utilidades de pantalla y modo claro/oscuro
js/views/*.js              Cada pantalla (inicio, calendario, vigilias, etc.)
firestore.rules            Reglas de seguridad de la base de datos
.github/workflows/         Generación automática del APK y de la web
assets/, android-res/      Íconos para Android
capacitor.config.json      Configuración de la app Android
package.json               Componentes que usa GitHub para armar el APK
```

Para agregar funciones nuevas: se crea un archivo en `js/views/`, se agrega la ruta en `js/app.js` (objeto `RUTAS`) y, si guarda datos nuevos, una colección en `js/store.js` y su regla en `firestore.rules`.

---

## 3. Configurar la base de datos (Firebase) — una sola vez, ~15 minutos

Mientras `js/config.js` esté vacío, la app funciona en **MODO DE PRUEBA** (aparece un cartel arriba): los datos quedan sólo en ese teléfono. Para que toda la iglesia comparta la información:

1. Entrá a **https://console.firebase.google.com** con tu cuenta de Google y tocá **Crear un proyecto**. Nombre: `septima-trompeta`. Podés desactivar Google Analytics.
2. **Cuentas de usuario**: menú *Compilación → Authentication → Comenzar → Correo electrónico/contraseña → Habilitar → Guardar*.
   - En *Authentication → Plantillas* podés poner el idioma en **Español** para el correo de recuperación de contraseña.
3. **Base de datos**: *Compilación → Firestore Database → Crear base de datos*. Ubicación: `southamerica-east1 (São Paulo)`. Elegí **modo de producción**.
4. **Reglas de seguridad**: en Firestore, pestaña **Reglas**. Borrá todo, pegá el contenido completo del archivo `firestore.rules` y tocá **Publicar**.
5. **Conectar la app**: tocá el engranaje ⚙ → *Configuración del proyecto* → abajo, en *Tus apps*, el ícono **`</>`** (Web). Nombre: `Séptima Trompeta`. Firebase te muestra un bloque `firebaseConfig`. Copiá esos valores en `js/config.js`:

```js
export const firebaseConfig = {
  apiKey: "AIza....",
  authDomain: "septima-trompeta.firebaseapp.com",
  projectId: "septima-trompeta",
  storageBucket: "septima-trompeta.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```

6. **Dominio de la web** (sólo si usás la versión web en GitHub Pages): *Authentication → Configuración → Dominios autorizados → Agregar dominio* → `TU-USUARIO.github.io`.

> **Importante: la primera persona que se registra queda como ADMINISTRADOR.** Registrate vos primero, antes de pasar la app a los hermanos. Todos los demás quedan «pendientes» hasta que un administrador los apruebe.

Estos datos de `firebaseConfig` no son secretos (identifican el proyecto); la protección real la dan las reglas del paso 4.

---

## 4. Subir el proyecto a GitHub

Desde el navegador (no hace falta instalar nada en la computadora):

1. Entrá a **https://github.com/new** → nombre `septima-trompeta` → *Private* (recomendado) → **Create repository**.
2. En el repositorio vacío tocá **uploading an existing file**. Descomprimí el ZIP en la computadora y **arrastrá todo el contenido de la carpeta `septima-trompeta`** (incluida la carpeta `.github`). Tocá **Commit changes**.
   - Si la carpeta `.github` no aparece (está oculta), en el explorador de archivos activá «Mostrar archivos ocultos» (Ctrl+H en Linux).
3. Cada vez que cambies algo (por ejemplo `js/config.js`), editalo en GitHub con el lápiz ✏ y guardá con **Commit changes**. GitHub vuelve a generar el APK y la web solo.

---

## 5. Generar el APK de Android

El APK se arma **automáticamente en GitHub** (con GitHub Actions) cada vez que subís cambios. No necesitás Android Studio.

1. En tu repositorio, pestaña **Actions**. Si pide permiso, tocá *I understand my workflows, go ahead and enable them*.
2. Esperá que «Generar APK Android» termine con ✅ (tarda unos 6 a 10 minutos).
3. Descargá el APK desde el celular: en el repositorio, **Releases → «La Séptima Trompeta — APK más reciente» → LaSeptimaTrompeta.apk**. (También queda en *Actions → la ejecución → Artifacts*.)
4. Abrí el archivo en el teléfono y permití «Instalar apps desconocidas» cuando lo pida.
5. La primera vez la app pide permiso para **notificaciones**: tocá *Permitir*.

**Firma (para poder actualizar la app sin desinstalar):** junto con este proyecto recibiste el archivo *Clave de firma Android - GUARDAR.txt*. Cargá los 3 secretos que indica en *Settings → Secrets and variables → Actions → New repository secret*. Desde ese momento todos los APK salen firmados con la misma clave y se instalan encima de la versión anterior. **No subas ese archivo al repositorio y guardalo en un lugar seguro.**

Si el repositorio es privado, para que los hermanos descarguen el APK compartilo por WhatsApp o Drive, o hacé público el repositorio (los datos de la iglesia no están en el código, están protegidos en Firebase).

---

## 6. Versión web (opcional)

Para usar la app desde cualquier navegador y poder «Agregar a pantalla de inicio»:

1. Repositorio → **Settings → Pages → Source: GitHub Actions**.
2. Cuando termine «Publicar versión web» en *Actions*, la app queda en `https://TU-USUARIO.github.io/septima-trompeta/`.
   - GitHub Pages en repositorios privados requiere un plan pago; si querés la web gratis, el repositorio tiene que ser público.
3. Acordate de agregar ese dominio en Firebase (paso 3.6).

---

## 7. Cómo administrar la aplicación

**Aprobar hermanos**: *Mi perfil → Administración → Usuarios*. Arriba aparecen las cuentas «Esperando aprobación»: **Aprobar** o **Rechazar**.

**Nombrar pastores y líderes**: en *Usuarios* tocá a la persona → *Nivel de acceso: Pastor / Líder* → marcá sus permisos → *Guardar*. Ahí también se carga su **función** (Pastor, Diácono, Maestra…), ministerio y grupo, o se **desactiva** una cuenta. Siempre tiene que quedar al menos un administrador.

**Ministerios y grupos**: *Administración → Ministerios → Nuevo ministerio o grupo*. Después se asignan desde *Usuarios* o desde *Miembros → (hermano) → Asignar ministerio y grupo*. En *Miembros* se puede filtrar por ministerio o grupo.

**Organizar una vigilia**: *Vigilias → +*. Poné nombre, fecha, desde y hasta (si termina después de medianoche, la app lo entiende), lugar, responsable, duración de cada turno y cuántas personas por turno. Los turnos se crean solos. Dentro de la vigilia podés:
- **Agregar turno** o tocar ✏ en un turno para cambiar horario, cupo y responsable, cancelarlo o eliminarlo.
- **Registrar hermano** para anotar a alguien que no usa la app.
- Quitar a alguien con la ✕ junto a su nombre.
- **Compartir cronograma** por WhatsApp.

**Permisos de los líderes**: además de los anteriores, ahora hay «Repertorio y listas de alabanza» y el permiso «Cuidado pastoral» (pedidos privados, visitas, citas y nuevos creyentes). Los servidores y la asistencia con código los maneja quien tiene «Organizar reuniones y cultos». Devocionales, predicaciones y versículos para memorizar, quien tiene «Publicar estudios bíblicos».

**Servidores**: abrí una actividad → *Servidores → + Asignar*. En *Más → Servidores* está el cronograma completo para compartir.

**Asistencia con código**: el día de la actividad, abrila y tocá *Mostrar código*. Mostrá el número en la pantalla o decilo en voz alta. Quien no tenga teléfono se marca con *Marcar a un hermano*. Los resultados y los hermanos ausentes están en *Administración → Asistencia*.

**Eventos con inscripción**: al crear la actividad marcá «Requiere inscripción», el cupo y los requisitos.

**Ofrendas**: *Más → Ofrendas → Editar datos* (sólo el administrador).

**Modo proyector**: *Más → Modo proyector* en un teléfono o computadora conectada a la TV. Tocá la pantalla para pasar a la siguiente.

**Ayunos**: *Vigilias → Ayunos → +* (o *Calendario → + → Ayuno*). Poné nombre, tipo, días, horario, motivos de oración (uno por renglón), un versículo y, si hay, el culto de cierre. Para que un líder pueda convocar ayunos, marcale el permiso «Convocar ayunos». En *Administración → Asistencia* ves cuántos hermanos se unieron y cuántos días cumplieron.

**Reuniones y cultos**: *Calendario → +* o *Reuniones → +*. Para ver quién confirma: abrí la actividad (sección Confirmaciones) o *Administración → Asistencia*.

**Avisos**: *Avisos → +*. Marcá «IMPORTANTE» para destacarlo y notificar a todos. «Fijar» lo deja arriba.

**Pedidos de oración privados**: los ven sólo su autor, el administrador y los líderes con el permiso «Ver y gestionar pedidos de oración privados» (pestaña *Privados* en Oración). Quienes tienen ese permiso también pueden borrar publicaciones inapropiadas.

**Versículo del día**: cada día se muestra uno de la lista incluida (Reina-Valera 1960). Para elegir el de una fecha: *Administración → Versículos → Programar versículo*.

**Estudios bíblicos**: *Estudios → +*. Para PDF o videos, subilos a Google Drive o YouTube y pegá el enlace.

---

> **Cada vez que se agregan funciones nuevas que guardan datos (como los Ayunos), hay que volver a copiar `firestore.rules` y publicarlo en Firestore → Reglas.** Si no, esa sección muestra «No tenés permiso».

## 8. Notificaciones: cómo funcionan

- **Recordatorios** (antes de cada reunión, vigilia y de tus turnos): se programan en el teléfono y **suenan aunque la app esté cerrada** (en el APK). Cada uno elige en *Mi perfil* cuánto antes avisar y si quiere todas las reuniones o sólo las que confirmó.
- **Avisos nuevos, nuevas actividades, cambios y cancelaciones**: llegan al instante mientras la app está abierta o en segundo plano, y si estaba cerrada aparecen al volver a abrirla (quedan todos en la campana 🔔).
- Si más adelante quieren que los avisos lleguen en el momento aunque la app esté cerrada por días, se puede agregar Firebase Cloud Messaging con una función en la nube (requiere activar el plan Blaze de Firebase, que tiene una cuota gratuita pero pide tarjeta). La app ya está preparada para sumarlo.

---

## 9. Volver a una versión anterior

Antes de cada cambio grande se guarda un punto de restauración en GitHub, como una rama con el nombre `respaldo-…` (por ejemplo `respaldo-v2.2`). Para volver: pedile a Claude «restaurá la versión respaldo-v2.2». Copia ese código a `main` y GitHub genera el APK de esa versión.

## 10. Costos y límites del plan gratuito

El plan gratuito de Firebase alcanza holgadamente para una iglesia: 50.000 lecturas y 20.000 escrituras por día, 1 GB de datos. La app sólo descarga las actividades de las últimas semanas en adelante y guarda una copia en el teléfono para gastar lo mínimo. Las fotos de perfil se reducen automáticamente.

---

## 11. Probar sin Firebase

Abriendo `index.html` desde un servidor local (por ejemplo `python3 -m http.server` dentro de la carpeta y entrando a `http://localhost:8000`), la app funciona en **MODO DE PRUEBA**: todo guarda de verdad, pero sólo en ese navegador. Sirve para conocer la app antes de configurar Firebase. No uses ese modo con la iglesia.

---

*Versículos: Reina-Valera 1960 © Sociedades Bíblicas en América Latina, 1960. Renovado © Sociedades Bíblicas Unidas, 1988. Utilizado con permiso.*
