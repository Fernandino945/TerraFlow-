# 🌱 TerraFlow — Plataforma IoT de Riego Inteligente

Sistema de automatización de riego agrícola de lazo cerrado con dashboard web en tiempo real, integración climática, persistencia en MongoDB, control manual/automático de válvulas y mitigación de riesgo técnico (watchdog/failsafe).

---

## 🏗️ Arquitectura

```
terraflow/
├── backend/          # FastAPI — Python 3.11
│   └── app/
│       ├── api/      # Endpoints REST (sensors, valves, weather, alerts, reports, location)
│       ├── core/     # Config, scheduler, state store, conexión MongoDB
│       ├── models/   # Schemas Pydantic
│       └── services/ # Weather (Open-Meteo), lógica de riego, watchdog/failsafe
├── frontend/         # React 18 + TypeScript + Vite
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── hooks/
│       └── services/ # API client
├── nginx/            # Proxy reverso
└── docker-compose.yml
```

---

## 🚀 Instalación y primer arranque

La forma recomendada para ejecutar TerraFlow desde un clon limpio es Docker Compose.
No necesitas instalar Python, Node.js ni MongoDB en tu equipo: Docker instala las
dependencias dentro de los contenedores.

### Requisitos

- Git, para clonar el repositorio.
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado y
  abierto (incluye Docker Compose v2). En Linux, Docker Engine y el plugin Compose.
- Conexión a Internet durante la primera instalación, para descargar imágenes y
  dependencias.
- Puertos **80**, **5173**, **8000** y **27017** disponibles en tu equipo.

### 1. Clonar el repositorio

Desde una terminal, ve a la carpeta donde quieras guardar el proyecto y ejecuta:

```powershell
git clone https://github.com/Fernandino945/TerraFlow-.git
cd TerraFlow-
```

Si ya descargaste el repositorio desde GitHub como ZIP, descomprímelo y abre una
terminal en la carpeta que contiene `docker-compose.yml`.

### 2. Preparar la configuración local

Crea el archivo `.env` a partir de la plantilla:

```powershell
Copy-Item .env.example .env
```

Abre `.env` y reemplaza `NODE_API_KEY=cambia_esta_clave` por una clave aleatoria
propia (por ejemplo, una cadena larga de al menos 32 caracteres). Esta clave se
usa para autenticar las peticiones del nodo ESP32; no compartas ni publiques el
archivo `.env`. Para el dashboard y la API local se puede completar el arranque
sin conectar un ESP32.

### 3. (Opcional) Habilitar datos simulados

Por defecto `SIMULATE_SENSORS=false`: el dashboard arranca, pero las lecturas
provienen de sensores físicos y no habrá datos de demostración si todavía no has
conectado un nodo. Para probar la interfaz sin hardware, abre
`docker-compose.yml` y cambia `SIMULATE_SENSORS=false` por
`SIMULATE_SENSORS=true` antes de iniciar los servicios.

### 4. Construir e iniciar los servicios

Con Docker Desktop abierto, desde la raíz del proyecto ejecuta:

```powershell
docker compose up --build
```

La primera ejecución descarga las imágenes de MongoDB, Python, Node y Nginx e
instala las dependencias; puede tardar varios minutos. Deja esta terminal abierta
para ver los logs. Cuando los servicios estén listos, abre el dashboard en el
navegador. Para ejecutar en segundo plano, usa `docker compose up -d --build`.

### 5. Comprobar que inició correctamente

En otra terminal, desde la carpeta del proyecto, puedes revisar el estado:

```powershell
docker compose ps
```

Comprueba también que la API responde:

```powershell
Invoke-RestMethod http://localhost/api/health
```

Debe responder con estado `ok`. Si activaste el simulador, espera unos segundos
y recarga el dashboard para ver las lecturas generadas.

### 6. Abrir la aplicación

| Servicio | URL |
|---|---|
| Dashboard (a través de Nginx) | http://localhost |
| Dashboard de desarrollo Vite | http://localhost:5173 |
| API (documentación interactiva) | http://localhost/docs |
| API (comprobación de estado) | http://localhost/api/health |
| MongoDB (conexión local) | `mongodb://localhost:27017` |

El puerto **8000** también expone directamente la API y su documentación en
`http://localhost:8000/docs`. Los puertos de los contenedores están publicados
solo en la máquina local.

### Conectar y configurar el nodo ESP32 (opcional)

El dashboard y el backend se pueden probar sin hardware usando el simulador. Para
recibir datos reales, además de iniciar TerraFlow, hay que preparar el ESP32 y
darle una URL HTTPS pública para comunicarse con el backend. Sigue estos pasos en
orden; la [guía de prueba de hardware](firmware/wokwi-node/HARDWARE-TEST.md)
contiene el pinout, las pruebas eléctricas y la secuencia completa para validar
el relé y la válvula.

#### 1. Instalar las herramientas y elegir el sketch

1. Instala [Arduino IDE 2](https://www.arduino.cc/en/software).
2. En Arduino IDE, instala el soporte de placas ESP32 de Espressif desde el
   Administrador de placas y selecciona **ESP32 Dev Module**.
3. Este repositorio contiene dos copias del firmware. Para Arduino IDE abre
   `firmware/wokwi-node/sketch/sketch.ino`; para Wokwi se usa
   `firmware/wokwi-node/sketch.ino`. No mezcles archivos entre las dos carpetas:
   los archivos `secrets.h` y `root_ca.h` deben estar junto al `sketch.ino` que
   vas a compilar.
4. Instala las librerías `OneWire` y `DallasTemperature` indicadas en
   `firmware/wokwi-node/libraries.txt` desde el Administrador de bibliotecas de
   Arduino.

#### 2. Crear `secrets.h` con los datos del nodo

El archivo `.env` del proyecto configura la clave del backend, pero no configura
el Wi-Fi ni el firmware. Crea un archivo llamado `secrets.h` en la misma carpeta
del sketch que elegiste y completa estas cuatro definiciones:

```cpp
#pragma once

#define WIFI_SSID    "NOMBRE_DE_TU_WIFI_2_4_GHZ"
#define WIFI_PASS    "CONTRASENA_DE_TU_WIFI"
#define BACKEND_BASE "https://TU-DOMINIO-PUBLICO"
#define NODE_API_KEY "PEGA_AQUI_LA_MISMA_CLAVE_QUE_EN_ENV"
```

- `WIFI_SSID` y `WIFI_PASS`: nombre y contraseña de la red Wi-Fi a la que se
  conectará el ESP32. Usa una red compatible con ESP32 (2,4 GHz).
- `BACKEND_BASE`: dirección HTTPS pública que se obtiene en el paso de ngrok;
  no agregues `/api` ni una barra final. El firmware construye las rutas de la
  API a partir de esta dirección.
- `NODE_API_KEY`: debe coincidir exactamente con `NODE_API_KEY` en el `.env` de
  la raíz. Si las claves no coinciden, el backend rechazará las lecturas y los
  heartbeats.

Si todavía no generaste una clave, en PowerShell puedes crear una aleatoria con:

```powershell
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$bytes = New-Object byte[] 32
$rng.GetBytes($bytes)
$NODE_API_KEY = [Convert]::ToBase64String($bytes)
$rng.Dispose()
$NODE_API_KEY
```

Copia el valor que imprime el último comando tanto en `.env` como en
`secrets.h`. Si cambias la clave de `.env` después de iniciar el backend,
recréalo para aplicar el cambio:

```powershell
docker compose up -d --force-recreate backend
```

#### 3. Crear `root_ca.h` para HTTPS

El ESP32 valida el certificado HTTPS del servidor; para ello necesita el
certificado raíz de la autoridad certificadora (CA) que firma el certificado de
tu dominio público. Crea `root_ca.h` junto al sketch y usa esta estructura,
reemplazando el texto de ejemplo por el certificado raíz completo:

```cpp
#pragma once

const char* ROOT_CA_PEM = R"EOF(
-----BEGIN CERTIFICATE-----
PEGA_AQUI_TODO_EL_CERTIFICADO_RAIZ_PEM
-----END CERTIFICATE-----
)EOF";
```

Obtén el certificado raíz desde la cadena de certificados del dominio HTTPS
(por ejemplo, abre el dominio en el navegador, consulta su certificado y exporta
el certificado raíz de la cadena en formato PEM/Base-64). Copia el certificado
completo, incluidos `BEGIN CERTIFICATE` y `END CERTIFICATE`; no dejes el texto
de ejemplo. No pegues aquí la clave privada del servidor ni el certificado de
cliente. No desactives la validación TLS con `setInsecure()`.

#### 4. Iniciar el backend público y completar la URL

El backend de Docker está publicado solo en la máquina local; el ESP32 y Wokwi no
pueden usar `localhost` para alcanzarlo. Para recibir peticiones del nodo desde
fuera del equipo, sigue la sección
[Acceso remoto seguro con ngrok](#-acceso-remoto-seguro-con-ngrok). Inicia
ngrok después de levantar Docker, copia la URL HTTPS que muestra y úsala como
`BACKEND_BASE` en `secrets.h`. Mantén ngrok en ejecución mientras el nodo esté
conectado. Si la URL cambia, actualízala en `secrets.h` y vuelve a cargar el
firmware.

La política de ngrok permite la telemetría y los heartbeats autenticados del
nodo, pero bloquea las operaciones de escritura del dashboard desde Internet.
Usa el dashboard local (`http://localhost`) para operar el sistema.

#### 5. Compilar, cargar y verificar

1. Conecta el ESP32 por USB y abre el sketch elegido en Arduino IDE.
2. Selecciona la placa **ESP32 Dev Module** y el puerto serie correspondiente;
   compila y carga el firmware.
3. Abre el Monitor serie a **115200 baudios**. Confirma la conexión Wi-Fi y la
   sincronización de hora.
4. Busca `HEARTBEAT -> 200`. El código `200` confirma que el backend aceptó el
   heartbeat; las lecturas del sensor se envían aproximadamente cada 30 segundos.
5. Abre el dashboard y revisa el estado del nodo y las lecturas. Si no aparece
   conexión, confirma la URL, que ngrok siga activo, que la clave de ambos
   archivos coincida y que `root_ca.h` contenga el certificado correcto.

Si algo falla, revisa primero estos casos:

| Síntoma | Qué revisar |
|---|---|
| No compila y falta `OneWire.h` o `DallasTemperature.h` | Instala ambas librerías desde el Administrador de bibliotecas y vuelve a compilar. |
| El monitor serie no muestra conexión Wi-Fi | Comprueba `WIFI_SSID`, `WIFI_PASS` y que la red sea de 2,4 GHz. |
| El heartbeat devuelve HTTP `401` o `403` | Confirma que `NODE_API_KEY` en `.env` y `secrets.h` sea idéntica y que recreaste el backend después de cambiar `.env`. |
| Falla la conexión HTTPS/TLS | Confirma que `BACKEND_BASE` sea la URL HTTPS actual de ngrok y que `root_ca.h` tenga el certificado raíz que corresponde a esa cadena TLS. |
| El heartbeat responde `200`, pero no hay lecturas | Revisa la conexión del sensor y el cableado con la guía de hardware; el heartbeat por sí solo no confirma que la sonda esté midiendo. |

No conectes una válvula ni una carga de tensión de red hasta completar las
pruebas seguras indicadas en la [guía de hardware](firmware/wokwi-node/HARDWARE-TEST.md).

#### Protección de archivos locales

`.env`, `secrets.h` y `root_ca.h` pueden contener datos privados o configuración
local. El repositorio los excluye de Git mediante `.gitignore`; no los publiques,
no los subas como parte de un commit y no compartas capturas que muestren sus
valores. Cada persona que clone el proyecto debe crear sus propios archivos.

### Arranques posteriores

Una vez construidas las imágenes, inicia los servicios con:

```powershell
docker compose up -d
```

Para ver los logs mientras se ejecuta en segundo plano:

```powershell
docker compose logs -f
```

Los datos de MongoDB persisten en un volumen de Docker aunque detengas los
contenedores. Para detenerlos sin borrar la base de datos, ejecuta
`docker compose down`.

---

## 🖥️ Explorador visual de la Base de Datos

En vez de depender de `mongosh` o instalar MongoDB Compass por separado, el dashboard
incluye una página propia: **Base de Datos** (en el menú lateral).

Permite:
- Ver todas las colecciones de MongoDB con su cantidad de documentos
- Navegar los documentos de cada colección en una tabla legible (no JSON crudo)
- Paginar resultados (15 documentos por página)
- Identificar visualmente campos de estado (verde/amarillo/rojo, abierta/cerrada) con color

Internamente consume dos endpoints nuevos:
```
GET /api/database/collections                 → lista de colecciones + conteo
GET /api/database/collections/{name}?page=1    → documentos paginados de una colección
```

Si de todas formas prefieres una herramienta externa, [MongoDB Compass](https://www.mongodb.com/products/compass)
se conecta directo a `mongodb://localhost:27017`.

---

## 🗄️ Persistencia con MongoDB

Todo el estado relevante se guarda en MongoDB (colecciones dentro de la base `terraflow`):

| Colección          | Contenido                                          |
|---------------------|-----------------------------------------------------|
| `sensor_history`    | Cada lectura de humedad/temperatura por zona        |
| `valve_states`      | Estado actual de cada válvula (abierta/cerrada/auto)|
| `thresholds`        | Umbrales de humedad configurados por zona           |
| `alerts`            | Historial completo de alertas                       |
| `user_location`     | Ubicación configurada para el pronóstico            |
| `system_events`     | Activaciones del watchdog/failsafe                  |

**Esto resuelve el riesgo de pérdida de datos:** si el backend se reinicia, al arrancar
(`load_state_from_db` en `main.py`) recupera válvulas, umbrales, alertas recientes e
historial reciente desde MongoDB — el sistema ya no "olvida" todo al caerse.

Para inspeccionar los datos directamente:
```bash
docker exec -it terraflow-mongo mongosh terraflow
> db.sensor_history.find().limit(5)
> db.valve_states.find()
> db.system_events.find()
```

---

## 📍 Ubicación del usuario y pronóstico

Desde **Configuración → Ubicación del Predio** se puede:
- Ingresar manualmente latitud/longitud
- Usar el botón **"Usar mi ubicación actual"** (geolocalización del navegador)

Al guardar, el backend recalcula inmediatamente el pronóstico de Open-Meteo para esas
coordenadas exactas vía `PUT /api/location/`, y la ubicación queda persistida en MongoDB
para sobrevivir reinicios.

---

## 🛡️ Mitigación de riesgo técnico (Watchdog / Failsafe)

Mecanismo de seguridad ante caídas del motor de decisión:

- El scheduler de sensores actualiza un **heartbeat** cada 30 segundos.
- Un job de **watchdog** corre cada 20 segundos y verifica que el heartbeat no esté vencido.
- Si pasan más de `WATCHDOG_TIMEOUT_SECONDS` (90s por defecto) sin heartbeat, se asume que
  el sistema de decisión está caído y se **fuerza el cierre de todas las válvulas**
  (estado seguro "normally-closed").
- El evento se registra en `system_events` y es visible en **Configuración → Mitigación de Riesgo Técnico**.

```
Heartbeat OK (cada 30s)
       │
       ▼
Watchdog revisa cada 20s
       │
   ¿heartbeat > 90s?
       │
      Sí → Cierra todas las válvulas + registra evento + alerta CRÍTICA
```

Esto cubre el escenario de una caída del backend: las válvulas **no quedan regando
indefinidamente** — el sistema prioriza no inundar/saturar el suelo por sobre seguir
regando sin supervisión.

---

## ⚙️ Variables de entorno

Edita `docker-compose.yml` para personalizar:

| Variable                     | Default                | Descripción                              |
|-------------------------------|-------------------------|--------------------------------------------|
| `LATITUDE` / `LONGITUDE`      | `-33.45` / `-70.66`     | Coordenadas iniciales del predio          |
| `LOCATION_NAME`               | `Predio Principal`      | Nombre del predio                         |
| `SIMULATE_SENSORS`            | `false`                 | Simular sensores IoT                      |
| `FROST_TEMP_THRESHOLD`        | `8.0`                   | °C bajo el que se suspende riego          |
| `RAIN_SUSPENSION_THRESHOLD`   | `5.0`                   | mm lluvia/12h para suspender riego        |
| `MONGO_URI`                   | `mongodb://mongo:27017` | Cadena de conexión a MongoDB              |
| `MONGO_DB_NAME`               | `terraflow`             | Nombre de la base de datos                |
| `WATCHDOG_TIMEOUT_SECONDS`    | `90`                    | Segundos sin heartbeat antes del failsafe |
| `FAILSAFE_VALVE_STATE`        | `closed`                | Estado seguro forzado ante caída          |
| `NODE_API_KEY`                | requerido               | Clave compartida entre el backend y el nodo ESP32 |

## 🌐 Acceso remoto seguro con ngrok

Para acceder al dashboard desde internet y recibir telemetría del ESP32:

1. Copia `.env.example` a `.env` y define una clave aleatoria en `NODE_API_KEY`.
   Usa exactamente el mismo valor en `NODE_API_KEY` dentro del `secrets.h` que
   está junto al sketch elegido. Consulta
   [la configuración del nodo ESP32](#conectar-y-configurar-el-nodo-esp32-opcional)
   para crear esos archivos y revisar los demás valores.
2. Inicia los servicios con `docker compose up -d --build`.
3. Instala ngrok desde [ngrok.com/download](https://ngrok.com/download) y
   configura una vez tu token privado:

   ```powershell
   ngrok config add-authtoken "TU_TOKEN_NGROK"
   ```

4. Desde la raíz del proyecto, inicia el túnel con la política del repositorio:

   ```powershell
   ngrok http 80 --traffic-policy-file .\ngrok-policy.yml
   ```

5. Copia la URL HTTPS que muestra ngrok en `BACKEND_BASE` del `secrets.h` que
   está junto al sketch elegido (sin `/` al final) y vuelve a cargar el firmware.
   Si ngrok asigna otra URL, actualízala también en el firmware.

La política permite las consultas del dashboard y únicamente los `POST` de
`/api/sensors/ingest` y `/api/sensors/gateway/heartbeat`. El backend exige
`X-API-Key` en esas rutas; los comandos de válvulas y demás operaciones de
escritura se bloquean desde el túnel.

---

## 🔌 API REST — Endpoints principales

```
GET  /api/sensors/status     → Estado general del sistema (semáforo + zonas + válvulas)
GET  /api/sensors/history    → Historial de lecturas por zona (desde MongoDB)
GET  /api/weather/forecast   → Pronóstico Open-Meteo con evaluación de riego
POST /api/weather/refresh    → Forzar actualización del pronóstico
POST /api/valves/command     → Abrir/cerrar válvula manualmente
POST /api/valves/{id}/auto   → Activar/desactivar modo automático
GET  /api/alerts/            → Alertas activas
GET  /api/alerts/thresholds  → Umbrales de humedad por zona
PUT  /api/alerts/thresholds/{zone_id} → Actualizar umbrales (persistido en Mongo)
GET  /api/alerts/system-events → Historial de activaciones de failsafe
GET  /api/location/          → Ubicación configurada para el pronóstico
PUT  /api/location/          → Actualizar ubicación (recalcula pronóstico al instante)
GET  /api/reports/monthly    → Reporte mensual de consumo hídrico
```

---

## 🧪 Calibración del sensor capacitivo

El nodo ESP32 guarda los puntos de calibración del sensor en su memoria `Preferences`,
por lo que no se pierde al reiniciar. Con el monitor serial a **115200 baudios**:

1. Deja la sonda en suelo seco y envía `cal dry`.
2. Coloca la sonda en suelo húmedo y envía `cal wet`.
3. Usa `cal show` para verificar los valores o `cal reset` para restaurar los valores iniciales.

Cada punto se calcula con 32 muestras promediadas. El nodo rechaza una calibración
inválida y sigue usando los valores anteriores. La lectura cruda y el porcentaje
calibrado continúan enviándose al endpoint `/api/sensors/ingest`.

Para conectar el ESP32, cargar el firmware y ejecutar la prueba física de heartbeat,
válvula y failsafe, consulta [la guía de prueba de hardware](firmware/wokwi-node/HARDWARE-TEST.md).

---

## 🛡️ Failsafe local del nodo ESP32

El firmware cuenta los fallos consecutivos al enviar lecturas o heartbeats. Después
de tres fallos, marca el failsafe local, informa el estado en el siguiente heartbeat
que consiga entregar y reinicia el ESP32 para recuperar la comunicación. El backend
registra el evento como alerta `WARNING` y el diagnóstico del nodo lo muestra en el
dashboard junto con el contador y la causa.

Esta protección cubre la recuperación y comunicación del nodo. El cierre físico de
una electroválvula requiere incorporar un relé y una válvula, hardware que no forma
parte del montaje actual.

---

## 🧠 Lógica de lazo cerrado

```
Sensores IoT (cada 30s)
       ↓
Motor de Decisión
       ├── Humedad < umbral_crítico_bajo  → Abre válvula + Alerta CRÍTICA
       ├── Humedad < umbral_aviso_bajo    → Abre válvula + Alerta WARNING
       ├── Humedad > umbral_crítico_alto  → Cierra válvula + Alerta CRÍTICA
       ├── Humedad > umbral_aviso_alto    → Cierra válvula + Alerta WARNING
       └── Zona verde                     → Sin acción

Pronóstico Open-Meteo (cada 15 min, según ubicación configurada)
       ├── Lluvia prevista > 5mm/12h      → Suspende riego global
       ├── Temperatura < 8°C              → Suspende riego global (helada)
       └── Prob. saturación > 70%+10mm   → Suspende riego global

Watchdog (cada 20s)
       └── Sin heartbeat > 90s            → FAILSAFE: cierra todas las válvulas
```

---

## 🛑 Detener el sistema

```bash
docker compose down
```

Para eliminar también los volúmenes (incluyendo los datos de MongoDB):
```bash
docker compose down -v
```

---

## 🗂️ Comandos útiles

```bash
# Ver logs en tiempo real
docker compose logs -f

# Ver sólo logs del backend
docker compose logs -f backend

# Acceder a la shell de MongoDB
docker exec -it terraflow-mongo mongosh terraflow

# Reiniciar sólo el frontend (si editas código)
docker compose restart frontend

# Reconstruir una sola imagen
docker compose up --build backend
```

---

## 📦 Stack tecnológico

| Capa          | Tecnología                                          |
|----------------|-----------------------------------------------------|
| Frontend       | React 18, TypeScript, Vite, Tailwind CSS, Recharts  |
| Backend        | FastAPI, Python 3.11, Pydantic v2, APScheduler       |
| Base de datos  | MongoDB 7 (driver async: Motor)                      |
| API Clima      | Open-Meteo (gratuita, sin API key)                  |
| Proxy          | Nginx Alpine                                          |
| Infra          | Docker + Docker Compose                               |
# TerraFlow-