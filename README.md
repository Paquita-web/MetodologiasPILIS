# Pilis — Tu ruta del día, ordenada y explicada

**Pilis** es una aplicación web móvil para planificar y recorrer rutas culturales y turísticas a pie en cualquier ciudad del mundo. Permite buscar monumentos y puntos de interés en tiempo real, ordenarlos automáticamente por cercanía, consultar resúmenes históricos con audioguía de 1 minuto y seguir tu itinerario incluso sin conexión a internet.

**Enlace a la aplicación:** https://paquita-web.github.io/MetodologiasPILIS/

---

## Funcionalidades principales

- **Creación de rutas desde cero en todo el mundo**: Mapa interactivo con **Google Maps Platform** (inicio por defecto en Madrid), buscador global con autocompletado por ciudad o monumento y creación de paradas personalizadas tocando el mapa.
- **Optimización automática por cercanía**: Ordena tus paradas mediante cálculo geográfico real (distancia Haversine + algoritmo *Nearest-Neighbor*), calcula los tiempos a pie entre destinos y avisa si el recorrido supera una jornada razonable.
- **Navegación paso a paso y modo sin conexión (Offline)**: Mapa vectorial offline con Leaflet y descarga de paquete local para consultar tus destinos y rutas cuando te quedas sin cobertura o sin GPS.
- **Resúmenes culturales y audioguía de 1 minuto**: Fichas organizadas en *Historia*, *Arquitectura* y *Curiosidades*, con nivel de detalle personalizable (*Corta*, *Media* o *Larga*), fuentes verificadas y reproductor de voz integrado con control de velocidad (`1x`, `1.25x`, `1.5x`).
- **Escáner visual de monumentos**: Visor de cámara y carga de fotografías desde galería para identificar monumentos y abrir directamente su ficha informativa.
- **Cuentas, preferencias y tema visual**: Registro e inicio de sesión por email, Google o Apple, selección de temas de interés, historial de lugares visitados y soporte de **modo claro por defecto** con opción de **tema oscuro** en *Perfil › Permisos y ajustes*.

---

## Stack tecnológico

- **Frontend**: React 19, TypeScript, Vite 8
- **Estilos**: Tailwind CSS 4
- **Mapas y geolocalización**: `@vis.gl/react-google-maps` (Google Maps JavaScript API, Places API y Routes API) + Leaflet (mapa vectorial offline)
- **Tests unitarios**: `node:test` con `tsx`

---

## Estructura del proyecto

```text
├── index.html
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx                       # Estado global, enrutador de pantallas y persistencia local
    ├── main.tsx                      # Punto de entrada de React
    ├── index.css                     # Configuración de estilos Tailwind y tema claro/oscuro
    ├── components/
    │   ├── OpenStreetMapView.tsx     # Mapa Google Maps, Places/Routes y mapa vectorial offline
    │   ├── PhoneFrame.tsx            # Barra de estado y navegación inferior de 5 pestañas
    │   └── PlaceIllustration.tsx     # Ilustraciones vectoriales para lugares y vista previa
    ├── data/
    │   └── places.ts                 # Tipos de datos, modelos de rutas y categorías de interés
    ├── screens/
    │   ├── OnboardingScreens.tsx     # Bienvenida, registro, login y configuración inicial
    │   ├── HomeAndRouteScreens.tsx   # Inicio, nueva ruta, búsqueda, itinerario y alertas
    │   ├── ActiveRouteScreens.tsx    # Navegación activa, sin conexión, resúmenes y audioguía
    │   └── CameraAndProfileScreens.tsx # Escáner de cámara, perfil, historial y ajustes
    └── utils/
        ├── routeLogic.ts             # Cálculo de distancias, ordenación por cercanía y horarios
        └── routeLogic.test.ts        # Pruebas unitarias de la lógica de rutas
```

---

## Instalación y uso en local

### 1. Clonar el repositorio

```bash
git clone https://github.com/Paquita-web/MetodologiasPILIS
cd Pilis
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

Crea un archivo `.env` en la raíz del proyecto a partir de `.env.example` y añade tu clave de **Google Maps Platform** (con las APIs *Maps JavaScript API*, *Places API (New)* y *Routes API* activas):

```env
VITE_GOOGLE_MAPS_API_KEY="TU_API_KEY_DE_GOOGLE_MAPS"
```

### 4. Arrancar el servidor de desarrollo

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:3000`.

---

## Scripts disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo en el puerto `3000` |
| `npm run build` | Genera la compilación optimizada para producción en `dist/` |
| `npm run preview` | Previsualiza localmente la build de producción |
| `npm run lint` | Comprueba el tipado de TypeScript (`tsc --noEmit`) |
| `npx tsx --test src/utils/routeLogic.test.ts` | Ejecuta las pruebas unitarias de la lógica de rutas |

---

## Licencia

Proyecto académico y de desarrollo web — **Pilis**.
