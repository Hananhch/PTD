/**
 * Portail Scolarité — envoi des e-mails avec Google Apps Script.
 *
 * À coller dans un projet https://script.google.com ouvert avec le compte Gmail du portail.
 * 1. Exécuter la fonction « installer » : Google demande l'autorisation d'envoyer des e-mails,
 *    puis le journal d'exécution affiche le code secret (à mettre dans Render : MAIL_WEBHOOK_SECRET).
 * 2. Déployer > Nouveau déploiement > Application Web, « Exécuter en tant que : Moi »,
 *    « Qui a accès : Tout le monde ». L'adresse obtenue (elle finit par /exec) va dans
 *    Render : MAIL_WEBHOOK_URL.
 *
 * Le code secret n'est jamais écrit dans ce fichier : Google le garde dans les propriétés du script.
 * Sans lui, personne ne peut envoyer d'e-mail avec cette adresse.
 */

/** Crée le code secret (une seule fois) et l'affiche dans le journal d'exécution. */
function installer() {
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty('SECRET');
  if (!secret) {
    secret = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    props.setProperty('SECRET', secret);
  }
  console.log('Code secret pour Render (MAIL_WEBHOOK_SECRET) : ' + secret);
  console.log('E-mails encore possibles aujourd’hui : ' + MailApp.getRemainingDailyQuota());
}

/** Appelée par le portail : vérifie le code secret, puis envoie un e-mail à un seul destinataire. */
function doPost(e) {
  try {
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    var m = JSON.parse(e.postData.contents);
    if (!secret || m.secret !== secret) return reponse(false, 'code secret refusé');
    var to = String(m.to || '');
    if (!/^[^@\s<>",;]+@[^@\s<>",;]+\.[A-Za-z]{2,}$/.test(to)) return reponse(false, 'adresse du destinataire invalide');
    if (!m.subject || !m.text) return reponse(false, 'message vide');
    if (MailApp.getRemainingDailyQuota() < 1) return reponse(false, 'limite d’e-mails du jour atteinte');
    MailApp.sendEmail({
      to: to,
      subject: String(m.subject).slice(0, 240),
      body: String(m.text).slice(0, 10000),
      name: String(m.name || 'Portail Scolarité').slice(0, 80)
    });
    return reponse(true);
  } catch (err) {
    return reponse(false, String(err && err.message || err).slice(0, 200));
  }
}

function reponse(ok, error) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok, error: error || null }))
    .setMimeType(ContentService.MimeType.JSON);
}
