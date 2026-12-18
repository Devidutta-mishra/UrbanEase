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

- Visitors see full property details, but not the owner's name or number.
- Tenants complete mandatory details, then pay ₹49 per property to unlock the owner contact. **Payment is a demo**: Razorpay is not connected and unlocks are created by the browser. Before charging money, create unlocks from a server after verifying the payment.
- Aadhaar: only the last four digits are stored and the card photo is not uploaded.
- Tiffin and laundry pages are sample data; bookings are kept in the browser only.
- UBConnect (`/connect`) is a roommate-matching preview with sample profiles. Location is read in the browser only and never saved; connect requests are stored in the browser.
- New collections: `unlocks`, `tenantProfiles`, `listingContacts`. The website no longer creates `requests`; the Android app still does.
- Admins are users whose `users/{uid}.role` is `admin`.
- Photos upload to `images/` and `avatars/` in Storage, which is not set up on the project yet. Listings save without photos until it is.
- Photo credits: `public/credits.txt`.

## For the Android app

- The new rules only allow owners to create or resubmit listings as `pending`, and tenants to create requests as `pending`.
- `PropertyRepository.deleteProperty` queries requests by `propertyId` only, which the rules reject. Add `.whereEqualTo("ownerId", ownerId)`.
