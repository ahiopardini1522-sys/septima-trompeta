// ==========================================================
//  Capa de datos
//  - Modo "firebase": base de datos real en la nube (Firestore) y
//    cuentas reales (Firebase Authentication). Sincroniza entre todos.
//  - Modo "local": sólo para probar la app sin configurar Firebase.
//    Los datos quedan en este dispositivo. Se avisa en pantalla.
//  Las pantallas usan siempre la misma interfaz (auth / db).
// ==========================================================
import { firebaseConfig } from './config.js';

export let MODO = 'local';
export let auth = null;
export let db = null;

const FB_VER = '10.12.2';
const FB_BASE = `https://www.gstatic.com/firebasejs/${FB_VER}/`;

export async function initData() {
  const configurado = firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId;
  if (configurado) {
    MODO = 'firebase';
    const b = await crearFirebase();
    auth = b.auth; db = b.db;
  } else {
    MODO = 'local';
    const b = crearLocal();
    auth = b.auth; db = b.db;
  }
}

// ---------- Mensajes de error en español ----------
const ERRORES = {
  'auth/invalid-email': 'El correo electrónico no es válido.',
  'auth/user-not-found': 'No existe una cuenta con ese correo.',
  'auth/wrong-password': 'La contraseña es incorrecta.',
  'auth/invalid-credential': 'Correo o contraseña incorrectos.',
  'auth/invalid-login-credentials': 'Correo o contraseña incorrectos.',
  'auth/email-already-in-use': 'Ya existe una cuenta con ese correo.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/too-many-requests': 'Demasiados intentos. Esperá unos minutos y volvé a probar.',
  'auth/network-request-failed': 'No hay conexión a internet.',
  'auth/missing-email': 'Escribí tu correo electrónico.',
  'auth/configuration-not-found': 'El inicio de sesión todavía no está activado en Firebase (Authentication → Correo electrónico/contraseña).',
  'auth/operation-not-allowed': 'El registro con correo y contraseña no está activado en Firebase.',
  'permission-denied': 'No tenés permiso para hacer esto.',
  'unavailable': 'Sin conexión. Los cambios se guardarán cuando vuelva internet.',
  'not-found': 'El elemento ya no existe.'
};
export function mensajeError(e) {
  const code = e && (e.code || e.message);
  return ERRORES[code] || (e && e.message) || 'Ocurrió un error inesperado.';
}

// ==========================================================
//  FIREBASE
// ==========================================================
async function crearFirebase() {
  const [appM, authM, fsM] = await Promise.all([
    import(FB_BASE + 'firebase-app.js'),
    import(FB_BASE + 'firebase-auth.js'),
    import(FB_BASE + 'firebase-firestore.js')
  ]);
  const app = appM.initializeApp(firebaseConfig);
  const a = authM.initializeAuth(app, {
    persistence: [authM.indexedDBLocalPersistence, authM.browserLocalPersistence]
  });
  a.languageCode = 'es';
  let fs;
  try {
    fs = fsM.initializeFirestore(app, {
      localCache: fsM.persistentLocalCache({ tabManager: fsM.persistentMultipleTabManager() }),
      ignoreUndefinedProperties: true
    });
  } catch (e) {
    fs = fsM.initializeFirestore(app, { ignoreUndefinedProperties: true });
  }

  const consulta = (col, o = {}) => {
    const cs = [];
    (o.where || []).forEach(([f, op, v]) => cs.push(fsM.where(f, op, v)));
    if (o.orderBy) cs.push(fsM.orderBy(o.orderBy[0], o.orderBy[1] || 'asc'));
    if (o.limit) cs.push(fsM.limit(o.limit));
    return fsM.query(fsM.collection(fs, col), ...cs);
  };
  const docs = (snap) => snap.docs.map(d => ({ id: d.id, ...d.data() }));

  const authApi = {
    onChange: (cb) => authM.onAuthStateChanged(a, u => cb(u ? { uid: u.uid, email: u.email } : null)),
    usuario: () => a.currentUser ? { uid: a.currentUser.uid, email: a.currentUser.email } : null,
    registrar: async (email, pass) => {
      const r = await authM.createUserWithEmailAndPassword(a, email, pass);
      return { uid: r.user.uid, email: r.user.email };
    },
    ingresar: async (email, pass) => {
      const r = await authM.signInWithEmailAndPassword(a, email, pass);
      return { uid: r.user.uid, email: r.user.email };
    },
    salir: () => authM.signOut(a),
    recuperar: (email) => authM.sendPasswordResetEmail(a, email)
  };

  const dbApi = {
    get: async (col, id) => {
      const s = await fsM.getDoc(fsM.doc(fs, col, id));
      return s.exists() ? { id: s.id, ...s.data() } : null;
    },
    list: async (col, o) => docs(await fsM.getDocs(consulta(col, o))),
    watch: (col, o, cb, onErr) => fsM.onSnapshot(consulta(col, o), s => cb(docs(s)), e => { console.warn(col, e); onErr && onErr(e); }),
    watchDoc: (col, id, cb, onErr) => fsM.onSnapshot(fsM.doc(fs, col, id), s => cb(s.exists() ? { id: s.id, ...s.data() } : null), e => { console.warn(col, e); onErr && onErr(e); }),
    add: async (col, data) => (await fsM.addDoc(fsM.collection(fs, col), data)).id,
    set: (col, id, data, merge = false) => fsM.setDoc(fsM.doc(fs, col, id), data, { merge }),
    update: (col, id, patch) => fsM.updateDoc(fsM.doc(fs, col, id), patch),
    remove: (col, id) => fsM.deleteDoc(fsM.doc(fs, col, id)),
    batch: async (ops) => {
      const b = fsM.writeBatch(fs);
      for (const op of ops) {
        const ref = op.id ? fsM.doc(fs, op.col, op.id) : fsM.doc(fsM.collection(fs, op.col));
        if (op.op === 'set') b.set(ref, op.data, { merge: !!op.merge });
        else if (op.op === 'update') b.update(ref, op.data);
        else if (op.op === 'delete') b.delete(ref);
      }
      await b.commit();
    },
    union: (...v) => fsM.arrayUnion(...v),
    quitar: (...v) => fsM.arrayRemove(...v)
  };
  return { auth: authApi, db: dbApi };
}

// ==========================================================
//  LOCAL (sólo para pruebas en un dispositivo)
// ==========================================================
function crearLocal() {
  const KDB = 'st_local_db', KAUTH = 'st_local_auth', KSES = 'st_local_sesion';
  const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const escribir = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  let datos = leer(KDB, {});
  const oyentes = new Set();
  const authOyentes = new Set();
  const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const err = (code) => { const e = new Error(code); e.code = code; return e; };
  const hash = async (s) => {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('st::' + s));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  };

  const guardar = (cols) => { escribir(KDB, datos); avisar(cols); };
  const avisar = (cols) => { oyentes.forEach(o => { if (!cols || cols.includes(o.col)) o.disparar(); }); };
  window.addEventListener('storage', (e) => {
    if (e.key === KDB) { datos = leer(KDB, {}); avisar(); }
    if (e.key === KSES) authOyentes.forEach(cb => cb(sesion()));
  });

  const cmp = (a, op, b) => {
    switch (op) {
      case '==': return a === b;
      case '!=': return a !== b;
      case '>=': return a >= b;
      case '<=': return a <= b;
      case '>': return a > b;
      case '<': return a < b;
      case 'in': return Array.isArray(b) && b.includes(a);
      case 'array-contains': return Array.isArray(a) && a.includes(b);
      default: return false;
    }
  };
  const consultar = (col, o = {}) => {
    let arr = Object.entries(datos[col] || {}).map(([id, d]) => ({ id, ...structuredClone(d) }));
    (o.where || []).forEach(([f, op, v]) => { arr = arr.filter(d => d[f] !== undefined && cmp(d[f], op, v)); });
    if (o.orderBy) {
      const [f, dir] = o.orderBy; const s = dir === 'desc' ? -1 : 1;
      arr = arr.filter(d => d[f] !== undefined).sort((x, y) => (x[f] > y[f] ? 1 : x[f] < y[f] ? -1 : 0) * s);
    }
    if (o.limit) arr = arr.slice(0, o.limit);
    return arr;
  };
  const aplicar = (actual, patch) => {
    const r = { ...actual };
    for (const [k, v] of Object.entries(patch)) {
      if (v && v.__op === 'union') r[k] = [...new Set([...(r[k] || []), ...v.v])];
      else if (v && v.__op === 'quitar') r[k] = (r[k] || []).filter(x => !v.v.includes(x));
      else if (k.includes('.')) {
        const [a, b] = k.split('.'); r[a] = { ...(r[a] || {}), [b]: v };
      } else r[k] = v;
    }
    return r;
  };
  const limpiar = (d) => aplicar({}, d);

  const sesion = () => leer(KSES, null);
  const authApi = {
    onChange: (cb) => { authOyentes.add(cb); setTimeout(() => cb(sesion()), 0); return () => authOyentes.delete(cb); },
    usuario: () => sesion(),
    registrar: async (email, pass) => {
      email = (email || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw err('auth/invalid-email');
      if (!pass || pass.length < 6) throw err('auth/weak-password');
      const cuentas = leer(KAUTH, {});
      if (cuentas[email]) throw err('auth/email-already-in-use');
      const u = { uid: nuevoId(), email };
      cuentas[email] = { uid: u.uid, hash: await hash(pass) };
      escribir(KAUTH, cuentas); escribir(KSES, u);
      authOyentes.forEach(cb => cb(u));
      return u;
    },
    ingresar: async (email, pass) => {
      email = (email || '').trim().toLowerCase();
      const c = leer(KAUTH, {})[email];
      if (!c || c.hash !== await hash(pass)) throw err('auth/invalid-credential');
      const u = { uid: c.uid, email }; escribir(KSES, u);
      authOyentes.forEach(cb => cb(u));
      return u;
    },
    salir: async () => { localStorage.removeItem(KSES); authOyentes.forEach(cb => cb(null)); },
    recuperar: async (email) => {
      if (!email) throw err('auth/missing-email');
      throw new Error('En el modo de prueba local no se envían correos. Configurá Firebase para recuperar contraseñas.');
    }
  };

  const dbApi = {
    get: async (col, id) => { const d = datos[col]?.[id]; return d ? { id, ...structuredClone(d) } : null; },
    list: async (col, o) => consultar(col, o),
    watch: (col, o, cb) => {
      const oy = { col, disparar: () => cb(consultar(col, o)) };
      oyentes.add(oy); setTimeout(oy.disparar, 0);
      return () => oyentes.delete(oy);
    },
    watchDoc: (col, id, cb) => {
      const oy = { col, disparar: () => { const d = datos[col]?.[id]; cb(d ? { id, ...structuredClone(d) } : null); } };
      oyentes.add(oy); setTimeout(oy.disparar, 0);
      return () => oyentes.delete(oy);
    },
    add: async (col, data) => { const id = nuevoId(); (datos[col] ||= {})[id] = limpiar(data); guardar([col]); return id; },
    set: async (col, id, data, merge = false) => {
      (datos[col] ||= {})[id] = merge ? aplicar(datos[col][id] || {}, data) : limpiar(data); guardar([col]);
    },
    update: async (col, id, patch) => {
      if (!datos[col]?.[id]) throw err('not-found');
      datos[col][id] = aplicar(datos[col][id], patch); guardar([col]);
    },
    remove: async (col, id) => { if (datos[col]) delete datos[col][id]; guardar([col]); },
    batch: async (ops) => {
      const cols = [];
      for (const op of ops) {
        const id = op.id || nuevoId(); cols.push(op.col);
        if (op.op === 'set') (datos[op.col] ||= {})[id] = op.merge ? aplicar(datos[op.col][id] || {}, op.data) : limpiar(op.data);
        else if (op.op === 'update') { if (!datos[op.col]?.[id]) throw err('not-found'); datos[op.col][id] = aplicar(datos[op.col][id], op.data); }
        else if (op.op === 'delete') { if (datos[op.col]) delete datos[op.col][id]; }
      }
      guardar(cols);
    },
    union: (...v) => ({ __op: 'union', v }),
    quitar: (...v) => ({ __op: 'quitar', v })
  };
  return { auth: authApi, db: dbApi };
}
