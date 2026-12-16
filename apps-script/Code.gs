const CONFIG = {
  SHEET_NAME: 'Recruitment Agent',
  TABS: {
    REQUISITIONS: 'Requisitions',
    SCORECARD: 'Scorecard',
    CANDIDATES: 'Candidates',
    ACTIVITY: 'Activity'
  },
  INITIAL_SCORE_THRESHOLD: 75,
  MAX_DRAFTS_PER_RUN: 20
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Recruitment Agent')
    .addItem('1. Set up tracker', 'setupRecruitmentTracker')
    .addItem('2. Evaluate candidates', 'evaluateCandidates')
    .addItem('3. Create initial outreach drafts', 'createOutreachDrafts')
    .addItem('Install daily trigger', 'installDailyTrigger')
    .addToUi();
}

function setupRecruitmentTracker() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  createTab_(ss, CONFIG.TABS.REQUISITIONS, [
    ['Requisition ID','Active','Job Title','Location','Work Model','Compensation','JD Summary','Client Name (internal only)','Score Threshold','Timezone'],
    ['REQ-001','YES','Example Technical Role','City, State','Onsite/Hybrid/Remote','','Paste approved role summary here','INTERNAL ONLY',75,'America/Los_Angeles']
  ]);
  createTab_(ss, CONFIG.TABS.SCORECARD, [
    ['Requisition ID','Criterion','Weight','Required','Evidence Keywords (comma-separated)'],
    ['REQ-001','Core technical skills',30,'YES','python, pytorch, machine learning'],
    ['REQ-001','Relevant production experience',25,'YES','production, deployed, shipped'],
    ['REQ-001','Domain experience',20,'NO','robotics, computer vision, infrastructure'],
    ['REQ-001','System design / ownership',15,'NO','architecture, designed, owned'],
    ['REQ-001','Communication / collaboration',10,'NO','cross-functional, collaborated, mentored']
  ]);
  createTab_(ss, CONFIG.TABS.CANDIDATES, [
    ['Candidate ID','Requisition ID','Full Name','Email','Phone','LinkedIn URL','Location','Resume Text / Profile Evidence','Candidate Preference','Opt Out','Status','Score','Evidence Summary','Initial Outreach Drafted?','Resume Received?','Client Disclosed?','Last Contact Date','Notes'],
  ]);
  createTab_(ss, CONFIG.TABS.ACTIVITY, [
    ['Timestamp','Requisition ID','Candidate ID','Event','Details']
  ]);
  SpreadsheetApp.getUi().alert('Tracker created. Replace the example requisition and scorecard with an approved live role before use.');
}

function createTab_(ss, name, rows) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  sh.clear();
  sh.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, rows[0].length).setFontWeight('bold');
  sh.autoResizeColumns(1, rows[0].length);
}

function evaluateCandidates() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const reqs = readObjects_(ss.getSheetByName(CONFIG.TABS.REQUISITIONS));
  const criteria = readObjects_(ss.getSheetByName(CONFIG.TABS.SCORECARD));
  const sh = ss.getSheetByName(CONFIG.TABS.CANDIDATES);
  const rows = sh.getDataRange().getValues();
  if (rows.length < 2) return;
  const headers = rows[0];
  const idx = Object.fromEntries(headers.map((h,i)=>[h,i]));
  const reqMap = Object.fromEntries(reqs.map(r=>[String(r['Requisition ID']),r]));
  const criteriaMap = {};
  criteria.forEach(c => {
    const key = String(c['Requisition ID']);
    (criteriaMap[key] ||= []).push(c);
  });
  let evaluated = 0;
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const reqId = String(row[idx['Requisition ID']] || '');
    const req = reqMap[reqId];
    if (!req || String(req.Active).toUpperCase() !== 'YES') continue;
    const evidence = String(row[idx['Resume Text / Profile Evidence']] || '').toLowerCase();
    if (!evidence) continue;
    const cs = criteriaMap[reqId] || [];
    let total = 0, earned = 0, missing = [], findings = [];
    cs.forEach(c => {
      const weight = Number(c.Weight) || 0;
      const terms = String(c['Evidence Keywords (comma-separated)'] || '')
        .split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
      const matched = terms.filter(t=>evidence.includes(t));
      const points = terms.length ? weight * matched.length / terms.length : 0;
      total += weight; earned += points;
      if (String(c.Required).toUpperCase() === 'YES' && matched.length === 0) missing.push(c.Criterion);
      findings.push(c.Criterion + ': ' + (matched.length ? 'matched ' + matched.join(', ') : 'not evidenced'));
    });
    const score = total ? Math.round(earned / total * 100) : 0;
    row[idx.Score] = score;
    row[idx['Evidence Summary']] = findings.join(' | ') + (missing.length ? ' | Missing required: ' + missing.join(', ') : '');
    if (!row[idx.Status]) row[idx.Status] = missing.length ? 'RECRUITER REVIEW - REQUIRED GAP' : (score >= Number(req['Score Threshold'] || CONFIG.INITIAL_SCORE_THRESHOLD) ? 'QUALIFIED - REVIEW' : 'REVIEW');
    evaluated++;
  }
  sh.getRange(1,1,rows.length,headers.length).setValues(rows);
  logActivity_('SYSTEM','', 'Evaluation completed', 'Rows evaluated: ' + evaluated);
  SpreadsheetApp.getUi().alert('Evaluation complete. ' + evaluated + ' candidate row(s) evaluated. Review all results manually.');
}

function createOutreachDrafts() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const reqs = readObjects_(ss.getSheetByName(CONFIG.TABS.REQUISITIONS));
  const reqMap = Object.fromEntries(reqs.map(r=>[String(r['Requisition ID']),r]));
  const sh = ss.getSheetByName(CONFIG.TABS.CANDIDATES);
  const values = sh.getDataRange().getValues();
  const headers = values[0];
  const idx = Object.fromEntries(headers.map((h,i)=>[h,i]));
  let created = 0;
  for (let r=1; r<values.length && created<CONFIG.MAX_DRAFTS_PER_RUN; r++) {
    const row = values[r];
    const req = reqMap[String(row[idx['Requisition ID']] || '')];
    const email = String(row[idx.Email] || '').trim();
    const name = String(row[idx['Full Name']] || 'there').trim();
    const status = String(row[idx.Status] || '');
    const optedOut = String(row[idx['Opt Out']] || '').toUpperCase() === 'YES';
    if (!req || String(req.Active).toUpperCase() !== 'YES' || !email || optedOut) continue;
    if (!status.startsWith('QUALIFIED') || String(row[idx['Initial Outreach Drafted?']]).toUpperCase() === 'YES') continue;
    const role = String(req['Job Title'] || 'an opportunity');
    const location = String(req.Location || '');
    const workModel = String(req['Work Model'] || '');
    const body = 'Hi ' + name + ',\n\nI came across your profile and wanted to ask whether you would be open to exploring a ' + role + ' opportunity' +
      (location ? ' in ' + location : '') + (workModel ? ' (' + workModel + ')' : '') +
      '. If you are interested, could you please share your latest resume? I can then provide the full role details.\n\nBest regards';
    // Draft only. Do not send automatically. Client name is intentionally omitted.
    GmailApp.createDraft(email, 'Opportunity: ' + role, body);
    row[idx['Initial Outreach Drafted?']] = 'YES';
    row[idx.Status] = 'OUTREACH DRAFT CREATED - REVIEW';
    logActivity_(String(req['Requisition ID']), String(row[idx['Candidate ID']] || ''), 'Gmail draft created', 'Initial confidential outreach draft created; not sent.');
    created++;
  }
  sh.getRange(1,1,values.length,headers.length).setValues(values);
  SpreadsheetApp.getUi().alert(created + ' Gmail draft(s) created. Nothing was sent. Review each draft before sending.');
}

function installDailyTrigger() {
  const fn = 'evaluateCandidates';
  ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()===fn).forEach(t=>ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger(fn).timeBased().everyDays(1).atHour(8).create();
  SpreadsheetApp.getUi().alert('Daily candidate evaluation trigger installed (approximately 8 AM in the script timezone).');
}

function readObjects_(sh) {
  if (!sh || sh.getLastRow() < 2) return [];
  const values = sh.getDataRange().getValues();
  const headers = values.shift();
  return values.filter(row=>row.some(v=>v!=='')).map(row=>Object.fromEntries(headers.map((h,i)=>[h,row[i]])));
}

function logActivity_(reqId, candidateId, event, details) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.TABS.ACTIVITY);
  if (sh) sh.appendRow([new Date(), reqId, candidateId, event, details]);
}
