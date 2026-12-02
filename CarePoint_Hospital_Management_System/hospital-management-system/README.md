# CarePoint — Hospital Management System

A browser-based OPD management demo built with HTML, CSS, Vanilla JavaScript and browser storage.

## Features
- Dashboard statistics and upcoming appointment list
- Patient and doctor directories with add, edit, delete, search and detail views
- Appointment booking, editing, status updates and deletion
- Booking checks for past dates, duplicate slots, doctor working days and working hours
- Appointment search and date, doctor and status filters
- Reports with CSV export and SVG charts for appointment status, doctor totals and the last seven days
- JSON backup export, validated import and replaceable sample data (five patients, three doctors and six appointments)
- Patient appointment history and doctor upcoming appointments, with booking-form prefill
- Printable appointment slips
- Sortable patient, doctor and appointment tables with 10-row pagination
- Doctor specialization shown in the appointment form
- Light and dark themes, initially matched to system preference and saved in the browser
- Responsive layout for desktop and mobile

## Demo accounts and roles

| Role | Username | Password | Access |
| --- | --- | --- | --- |
| Admin | `admin` | `admin123` | Full access to records, appointments, reports and data-management actions |
| Doctor | `dr.kapoor` | `doctor123` | Linked to doctor ID `D-201`; sees their own appointments and associated patients, and can change status on their own appointments |
| Viewer | `viewer` | `viewer123` | Read-only access to records and reports |

The login screen displays these credentials. The session is kept in `sessionStorage` and ends when the tab session ends or the user logs out. The login and client-side role checks are for demonstration only; they are not security controls.

## Run the project
1. Open the `hospital-management-system` folder in VS Code.
2. Open `index.html` with the Live Server extension, or open it directly in a modern browser.
3. Sign in with one of the demo accounts above.
4. A new browser workspace starts with sample records. **Load sample data** on the dashboard or Reports page can restore the demo dataset after confirmation, replacing current records.

## Data storage
Records are stored in browser LocalStorage under `carepoint_hms_v1`. Data is specific to the browser and device; clearing browser site data may erase it. Use **Export JSON backup** to save a copy. Login state is stored separately in `sessionStorage`.

## Limitations
CarePoint is an educational demonstration, not production hospital software. It has no backend, server-side authentication or authorization, shared database, multi-user synchronization, encrypted medical database, or medical-data compliance controls. LocalStorage data and client-side permissions can be inspected or changed by anyone with access to the browser. Demo login is not real security. Do not store real patient or sensitive medical information.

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
