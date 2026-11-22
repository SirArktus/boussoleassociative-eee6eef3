// Reçoit les logs de partie du jeu "La boussole associative" (site + widget)
// et les ajoute comme lignes dans l'onglet "logs" de ce Google Sheet.
//
// Déploiement (dans le Sheet visé) :
//   1. Extensions > Apps Script, coller ce fichier (remplacer Code.gs).
//   2. Déployer > Nouveau déploiement > type "Application Web".
//      - Exécuter en tant que : Moi
//      - Qui a accès : Tout le monde
//   3. Copier l'URL de l'application Web obtenue et la mettre dans
//      VITE_LOG_ENDPOINT (fichier .env local et réglages d'env Lovable).
//   4. Ouvrir l'URL dans un navigateur : elle doit répondre
//      "Boussole Associative logger is running." (doGet, test rapide).

const SHEET_NAME = "logs";

const HEADERS = [
  "timestamp",
  "player_id",
  "iteration",
  "session_id",
  "source",
  "page_url",
  "cards_love",
  "cards_hate",
  "cards_future",
  "cards_feel",
  "top5",
  "scores_json",
  "user_agent",
];

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const sheet = getOrCreateSheet();
    sheet.appendRow(HEADERS.map((key) => data[key] ?? ""));
    return ContentService.createTextOutput("OK");
  } catch (err) {
    return ContentService.createTextOutput("ERROR: " + err.message);
  }
}

function doGet() {
  return ContentService.createTextOutput(
    "Boussole Associative logger is running.",
  );
}

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
  }
  return sheet;
}
