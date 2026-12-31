import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js?v=2';

const isConfigured = Boolean(
  firebaseConfig &&
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.authDomain &&
  firebaseConfig.appId
);

let auth = null;
let db = null;
let currentUser = null;
let saveTimer = null;
let isApplyingCloud = false;
let syncStatus = isConfigured ? 'signed_out' : 'not_configured';
let syncMessage = isConfigured ? 'ยังไม่ได้เข้าสู่ระบบ' : 'ยังไม่ได้ใส่ Firebase Config ใน firebase-config.js';

function notifyUI() {
  window.dispatchEvent(new CustomEvent('firebase-sync-update', {
    detail: {
      configured: isConfigured,
      user: currentUser ? {
        uid: currentUser.uid,
        name: currentUser.displayName || currentUser.email || 'ผู้ใช้',
        email: currentUser.email || ''
      } : null,
      status: syncStatus,
      message: syncMessage
    }
  }));
}

function setStatus(status, message) {
  syncStatus = status;
  syncMessage = message;
  notifyUI();
}

async function saveToCloud(stateData) {
  if (!db || !currentUser || isApplyingCloud) return;
  try {
    setStatus('saving', 'กำลังซิงค์...');
    const ref = doc(db, 'users', currentUser.uid);
    const theme = window.AppStateBridge?.getTheme?.() || 'light';
    await setDoc(ref, {
      state: stateData,
      theme,
      updatedAt: new Date().toISOString()
    }, { merge: true });
    setStatus('synced', `ซิงค์ล่าสุด ${new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}`);
  } catch (err) {
    console.error('Firebase save error:', err);
    setStatus('error', 'ซิงค์ไม่สำเร็จ: ' + (err?.code || 'unknown'));
  }
}

async function loadFromCloud(user) {
  if (!db || !user) return;
  try {
    setStatus('loading', 'กำลังโหลดข้อมูลจากคลาวด์...');
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      isApplyingCloud = true;
      try {
        if (data?.state && window.AppStateBridge?.applyState) {
          window.AppStateBridge.applyState(data.state);
        }
        if (data?.theme && window.AppStateBridge?.applyTheme) {
          window.AppStateBridge.applyTheme(data.theme);
        }
      } finally {
        isApplyingCloud = false;
      }
      setStatus('synced', 'โหลดข้อมูลจาก Firebase แล้ว');
    } else {
      // ผู้ใช้ใหม่: อัปโหลดข้อมูลเริ่มต้น/ในเครื่องขึ้นคลาวด์
      const localState = window.AppStateBridge?.getState?.();
      if (localState) {
        await saveToCloud(localState);
      }
    }
  } catch (err) {
    console.error('Firebase load error:', err);
    setStatus('error', 'โหลดข้อมูลไม่สำเร็จ: ' + (err?.code || 'unknown'));
  }
}

function scheduleSave(stateData) {
  if (!db || !currentUser || isApplyingCloud) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveToCloud(stateData);
  }, 800);
}

window.AppSync = {
  getInfo() {
    return {
      configured: isConfigured,
      user: currentUser ? {
        uid: currentUser.uid,
        name: currentUser.displayName || currentUser.email || 'ผู้ใช้',
        email: currentUser.email || ''
      } : null,
      status: syncStatus,
      message: syncMessage
    };
  },
  onStateSaved(stateData) {
    scheduleSave(stateData);
  },
  onThemeSaved() {
    const curState = window.AppStateBridge?.getState?.();
    if (curState) scheduleSave(curState);
  },
  async signIn() {
    if (!isConfigured || !auth) {
      return { ok: false, error: 'กรุณาใส่ค่า Firebase Config ในไฟล์ firebase-config.js ก่อนครับ' };
    }
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      return { ok: true };
    } catch (err) {
      console.error('Firebase sign-in error:', err);
      return { ok: false, error: err?.message || err?.code || 'เข้าสู่ระบบไม่สำเร็จ' };
    }
  },
  async signOut() {
    if (!auth) return;
    await signOut(auth);
  },
  async forceSync() {
    const curState = window.AppStateBridge?.getState?.();
    if (curState && currentUser) {
      await saveToCloud(curState);
    }
  }
};

if (isConfigured) {
  try {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    onAuthStateChanged(auth, async (user) => {
      currentUser = user;
      if (user) {
        notifyUI();
        await loadFromCloud(user);
      } else {
        setStatus('signed_out', 'ยังไม่ได้เข้าสู่ระบบ (บันทึกในเครื่องชั่วคราว)');
      }
    });
  } catch (err) {
    console.error('Firebase init error:', err);
    setStatus('error', 'ตั้งค่า Firebase ไม่สำเร็จ: ' + (err?.message || 'unknown'));
  }
} else {
  notifyUI();
}
