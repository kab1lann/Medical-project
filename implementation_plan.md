# Implementation Plan - MedTrust AI Portal Alignment and Bug Fixes

This implementation plan outlines the structural, functional, and user authentication alignment between the Next.js frontend and the FastAPI backend. 

## User Review Required

> [!IMPORTANT]
> **MFA (Multi-Factor Authentication)**: Admin, Doctor, and Super-Admin users have MFA enabled by default when registering via the backend. Since the frontend login pages currently do not support entering an OTP, registering a new doctor/admin prevents them from logging in. We will add a sleek, modern MFA OTP input modal/step to both Admin and Doctor login pages.
>
> **Doctor Verification & Approvals**: Doctors registered in the database start with a `pending` status. We will add a "Verification Required" screen to the Doctor Dashboard allowing pending doctors to upload their license documents. We will also add a corresponding "User Approvals" tab in the Admin Dashboard to review and approve these documents.

## Open Questions

None. The backend endpoints are fully defined, and the required UI enhancements align directly with the SQLite database schema and role checks.

---

## Proposed Changes

### Frontend authentication & registration components

#### [MODIFY] [doctor/register/page.tsx](file:///c:/Users/rioka/OneDrive/Desktop/medical%20project/frontend/src/app/doctor/register/page.tsx)
- Replace mock registration simulation with a POST request to `http://localhost:8000/api/auth/Doctor/register`.
- Add an input field for `medical_council_number` so the doctor can submit their credentials.

#### [MODIFY] [admin/register/page.tsx](file:///c:/Users/rioka/OneDrive/Desktop/medical%20project/frontend/src/app/admin/register/page.tsx)
- Upgrade the static/inactive register page to support state variables (`name`, `email`, `password`) and form submissions.
- POST registration data to `http://localhost:8000/api/auth/Admin/register`.

#### [MODIFY] [patient/register/page.tsx](file:///c:/Users/rioka/OneDrive/Desktop/medical%20project/frontend/src/app/patient/register/page.tsx)
- Add `email` and `password` fields to the registration form.
- Update the submit flow to register the patient account via `http://localhost:8000/api/auth/Patient/register` first, then register the patient profile in the in-memory store via `http://localhost:8000/api/patients`.

#### [MODIFY] [doctor/login/page.tsx](file:///c:/Users/rioka/OneDrive/Desktop/medical%20project/frontend/src/app/doctor/login/page.tsx)
- Add state and UI support for the 6-digit MFA verification step.
- When login returns `mfa_required: true`, switch the card to the OTP verification view.
- Verify OTP via `http://localhost:8000/api/auth/Doctor/verify-otp`.
- On successful login/verification, request `/api/auth/me` to retrieve and store the `user_id` and `status`.

#### [MODIFY] [admin/login/page.tsx](file:///c:/Users/rioka/OneDrive/Desktop/medical%20project/frontend/src/app/admin/login/page.tsx)
- Implement identical MFA OTP step and validation via `http://localhost:8000/api/auth/Admin/verify-otp`.
- Retrieve and store `user_id` and `status` via `/api/auth/me`.

---

### Dashboard Portals & Verification Workflows

#### [MODIFY] [doctor/dashboard/page.tsx](file:///c:/Users/rioka/OneDrive/Desktop/medical%20project/frontend/src/app/doctor/dashboard/page.tsx)
- Fetch the doctor's status from `localStorage` or `/api/auth/me`.
- If the status is `pending` or `under_review`, display a glassmorphic "Verification Portal" instead of the normal dashboard.
- Provide a document upload form that allows uploading a certificate to `http://localhost:8000/api/auth/Doctor/documents/upload` (passing the `user_id` and token), transitioning their status to `under_review`.

#### [MODIFY] [admin/dashboard/page.tsx](file:///c:/Users/rioka/OneDrive/Desktop/medical%20project/frontend/src/app/admin/dashboard/page.tsx)
- Add a new "User Approvals" tab in the sidebar.
- Fetch pending users from `http://localhost:8000/api/admin/users` (authenticated).
- Display user accounts with their uploaded verification document and simulated OCR text.
- Implement buttons to Approve (`/api/admin/users/{user_id}/approve`) and Reject (`/api/admin/users/{user_id}/reject`).

---

## Verification Plan

### Automated Tests
- Run `python validate_api.py` to ensure backend endpoints are functioning as expected.
- Run `npm run build` in the `frontend` folder to guarantee TypeScript compiles perfectly.

### Manual Verification
1. **Doctor Registration & Login Flow**:
   - Register a new doctor. Check that their account is created in the SQLite database (`users` table).
   - Log in as the new doctor. Verify that the MFA screen is triggered and successfully accepts `123456`.
   - Verify that the dashboard shows "Verification Required" for the newly created doctor account.
2. **Document Upload**:
   - Upload a sample image as the verification document in the doctor portal.
   - Verify that the status shifts to `under_review`.
3. **Admin User Approvals**:
   - Log in as the seeded admin account.
   - Go to the new "User Approvals" tab. Verify that the doctor account is shown as `under_review` with the uploaded document.
   - Approve the doctor.
4. **Final Check**:
   - Switch back to the doctor portal. Verify that the doctor now has full access to the diagnostics suite.
