/**
 * Summit School: saves the children's answers in a private Google Sheet and emails a weekly report.
 * Runs in your own Google account. Nobody else can open the Sheet.
 *
 * Setup: 1) paste this whole file into a new project at script.google.com and save
 *        2) Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the web app URL.
 *        3) paste that URL between the quotes on the WEB_APP line below, and save
 *        4) choose "setup" in the toolbar and press Run. You get an email with a link to open on the iPad.
 */
const WEB_APP = '';
const SITE = 'https://sroakley81.github.io/summit-school/';
const SUBJECTS = {math:'Math', science:'Science', technology:'Technology', biology:'Biology', medicine:'Medicine', philosophy:'Philosophy', history:'History and Canada', classics:'Classical literature', english:'English', latin:'Latin'};
const P = PropertiesService.getScriptProperties();

function setup() {
  const url = WEB_APP.trim();
  if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) throw new Error('Paste the web app URL, which ends in /exec, on the WEB_APP line. Then save and run setup again.');
  if (!P.getProperty('key')) P.setProperty('key', Utilities.getUuid().replace(/-/g, ''));
  if (!P.getProperty('sheet')) {
    const s = SpreadsheetApp.create('Summit School answers');
    s.getSheets()[0].setName('Answers').appendRow(['When', 'Page', 'Child', 'Type', 'Subject', 'Topic', 'Lesson', 'Score', 'Out of', 'Question', 'They said', 'Right answer', 'Mark', 'Seconds', 'Flag', 'Event']);
    s.insertSheet('Saved').appendRow(['Page', 'Rev', 'Progress']);
    P.setProperty('sheet', s.getId());
  }
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('weeklyEmail').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(17).create();
  const link = SITE + '#connect-' + Utilities.base64Encode(url + '|' + P.getProperty('key'));
  MailApp.sendEmail({to: me_(), subject: 'Summit School is connected', htmlBody:
    '<p>Open this link on the iPad in Safari, then tap Share and <b>Add to Home Screen</b>:</p><p><a href="' + link + '">Open Summit School</a></p>' +
    '<p>The link holds your family key, so please do not post it anywhere public.</p><p>For Claude to write new lessons each week, it needs these two lines:</p><pre>' + url + '\n' + P.getProperty('key') + '</pre>' +
    '<p>Answers are saved here: <a href="' + book_().getUrl() + '">Summit School answers</a></p>'});
}
function me_() { return Session.getEffectiveUser().getEmail(); }
function book_() { return SpreadsheetApp.openById(P.getProperty('sheet')); }
// A value that starts like a formula is stored as plain text.
function cell_(v) { v = v == null ? '' : v; return typeof v === 'string' ? (/^[=+\-@]/.test(v) ? "'" : '') + v.slice(0, 20000) : v; }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doGet() { return out_({ok: true, app: 'Summit School'}); }
function doPost(e) {
  let b; try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ok: false, error: 'bad request'}); }
  if (!P.getProperty('key') || b.key !== P.getProperty('key')) return out_({ok: false, error: 'wrong family key'});
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (b.action === 'save') return out_(save_(b));
    if (b.action === 'report') return out_({ok: true, week: rows_(b.days || 7), saved: saved_()});
    if (b.action === 'note') { P.setProperty('note', String(b.text || '').slice(0, 8000)); return out_({ok: true}); }
    return out_({ok: false, error: 'unknown action'});
  } finally { lock.releaseLock(); }
}
function save_(b) {
  if (b.child !== 'one' && b.child !== 'two') return {ok: false, error: 'unknown page'};
  const s = book_(), A = s.getSheetByName('Answers'), S = s.getSheetByName('Saved');
  const n = A.getLastRow(), from = Math.max(2, n - 600), had = n > 1 ? new Set(A.getRange(from, 16, n - from + 1, 1).getValues().map(r => r[0])) : new Set(), rows = [];
  (b.events || []).slice(0, 1500).forEach(v => {
    if (had.has(v.id)) return;
    const base = [new Date(v.at), b.child, v.name, v.type, v.subject, v.topic, v.lesson, v.score, v.outOf];
    if (v.answers) v.answers.forEach(a => rows.push(base.concat([a.q, a.said, a.right, a.got, a.sec, a.flag, v.id])));
    else rows.push(base.concat(['', v.text, '', '', '', '', v.id]));
  });
  if (rows.length) A.getRange(n + 1, 1, rows.length, 16).setValues(rows.map(r => r.map(cell_)));
  // Progress is split over cells, because one cell holds at most 50 000 characters.
  const all = S.getDataRange().getValues(), i = all.findIndex(r => r[0] === b.child), rev = i > 0 ? Number(all[i][1]) : -1;
  if (i > 0 && rev > (b.state.rev || 0)) return {ok: true, state: JSON.parse(all[i].slice(2).join(''))};
  const j = JSON.stringify(b.state), parts = []; for (let k = 0; k < j.length; k += 45000) parts.push(j.slice(k, k + 45000));
  const at = i > 0 ? i + 1 : S.getLastRow() + 1; S.getRange(at, 1, 1, Math.max(S.getLastColumn(), 1)).clearContent();
  S.getRange(at, 1, 1, 2 + parts.length).setValues([[b.child, b.state.rev || 0].concat(parts)]);
  return {ok: true};
}
function saved_() { const o = {}; book_().getSheetByName('Saved').getDataRange().getValues().slice(1).forEach(r => { try { o[r[0]] = JSON.parse(r.slice(2).join('')); } catch (e) {} }); return o; }
function rows_(days) {
  const v = book_().getSheetByName('Answers').getDataRange().getValues(), since = Date.now() - days * 864e5, k = ['at', 'child', 'name', 'type', 'subject', 'topic', 'lesson', 'score', 'outOf', 'q', 'said', 'right', 'got', 'sec', 'flag', 'id'];
  return v.slice(1).filter(r => new Date(r[0]).getTime() > since).map(r => { const o = {}; k.forEach((x, i) => o[x] = r[i]); return o; });
}
function h_(s) { return String(s == null ? '' : s).replace(/\*/g, '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])); }

// Month test questions start with their subject, such as "Math: ...".
function tally_(rows) { const t = {}; rows.forEach(r => { const k = String(r.q).split(': ')[0]; t[k] = t[k] || [0, 0]; t[k][0] += Number(r.got); t[k][1]++; }); return h_(Object.keys(t).map(k => k + ' ' + t[k][0] + '/' + t[k][1]).join(', ')); }
function weeklyEmail() {
  const week = rows_(7), saved = saved_(), note = P.getProperty('note') || '';
  MailApp.sendEmail({to: me_(), subject: 'Summit School: the week in review', htmlBody: report_(week, saved, note)});
  P.deleteProperty('note');
}
function report_(week, saved, note) {
  let b = '<div style="font:16px/1.5 Arial,sans-serif;color:#14303f;max-width:640px">';
  ['one', 'two'].forEach(c => {
    const R = week.filter(r => r.child === c), st = saved[c] || {}, name = st.name || (c === 'one' ? 'Climber 1' : 'Climber 2');
    b += '<h2 style="margin:28px 0 6px">' + h_(name) + '</h2>';
    if (!R.length) { b += '<p>No activity this week.</p>'; return; }
    const runs = {}; R.filter(r => r.type === 'quiz' || r.type === 'test').forEach(r => (runs[r.id] = runs[r.id] || []).push(r));
    const L = Object.keys(runs).map(i => runs[i][0]), pct = r => Math.round(r.score / r.outOf * 100);
    const ask = R.filter(r => r.type === 'choice'), last = {}; ask.forEach(r => last[r.lesson] = r);
    const done = new Set(L.filter(r => r.type === 'quiz').map(r => r.subject)).size; b += '<p><b>Weekly goal:</b> ' + done + (done === 1 ? ' subject' : ' subjects') + ' finished. ' + (done >= 4 ? 'Goal reached.' : 'The goal is 4 or 5.') + '</p><p><b>What they studied</b></p>' + (L.length ? '<ul>' + L.map(r => '<li>' + (r.type === 'test' ? '<b>' + h_(r.subject) + '</b>' : h_(SUBJECTS[r.subject] || r.subject) + ', ' + h_(r.topic) + ' quiz') + ': <b>' + r.score + ' out of ' + r.outOf + '</b>' + (r.type === 'test' ? '<br>By subject: ' + tally_(runs[r.id]) : '') + '</li>').join('') + '</ul>' : '<p>No quizzes finished.</p>');
    const Z = L.filter(r => r.type === 'quiz'), good = Z.filter(r => pct(r) >= 80), low = Z.filter(r => pct(r) < 60), names = a => [...new Set(a.map(r => (SUBJECTS[r.subject] || r.subject) + ' (' + r.topic + ')'))].map(h_).join(', ');
    b += '<p><b>Did well (80% or more):</b> ' + (names(good) || 'nothing yet') + '<br><b>Struggled (under 60%):</b> ' + (names(low) || 'nothing') + '</p>';
    if (ask.length) b += '<p><b>What they want next</b></p><ul>' + Object.keys(last).map(i => '<li>' + h_(SUBJECTS[last[i].subject]) + ', ' + h_(last[i].topic) + ': ' + h_(last[i].said) + '</li>').join('') + '</ul>';
    R.filter(r => r.type === 'writing').forEach(r => b += '<p><b>Writing for you to read: ' + h_(r.lesson) + '</b><br><i>' + h_(r.q) + '</i></p><blockquote style="margin:0 0 12px;padding:10px 16px;background:#eef6f8">' + h_(r.said).replace(/\n/g, '<br>') + '</blockquote>');
    const rev = R.filter(r => r.type === 'review'); if (rev.length) b += '<p><b>Review of missed questions:</b> ' + rev.filter(r => r.got === 1).length + ' of ' + rev.length + ' right this time.</p>';
    const miss = R.filter(r => r.q && r.got === 0).slice(0, 12);
    if (miss.length) b += '<p><b>Questions they missed</b></p><ul>' + miss.map(r => '<li>' + h_(r.q) + '<br>Said: ' + h_(r.said) + '. Answer: ' + h_(r.right) + '</li>').join('') + '</ul>';
    const quick = 'Answered in under 2 seconds', fast = R.filter(r => r.flag === quick), odd = R.filter(r => r.flag && r.flag !== quick);
    b += '<p><b>Strange, silly or suspicious answers</b></p>' + (fast.length ? '<p>' + fast.length + ' answers were tapped in under 2 seconds, and ' + fast.filter(r => r.got === 0).length + ' of those were wrong. Many wrong ones suggest guessing.</p>' : '') + (odd.length ? '<ul>' + odd.map(r => '<li><b>' + h_(r.flag) + ':</b> “' + h_(String(r.said).slice(0, 200)) + '” to “' + h_(r.q) + '”</li>').join('') + '</ul>' : fast.length ? '' : '<p>None.</p>');
    const won = R.filter(r => r.type === 'trophy').map(r => r.said); if (won.length) b += '<p><b>Trophies:</b> ' + h_(won.join(', ')) + '</p>';
  });
  if (note) b += '<h2>Notes from Claude</h2><p>' + h_(note).replace(/\n/g, '<br>') + '</p>';
  return b + '<p><a href="' + book_().getUrl() + '">See every answer</a></p></div>';
}
