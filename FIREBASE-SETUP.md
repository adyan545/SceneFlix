# SceneFlix – Firebase RTDB setup (manual steps required)

## What was fixed in code
- Vault "Save Changes" now writes each path separately (vault, requests, socials,
  posts, nextDrop, updatedAt). The first failing path + real Firebase error code
  are shown in the toast and logged in the browser console as
  `[SceneFlix cloud sync] FAILED path=... code=... message=...`.
- A failed cloud write is no longer shown as success; changes stay "unsaved".
- All values are stripped of `undefined` before writing (RTDB rejects them –
  a likely cause that is NOT a rules problem). Not yet confirmed live.
- Owner's global UI choice is written to `sceneflix/globalUi/uiId`, and the
  confirmation message appears only after the cloud write succeeds.

## Still required from you (cannot be done in code)
Owner mode is still a localStorage flag; the v1.9 update adds Firebase Anonymous Authentication only for per-install analytics.
So `.write: true` cannot be safely removed without adding real auth:
1. Firebase Console > Authentication > enable Email/Password, create the owner user.
2. Copy that user's UID into `database.rules.json` (REPLACE_WITH_OWNER_FIREBASE_UID)
   and publish the rules.
3. The app must sign in the owner with Firebase Auth before writes (not yet implemented).
Publishing the rules before step 3 will block owner cloud saves.

## Owner / admin passwords (v1.8)
The owner and admin passwords are no longer written in the app code. `src/secure.js` keeps only
salted PBKDF2-SHA256 hashes, so reading the website's JavaScript no longer reveals them.
Limits: this is still a check inside the browser (the "owner" flag is kept in localStorage and a
determined person can still fake it, and a weak password can be guessed offline). Real protection
needs Firebase Authentication + database rules locked to the owner UID (steps above).
To change a password: generate a new salt+hash (PBKDF2-SHA256, 150000 iterations, 32 bytes) and
replace the values in `src/secure.js`.


## App Analytics (v1.9)
- The app signs each browser installation in with Firebase Anonymous Authentication.
- Enable Firebase Console > Authentication > Sign-in method > Anonymous.
- Publish the updated `database.rules.json`. Anonymous users can write only their
  own `sceneflix/analytics/users/{uid}` record and analytics events whose
  `installId` matches their Firebase UID. The existing owner-only write rule for
  other SceneFlix data is unchanged.
- Analytics counts unique Firebase anonymous installations, not verified human
  identities. Clearing app/browser storage or switching browsers/devices may
  create a new installation identity.
- Historical downloads before this update are not backfilled into the global
  analytics totals; tracking begins after the update is deployed.
