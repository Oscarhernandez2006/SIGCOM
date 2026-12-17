# Contexto SIGCOM (leer antes de explorar el código)

Este archivo resume los dos proyectos hermanos para evitar releer el código.
**Antes de abrir archivos, consulta aquí; solo lee el código que vas a modificar.**
Cuando hagas un cambio relevante (archivo nuevo, convención, decisión), **actualiza este archivo** en la sección correspondiente.

## Reglas de trabajo con Oscar (usuario)

- Responde en español, conciso.
- **No pruebes en el navegador** ni automatices logins; él verifica en http://localhost:5173. Solo corre `tsc` y `eslint` sobre lo tocado.
- Objetivo general en curso: que **SIGCOM WEB se vea igual que la app móvil SIGCOM MOVIL** (misma paleta, heros con degradado, tarjetas redondeadas, pills) conservando toda la lógica web.
- Nunca commitear ni compartir secretos (cadena DB, `.env`). No hacer commits salvo que lo pida.
- Servidores (procesos detached, ya suelen estar corriendo): backend web NestJS en **3000** (`/api`, Swagger `/api/docs`; Vite hace proxy a 3000), frontend Vite en **5173**, API móvil Laravel en **8000**, Postgres remoto `20.121.178.90:3009/comercialdb`.

## Rutas

- Raíz: `~/Escritorio/PROYECTO SIGCOM/CODIGOS FUENTES/`
  - `SIGCOM WEB/` (este repo, git `Oscarhernandez2006/COMERCIALWEB-PEDIDOS`): `backend/` NestJS + `frontend/` React 19 + Vite + Tailwind **v4** + TanStack Query + react-router.
  - `SIGCOM MOVIL/`: `mobile/` Flutter (referencia de diseño) + `backend/` Laravel (API móvil, `app/Http/Controllers/Api/*Controller.php`).

## Comandos

Arrancar servidores (los binarios de `node_modules/.bin` dan "Permission denied": usar `node` directo, en modo detached):
```bash
cd backend && node node_modules/@nestjs/cli/bin/nest.js start --watch   # puerto 3000
cd frontend && node node_modules/vite/bin/vite.js                       # puerto 5173
```

### Frontend web

```bash
cd frontend
node node_modules/typescript/bin/tsc --noEmit -p tsconfig.app.json   # npx tsc da "Permission denied"
node node_modules/eslint/bin/eslint.js src/ruta/Archivo.tsx
```
Reglas ESLint que muerden: `react-hooks/set-state-in-effect` (hay errores **preexistentes** en `NewOrderPage.tsx` ×4 y `AppLayout.tsx` ×1: no son regresión), `react-refresh/only-export-components` (helpers no-componente van en `.ts` aparte), `no-useless-assignment`.

## SIGCOM WEB · frontend (`frontend/src`)

- `App.tsx` rutas; `auth/` (AuthProvider, `useAuth` → `user.role`: admin | seller | cartera | alistador); `company/` (`useCompany` → `company.id/name/permissions[]`, `clearCompany`). localStorage: `comercial_token`, `comercial_company`.
- `hooks/useApi.ts` (useOrders, useClients, useSiesaStates, useCancelOrder, downloadOrderPdf, useCreateOrder…), `hooks/useAdminApi.ts`, `hooks/useTheme.ts` (dark/toggle).
- `types.ts`: Order, OrderItem, Client, SellableProduct, CartLine, Company, User, Dashboard…
- `lib/brand.ts` → `BRAND` = paleta de la app: primary `#1E9B50`, primaryDark `#15803D`, text `#111827`, textMuted `#4B5563`, textSoft `#6B7280`, field `#F1F5F9`, border `#E2E8F0`, background `#F4FAF6`.
- `lib/format.ts`: formatMoney ("$ 291.000"), formatPercent (fracción), formatInt, formatQuantity, formatDate ("05/11/2026"), formatTime, formatShortDateTimeDay, formatDateTime, todayISO, shiftDays, firstOfMonthISO.
- `index.css`: tokens shadcn (oklch), `.brand-input:focus/disabled`, animaciones `login-fade-in`, `trend-draw`.
- **Primitivas de marca** `components/brand/PageShell.tsx`: PageBackground (fondo degradado, `-m-4 md:-m-6`, max-w-7xl), Hero (degradado verde + círculos), EmptyMessage, StatusPill, InlineNote, BrandButton (filled/outlined/danger/danger-outlined/text), BrandInput, BrandTextarea, Modal (centrado en sm+, **hoja inferior en móvil**), Segmented, Field, TitledCard, AmountRow. `components/brand/RangeChip.tsx`: chip de periodo con presets. `components/brand/Panel.tsx`: Panel/PanelHeader/PanelTitle/PanelBody (reemplazo de Card shadcn para migrar páginas admin). `components/brand/QtyControl.tsx`: Agregar → [− n +] / Agotado (compartido por pedidos y cotizaciones).
- `components/dashboard/`: `primitives.tsx` (CardShell, SectionHeader, MiniStat, StatText, GrowthChip, PendingChip, HeroChip, FadeIn, skeletons), `TrendChart.tsx` (SVG con ResizeObserver), `RingGauge.tsx`.
- `components/orders/`: `order-status.ts` (statusStyle, siesaStyle, ORDER_GROUPS in_progress/synced/issues/cancelled, groupOf, orderNote, summarizeGroups), `OrderCard.tsx` (+CardAction), `GroupFilter.tsx`, `OrderDetailModal.tsx`, `CancelOrderModal.tsx`, `OrderTypeModal.tsx` (Cortes/Canales/Subproductos por permisos).
- Otros componentes: `AppLayout.tsx` (sidebar 272px `md:flex`, drawer móvil, header, logo `/sigcom-logo.png`; nav = `sellerNav` + `adminSections` filtrados por `company.permissions`), `EditOrderModal`, `DuplicateOrderModal`, `ClientSellerInfoModal`, `DeliverySchedulePicker`, `CanalOrderForm`, `ApprovalCountdown`, notificaciones (Cartera, CanalCartera, SiesaState, FeaturedProductNotice), `ui/` shadcn (button, card, input, badge, label).
- **Páginas ya rediseñadas estilo app**: `LoginPage` (logos `/logo-santacruz.png`, `/sigcom-logo.png`, `/logo-carnesfrias.png`), `CompanySelectPage`, `DashboardPage` (hero + chips vendedor/periodo, ventas, cumplimiento, tendencia, categorías/cortes, canales, clientes/presupuestos; modal ranking), `OrdersPage` (hero, RangeChip, búsqueda con sugerencias, GroupFilter, grid OrderCard xl:2, FAB "Nuevo pedido"; filtro por grupo/texto **en cliente**), `NewOrderPage` (wizard 3 pasos Cliente/Productos/Entrega, banner fuera de horario, QtyControl, barra inferior fija `md:left-[272px]`; conserva horario, idempotencyKey, ubicación cliente, asociación de pedido, estrella, mínimo, permisos, PDF), `QuotesPage` (hero + búsqueda local, QuoteCard con pill Vigente/Vencida, FAB, QuoteDetailModal con PDF), `NewQuotePage` (wizard Cliente/Productos/Resumen, descuento por línea en DiscountModal, chips vigencia 8/15/30, barra inferior, modal creada), `CustomersPage` (ruta `/clientes` "Cartera de Clientes"; hero con stats Saldo total/Vencido/Con saldo + barra de progreso de consulta Siesa + buscador, chips Todos/Con saldo/Con vencido, ClientCard con pill de vencido, PortfolioModal: Saldo al…, Cupo de crédito por sucursal (`BranchCredit`), antigüedad de saldos, cliente, documentos con Segmented Todos/Vencidos, PDF; usa useClientPortfolios + summarize() local con días de mora por dueDate; NOTA: `ClientsPage.tsx` es la admin de useAdminApi, no la de /clientes), `StockPage` (`/disponibilidad`; hero con contador, selector de lista de precios tipo botón → PriceListModal con búsqueda y "Sin precios", buscador; Segmented Todos/Res/Cerdo por `category === 'CERDO'`; ProductTile con precio + pill "N disp."; StockPdfModal con select de lista, iframe de vista previa y descarga), `AdminDashboardPage` (`/admin` "Panel de control" gerencial; hero con botón refrescar + RangeChip, Panel "Ingresos por compañía", VentaAcumuladaSection (mes/día, Venta ERP vs Pedido app), chips Comparativo/compañías, ComparativoGrid o CompanyColumn; toda la lógica/accents por compañía intactos, solo re-estilizado con `components/brand/Panel.tsx`), `ReportsPage` (`/admin/reportes`; hero + grid de tarjetas de reporte con icono degradado; ReportModalShell usa `Modal` de marca max-w-5xl con fondo verde claro; constantes DATE_INPUT/SELECT_INPUT/FIELD_STYLE para inputs; chips de compañía tipo pill; notas informativas verdes, errores en caja roja; tablas con thead verde claro; SummaryTile blanco con borde por tono. Los 8 cuerpos de reporte conservan su lógica; VentasPorVendedorPage sigue con diseño antiguo), `DownloadOrdersPage` (3 rutas: `/admin/descargar-pedidos`, `…-subproductos-cerdo`, `…-subproductos-res`; hero con refrescar, stats Pedidos/Por alistar/Descargados y chips de compañía; Panel con búsqueda, fecha + chips Hoy/Todos los días, chips Todos/Pendientes/Alistados, botones Descargar PDF (n)/Seleccionar todos; tabla de marca con checkboxes de selección y alistado individual/masivo; lógica intacta), **Catálogo** (`InventoryPage`, `PriceListsPage`, `FeaturedProductsPage`, `ClientsPage` admin, `BudgetsPage`, `RentabilidadPage`): re-estilizadas con `/tmp/restyle.py`-style (Hero con botón refrescar circular en Budgets/Rentabilidad, Panel en vez de Card, BrandButton, inputs `brand-input` con FIELD_STYLE, StatusPill en vez de Badge, chips pill para tipo de inventario Cortes/Subproductos, modal de cartera de ClientsPage con `Modal` de marca; lógica intacta; FeaturedProducts conserva ámbar para estrella), **Configuración** (`OrderSchedulePage`, `ApiDocsPage`, `UsersPage`): Hero (Usuarios con botón blanco "Nuevo usuario" dentro del Hero), Panel/BrandButton/inputs de marca, `<label>` de marca en vez de `Label` shadcn, StatusPill en vez de Badge, `ModalShell` de Usuarios sobre el `Modal` de marca; ApiDocs conserva su layout índice+contenido con tokens de color de marca.
- Páginas **con diseño antiguo** (pendientes si se pide): AdminOrdersPage, CanalOrdersPage, Cartera (aprobación), VentasPorVendedorPage, Informe Bajas/Devoluciones (ocultas), DashboardPage national, etc.
- Responsive: ya aplicado en Dashboard, Orders, NewOrder, AppLayout (breakpoints sm/md/lg/xl; safe-area en FAB y barra inferior).
- **Tablas responsive**: envolver siempre `<table>` en `components/brand/ResponsiveTable.tsx` (`<ResponsiveTable className="rounded-2xl border …">`). En escritorio hace scroll horizontal; en móvil (<640px, CSS `.rt` en `index.css`) cada fila se vuelve tarjeta "ETIQUETA · valor" tomando el texto del `th` (asigna `data-label` vía MutationObserver; `colSpan>1` → `data-span` centrado; th vacío/checkbox → sin etiqueta). Ya aplicado en DownloadOrders, Clients (lista y modal cartera), Inventory, PriceLists, Budgets, Rentabilidad, Reports (8 tablas), ApiDocs, AdminOrders, VentasPorVendedor.
- Reglas CSS globales anti-desborde en `index.css`: `.grid > * { min-width:0 }`. Filas de controles (buscador+botón, paginación) deben llevar `flex-wrap` y el input `min-w-0 flex-1`. `Modal` de marca: el contenido aporta padding y `flex-1 overflow-y-auto`.
- `CompanyProvider`: `loading` se deriva de `loadedFor !== user.id` (antes un render intermedio redirigía a `/seleccionar-compania` al recargar rutas de vendedor).
- Auditoría responsive: Oscar autorizó puntualmente usar el navegador integrado (sesión iniciada por él) para medir `main.scrollWidth > clientWidth` a 360/400/768 por ruta; pedir autorización de nuevo si se repite.
- Assets en `frontend/public/`: `sigcom-logo.png` (logo nuevo horizontal, también favicon), `logo-santacruz.png`, `logo-carnesfrias.png`, legados `SIGCOM.png`, `AGROPECUARIA.png`, `CARNESFRIAS.png`.

## SIGCOM WEB · backend (`backend/src`)

- **PQRS**: ruta web `/pqrs`, API `/api/pqrs` y tablas `pqrs` / `pqrs_attachments` (script idempotente `backend/scripts/add-pqrs.js`). Los vendedores solo consultan y vinculan sus propios pedidos y solicitudes; el selector muestra el detalle de cada pedido y permite buscar por producto o referencia. La bandeja y gestión de todas las solicitudes requieren administrador o permiso de compañía `/admin/pqrs`. Meiry Ortiz ya tiene rol administrador. Las evidencias se guardan en PostgreSQL (máximo 5 archivos, 10 MB por archivo y 20 MB en total) y su descarga valida propietario o gestor.
- **Cierre facturado de Agropecuaria**: `dashboard-comercial` y `vendedor-productos-mes` se consultan con `co=301`; venta neta, peso equivalente, facturas y notas de crédito vienen del agregado facturado. `vendedor-clientes-mes` acepta filtros repetibles `tipo_comercial=CANAL/CORTE/SUBPRODUCTO`. El cliente de SIGCOM pagina a 5000 filas. Sigue siendo necesario que ApiConsulta mantenga orden estable entre páginas.
- **Reporte mensual de ventas**: `AdminReportsService.getSellerSalesReport` agrupa por código de Siesa (`SELLER_SALES_GROUPS`): CALL CENTER `018/033/017`, TAT `004/007/006/008/010/023/015`, SUPERMAYORISTA `019/003/026/014/002`. Usa datos facturados de CO 301, con resumen de grupo y detalle de cortes/canales/subproductos.
- **Joel Pava · informe CALL CENTER**: permiso de compañía `/equipo/ventas`; endpoint `GET /api/team-reports/call-center/seller-sales` y exportes PDF/Excel limitados en backend a códigos `018/033/017`. No elevar su rol de vendedor ni asignar `/admin/reportes` para este acceso.
- **Juan Sierra y Éxito**: en el dashboard de Agropecuaria, las ventas y kilos de Éxito (NIT 890900608) facturados a nombre de otros vendedores se suman a los totales y al comparativo de Juan Sierra (cédula 72004911); el presupuesto por cliente incluye todas las filas de Éxito. El endpoint vendedor-cliente no trae detalle diario/producto/costo de esas ventas.
- **Informe CALL CENTER**: `GET /api/team-reports/call-center/seller-sales` está limitado al permiso `/equipo/ventas`, compañía 3 y códigos Siesa `018`, `033`, `017` (Julián, Ayelen y Joel). Joel conserva rol `seller`; el permiso está en su `user_companies` de Agropecuaria.
- NestJS. `modules/`: auth, users, admin, orders, canal-orders, quotes, clients, customers, products, price-lists, product-costs, featured-products, budgets, dashboard, channel-sales, siesa, dispatch, bajas, devoluciones, settings, provisioning. `common/`, `config/`, `database/` (TypeORM/Postgres).
- `.env` en `backend/` (DATABASE_URL apunta al Postgres remoto). Backups de env en la carpeta de sesión de Copilot, no en el repo.
- Scripts: `npm run start:dev`, `build`, `lint`, `test` (jest).
- **Membretes PDF** por compañía (3 y MTAT → Agropecuaria, 8 → Carnes Frías): backend `common/pdf-letterhead.ts` + `assets/letterheads/{3,8}.png` (todo PDF pdfkit debe crearse con `createPdfDocument(companyId)` y respetar `doc.page.margins`/`contentBottom`); frontend jsPDF `lib/pdf-letterhead.ts` + `assets/letterheads/{3,8}.jpg` (`applyLetterhead`). En backend usar PNG: pdfkit 0.19 marca los JPEG a color como `DeviceGray` y se ven deformados. Con membrete la hoja es **carta** (backend `createPdfDocument` fuerza `LETTER`; frontend `pdfPageFormat(companyId)`), porque en A4 se recortaba el pie.
- `DB_SYNCHRONIZE=false`: columnas nuevas se agregan con scripts idempotentes `backend/scripts/add-*.js` (`ALTER TABLE … ADD COLUMN IF NOT EXISTS`), ejecutados con `node scripts/<archivo>.js`.
- **Cartera**: `GET /api/clients/portfolio?nit=` → `ClientsService.getPortfolio` → API externa `{PRICE_LISTS_BASE_URL}/cartera?cia&nit&token` (el SQL vive en esa API, no en este repo). Cada fila trae cupo por sucursal (`CUPO_CREDITO`, `SALDO_TOTAL_SUCURSAL`, `CUPO_DISPONIBLE`, `BLOQUEO_CUPO`, `PORC_TOLERANCIA`, `DIAS_GRACIA`, `FECHA_CUPO`, `DESC_SUCURSAL`); se devuelve en `portfolio.branches[]` y se guarda en `client_records.credit_*` (respaldo `source:'stored'` cuando la sucursal no tiene documentos). Validación de pedidos: retiene si hay saldo o si `BLOQUEO_CUPO=SI` y saldo sucursal + pedido > cupo·(1+tolerancia) (`exceedsBranchCredit`); mora respeta días de gracia.
- **Certificados de Referencia Comercial** (`modules/certificates`, ruta y permiso `/admin/certificados-referencia`, página `CommercialCertificatesPage`, hooks `useCertificates.ts`): combina `{base}/clientes-por-cia-detalle?cia` (antigüedad `FECHA_INGRESO_CLIENTE`/`FECHA_PRIMERA_FACTURA`, plazo `DESC_COND_PAGO`/`DIAS_COND_PAGO`, cupo; cacheado 10 min), `{base}/cartera-historico?cia&nit&desde&hasta` (pagos con `FECHA_CANCELACION`) y `getPortfolio`. Indicadores en `certificates.metrics.ts`; PDF pdfkit en `certificate-pdf.ts` (membrete si existe). Tabla `commercial_certificates` (consecutivo por compañía con `pg_advisory_xact_lock`, `data` jsonb + `pdf` bytea como soporte). Periodo máx. 24 meses. El cupo de Siesa se repite por sucursal: se usa el máximo, no la suma.

## SIGCOM MOVIL (referencia de diseño)

- `mobile/lib/theme.dart` paleta (misma que `BRAND`). `widgets/`: app_drawer, brand_background, dashboard_charts, order_widgets (OrderCard, QtyControl…), range_sheet, status_pill, email_sheet, quote_actions.
- `screens/`: login, company_select, app_shell, dashboard, orders, order_detail, new_order, quotes, new_quote, clients, availability, portfolio, approvals, price_lists, featured_products, reports, schedule, subproduct_control, users, managerial.
- `models/order.dart`: colores por estado y `OrderGroup`. API móvil `OrderController.php` define `STATUS_GROUPS` (in_progress=[draft,pending_approval,pending_control,confirmed,syncing], synced, issues=[failed,bounced,disapproved,expired], cancelled).
- Laravel backend: `routes/api.php`, controladores en `app/Http/Controllers/Api/` (Auth, Company, Dashboard, Order, Ordering, Quote, Client, Portfolio, Approval, Availability, PriceList, FeaturedProduct, Report, Schedule, SubproductControl, UserAdmin, Managerial, Health). Tiene su propio `AGENTS.md`/`CLAUDE.md`.

## Historial de decisiones

- Informe de bajas: exportación Excel rediseñada con celdas/fórmulas reales (no imagen) para que sume registros añadidos.
- Se quitó el campo de descuento (deshabilitado) de NewOrderPage.
- `useOrders` web no soporta search/status/group → se filtra en cliente y los totales por grupo se calculan con `summarizeGroups`.
- Backups de páginas originales en `/tmp/*.old.tsx` (OrdersPage, NewOrderPage, QuotesPage, NewQuotePage; temporales).

- **Módulos ocultos**: Despacho Drivin TAT, Despacho Canales, Informe de bajas e Informe de devoluciones quitados del menú y rutas (páginas conservadas en `pages/`).
- **Ñam Ñam** (comida para mascotas, solo compañía 3): tipo de pedido e inventario `namnam` (`NAMNAM_*` en `common/companies.ts` y `frontend/src/lib/companies.ts`). Misma lógica que cortes (cartera, horario, stock) pero sin mínimo en pesos: mínimo **20 unidades**; sube a `ventas/pedidos-opn`; documento Siesa `OPÑ` (`isNamNamDocType`); **numeración propia** (índices únicos parciales `uq_order_company_number_main`/`_namnam`), por eso los estados Siesa se cruzan por tipo (`stateForOrder`) y `/orders/siesa-states` se indexa por **id** del pedido. Permisos `/pedidos/namnam` y `/admin/descargar-pedidos-namnam`; color `#DB2777`, icono `PawPrint`.
