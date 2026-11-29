/* Felags "Mær dámar"-teljari til jólakalendararnar á Snar (grunddeild, miðdeild og hádeild).
 * Liggur sum Apps Script í Google Sheet-inum og er givið út sum "Web app"
 * (Execute as: Me · Who has access: Anyone).
 *
 * Ark:  "likes" (hádeild), "likes-grunddeild", "likes-middeild"  – kolonnur: luka, tal
 *       "logg"  – ein røð fyri hvørt trýst: tíð, kalendari, luka, broyting (+1/-1)
 *
 * Parametrar:  kal = grunddeild | middeild | hadeild  (manglar kal, verður hádeild brúkt)
 *              luka = 1–24,  op = add | sub
 * Uttan op  -> {"1":12,"2":3,...}   øll tølini fyri kalendaran
 * Við op    -> {"luka":4,"tal":13}
 */
var KAL = { hadeild: 'likes', grunddeild: 'likes-grunddeild', middeild: 'likes-middeild' }, MAX = 24;

function sheet_(navn) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(navn);
  if (!sh) { sh = ss.insertSheet(navn); sh.appendRow(['luka', 'tal']); for (var i = 1; i <= MAX; i++) sh.appendRow([i, 0]); }
  return sh;
}

function logg_(kal, luka, broyt) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName('logg');
  if (!sh) { sh = ss.insertSheet('logg'); sh.appendRow(['tíð', 'kalendari', 'luka', 'broyting']); }
  sh.appendRow([new Date(), kal, luka, broyt]);
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var kal = KAL[p.kal] ? p.kal : 'hadeild';
  var sh = sheet_(KAL[kal]);
  var n = parseInt(p.luka, 10);

  if (n >= 1 && n <= MAX && (p.op === 'add' || p.op === 'sub')) {
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var rows = sh.getDataRange().getValues(), r = -1;
      for (var i = 1; i < rows.length; i++) if (Number(rows[i][0]) === n) { r = i; break; }
      if (r < 0) { sh.appendRow([n, 0]); r = sh.getLastRow() - 1; }
      var cell = sh.getRange(r + 1, 2), broyt = p.op === 'add' ? 1 : -1;
      var tal = Math.max(0, (Number(cell.getValue()) || 0) + broyt);
      cell.setValue(tal);
      logg_(kal, n, broyt);
      return out_({ luka: n, tal: tal });
    } finally {
      lock.releaseLock();
    }
  }

  var data = sh.getDataRange().getValues(), o = {};
  for (var j = 1; j < data.length; j++) o[data[j][0]] = Number(data[j][1]) || 0;
  return out_(o);
}

// Koyr hesa í ritstjóranum (vel "lagArkini" og trýst Kør), so verða nýggju arkini stovnað beinanvegin.
function lagArkini() {
  Object.keys(KAL).forEach(function (k) { sheet_(KAL[k]); });
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName('logg')) ss.insertSheet('logg').appendRow(['tíð', 'kalendari', 'luka', 'broyting']);
}
