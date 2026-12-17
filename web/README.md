# UrbanEase website

React + Vite site in this folder. It uses the same Firebase project as the Android app in `app/` (Auth, Firestore, Storage), with the same collections and field names.

## Run locally

1. Copy `.env.example` to `.env.local` and fill in the Firebase web config of the UrbanEase project (Project settings → General → Your apps).
2. `npm install`
3. `npm run dev` and open http://localhost:5180

`npm run build` creates the production files in `dist/`.

## Notes

- Listings can only be read by logged-in users under the current Firestore rules, so visitors who are not logged in see clearly labelled sample listings.
- Photos are uploaded to `images/` and profile photos to `avatars/` in Storage, the same paths the app uses.
- Photo credits: `public/photos/CREDITS.md`.
