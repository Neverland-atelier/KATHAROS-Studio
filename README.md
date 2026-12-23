# KATHAROS Studio

> Suite minimalista de edición, limpieza y transformación visual.

**KATHAROS** (del griego *Καθαρός*: puro, limpio) es un espacio de trabajo web ligero y sin fricciones diseñado para pulir, limpiar y convertir imágenes directamente desde el navegador.

## Herramientas incluidas

* **Inicio (`index.html`):** Panel principal de acceso rápido con diseño editorial monocromático.
* **Borrador IA (`borrador.html`):** Herramienta para eliminar objetos, textos o imperfecciones y dejar tus imágenes impecables.
* **Conversor (`conversor.html`):** Utilidad rápida para transformar formatos y optimizar archivos visuales.

## Estructura del proyecto

```text
KATHAROS-Studio/
├── index.html       # Hub principal de la suite
├── borrador.html    # Interfaz del borrador IA
├── borrador.js      # Lógica de procesamiento y limpieza
├── conversor.html   # Interfaz del conversor de formatos
├── app.js           # Controladores generales de la aplicación
├── style.css        # Sistema de diseño minimalista
└── favicon.svg      # Identidad visual
```

## Uso rápido

Al ser una aplicación web estática pura (**HTML5, CSS3 y JavaScript**), no requiere instalación de dependencias pesadas:

1. Clona el repositorio:
   ```bash
   git clone https://github.com
   ```
2. Abre `index.html` en tu navegador o levanta un servidor local:
   ```bash
   python3 -m http.server 8000
   ```

---

Desarrollado por **Neverland-atelier** · Licencia [MIT](LICENSE)
