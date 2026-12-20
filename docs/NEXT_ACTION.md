# Próxima acción

La próxima sesión empieza acá.

## T49. Base visual: colores, tipografía e íconos

Primera tarea del paso 7 (aspecto nuevo, con los ejercicios en miniatura). Renueva la paleta, la tipografía y los íconos en el menú, los botones y las tarjetas, tanto en modo claro como en oscuro automático según el dispositivo (decisiones 67, 69 y 70).

### Qué hacer

- Proponer al usuario y acordar antes de instalar dependencias o editar: la paleta verde azulado en claro y oscuro (conservando los colores actuales de la cancha: arena y verde claro, decisión 69), la tipografía empaquetada localmente y la librería de íconos (ambas incluidas en la app para funcionar sin conexión).
- Configurar el tema de Mantine en `web/src/main.tsx` (colores, modo oscuro automático según el dispositivo según decisión 70, tipografía local y estilos base de botones y tarjetas) y verificar que las fuentes locales entren en el precache de la PWA (`web/vite.config.ts`).
- Aplicar íconos y la base visual nueva en el menú (`web/src/Marco.tsx`), botones y tarjetas (`web/src/Inicio.tsx` y vistas principales), sin tocar los colores de la cancha (`web/src/editor/Cancha.tsx`) ni mover el menú abajo (T50).
- Actualizar los tests necesarios y correr `npm --prefix web run lint` y `./mvnw clean verify`.

### Archivos

- `web/package.json` y `web/package-lock.json`
- `web/vite.config.ts`
- `web/src/main.tsx`
- `web/src/Marco.tsx`
- `web/src/Inicio.tsx`
- Vistas y tests de `web/src/` que necesiten ajuste por los íconos o estilos base
- `docs/PROJECT_MAP.md` (si se incorporan dependencias nuevas)

### Terminado cuando

- La nueva paleta verde azulado, la tipografía local y los íconos están aplicados en el menú, los botones y las tarjetas en modo claro y en oscuro automático.
- Los colores actuales de la cancha (arena y verde claro) se conservan intactos.
- La tipografía y los íconos van incluidos en el bundle (sin CDNs externos) y funcionan sin conexión.
- `npm --prefix web run lint` y `./mvnw clean verify` pasan en verde.

### Fuera de alcance

- Menú abajo en pantallas menores a 1200 px (T50, decisión 71).
- Miniaturas en la API, la biblioteca, el armado y el inicio (T51 a T54, decisión 68).
- Cambios funcionales o despliegue al servidor (T55).

### Verificación pendiente

- En T48 quedaron salteadas por decisión del usuario la prueba real de PWA instalada en modo avión (`sw.js` + registro sin conexión) y un reinicio en vivo del servidor; se pueden retomar en T55 o cuando el usuario quiera.
