# Jewel Stock — MERN Stack

A small jewellery tag-stock application built with MongoDB, Express, React and Node.js.

## Features
- Gold and silver stock tags
- Search by tag number or product name
- Filter by metal and status
- Dashboard counts and available net weight
- Add a tag with validation
- Mark a tag Out / Return it to stock
- Select and print 90 mm × 15 mm labels
- MongoDB persistence

## Requirements
- Node.js 18+
- MongoDB Community Server running locally, or a MongoDB Atlas connection string

## 1. Configure MongoDB
The backend reads `server/.env`. Copy `server/.env.example` to `server/.env`.

Default local connection:
`MONGO_URI=mongodb://127.0.0.1:27017/jewel_stock`

## 2. Install packages
Open a terminal in the main `jewel-stock-mern` folder:

```bash
npm install
npm run install:all
```

## 3. Seed sample data (optional)
```bash
npm run seed
```
This inserts the sample tags only when the collection is empty.

## 4. Run frontend and backend
```bash
npm run dev
```

Open:
- React frontend: http://localhost:5173
- API health: http://localhost:5000/api/health

## Folder structure
```text
jewel-stock-mern/
├── package.json
├── server/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/db.js
│       ├── models/Tag.js
│       ├── controllers/tagController.js
│       ├── routes/tagRoutes.js
│       ├── seed.js
│       └── server.js
└── client/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api.js
        └── styles.css
```

## Print settings
Choose your thermal printer, paper size 90 mm × 15 mm (if available), margins None, scale 100%, and disable browser headers/footers.

The label includes shop title, product, metal, gross weight, net weight, diamond carat and tag number. Barcode generation is not included yet.

## Notes
- This is a local starter project, not production-ready multi-user software.
- Add authentication, authorization, audit logs, backups and input/security hardening before using it in a live shop.
- The browser must be online to your local server for normal API operations; this version does not implement offline data synchronization.


## Printer settings

Open **Settings** in the app to configure the jewellery tag printer. The settings are saved in MongoDB through:

- `GET /api/settings/printer`
- `PUT /api/settings/printer`

Default configuration is 90 × 15 mm with a 65 mm print body. The configured brand, copies, body width and alignment offsets are applied when printing tags. Tag printing uses the Code 128 barcode layout from the supplied tag-printer HTML.

The `.env` file must exist inside the `server` folder and contain `MONGO_URI` before running the app or seed script.
