## Flembee Pay Backend 

A simple backend REST API for a AI App for travels built using NestJS, Prisma, PostgreSQL and Swagger. 

### Installation

1. Install dependencies: `npm install`
2. Start a PostgreSQL database with docker using: `docker-compose up -d`. 
    - If you have a local instance of PostgreSQL running, you can skip this step. In this case, you will need to change the `DATABASE_URL` inside the `.env` file with a valid [PostgreSQL connection string](https://www.prisma.io/docs/concepts/database-connectors/postgresql#connection-details) for your database. 
3. Apply database migrations: `npx prisma migrate dev` 
4. Start the project:  `npm run start:dev`
5. Access the project at http://localhost:3000/api
## Pagos con SPIDI y proyectos

Flembee Pay cobra con **una sola cuenta SPIDI** (la de Flembee) para varios proyectos
(Delivera, Renti...). SPIDI no distingue proyectos: la diferencia vive en nuestra base de datos.

**Puesta en marcha**

```bash
npx prisma migrate deploy   # crea tablas (incluye Project, SpidiPayment...)
npx prisma db seed          # roles, estados y proyectos Delivera (DLV) y Renti (RNT)
```

El seed imprime la API key de cada proyecto **una sola vez**. Opcional: `SEED_DELIVERA_URLS` y
`SEED_RENTI_URLS` (orígenes separados por coma a los que se puede volver tras pagar).
Credenciales SPIDI: `spidi.env` (ignorado por git): `SPIDI_BASE_URL`, `SPIDI_API_TOKEN`,
`SPIDI_WEBHOOK_SECRET`, `SPIDI_BANK_ACCOUNT_ID`, `PUBLIC_BASE_URL`.

**Administración** (JWT de un usuario admin, `Authorization: Bearer ...`): `POST/GET /projects`,
`GET/PATCH /projects/:slug`, `POST /projects/:slug/rotate-key`, `GET /projects/:slug/summary`.

**Backend de cada proyecto** (cabecera `x-api-key`; nunca la pongas en un frontend público):
`POST /spidi/payments`, `GET /spidi/payments` (histórico paginado: `status`, `accredited`,
`externalReference`, `from`, `to`, `limit`, `cursor`), `GET /spidi/payments/:sessionId`,
`POST /spidi/payments/:sessionId/sync`. Cada proyecto solo ve sus pagos. El `identifier` en SPIDI
lleva el código del proyecto (`DLV-...`, `RNT-...`) para conciliar el extracto del banco.

**Públicas:** `POST /spidi/webhooks` (la llama SPIDI; verifica la firma) y `GET /spidi/return`
(confirma el pago en el servidor y redirige al `returnUrl` del proyecto si su origen está permitido).
