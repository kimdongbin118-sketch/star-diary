/* Service worker registration (moved out of index.html so the CSP can forbid inline scripts). */
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
