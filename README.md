# UrbanEase 🏠

UrbanEase is a modern, real-time property management and discovery platform designed for the urban lifestyle. Built with **Jetpack Compose** and **Firebase**, it provides a seamless experience for Bachelors to find homes and for Owners to manage their listings.

## ✨ Features

### 🏢 For Bachelors
- **Modern UI**: Intuitive search and discovery interface inspired by high-end real estate apps.
- **Listings Feed**: Approved, available properties served by the UrbanEase API, with paging.
- **Smart Filters**: Search by location or title and filter by BHK, bathrooms, max rent and furnishing (applied server-side).
- **Detailed View**: High-quality image support and comprehensive property overviews.
- **Enquiries**: Send an enquiry with one tap and track its status (pending, confirmed, rejected, cancelled, completed); the owner's contact details unlock once you have enquired.

### 🔑 For Owners
- **Dashboard Overview**: Track active listings at a glance.
- **Property Management**: Effortlessly list new properties with image uploads to Firebase Storage.
- **Live Status Tracking**: Monitor the approval status (Approved, Pending, Rejected) of your listings in real-time.
- **Enquiry Management**: Accept or reject pending enquiries from bachelors and mark confirmed ones as completed.

### 🛡️ For Admins
- **Approval System**: Review and verify all new property listings before they go live.
- **User Oversight**: View and manage the community of owners and bachelors.
- **Revoke/Approve**: Full control over property visibility to ensure a safe marketplace.

## 🛠️ Tech Stack

- **UI**: [Jetpack Compose](https://developer.android.com/jetpack/compose) (100% Kotlin)
- **Architecture**: MVVM (Model-View-ViewModel)
- **Dependency Injection**: [Hilt](https://dagger.dev/hilt/)
- **Networking**: Retrofit + OkHttp (Gson) against the UrbanEase backend API
- **Firebase**:
    - **Authentication**: Email/Password sign-in; the ID token authenticates every API call.
    - **Firestore**: Read-only listeners for live updates, plus the user's own favorites.
    - **Storage**: Image hosting for property photos and avatars.
    - **App Check**: Debug provider in debug builds, Play Integrity in release builds.
- **Image Loading**: [Coil](https://coil-kt.github.io/coil/)
- **Navigation**: [Compose Navigation](https://developer.android.com/jetpack/compose/navigation)

## 🧭 Architecture

The app is a client of the UrbanEase backend. The backend is the authority for all business
rules; the app handles UI, Firebase sign-in, image uploads and a few live listeners. The API
contract is `docs/API.md` in the backend repository (UrbanEase-Backend).

| Concern | Android | Backend |
|---|---|---|
| Sign-in / sign-up | Firebase Auth (email + password) | `POST /auth/session` creates or loads the user, assigns the role (owner or bachelor; never admin), enforces suspension, syncs custom claims |
| Profiles | Screens; avatar upload to Storage (`avatars/{uid}/...`) | `GET`/`PATCH /users/me` |
| Listings | Wizard, photo upload to Storage (`properties/{uid}/{propertyId}/{index}.jpg`), owner dashboard listener | Feed, filters and paging; create/edit/submit/availability/delete; moderation state machine |
| Enquiries | Screens; Firestore listeners used only as "something changed" signals | Booking rules, contact visibility, status transitions |
| Reviews | Live reviews listener | `PUT /properties/{id}/reviews/me` (eligibility check) |
| Admin | Screens | Stats, moderation queue, user suspension (also disables the Firebase user) |
| Favorites | Direct Firestore (own documents) | Read via `GET /properties?ids=` |

Code layout: `network/` (Retrofit API, envelope DTOs, `safeApiCall`, auth interceptor and
token-refresh authenticator), `repository/` (one class per area: session, user, property,
enquiry, admin, image upload), `di/` (Hilt modules), `screens/` (Compose screens + ViewModels).

### Backend URL

The base URL is compiled into `BuildConfig.API_BASE_URL` from `local.properties` (not committed):

```properties
urbanease.apiBaseUrl=http://10.0.2.2:4000/
```

If the key is missing it defaults to `http://10.0.2.2:4000/`, the Android emulator's address for
the host machine, so a backend running locally on port 4000 works out of the box. On a physical
device use your computer's LAN IP. Cleartext HTTP is allowed only in debug builds; release builds
need an `https://` URL.

### Running against a local backend

1. Start the backend on port 4000 (see the backend repository's README), using the same Firebase project.
2. Run the app on an emulator in debug. Register the emulator's App Check debug token in the
   Firebase console if App Check is enforced.
3. Signing in calls `POST /auth/session`, then the app routes by the role the backend returns.

## ⚖️ License

Distributed under the MIT License. See `LICENSE` for more information.

---
*Created with ❤️ for modern urban living.*
