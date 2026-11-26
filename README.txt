# Medisphere Web Demonstration

A separate browser-based academic demonstration inspired by the existing Medisphere C application.

## Files
- `index.html` — page structure
- `style.css` — visual design and responsive layout
- `script.js` — login, registration, doctors, booking, smart scheduling, cancellation, reports and system checks

## Run locally
1. Download and extract the ZIP.
2. Open the `medisphere_web_demo` folder.
3. Double-click `index.html` to open it in Chrome or Edge.

No installation or server is required for this local demonstration.

## Demo login
- Email: `admin@gmail.com`
- Password: `admin123`

Patients can create an account using the Create account tab.

## Important scope and limitations
- This is a separate web implementation; it does not call or connect to the C program.
- Data is stored in the browser's `localStorage`, not in `medisphere.dat`, a database, or a cloud service.
- The initial demo includes two sample doctors. Admin can add more.
- It follows the C program's seven fixed appointment slots and smart booking priority: earliest available time, then fewer appointments for a tie.
- This is an academic demo only. Do not enter real patient or sensitive information.
- Passwords in this local demo are not securely hashed. Do not deploy this as a real healthcare service.
- Browser storage is specific to the browser/device. Clearing site data may erase demo records.

## Reset the demo
In the browser's developer console, run:
`localStorage.removeItem("medisphere_web_demo_v1")`
Then refresh the page. This restores the initial demo admin and sample doctors.
