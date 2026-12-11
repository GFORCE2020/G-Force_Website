// dev-config.js — the dev mode password check for privacy.html.
// Only a salted PBKDF2-SHA-256 hash of the password is stored here, never the password.
// Empty = dev mode is switched off and its sign-in box is not shown.
// To set or change the password, run set-sim-dev-password.ps1 (kept outside the website folder).
export const DEV_PASS = { salt: '', hash: '', iterations: 200000 };
