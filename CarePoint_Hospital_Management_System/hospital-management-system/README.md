# CarePoint — Hospital Management System

A browser-based OPD management minor project built with HTML, CSS, Vanilla JavaScript and LocalStorage.

## Features
- Dashboard with patient, doctor and appointment statistics
- Patient CRUD: add, view, edit, search and delete
- Doctor CRUD: add, view, edit, search and delete
- Appointment create, edit, status updates and deletion
- Prevents duplicate doctor/date/time bookings and bookings in the past
- Patient and doctor search; appointment date, doctor and status filters
- Inline validation, linked-record handling, toast notifications and empty states
- Reports with CSV export
- SVG report charts for appointment status, doctor totals and the last seven days
- JSON backup export and validated import
- Loadable sample data (five patients, three doctors and six appointments)
- Demo login (`admin` / `CarePointDemo123`) with a tab-only session; this is not real security
- Light and dark themes, initially matched to the system preference and saved in this browser
- Patient and doctor detail views with related appointments and appointment prefill
- Printable appointment slips
- Sortable patient, doctor and appointment tables with 10-row pagination
- Doctor working days and hours, with booking checks and an “Available today” indicator
- Responsive layout for desktop and mobile
- No backend, database server or heavy framework

## Run the project
1. Extract the ZIP.
2. Open the `hospital-management-system` folder in VS Code.
3. Open `index.html` using the Live Server extension, or open the file directly in a modern browser.
4. Sign in with the demo credentials shown on the login screen (`admin` / `CarePointDemo123`).
5. The app starts with sample records. Use **Load sample data** on the dashboard or Reports page to restore the complete demo dataset. This replaces current records after confirmation.

## Data storage
The application stores records in browser LocalStorage under `carepoint_hms_v1`. Data is specific to the browser and device. Clearing browser site data may erase it. Use **Export JSON backup** regularly.

## Important limitations
This is an educational demonstration, not production hospital software. The hardcoded demo login is not real security; there is no server-side validation, multi-user synchronization, encrypted database, or medical-data compliance controls. Do not store real patient or sensitive medical information.

## Project structure
```text
hospital-management-system/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── storage.js
│   ├── patients.js
│   ├── doctors.js
│   ├── appointments.js
│   └── app.js
└── README.md
```
