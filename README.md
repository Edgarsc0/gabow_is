# Gabow Project

Bienvenido al repositorio de Gabow. A continuación, encontrarás las instrucciones paso a paso para configurar y ejecutar el proyecto localmente (orientado a usuarios de Windows 11).

## 1. Configuración de la Base de Datos
1. Asegúrate de tener MySQL instalado y en ejecución.
2. Crea una base de datos o utiliza tu entorno local para importar la base de datos del proyecto.
3. Debes ejecutar (importar) el dump de la base de datos `"gabow_db"` que se te envió previamente por mensaje directo.
4. Una vez importada la base de datos, abre el archivo `backend/core/settings.py` y verifica/modifica las credenciales de conexión (usuario, contraseña, puerto, nombre de la db) para que coincidan con las de tu entorno local.

## 2. Configuración del Backend (Django)
Abre tu terminal (Símbolo del sistema o PowerShell) y navega a la carpeta `backend`:
```bash
cd backend
```
Crea un entorno virtual de Python:
```bash
python -m venv venv
```
Activa el entorno virtual (Comando para Windows 11):
```bash
venv\Scripts\activate
```
Instala las dependencias del proyecto:
```bash
pip install -r requirements.txt
```
Aplica migraciones (si es necesario) y ejecuta el servidor de desarrollo:
```bash
python manage.py runserver 9000
```
*(El backend por defecto estará corriendo en `http://localhost:9000`)*

## 3. Configuración del Frontend (Next.js)
Abre otra pestaña o ventana de tu terminal y navega a la carpeta `gabow`:
```bash
cd gabow
```
El frontend necesita algunas variables de entorno para conectarse con el backend y definir los permisos de administrador. Crea o edita el archivo `.env.local` dentro de la carpeta `gabow/` y asegúrate de configurar correctamente lo siguiente:

```env
# URL de conexión con tu backend (ajusta el puerto si tu backend corre en otro diferente a 9000)
API_URL=http://localhost:9000
NEXT_PUBLIC_API_URL=http://localhost:9000

# Correos de los administradores del sistema (Separados por coma si son varios)
# IMPORTANTE: Coloca tu correo electrónico de Google aquí para tener permisos de administrador.
ADMIN_EMAILS=tu_correo@gmail.com,otro_admin@gmail.com
```

Instala las dependencias de Node:
```bash
npm install
```
Finalmente, ejecuta el servidor del frontend:
```bash
npm run dev
```

El frontend estará disponible en tu navegador en `http://localhost:3001` (o el puerto que te asigne Next.js por defecto).
