# Table Roll Management

Inspection, replacement planning and reports for the 239 table rolls (zones A–F) of the Roughing Mill line, with a 3D layout of the line.

**App:** https://table-roll-management.vercel.app

## Sign in

Sign in with your employee ID and password. Accounts are created by an admin in **Settings → ผู้ใช้งาน** (add user, reset password, deactivate). Every record is saved under the signed-in employee ID.

## Install

| Device | How |
|---|---|
| iPad / iPhone | Open the app in Safari → Share → **Add to Home Screen** |
| Android tablet | Open in Chrome → menu ⋮ → **Install app** |
| Windows PC | Run `windows/Install-Shortcut.bat` once: it puts a **Table Roll** icon on the Desktop and in the Start menu. `windows/TableRoll.bat` opens the app directly. Both use Edge (or Chrome) in app mode. |

## How it is built

- Static site, no build step: `index.html` + `js/*.js`, hosted on Vercel from the `main` branch.
- 3D: three.js r128 with instanced meshes; roll positions come from the GA drawings in `js/layout-data.js` (do not change).
- Data: Supabase (`public.records`, one row per record), cached in the browser so the app keeps working offline and syncs when back online. Row Level Security allows active members only.
- Reference documents: `js/reference-data.js` (KRWS-HR-RM13-102 crack standard, 2570–2571 replacement plan).
- Installable app: `manifest.webmanifest`, `sw.js`, icons in `icons/`.

Personal data (staff names, employee IDs, passwords) is never stored in this repository.
