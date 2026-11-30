#!/usr/bin/env node
// Hook de Claude Code (PreToolUse, Bash): bloquea «git commit» y «git push … main» si estás en main.
// Lee por la entrada estándar el JSON de la herramienta; salir con código 2 la bloquea y avisa al agente.
const { execFileSync } = require('child_process');
let datos = '';
process.stdin.on('data', (d) => (datos += d));
process.stdin.on('end', () => {
  let cmd = '';
  try { cmd = JSON.parse(datos).tool_input.command || ''; } catch { process.exit(0); }
  let rama = '';
  try { rama = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' }).trim(); } catch {}
  if (/\bgit\s+commit\b/.test(cmd) && rama === 'main') {
    console.error('Bloqueado: nunca se hace commit en main. Crea una rama: node scripts/agente.js rama <prefijo-nombre>');
    process.exit(2);
  }
  if (/\bgit\s+push\b[^\n]*\b(main|:main)\b/.test(cmd) || /\bgit\s+push\b[^\n]*(--force|\s-f\b)/.test(cmd)) {
    console.error('Bloqueado: main se fusiona siguiendo FUSION.md (node scripts/agente.js fusionar), y nunca se fuerza un push.');
    process.exit(2);
  }
  process.exit(0);
});
