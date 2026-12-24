<div align="center">
  <img src="header-cyan.png" alt="KATHAROS Studio Banner" width="100%" />

  <h1>KATHAROS Studio</h1>
  <p><strong>Suite creativa y de optimización web 100% local impulsada por HTML5 Canvas.</strong></p>

  <p>
    <a href="https://github.io"><strong>Explorar Demo en Vivo ↗</strong></a>
  </p>

  <p>
    <img src="https://shields.io" alt="HTML5" />
    <img src="https://shields.io" alt="CSS3" />
    <img src="https://shields.io" alt="JavaScript" />
    <img src="https://shields.io" alt="100% Local" />
  </p>
</div>

---

## Acerca del proyecto

**KATHAROS Studio** es una colección de herramientas visuales y de desarrollo web diseñadas bajo una regla estricta: **privacidad total y velocidad instantánea**. Todo el procesamiento de imágenes, generación vectorial y empaquetado ocurre directamente en el navegador del usuario mediante **HTML5 Canvas**, sin subir archivos a servidores externos ni depender de bases de datos.

### Características clave
* **Procesamiento 100% en el cliente:** Tus fotografías, logotipos y datos nunca salen de tu dispositivo.
* **Arquitectura estática ultra-ligera:** Interfaz optimizada sin animaciones bloqueantes ni dependencias pesadas en la nube.
* **Doble tema dinámico:** Alterna al instante entre **Neon / Chic** y **Studio Cyan** con sincronización del favicon en vivo.
* **Soporte de portapapeles:** Pega imágenes directamente con `Ctrl + V` o arrástralas sobre cualquier área de trabajo.

---

## Herramientas incluidas

| Herramienta | Descripción | Formatos / Salida |
| :--- | :--- | :--- |
| **Ajustador de Proporciones** | Adapta imágenes a formatos sociales (`1:1`, `4:5`, `9:16`, `16:9`) recortando o encajando con extracción automática de color de fondo. | WebP, PNG, JPG |
| **Compresor & Escala** | Reduce el peso en MB y ajusta resoluciones manteniendo la nitidez visual en lote. | WebP, JPG, PNG + ZIP |
| **Conversor de Formatos** | Transformación masiva entre formatos modernos y tradicionales con vista previa comparativa. | WebP, JPG, PNG + ZIP |
| **Extractor de Paleta** | Analiza los colores dominantes de cualquier imagen con códigos HEX/RGB y cuentagotas. | HEX, RGB |
| **Generador de Códigos QR** | Crea códigos QR personalizados para URL, redes Wi-Fi, WhatsApp o texto con logotipo central opcional. | WebP, PNG, JPG |
| **Generador de Favicons** | Genera el paquete completo de iconos para navegadores, iOS, Android/PWA (`site.webmanifest`) y etiquetas `<head>`. | PNG, WebManifest + ZIP |
| **Generador Open Graph & SEO** | Diseña tarjetas sociales (`1200 × 630 px`) para WhatsApp, X y LinkedIn junto con sus metaetiquetas HTML. | WebP, PNG + Meta HTML |
| **Limpiador EXIF** | Elimina coordenadas GPS, modelo de cámara y metadatos ocultos antes de compartir fotos en internet. | WebP, JPG, PNG |

---

## Estructura del repositorio

```text
KATHAROS-Studio/
├── index.html          # Hub principal de herramientas
├── style.css           # Sistema de diseño estático y temas
├── app.js              # Motor del conversor y comparador visual
├── recortador.html/js  # Ajustador de proporciones sociales
├── compresor.html/js   # Compresor y escalador en lote
├── paleta.html/js      # Extractor de paletas de color
├── qr.html/js          # Generador de códigos QR con logo
├── favicons.html/js    # Generador de kit PWA y favicons
├── og-studio.html/js   # Generador de tarjetas Open Graph & SEO
├── privacidad.html/js  # Limpiador de metadatos EXIF
├── jszip.min.js        # Empaquetador ZIP local
└── qrcode.min.js       # Motor QR local
```

---

## Licencia

Distribuido bajo la licencia **MIT**. Consulta el archivo `LICENSE` para más información.
