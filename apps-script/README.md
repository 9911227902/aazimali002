# Google Apps Script recruitment agent starter

This is a $0-first Google Sheets + Apps Script starter. It is not a fully autonomous sourcing platform.

## Install
1. Create a blank Google Sheet.
2. Open Extensions -> Apps Script.
3. Replace the editor contents with `Code.gs` from this folder.
4. In Project Settings, enable "Show appsscript.json manifest file" and replace the manifest with this folder's `appsscript.json`.
5. Save, return to the Sheet, and reload.
6. Choose Recruitment Agent -> Set up tracker, then authorize Google permissions.
7. Replace the example requisition and scorecard. Add candidate rows with profile/resume evidence.

## Current functions
- Candidate scorecard evaluation using configurable evidence keywords.
- Daily scheduled re-evaluation trigger.
- Gmail initial outreach draft generation for qualified candidates with an email address.
- Initial message does not disclose the client name and asks whether the candidate is interested and requests a resume.
- Drafts only; nothing is sent automatically.
- Candidate opt-out flag prevents draft generation.

## Important limitations
- No LinkedIn Recruiter sourcing or scraping.
- No Apollo enrichment until a supported connection/API is configured.
- No SMS sending.
- No Ceipal ATS integration.
- No automatic candidate discovery. Candidate rows must be imported or entered from a permitted source.
- Scoring is keyword-based and is only a review aid, not an AI technical assessment or hiring decision.
- Gmail and Apps Script quotas apply. This setup does not guarantee 24/7 execution.

## Next integrations
Add official, authorized APIs only. Keep credentials in Apps Script Properties or a secure secret manager, never in this repository. Configure channel consent, suppression, sending caps, and approved templates before any automated sending is enabled.
