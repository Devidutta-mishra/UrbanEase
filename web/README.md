# UrbanEase website

React + Vite site in this folder. It uses the same Firebase project as the Android app in `app/` (Auth, Firestore, Storage), with the same collections and field names.

## Run locally

1. Copy `.env.example` to `.env.local` and fill in the Firebase web config of the UrbanEase project (Project settings → General → Your apps).
2. `npm install`
3. `npm run dev` and open http://localhost:5180

`npm run build` creates the production files in `dist/`.

## Deploy

From the repository root:

- `cd web && npm run build && cd ..`
- `firebase deploy --only hosting --project urbanease-bc99c` (live at https://urbanease-bc99c.web.app)
- `firebase deploy --only firestore:rules --project urbanease-bc99c` (rules are shared with the Android app)

## Notes

- Visitors can browse published homes. Property details and requests need a login.
- Admins are users whose `users/{uid}.role` is `admin`.
- Photos upload to `images/` and `avatars/` in Storage, which is not set up on the project yet. Listings save without photos until it is.
- Photo credits: `public/credits.txt`.

## For the Android app

- The new rules only allow owners to create or resubmit listings as `pending`, and tenants to create requests as `pending`.
- `PropertyRepository.deleteProperty` queries requests by `propertyId` only, which the rules reject. Add `.whereEqualTo("ownerId", ownerId)`.
