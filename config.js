/* BriefApp – impostazioni dell'app */
window.RF_CONFIG = {
  /* ID client OAuth di Google Cloud per il pulsante "Accedi con Google" */
  GOOGLE_CLIENT_ID: '375482352422-0kggacmhl0ehg2gu7tu4j0ed4acdtm61.apps.googleusercontent.com',
  /* deployment "APP info" di info@ (accesso: Chiunque) */
  API_URL: 'https://script.google.com/macros/s/AKfycbzTADPbwPOTJ2qfEgsiHK0aFWMV5ik4Xq6ZqE8hilJ5i8sv0_3YQun7SoOI0-s96Ko/exec',
  /* deployment computer di info@ (accesso: solo account aziendali), usato come accesso di riserva */
  LOGIN_URL: 'https://script.google.com/a/macros/ripresefirenze.it/s/AKfycbwIes9mqHHoozcdup9nCXQslTmXv-CAenaHYO18yHOsnz1xu_mOSWMpRSGFaf2GE3Uc/exec'
};
/* moduli aggiuntivi: si caricano dopo lo script principale (index.html non va toccato) */
document.addEventListener('DOMContentLoaded', () => {
  ['richieste.js'].forEach(f => { const s = document.createElement('script'); s.src = f; document.body.appendChild(s); });
});
