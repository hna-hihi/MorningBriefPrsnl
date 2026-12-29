// Checks brief.json against what the app accepts. Usage: node check.mjs [YYYY-MM-DD]
import fs from 'node:fs';
const errors = [];
const need = (ok, text) => { if (!ok) errors.push(text); };
const text = (v) => typeof v === 'string' && v.trim().length > 0;
let b = {};
try { b = JSON.parse(fs.readFileSync('brief.json', 'utf8')); } catch (e) { errors.push('not valid JSON: ' + e.message); }
const trust = ['Peer reviewed', 'Preprint', 'Company claim', 'News report', 'Official source', 'Discussion'];
const today = process.argv[2] ?? new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
need(b.date === today, `date must be ${today}, got ${b.date}`);
const stories = Array.isArray(b.stories) ? b.stories : [];
need(stories.length >= 2 && stories.length <= 5, 'need 2 to 5 stories');
stories.forEach((s, i) => {
  const at = `story ${i + 1}: `;
  for (const k of ['topic', 'headline', 'source']) need(text(s[k]), at + k + ' is missing');
  need(trust.includes(s.trust), at + 'trust must be one of ' + trust.join(', '));
  need(text(s.headline) && s.headline.length <= 80, at + 'headline is over 80 characters');
  need(typeof s.url === 'string' && s.url.startsWith('https://') && URL.canParse(s.url), at + 'url must be https');
  need(Array.isArray(s.lines) && s.lines.length >= 2 && s.lines.length <= 4 && s.lines.every(text), at + 'need 2 to 4 lines');
  need(Array.isArray(s.words) && s.words.length >= 1 && s.words.length <= 3 && s.words.every((w) => Array.isArray(w) && w.length === 2 && w.every(text)), at + 'need 1 to 3 [English, Vietnamese] pairs');
  for (const l of s.lines ?? []) {
    need(String(l).split(/\s+/).length <= 30, at + 'line is over 30 words: ' + l);
    need(!/https?:|[*_#`]/.test(l), at + 'line has a link or markdown: ' + l);
  }
});
need(new Set(stories.map((s) => s.url)).size === stories.length, 'two stories share a link');
need(text(b.recall?.question), 'recall question is missing');
need(Array.isArray(b.recall?.answer) && b.recall.answer.length >= 1 && b.recall.answer.length <= 3 && b.recall.answer.every(text), 'recall needs 1 to 3 answer lines');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('OK', b.date, stories.length, 'stories');
