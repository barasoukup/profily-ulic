// Loaded before everything else as a plain script, so it also works where the app's modules fail
// (an old browser, a failed download): instead of a blank page the visitor gets a short message.
// eslint-disable-next-line no-unused-vars -- not used by the script: tests/i18n.test.js reads the list from the text
var LANGS = "bg cs da de et el en es fr ga hr it lv lt hu mt nl pl pt ro sk sl fi sv";
// The messages in every language of the app (i18n.js LANGS), Czech, Slovak, English and German as in the app, the others machine translations.
var PROFILY_ERROR_TEXTS = {
  bg: { start: "Приложението не можа да се стартира. Опитайте да заредите страницата отново или използвайте по-нов браузър.", again: "Нещо се обърка. Опитайте отново или заредете страницата отново.",
    reload: "Нещо се обърка. Опитайте да заредите страницата отново.", old: "Този браузър е твърде стар за „Улични профили“. Моля, отворете приложението в актуална версия на Chrome, Firefox, Safari или Edge.",
    stale: "Приложението е обновено. Заредете страницата отново.", load: "Част от приложението не можа да се зареди. Проверете връзката с интернет и опитайте отново.", button: "Зареждане" },
  cs: { start: "Aplikaci se nepodařilo spustit. Zkuste stránku načíst znovu, případně v novějším prohlížeči.", again: "Něco se nepovedlo. Zkuste akci zopakovat, případně stránku načíst znovu.",
    reload: "Něco se nepovedlo. Zkuste stránku načíst znovu.", old: "Tento prohlížeč je na Profily ulic příliš starý. Otevřete je prosím v aktuálním Chrome, Firefoxu, Safari nebo Edge.",
    stale: "Aplikace se aktualizovala, načtěte stránku znovu.", load: "Část aplikace se nepodařilo načíst. Zkontrolujte připojení k internetu a zkuste to znovu.", button: "Načíst znovu" },
  da: { start: "Appen kunne ikke starte. Prøv at genindlæse siden, eller brug en nyere browser.", again: "Noget gik galt. Prøv igen, eller genindlæs siden.",
    reload: "Noget gik galt. Prøv at genindlæse siden.", old: "Denne browser er for gammel til Gadeprofiler. Åbn appen i en aktuel version af Chrome, Firefox, Safari eller Edge.",
    stale: "Appen er blevet opdateret. Genindlæs siden.", load: "En del af appen kunne ikke indlæses. Tjek internetforbindelsen, og prøv igen.", button: "Genindlæs" },
  de: { start: "Die App konnte nicht starten. Laden Sie die Seite neu oder verwenden Sie einen neueren Browser.", again: "Etwas ist schiefgegangen. Versuchen Sie es erneut oder laden Sie die Seite neu.",
    reload: "Etwas ist schiefgegangen. Laden Sie die Seite neu.", old: "Dieser Browser ist für Straßenprofile zu alt. Bitte öffnen Sie die App in einer aktuellen Version von Chrome, Firefox, Safari oder Edge.",
    stale: "Die App wurde aktualisiert. Laden Sie die Seite neu.", load: "Ein Teil der App konnte nicht geladen werden. Prüfen Sie die Internetverbindung und versuchen Sie es erneut.", button: "Neu laden" },
  et: { start: "Rakendust ei õnnestunud käivitada. Proovige lehte uuesti laadida või kasutage uuemat brauserit.", again: "Midagi läks valesti. Proovige uuesti või laadige leht uuesti.",
    reload: "Midagi läks valesti. Proovige lehte uuesti laadida.", old: "See brauser on rakenduse Tänavaprofiilid jaoks liiga vana. Palun avage rakendus Chrome'i, Firefoxi, Safari või Edge'i uusimas versioonis.",
    stale: "Rakendust on uuendatud. Laadige leht uuesti.", load: "Osa rakendusest ei õnnestunud laadida. Kontrollige internetiühendust ja proovige uuesti.", button: "Laadi uuesti" },
  el: { start: "Δεν ήταν δυνατή η εκκίνηση της εφαρμογής. Δοκιμάστε να φορτώσετε ξανά τη σελίδα ή χρησιμοποιήστε νεότερο πρόγραμμα περιήγησης.", again: "Κάτι πήγε στραβά. Δοκιμάστε ξανά ή φορτώστε ξανά τη σελίδα.",
    reload: "Κάτι πήγε στραβά. Δοκιμάστε να φορτώσετε ξανά τη σελίδα.", old: "Αυτό το πρόγραμμα περιήγησης είναι πολύ παλιό για τις Διατομές Οδών. Ανοίξτε τις σε τρέχουσα έκδοση του Chrome, του Firefox, του Safari ή του Edge.",
    stale: "Η εφαρμογή ενημερώθηκε. Φορτώστε ξανά τη σελίδα.", load: "Δεν ήταν δυνατή η φόρτωση μέρους της εφαρμογής. Ελέγξτε τη σύνδεση στο διαδίκτυο και δοκιμάστε ξανά.", button: "Επαναφόρτωση" },
  en: { start: "The app could not start. Try reloading the page, or use a newer browser.", again: "Something went wrong. Try again, or reload the page.",
    reload: "Something went wrong. Try reloading the page.", old: "This browser is too old for Street Profiles. Please open it in a current version of Chrome, Firefox, Safari or Edge.",
    stale: "The app has been updated. Please reload the page.", load: "Part of the app could not be loaded. Check your internet connection and try again.", button: "Reload" },
  es: { start: "No se ha podido iniciar la aplicación. Vuelva a cargar la página o utilice un navegador más reciente.", again: "Algo ha fallado. Inténtelo de nuevo o vuelva a cargar la página.",
    reload: "Algo ha fallado. Vuelva a cargar la página.", old: "Este navegador es demasiado antiguo para Secciones de calle. Abra la aplicación en una versión actual de Chrome, Firefox, Safari o Edge.",
    stale: "La aplicación se ha actualizado. Vuelva a cargar la página.", load: "No se ha podido cargar una parte de la aplicación. Compruebe la conexión a internet e inténtelo de nuevo.", button: "Recargar" },
  fr: { start: "L'application n'a pas pu démarrer. Rechargez la page ou utilisez un navigateur plus récent.", again: "Une erreur s'est produite. Réessayez ou rechargez la page.",
    reload: "Une erreur s'est produite. Essayez de recharger la page.", old: "Ce navigateur est trop ancien pour Profils de rue. Veuillez ouvrir l'application dans une version récente de Chrome, Firefox, Safari ou Edge.",
    stale: "L'application a été mise à jour. Rechargez la page.", load: "Une partie de l'application n'a pas pu être chargée. Vérifiez votre connexion internet et réessayez.", button: "Recharger" },
  ga: { start: "Níorbh fhéidir an aip a thosú. Athlódáil an leathanach, nó úsáid brabhsálaí níos nuaí.", again: "Chuaigh rud éigin amú. Bain triail eile as, nó athlódáil an leathanach.",
    reload: "Chuaigh rud éigin amú. Athlódáil an leathanach.", old: "Tá an brabhsálaí seo rósheanda do Próifílí Sráide. Oscail iad i leagan reatha de Chrome, Firefox, Safari nó Edge, le do thoil.",
    stale: "Nuashonraíodh an aip. Athlódáil an leathanach.", load: "Níorbh fhéidir cuid den aip a lódáil. Seiceáil do cheangal idirlín agus bain triail eile as.", button: "Athlódáil" },
  hr: { start: "Aplikacija se nije mogla pokrenuti. Pokušajte ponovno učitati stranicu ili upotrijebite noviji preglednik.", again: "Nešto nije u redu. Pokušajte ponovno ili ponovno učitajte stranicu.",
    reload: "Nešto nije u redu. Pokušajte ponovno učitati stranicu.", old: "Ovaj je preglednik prestar za Profile ulica. Otvorite ih u aktualnoj inačici preglednika Chrome, Firefox, Safari ili Edge.",
    stale: "Aplikacija je ažurirana. Ponovno učitajte stranicu.", load: "Dio aplikacije nije se mogao učitati. Provjerite internetsku vezu i pokušajte ponovno.", button: "Učitaj ponovno" },
  it: { start: "Non è stato possibile avviare l'app. Provi a ricaricare la pagina o a usare un browser più recente.", again: "Qualcosa non ha funzionato. Riprovi o ricarichi la pagina.",
    reload: "Qualcosa non ha funzionato. Provi a ricaricare la pagina.", old: "Questo browser è troppo vecchio per Sezioni stradali. Apra l'app in una versione aggiornata di Chrome, Firefox, Safari o Edge.",
    stale: "L'app è stata aggiornata. Ricarichi la pagina.", load: "Non è stato possibile caricare una parte dell'app. Controlli la connessione a internet e riprovi.", button: "Ricarica" },
  lv: { start: "Lietotni neizdevās palaist. Mēģiniet lapu ielādēt vēlreiz vai izmantojiet jaunāku pārlūkprogrammu.", again: "Kaut kas nogāja greizi. Mēģiniet vēlreiz vai ielādējiet lapu no jauna.",
    reload: "Kaut kas nogāja greizi. Mēģiniet lapu ielādēt vēlreiz.", old: "Šī pārlūkprogramma ir pārāk veca lietotnei Ielu profili. Lūdzu, atveriet to jaunākajā Chrome, Firefox, Safari vai Edge versijā.",
    stale: "Lietotne ir atjaunināta. Ielādējiet lapu vēlreiz.", load: "Daļu lietotnes neizdevās ielādēt. Pārbaudiet interneta savienojumu un mēģiniet vēlreiz.", button: "Ielādēt vēlreiz" },
  lt: { start: "Programėlės paleisti nepavyko. Pabandykite įkelti puslapį iš naujo arba naudokite naujesnę naršyklę.", again: "Kažkas nepavyko. Pabandykite dar kartą arba įkelkite puslapį iš naujo.",
    reload: "Kažkas nepavyko. Pabandykite įkelti puslapį iš naujo.", old: "Ši naršyklė per sena programėlei „Gatvių profiliai“. Atidarykite ją naujausios versijos Chrome, Firefox, Safari arba Edge naršyklėje.",
    stale: "Programėlė atnaujinta. Įkelkite puslapį iš naujo.", load: "Dalies programėlės įkelti nepavyko. Patikrinkite interneto ryšį ir bandykite dar kartą.", button: "Įkelti iš naujo" },
  hu: { start: "Az alkalmazást nem sikerült elindítani. Próbálja újratölteni az oldalt, vagy használjon újabb böngészőt.", again: "Valami hiba történt. Próbálja újra, vagy töltse újra az oldalt.",
    reload: "Valami hiba történt. Próbálja újratölteni az oldalt.", old: "Ez a böngésző túl régi az Utcaprofilok használatához. Kérjük, nyissa meg a Chrome, a Firefox, a Safari vagy az Edge egy friss verziójában.",
    stale: "Az alkalmazás frissült. Töltse újra az oldalt.", load: "Az alkalmazás egy részét nem sikerült betölteni. Ellenőrizze az internetkapcsolatot, és próbálja újra.", button: "Újratöltés" },
  mt: { start: "L-applikazzjoni ma setgħetx tibda. Erġa' għabbi l-paġna, jew uża browser aktar ġdid.", again: "Xi ħaġa marret ħażin. Erġa' pprova, jew erġa' għabbi l-paġna.",
    reload: "Xi ħaġa marret ħażin. Erġa' għabbi l-paġna.", old: "Dan il-browser huwa qadim wisq għal Profili tat-Toroq. Jekk jogħġbok iftaħhom f'verżjoni attwali ta' Chrome, Firefox, Safari jew Edge.",
    stale: "L-applikazzjoni ġiet aġġornata. Erġa' għabbi l-paġna.", load: "Parti mill-applikazzjoni ma setgħetx titgħabba. Iċċekkja l-konnessjoni tal-internet u erġa' pprova.", button: "Erġa' għabbi" },
  nl: { start: "De app kon niet starten. Laad de pagina opnieuw of gebruik een nieuwere browser.", again: "Er is iets misgegaan. Probeer het opnieuw of laad de pagina opnieuw.",
    reload: "Er is iets misgegaan. Laad de pagina opnieuw.", old: "Deze browser is te oud voor Straatprofielen. Open de app in een actuele versie van Chrome, Firefox, Safari of Edge.",
    stale: "De app is bijgewerkt. Laad de pagina opnieuw.", load: "Een deel van de app kon niet worden geladen. Controleer de internetverbinding en probeer het opnieuw.", button: "Opnieuw laden" },
  pl: { start: "Nie udało się uruchomić aplikacji. Proszę wczytać stronę ponownie lub użyć nowszej przeglądarki.", again: "Coś poszło nie tak. Proszę spróbować ponownie lub wczytać stronę od nowa.",
    reload: "Coś poszło nie tak. Proszę wczytać stronę ponownie.", old: "Ta przeglądarka jest zbyt stara dla aplikacji Przekroje ulic. Proszę otworzyć ją w aktualnej wersji Chrome, Firefoksa, Safari lub Edge.",
    stale: "Aplikacja została zaktualizowana. Proszę wczytać stronę ponownie.", load: "Nie udało się wczytać części aplikacji. Proszę sprawdzić połączenie z internetem i spróbować ponownie.", button: "Wczytaj ponownie" },
  pt: { start: "Não foi possível iniciar a aplicação. Tente recarregar a página ou utilize um navegador mais recente.", again: "Algo correu mal. Tente novamente ou recarregue a página.",
    reload: "Algo correu mal. Tente recarregar a página.", old: "Este navegador é demasiado antigo para a aplicação Perfis de Rua. Abra-o numa versão atual do Chrome, Firefox, Safari ou Edge.",
    stale: "A aplicação foi atualizada. Recarregue a página.", load: "Não foi possível carregar uma parte da aplicação. Verifique a ligação à internet e tente novamente.", button: "Recarregar" },
  ro: { start: "Aplicația nu a putut porni. Reîncărcați pagina sau folosiți un browser mai nou.", again: "Ceva nu a mers. Încercați din nou sau reîncărcați pagina.",
    reload: "Ceva nu a mers. Încercați să reîncărcați pagina.", old: "Acest browser este prea vechi pentru Profiluri stradale. Deschideți aplicația într-o versiune actuală de Chrome, Firefox, Safari sau Edge.",
    stale: "Aplicația a fost actualizată. Reîncărcați pagina.", load: "O parte a aplicației nu s-a putut încărca. Verificați conexiunea la internet și încercați din nou.", button: "Reîncarcă" },
  sk: { start: "Aplikáciu sa nepodarilo spustiť. Skúste stránku načítať znova, prípadne v novšom prehliadači.", again: "Niečo sa nepodarilo. Skúste akciu zopakovať, prípadne stránku načítať znova.",
    reload: "Niečo sa nepodarilo. Skúste stránku načítať znova.", old: "Tento prehliadač je na Profily ulíc príliš starý. Otvorte ich, prosím, v aktuálnom Chrome, Firefoxe, Safari alebo Edge.",
    stale: "Aplikácia sa aktualizovala, načítajte stránku znova.", load: "Časť aplikácie sa nepodarilo načítať. Skontrolujte pripojenie na internet a skúste to znova.", button: "Načítať znova" },
  sl: { start: "Aplikacije ni bilo mogoče zagnati. Poskusite znova naložiti stran ali uporabite novejši brskalnik.", again: "Nekaj je šlo narobe. Poskusite znova ali znova naložite stran.",
    reload: "Nekaj je šlo narobe. Poskusite znova naložiti stran.", old: "Ta brskalnik je prestar za aplikacijo Profili ulic. Odprite jo v posodobljeni različici brskalnika Chrome, Firefox, Safari ali Edge.",
    stale: "Aplikacija je bila posodobljena. Znova naložite stran.", load: "Dela aplikacije ni bilo mogoče naložiti. Preverite internetno povezavo in poskusite znova.", button: "Znova naloži" },
  fi: { start: "Sovellus ei käynnistynyt. Yritä ladata sivu uudelleen tai käytä uudempaa selainta.", again: "Jokin meni vikaan. Yritä uudelleen tai lataa sivu uudelleen.",
    reload: "Jokin meni vikaan. Yritä ladata sivu uudelleen.", old: "Tämä selain on liian vanha Katuprofiilit-sovellukselle. Avaa sovellus Chromen, Firefoxin, Safarin tai Edgen ajantasaisella versiolla.",
    stale: "Sovellus on päivittynyt. Lataa sivu uudelleen.", load: "Osaa sovelluksesta ei voitu ladata. Tarkista internetyhteys ja yritä uudelleen.", button: "Lataa uudelleen" },
  sv: { start: "Appen kunde inte starta. Försök ladda om sidan eller använd en nyare webbläsare.", again: "Något gick fel. Försök igen eller ladda om sidan.",
    reload: "Något gick fel. Försök ladda om sidan.", old: "Den här webbläsaren är för gammal för Gatusektioner. Öppna appen i en aktuell version av Chrome, Firefox, Safari eller Edge.",
    stale: "Appen har uppdaterats. Ladda om sidan.", load: "En del av appen kunde inte laddas. Kontrollera internetanslutningen och försök igen.", button: "Ladda om" },
};
(function () {
  var TEXTS = PROFILY_ERROR_TEXTS;
  // The language as i18n.js picks it (the address, the last choice, the browser), for the few texts here.
  var lang = "cs";
  var known = function (l) { return !!l && TEXTS.hasOwnProperty(l); };
  try {
    var asked = /[?&]lang=([a-z]{2})\b/.exec(location.search);
    var visit = null; // the language of this visit's link (i18n.js: ?lang= holds for the tab)
    try { visit = sessionStorage.getItem("profily-lang"); } catch (e) {}
    var saved = known(visit) ? visit : localStorage.getItem("profily-lang");
    var browser = navigator.languages || [navigator.language || ""];
    var first = "";
    for (var i = 0; i < browser.length && !first; i++) { var m = /^([a-z]{2})\b/i.exec(browser[i] || ""); if (m && known(m[1].toLowerCase())) first = m[1].toLowerCase(); }
    lang = asked && known(asked[1]) ? asked[1] : known(saved) ? saved : first || (browser.length ? "en" : "cs");
  } catch (e) {}
  var T = TEXTS[lang] || TEXTS.cs;
  var START = T.start;
  // button: a button "reload" after the text (a module that is gone after a deploy: the page is older than the files).
  function show(text, button) {
    var put = function () {
      var el = document.getElementById("status");
      if (!el) return;
      el.textContent = text;
      el.className = "muted error";
      if (button) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "btn";
        b.style.marginLeft = "8px";
        b.textContent = button;
        b.onclick = function () { location.reload(); };
        el.appendChild(b);
      }
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", put);
    else put();
  }
  window.addEventListener("error", function (e) {
    var t = e.target;
    // The page's own scripts and styles (a module that did not download, Leaflet blocked) are
    // fatal; a broken map tile or illustration is not.
    if (t && t !== window && !/^(SCRIPT|LINK)$/.test(t.tagName)) return;
    // Web fonts are optional (the app falls back to system fonts): a blocked font server is fine.
    if (t && t.tagName === "LINK" && !/leaflet|style\.css/.test(t.href)) return;
    // Third-party scripts loaded on demand (the Mapy.com panorama) report their own failure.
    if (t && t.tagName === "SCRIPT" && t.src && !t.src.startsWith(location.origin) && !/leaflet/.test(t.src)) return;
    // A module of the page that does not load: a new deploy (the files of the old page are gone) or the network.
    if (t && t.tagName === "SCRIPT" && t.type === "module") return moduleFailed();
    show(window.profilyReady ? T.again : START);
  }, true);
  // A module that did not load (tools/version_modules.mjs: after a deploy an old page gets a 404, never a newer file). Was the
  // app deployed again (version.json, never from the cache, names another build than this page's), or is it the network?
  // Without the id (the local server) or without an answer it is the network (review 29. 11. 2026: not "updated" offline).
  var checking = false;
  // Before the app started, a module that did not load is most often GitHub Pages answering 503 for a few minutes right after
  // a deploy (Bára 1. 12. 2026: twice that day "the app could not start" until a reload): the page loads itself once more,
  // after a short pause; at most once a minute (the tab's sessionStorage), so a real outage ends at the message and its button.
  function retryOnce() {
    try {
      var key = "profily-start-retry", last = +sessionStorage.getItem(key) || 0;
      if (Date.now() - last < 60000) return false;
      sessionStorage.setItem(key, String(Date.now()));
    } catch (e) { return false; }
    setTimeout(function () { location.reload(); }, 1500);
    return true;
  }
  function moduleFailed() {
    if (checking) return;
    if (!window.profilyReady && retryOnce()) { checking = true; return; }
    checking = true;
    var meta = document.querySelector('meta[name="profily-build"]');
    var mine = meta && meta.getAttribute("content");
    var loadFailed = function () { checking = false; show(window.profilyReady ? T.load : START, T.button); };
    if (!mine || typeof fetch !== "function") return loadFailed();
    fetch("version.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (v) { if (v && v.build && v.build !== mine) show(T.stale, T.button); else loadFailed(); })
      .catch(loadFailed);
  }
  // import() of a module that did not load ("Failed to fetch dynamically imported module", Firefox "error loading dynamically
  // imported module", Safari "Importing a module script failed"). The app's modules call it where they catch the error (stale.js).
  var isModuleError = function (err) { return /dynamically imported module|importing a module script failed/i.test(String((err && err.message) || err || "")); };
  window.profilyModuleFailed = function (err) { if (!isModuleError(err)) return false; moduleFailed(); return true; };
  window.addEventListener("unhandledrejection", function (e) {
    if (window.profilyModuleFailed(e.reason)) return;
    show(window.profilyReady ? T.reload : START);
  });
  if (!("noModule" in HTMLScriptElement.prototype)) {
    show(T.old);
  }
  // Nothing has started after a while (a module that silently failed): say so.
  window.addEventListener("load", function () {
    // With the button: it no longer wipes the button of a module that did not load (seen 1. 12. 2026).
    setTimeout(function () { if (!window.profilyReady && !checking) show(START, T.button); }, 8000);
  });
})();
