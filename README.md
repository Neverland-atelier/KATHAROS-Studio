<div align="center">

# KATHAROS Studio

**Motor gráfico en navegador · Cero servidores · 100% Local**

![HTML5](https://shields.io)
![JavaScript](https://shields.io)
![CSS3](https://shields.io)
![Privacidad](https://shields.io)

*Suite visual para dominar tus imágenes con precisión de estudio: optimiza lotes a WebP/JPG/PNG o elimina textos y marcas reconstruyendo la escena directamente en tu equipo.*

</div>

---

## Herramientas incluidas

* **Conversor y Optimizador (`conversor.html`):** Convierte lotes ilimitados a **WebP**, **JPG** o **PNG**, redimensiona al instante con perfiles rápidos (*Web Ligero*, *Alta Calidad*, *Redes/JPG*), compara el resultado píxel por píxel y descarga suelto o en **ZIP**.
* **Borrador de Textos IA (`borrador.html`):** Pinta con pincel ajustable sobre tipografías, subtítulos o logos encima de sujetos y fondos complejos para reconstruir la imagen limpiamente mediante *inpainting* local.
* **Temas visuales dinámicos:** Alterna entre **Studio Cyan** (cian eléctrico y ámbar) y **Neon / Chic** (magenta y violeta neón) sobre una interfaz oscura de alto contraste.

## Ventaja técnica: Procesamiento 100% local

| Característica | KATHAROS Studio | Webs online comunes |
| :--- | :--- | :--- |
| **Privacidad de archivos** | **100% en tu dispositivo (0 Bytes enviados)** | Subidos a servidores de terceros |
| **Límite de archivos por lote** | **Ilimitado (según tu memoria RAM)** | Máximo 3 a 5 fotos gratis |
| **Ahorro promedio en WebP** | **Hasta -85% de peso sin perder nitidez** | Compresión restringida |
| **Publicidad y esperas** | **Cero anuncios · Instantáneo (`Ctrl + V`)** | Colas de espera y pop-ups |

## Estructura del proyecto

```text
KATHAROS-Studio/
├── index.html       # Hub principal y flujo de estudio en 3 pasos
├── conversor.html   # Conversor y optimizador por lotes + ZIP
├── borrador.html    # Borrador de textos y marcas con pincel ajustable
├── borrador.js      # Motor de reconstrucción visual e inpainting local
├── app.js           # Controladores, atajos (Ctrl+V) y selector de temas
├── style.css        # Sistema visual (Studio Cyan & Neon / Chic)
└── favicon.svg      # Identidad visual
```

## Uso rápido

1. Clona el repositorio:
   ```bash
   git clone https://github.com
   ```
2. Abre `index.html` directamente en tu navegador o levanta un servidor local:
   ```bash
   python3 -m http.server 8000
   ```

---

<div align="center">
  Desarrollado por <strong>Neverland-atelier</strong> · Licencia <a href="LICENSE">MIT</a>
</div>
