# CarePoint: Hospital Management System

A clean, browser-based clinic management demo for managing patients, doctors and appointments. Built as a minor project with HTML, CSS and JavaScript.

**Live demo:** https://minorproject-hospital-management-sy.vercel.app

> **Demo only.** Data is stored in your browser (localStorage). Do not enter real patient information.

## Features

- **Dashboard:** live stats (patients, doctors, scheduled appointments, today's visits), upcoming appointments and quick actions
- **Patients:** add, edit, delete and search patient records
- **Doctors:** manage the doctor directory with specializations
- **Appointments:** book, edit and delete; filter by date, doctor and status; status badges (Scheduled, Completed, Cancelled)
- **Booking rules:** prevents double-booking the same doctor at the same time and booking in the past
- **Validation:** inline form validation for required fields, phone, email and age
- **Reports:** summary cards and appointment overview
- **Data tools:** sample data loader, CSV export, JSON backup and import (with file validation)
- **Responsive design:** works on desktop and mobile

## Tech Stack

- HTML5
- CSS3
- JavaScript (vanilla, no frameworks)
- localStorage for data persistence
- Deployed on Vercel

## Run Locally

```bash
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>
```

Then open `index.html` in your browser. No installation or build step is needed.

## Project Structure

```
├── index.html
├── style.css
├── script.js
└── README.md
```

## Limitations

- No backend or database: data lives only in the browser it was entered in
- No real authentication or security
- Clearing browser data erases all records (use JSON backup to save them)

## Future Improvements

- Backend with Node.js and MongoDB or MySQL
- Real authentication with role-based access (Admin, Doctor, Viewer)
- Charts in Reports, printable appointment slips, and doctor availability

## Author

Your Name, Your College / Course
