/* Account backend: Firebase sign-in + Firestore. Loaded only when a person opens the account window or is signed in.
   players/{uid}               {r,u,lv,xp,s,at}  r = revision (+1 on every save), s = progress as JSON text
   players/{uid}/backups/{id}  {d,u,lv,xp,s}     d0..d6 by weekday, w0..w3 by week */
import {initializeApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,onAuthStateChanged,GoogleAuthProvider,EmailAuthProvider,signInWithPopup,signInWithCredential,reauthenticateWithPopup,reauthenticateWithCredential,createUserWithEmailAndPassword,signInWithEmailAndPassword,sendEmailVerification,sendPasswordResetEmail,signOut,deleteUser} from 'firebase/auth';
import {getFirestore,connectFirestoreEmulator,doc,collection,getDoc,getDocs,setDoc,deleteDoc,runTransaction,serverTimestamp} from 'firebase/firestore/lite';
const fail=c=>Object.assign(new Error(c),{code:c});
const MAP={'email-already-in-use':'taken','invalid-email':'email','missing-email':'email','weak-password':'weak','password-does-not-meet-requirements':'weak','user-not-found':'wrong','wrong-password':'wrong','missing-password':'wrong','invalid-credential':'wrong','invalid-login-credentials':'wrong','user-mismatch':'mismatch','popup-closed-by-user':'cancel','cancelled-popup-request':'cancel','user-cancelled':'cancel','popup-blocked':'popup','network-request-failed':'net','too-many-requests':'many','user-disabled':'off','operation-not-allowed':'setup','configuration-not-found':'setup','unauthorized-domain':'setup','unavailable':'net','conflict':'conflict'};
const wrap=p=>p.catch(e=>{const c=String(e&&e.code||'').replace(/^(auth|firestore)\//,'');throw fail(MAP[c]||c||'other')});
window.SYSCLOUD=(cfg,lang)=>{
  const app=initializeApp(cfg),A=getAuth(app),F=getFirestore(app);
  if(cfg.emulator){connectAuthEmulator(A,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(F,'127.0.0.1',8181)}
  A.languageCode=lang;
  const pub=u=>u?{id:u.uid,email:u.email||'',pass:u.providerData.some(p=>p.providerId==='password')}:null;
  const me=()=>{if(!A.currentUser)throw fail('off');return doc(F,'players',A.currentUser.uid)};
  /* __TEST__ is false in the real build: the tests can't open Google's window */
  const tcred=__TEST__?()=>GoogleAuthProvider.credential(JSON.stringify({sub:window.__g,email:window.__g+'@gmail.com',email_verified:true})):null;
  const google=()=>{const g=new GoogleAuthProvider();g.setCustomParameters({prompt:'select_account'});return g};
  return{
    /* cb(user|null) now and on every change */
    watch:cb=>onAuthStateChanged(A,u=>cb(pub(u))),
    lang:l=>{A.languageCode=l},
    google:()=>wrap((__TEST__?signInWithCredential(A,tcred()):signInWithPopup(A,google())).then(c=>pub(c.user))),
    login:(e,p)=>wrap(signInWithEmailAndPassword(A,e,p).then(c=>pub(c.user))),
    signup:(e,p)=>wrap(createUserWithEmailAndPassword(A,e,p).then(c=>{sendEmailVerification(c.user).catch(()=>{});return pub(c.user)})),
    /* never tells whether an account exists */
    reset:e=>wrap(sendPasswordResetEmail(A,e).catch(x=>{if(x.code!=='auth/user-not-found')throw x})),
    logout:()=>wrap(signOut(A)),
    get:()=>wrap((async()=>{const s=await getDoc(me());return s.exists()?s.data():null})()),
    /* saves only over the revision this device has seen; otherwise 'conflict' */
    put:(base,b)=>wrap((async()=>{const ref=me();return runTransaction(F,async t=>{const s=await t.get(ref),r=s.exists()?s.data().r:0;if(r!==base)throw fail('conflict');t.set(ref,{...b,r:r+1,at:serverTimestamp()});return r+1})})()),
    bkPut:(id,b)=>wrap((async()=>setDoc(doc(me(),'backups',id),b))()),
    bkAll:()=>wrap((async()=>(await getDocs(collection(me(),'backups'))).docs.map(d=>({id:d.id,data:d.data()})))()),
    /* confirm who it is, then delete the saves, then the account */
    remove:p=>wrap((async()=>{const u=A.currentUser;if(!u)throw fail('off');
      if(pub(u).pass)await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,p));else if(__TEST__)await reauthenticateWithCredential(u,tcred());else await reauthenticateWithPopup(u,google());
      const ref=me(),q=await getDocs(collection(ref,'backups'));await Promise.all(q.docs.map(d=>deleteDoc(d.ref)));await deleteDoc(ref);await deleteUser(u)})())
  }
};
