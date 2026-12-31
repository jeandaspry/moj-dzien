// Połączenie z Firebase: logowanie i dane w Firestore pod uzytkownicy/{uid}/dzien/. Biblioteka wczytuje się dopiero, gdy jest potrzebna.
import { FIREBASE } from './konfiguracja.js'; import { silnik } from './silnik.js';
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/'; let fb = null, ja = null, s = null, stop = null, api = null;
export const skonfigurowana = !!FIREBASE, wlaczona = () => skonfigurowana && localStorage.getItem('dzien-chmura') === '1';
async function sdk() {
  if (fb) return fb; let m; try { m = await Promise.all(['app', 'auth', 'firestore'].map(p => import(`${SDK}firebase-${p}.js`))); } catch { throw new Error('Brak połączenia z internetem.'); }
  const [app, auth, fs] = m, a0 = app.initializeApp(FIREBASE, 'moj-dzien'), a = auth.initializeAuth(a0, { persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence] });
  const db = fs.initializeFirestore(a0, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); fb = { auth, fs, a, db };
  auth.onAuthStateChanged(a, u => u ? polacz(u) : rozlacz()); return fb;
}
const status = (tryb, x) => api.status({ tryb, email: ja?.email, ...x }), kol = () => fb.fs.collection(fb.db, 'uzytkownicy', ja.uid, 'dzien');
const blad = e => status('blad', { opis: opisBledu(e) });
function polacz(u) {
  stop?.(); ja = u; localStorage.setItem('dzien-chmura', '1'); status('laczenie');
  s = silnik({ mag: api.mag, poZmianie: api.poZmianie, wyslij: (n, d) => fb.fs.setDoc(fb.fs.doc(kol(), n), { zm: d.zm, j: JSON.stringify(d) }).catch(blad) });
  stop = fb.fs.onSnapshot(kol(), { includeMetadataChanges: true }, async q => {
    const zm = q.docChanges().filter(c => c.type !== 'removed').map(c => { try { return [c.doc.id, JSON.parse(c.doc.data().j)]; } catch { return null; } }).filter(Boolean);
    try { await s?.zChmury(zm, !q.metadata.fromCache); } catch (e) { return blad(e); }
    status(q.metadata.hasPendingWrites ? 'wysylanie' : q.metadata.fromCache ? 'offline' : 'gotowe'); if (!q.metadata.fromCache) api.polaczono?.();
  }, blad);
}
function rozlacz() { stop?.(); stop = s = ja = null; status('wylogowany'); }
export async function start(funkcje) { api = funkcje; if (!skonfigurowana) return; if (wlaczona()) { status('laczenie'); try { await sdk(); } catch (e) { status('offline'); } } else status('wylogowany'); }
export async function zaloguj(email, haslo) { const f = await sdk(); try { await f.auth.signInWithEmailAndPassword(f.a, email.trim(), haslo); } catch (e) { throw new Error(opisBledu(e)); } }
export async function wyloguj() {                                                   // kopia danych konta w przeglądarce też znika
  await s?.zmiana(); localStorage.removeItem('dzien-chmura'); const f = fb; stop?.(); stop = null; await f.auth.signOut(f.a); try { await f.fs.terminate(f.db); await f.fs.clearIndexedDbPersistence(f.db); } catch {}
}
export const zmiana = () => s?.zmiana().catch(blad), dodatkowy = (n, d) => s?.dodatkowy(n, d);
function opisBledu(e) {
  const k = e?.code || ''; if (/invalid-credential|wrong-password|user-not-found|invalid-email|missing-password/.test(k)) return 'Nieprawidłowy e-mail lub hasło.';
  return { 'auth/too-many-requests': 'Za dużo prób. Spróbuj ponownie za kilka minut.', 'auth/network-request-failed': 'Brak połączenia z internetem.', 'permission-denied': 'Firebase nie wpuszcza do danych. Sprawdź reguły.' }[k] || `Nie udało się (${k || e?.message || 'nieznany błąd'}).`;
}
