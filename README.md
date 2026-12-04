# DayBudget

Aplicación web para presupuestar, priorizar y auditar los 1.440 minutos del día. Proyecto de la asignatura **Desarrollo Frontend** — Ingeniería de Software, Uniempresarial.

## Aplicación publicada

**https://inxtsam.github.io/DayBudget/**

Versión de entrega: etiqueta `v2.0-release-final`.

## Módulos

1. **Presupuesto** — sueño y compromisos fijos sobre el presupuesto diario (RN-01, RN-02).
2. **Prioridades** — entre 2 y 4 metas semanales con peso e intensidad (RN-04).
3. **Planificador** — bloques de tiempo sin cruces en la misma fecha (RN-03, RN-05).
4. **Auditoría** — clasificación Mantener / Reducir / Eliminar y metas de reducción (RN-06).
5. **Revisión** — comparación planeado frente a ejecutado y cierre de semana.

## Entregables

### Fase 2 · Implementación y cierre

1. [Documentación técnica y pruebas](docs/Fase%202/03_Documentacion_Tecnica_y_Pruebas.pdf) (4 páginas) · [editable](docs/Fase%202/editables/03_Documentacion_Tecnica_y_Pruebas.docx)
2. [Manual de usuario](docs/Fase%202/04_Manual_de_Usuario.pdf) (7 páginas) · [editable](docs/Fase%202/editables/04_Manual_de_Usuario.docx)
3. [Presentación de cierre](docs/presentacion/Cierre_Fase2_DayBudget.pptx)

### Fase 1 · Análisis y diseño

1. [Análisis y requerimientos](docs/Fase%201/01_Analisis_y_Requerimientos.pdf) (8 páginas) · [editable](docs/Fase%201/editables/01_Analisis_y_Requerimientos.docx)
2. [Diseño UI/UX y arquitectura Front-End](docs/Fase%201/02_Diseno_UI_UX_y_Arquitectura.pdf) (10 páginas) · [editable](docs/Fase%201/editables/02_Diseno_UI_UX_y_Arquitectura.docx)
3. [Presentación de avances](docs/presentacion/Avances_Fase1_DayBudget.pptx)

## Código

Código en `src/`:

- `index.html` — estructura semántica de los cinco módulos.
- `css/styles.css` — guía de estilos, componentes y diseño responsivo.
- `js/state.js` — estado centralizado y persistencia en `localStorage` (`daybudget_v1_<usuario>`).
- `js/validators.js` — reglas de negocio RN-01 a RN-06 y cálculos.
- `js/users.js` — cuentas demo.
- `js/ui.js` — renderizado del DOM.
- `js/app.js` — eventos, sesión y rutas por hash.

Sin frameworks ni backend: HTML5, CSS3 y JavaScript ES6+.

## Estructura del repositorio

```
DayBudget/
├── src/                    Aplicación publicada (HTML, CSS, JS y favicon)
├── docs/
│   ├── Fase 1/             Documentos 1 y 2 en PDF y editables
│   ├── Fase 2/             Documentos 3 y 4 en PDF y editables
│   └── presentacion/       Avances de Fase 1 y cierre de Fase 2
├── .github/workflows/      Despliegue automático a GitHub Pages
└── README.md
```

Para ejecutarla en local (requiere servidor por los módulos ES):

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

## Calidad

- W3C HTML: 0 errores.
- W3C CSS nivel 3: 0 errores.
- axe-core (WCAG 2.1 A y AA): 0 violaciones en login y en los cinco módulos.
- 11 pruebas simples de reglas aprobadas.

## Pruebas

`npm test` ejecuta las 11 pruebas simples de las reglas de `src/js/validators.js`: presupuesto, duración, campos obligatorios, prioridades, revisión y minutos liberados. No requieren navegador ni servidor.

La validación visual y de accesibilidad se revisó por separado con W3C y axe.

## Despliegue

GitHub Actions publica el contenido de `src/` en GitHub Pages mediante `.github/workflows/pages.yml` en cada push a `main`.
