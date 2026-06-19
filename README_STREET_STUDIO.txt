STREET STUDIO - PROYECTO FINAL FIREBASE

ARCHIVOS PRINCIPALES:
- index.html: página principal lista para subir a GitHub Pages.
- js/app.js: contiene conexión Firebase, reservas, calendario, panel admin y exportación CSV.
- images/: imágenes de servicios.
- logo/: logo de Street Studio.

CÓMO PROBAR EN TU COMPUTADORA:
1. Abre la carpeta en VS Code.
2. Da clic derecho sobre index.html.
3. Selecciona "Open with Live Server".
4. No abras el archivo con doble clic, porque Firebase puede fallar con rutas locales.

CÓMO SUBIR A GITHUB PAGES:
1. Sube TODO el contenido de esta carpeta al repositorio.
2. Asegúrate de que el archivo se llame index.html.
3. Ve a Settings > Pages.
4. Source: Deploy from branch.
5. Branch: main / root.
6. Guarda y espera la URL.

FIREBASE YA ESTÁ CONFIGURADO CON:
projectId: street-studio-f99e2

IMPORTANTE:
Para que el formulario público pueda guardar reservas y el admin pueda leerlas, usa estas reglas temporales en Firestore mientras pruebas:

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /reservas/{document} {
      allow create: if true;
      allow read, update, delete: if request.auth != null;
    }
  }
}

ADMIN:
Entra desde el botón ADMIN de la página.
Usa el correo y contraseña que creaste en Firebase Authentication.

COLECCIÓN DE FIRESTORE:
La colección se crea sola con el nombre:
reservas

Cada reserva guarda:
- nombre
- telefono
- servicio
- categoria
- precio
- fecha
- hora
- estado
- fechaRegistro
