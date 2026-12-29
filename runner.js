// Runs user code off the main thread, so Stop can always kill it
const PY='https://cdn.jsdelivr.net/pyodide/v0.26.4/full/', SQL='https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/';
let py, sqlite;
const out = t => postMessage({out: String(t)});
const show = v => { try { return typeof v === 'object' ? JSON.stringify(v) : String(v) } catch { return String(v) } };
onmessage = async ({data: {lang, code}}) => {
  try {
    if (lang === 'js') {
      console.log = console.info = console.warn = console.error = (...a) => out(a.map(show).join(' '));
      await new (async () => {}).constructor(code)();
    } else if (lang === 'py') {
      if (!py) { postMessage({note: 'Loading Python…'}); importScripts(PY + 'pyodide.js'); py = await loadPyodide({indexURL: PY}); py.setStdout({batched: out}); py.setStderr({batched: out}); }
      await py.loadPackagesFromImports(code);
      await py.runPythonAsync(code);
    } else {
      if (!sqlite) { postMessage({note: 'Loading SQLite…'}); importScripts(SQL + 'sql-wasm.js'); sqlite = await initSqlJs({locateFile: f => SQL + f}); }
      const db = new sqlite.Database();
      try {
        for (const r of db.exec(code)) out([r.columns, ...r.values].map(x => x.join(' | ')).join('\n') + '\n');
      } finally { db.close(); }
    }
    postMessage({done: 'Finished'});
  } catch (e) { out(e.message || e); postMessage({done: 'Stopped with an error'}); }
};
