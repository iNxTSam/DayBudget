# DayBudget

Repositorio de los entregables de documentación de la **Fase 1: Análisis de requerimientos y diseño de la solución**.

## Prototipo interactivo

[Ver el proyecto en Figma](https://www.figma.com/design/f9FXrETATxdnpN6DLIJO3F/DayBudget)

Recorrido: pestañas del encabezado, botones «Anterior / Siguiente» y avisos modales al guardar.

El archivo incluye las cinco pantallas en tres versiones: escritorio (1440 × 900), tableta (768 × 1024) y móvil (390 × 844).

## Entregables

1. [Análisis y requerimientos](docs/Fase%201/01_Analisis_y_Requerimientos.pdf) (8 páginas) · [editable](docs/Fase%201/editables/01_Analisis_y_Requerimientos.docx)
2. [Diseño UI/UX y arquitectura Front-End](docs/Fase%201/02_Diseno_UI_UX_y_Arquitectura.pdf) (10 páginas) · [editable](docs/Fase%201/editables/02_Diseno_UI_UX_y_Arquitectura.docx)
3. [Presentación de avances](docs/presentacion/Avances_Fase1_DayBudget.pptx)

Los PDFs contienen el avance documental del proyecto: problema, perfil de usuario, requisitos, reglas de negocio, historias de usuario, arquitectura, guía de estilos y wireframes de escritorio, tableta y móvil.

## Aplicación web

Código en `src/`:

- `index.html` — estructura semántica de los cinco módulos.
- `css/styles.css` — guía de estilos, componentes y diseño responsivo.
- `js/state.js` — estado centralizado y persistencia en `localStorage` (`daybudget_v1`).
- `js/validators.js` — reglas de negocio RN-01 a RN-06 y cálculos.
- `js/ui.js` — renderizado del DOM.
- `js/app.js` — eventos y coordinación entre módulos.

Para ejecutarla en local:

```
npx serve src
```

o

```
python -m http.server 8765 --directory src
```

Cuentas de prueba:

| Correo | Contraseña | Rol |
| --- | --- | --- |
| laura@daybudget.co | daybudget1 | Estudiante |
| andres@daybudget.co | daybudget2 | Profesional |
| samuel@daybudget.co | daybudget3 | Docente |

## Estado del avance

Documentos, prototipo y presentación entregados. Pendiente la validación con usuarios reales y la confirmación del paquete exacto de entregables con el docente.
