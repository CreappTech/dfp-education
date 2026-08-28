# Login and Logout Pages

## Overview

This document details the implementation of the login and logout pages for the DFP Student Registration System.

### Files Created/Modified

| File | Description |
|---|---|
| `src/app/(auth)/layout.tsx` | Responsive 2-column layout for auth pages. |
| `src/app/(auth)/login/page.tsx` | Login form with validation and Supabase integration. |
| `src/app/logout/page.tsx` | Post-logout confirmation page. |
| `src/lib/auth.ts` | Server actions for login and logout. |
| `src/lib/utils.ts` | Utility for merging Tailwind classes (`cn`). |
| `src/app/globals.css` | Updated with DFP brand tokens. |
| `src/components/ui/*` | Minimal UI components (Button, Input, Card, Label). |

### Design Features

- **Responsive Layout**: 
  - Desktop: Split screen with form on the left and branding on the right (blue background).
  - Mobile: Stacked layout with logo on top/bottom and form centered.
- **Branding**: Uses `@public/brand/logo-dfp.png` and the official DFP color palette (`#1664F2` primary).
- **Validation**: Client-side validation using `zod` and `react-hook-form`.
- **UX**: Loading states, error messages, and accessible form fields.

### Integration Notes

- **Supabase Auth**: `loginAction` maps the `usuario` field to an email format (`{usuario}@dfp.edu.co`) for Supabase `signInWithPassword`. Adjust the domain or mapping in `src/lib/auth.ts` if your Supabase project uses a different email convention.
- **Redirects**: Login preserves the `redirectTo` query parameter. Logout redirects to `/login`.

### Next Steps

1.  Verify the `@dfp.edu.co` domain matches your Supabase Auth configuration.
2.  Implement the password recovery flow for the "Olvidó su contraseña" link.
3.  Add the proxy guard logic to `src/proxy.ts` to redirect unauthenticated users to `/login`.
