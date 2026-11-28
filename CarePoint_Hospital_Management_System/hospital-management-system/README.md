# CarePoint — Hospital Management System

A browser-based OPD management minor project built with HTML, CSS, Vanilla JavaScript and LocalStorage.

## Features
- Dashboard with patient, doctor and appointment statistics
- Patient CRUD: add, view, edit, search and delete
- Doctor CRUD: add, view, edit, search and delete
- Appointment booking, cancellation and deletion
- Prevents booking the same doctor more than once on the same date
- Patient and doctor validation, appointment history through linked records
- Reports with CSV export
- JSON backup export and import
- Responsive layout for desktop and mobile
- No login, backend, database server or framework

## Run the project
1. Extract the ZIP.
2. Open the `hospital-management` folder in VS Code.
3. Open `index.html` using the Live Server extension, or open the file directly in a modern browser.
4. The app starts with sample records. Add, edit and delete records to test it.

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
