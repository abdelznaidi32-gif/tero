# TERO Racing 3D 🏎️

Juego de carreras 3D para navegador construido con Three.js y Vite. Incluye circuito ovalado, coche conducible, controles de teclado y táctiles, cronómetro y guardado opcional de tiempos en Supabase.

## Ejecutar en local

```bash
npm install
cp .env.example .env
npm run dev
```

Añade la URL y la clave publishable (o anon heredada) de tu proyecto Supabase al archivo `.env`.

## Supabase

Ejecuta `supabase/schema.sql` en el SQL Editor del proyecto. La tabla `race_results` usa RLS y permite leer y enviar resultados de carrera.

## Controles

- W / ↑: acelerar
- S / ↓: frenar / marcha atrás
- A / ← y D / →: girar
- En móvil: botones táctiles en pantalla

## Compilar

`npm run build`
