# Próxima acción

La próxima sesión empieza acá.

## T50. Menú abajo en pantallas menores a 1200 px

Segunda tarea del paso 7. Pasa la navegación principal (Inicio, Calendario, Biblioteca y Equipos) a una barra inferior con íconos en pantallas de menos de 1200 px de ancho —incluida una ventana angosta en PC— y mantiene la barra lateral desde 1200 px (decisión 71).

### Qué hacer

- Ajustar `web/src/Marco.tsx` para usar 1200 px (`75em` o media query explícita `max-width: 1199px` / `min-width: 1200px`, verificando el breakpoint de Mantine `xl` o CSS directo) de modo que desde 1200 px se muestre la barra lateral (`AppShell.Navbar`) y por debajo de 1200 px se muestre una barra inferior fija (`AppShell.Footer`) con los 4 enlaces (ícono + etiqueta corta), quitando el botón hamburguesa (`Burger`) que ya no hace falta.
- Asegurar que el contenido principal (`AppShell.Main`) no quede tapado por la barra inferior (incluyendo `env(safe-area-inset-bottom)` si corresponde en tablet/móvil), que el estado activo funcione igual (incluyendo `/entrenamientos/*` -> Calendario) y que los badges offline y "Mi cuenta" sigan accesibles en el encabezado.
- Mantener los íconos y la base visual de T49 en claro y oscuro automático, sin tocar los colores de la cancha (`web/src/editor/Cancha.tsx`).
- Actualizar y agregar tests en `web/src/Marco.test.tsx` (y `web/src/Inicio.test.tsx` si corresponde) y correr `npm --prefix web run lint` y `./mvnw clean verify`.

### Archivos

- `web/src/Marco.tsx`
- `web/src/Marco.test.tsx`
- `web/src/Inicio.test.tsx` (si necesita ajuste)
- Hoja CSS auxiliar en `web/src/` (si se agrega)

### Terminado cuando

- En pantallas menores a 1200 px el menú principal se muestra abajo con íconos y sin hamburguesa; desde 1200 px se muestra en la barra lateral.
- El enlace activo y la navegación (Inicio, Calendario, Biblioteca, Equipos) funcionan igual en ambos anchos y el contenido no queda tapado por la barra inferior.
- `npm --prefix web run lint` y `./mvnw clean verify` pasan en verde.

### Fuera de alcance

- Miniaturas en la API, la biblioteca, el armado y el inicio (T51 a T54, decisión 68).
- Cambios en los colores de la cancha (`web/src/editor/Cancha.tsx`, decisión 69) o despliegue al servidor (T55).

### Verificación pendiente

- En T48 quedaron salteadas por decisión del usuario la prueba real de PWA instalada en modo avión (`sw.js` + registro sin conexión) y un reinicio en vivo del servidor; se pueden retomar en T55 o cuando el usuario quiera.
