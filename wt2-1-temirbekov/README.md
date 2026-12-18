# WT2 Assignment 1 - Variant 1 (Library and Book Loans)

Plain Node.js (node:http) late-fee calculator service for library book loans (no Express or runtime dependencies).

## Variant & Rules
- Variant 1: Library and Book Loans - late fee calculator (50 KZT/day for regular, 200 KZT/day for rare, capped at 5000 KZT; statuses: on time, late, capped).

## How to Run
npm test
npm start

## Environment Variables
- PORT (optional, default 3000) - port for the HTTP serverA1.

## Endpoints
- GET / - HTML calculator form (200)
- GET /style.css - stylesheet (200)
- POST /calculate - form submission (200 result HTML, 400 validation HTML with preserved values, 413 body > 10 KB)
- GET /api/calculate - JSON calculation by query params (200 JSON, 400 ValidationError JSON)
- GET /api/history?limit= - JSON history newest-first (limit 1-100, default 20; 400 on invalid limit)
- DELETE /api/history - clears history (204)
- GET /about - student and variant info HTML (200)

## Decisions
- Used built-in node:http, node:url, node:fs/promises, and node:test with zero external runtime dependencies.
- Kept lib/calculator.js pure without I/O or logging so it can be unit-tested directly and reused in later assignments.
- Serialized history file reads and writes through a promise queue in lib/storage.js.

## Screenshots
- Form page: ![Form page](screenshots/01-form.png)
- Result page: ![Result page](screenshots/02-result.png)
- Validation error page: ![Validation error page](screenshots/03-error-400.png)
- API response: ![API response](screenshots/04-api.png)
- 
# Variant 1 — Library and Book Loans (A2)

Express 5 + EJS + MVC + JSON storage.

- Student: Argyn Temirbekov (251091), group `se-2523`
- Branch: `a2` | Tag: `a2-final`

## Run & Test

```bash
npm install
npm run dev
npm test
Rules
Book fields: id, title, author, isbn, year, genre, copiesTotal, createdAt, updatedAt.

Unique isbn returns 409 Conflict.

A1 late fee calculator preserved in lib/calculator.js.

Method	Path	Purpose
GET	/	Home
GET	/about	About
GET	/books	Catalog (q, genre, sort, order)
GET	/books/new	Create form
POST	/books	Create book
GET	/books/:id	Book details
GET	/books/:id/edit	Edit form
POST	/books/:id	Update book
POST	/books/:id/delete	Delete book
GET	/calculator	Calculator UI
POST	/calculator	Calculate late fee
Method	Path	Purpose
GET	/api/books	List books
GET	/api/books/:id	Get book by ID
GET	/api/calculate	Late fee JSON
