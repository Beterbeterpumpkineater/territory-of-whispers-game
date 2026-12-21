'use strict';
// Assemble one self-contained local game. No third-party scripts or assets.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const sources=['rounds.js','world.js','match.js','rivals.js','play.js','map.js','examples.js','interface.js'].map(read).join('\n');
const code='(function(){\n'+sources+'\n})();';
new vm.Script(code);
const file=process.argv[2]||path.join(__dirname,'checks/results/Territory_of_Whispers.html');
const html=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>Territory of Whispers</title>
<style>${read('match.css')}</style>
</head><body>
${read('layout.html')}
<noscript>Enable JavaScript to play this local match.</noscript>
<script>${code}</script>
</body></html>
`;
fs.writeFileSync(file,html,{mode:0o600});
console.log(file,Buffer.byteLength(html),'bytes');
