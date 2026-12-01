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
- JSON backup export and validated import
- Loadable sample data (five patients, three doctors and six appointments)
- Responsive layout for desktop and mobile
- No login, backend, database server or framework

## Run the project
1. Extract the ZIP.
2. Open the `hospital-management` folder in VS Code.
3. Open `index.html` using the Live Server extension, or open the file directly in a modern browser.
4. The app starts with sample records. Use **Load sample data** on the dashboard or Reports page to restore the complete demo dataset. This replaces current records after confirmation.

## Data storage
The application stores records in browser LocalStorage under `carepoint_hms_v1`. Data is specific to the browser and device. Clearing browser site data may erase it. Use **Export JSON backup** regularly.

## Important limitations
This is an educational demonstration, not production hospital software. It has no authentication, server-side validation, multi-user synchronization, encrypted database, or medical-data compliance controls. Do not store real patient or sensitive medical information.

## Project structure
```text
hospital-management/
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
