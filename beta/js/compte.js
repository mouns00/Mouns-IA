// Compte MOUNS (Supabase) : connexion Google sans librairie, abonnement lu dans profiles.premium_until.
const SB='https://ocdxpuhczwgtsckvnbaf.supabase.co',SBK='sb_publishable_Br8H1jTP93udAR37dNXIrA_Tiaov17W';
let sbS=null;try{sbS=JSON.parse(localStorage.getItem('mouns.sb')||'null')}catch(e){}
{const h=new URLSearchParams(location.hash.slice(1));if(h.get('access_token')){sbS={at:h.get('access_token'),rt:h.get('refresh_token'),exp:Date.now()+(+h.get('expires_in')||3600)*1e3};localStorage.setItem('mouns.sb',JSON.stringify(sbS));history.replaceState(null,'',location.pathname+location.search)}}
async function sbToken(){
  if(!sbS)return null;if(Date.now()<sbS.exp-6e4)return sbS.at;
  const r=await fetch(SB+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:SBK,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:sbS.rt})});
  if(!r.ok){sbS=null;localStorage.removeItem('mouns.sb');return null}
  const j=await r.json();sbS={at:j.access_token,rt:j.refresh_token,exp:Date.now()+j.expires_in*1e3};localStorage.setItem('mouns.sb',JSON.stringify(sbS));return sbS.at;
}
async function sbProfil(){const t=await sbToken();if(!t)return null;const r=await fetch(SB+'/rest/v1/profiles?select=email,premium_until',{headers:{apikey:SBK,Authorization:'Bearer '+t}});return r.ok?(await r.json())[0]||null:null}
async function majCompte(){
  const p=await sbProfil().catch(()=>null),prem=!!(p&&p.premium_until&&new Date(p.premium_until)>new Date());
  document.getElementById('acctTxt').textContent=p?`Connecté : ${p.email} · ${prem?'⭐ Premium':'Gratuit'}`:'Connecte-toi pour garder ton compte et ton abonnement sur tous tes téléphones.';
  document.getElementById('acctBtn').textContent=p?'Se déconnecter':'Se connecter avec Google';
}
document.getElementById('acctBtn').onclick=()=>{if(sbS){sbS=null;localStorage.removeItem('mouns.sb');majCompte();return}location.href=SB+'/auth/v1/authorize?provider=google&redirect_to='+encodeURIComponent(location.origin+location.pathname)};
majCompte();
