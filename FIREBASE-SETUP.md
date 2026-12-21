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
The app currently has NO Firebase Authentication; owner mode is a localStorage flag.
So `.write: true` cannot be safely removed without adding real auth:
1. Firebase Console > Authentication > enable Email/Password, create the owner user.
2. Copy that user's UID into `database.rules.json` (REPLACE_WITH_OWNER_FIREBASE_UID)
   and publish the rules.
3. The app must sign in the owner with Firebase Auth before writes (not yet implemented).
Publishing the rules before step 3 will block owner cloud saves.
