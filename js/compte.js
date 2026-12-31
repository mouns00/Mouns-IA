const dire=t=>MOUNS.dlg({txt:t,non:''});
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
async function sbProfil(){const t=await sbToken();if(!t)return null;const r=await fetch(SB+'/rest/v1/profiles?select=email,premium_until,purchase_token',{headers:{apikey:SBK,Authorization:'Bearer '+t}});return r.ok?(await r.json())[0]||null:null}
// Le bouton d'achat n'apparaît que si l'abonnement existe vraiment dans le Play Store (appli installée).
const enVente=async()=>{try{return(await(await window.getDigitalGoodsService('https://play.google.com/billing')).getDetails(['mouns_premium'])).length>0}catch(e){return false}};
async function majCompte(){
  const p=await sbProfil().catch(()=>null),prem=!!(p&&p.premium_until&&new Date(p.premium_until)>new Date());
  document.getElementById('acctTxt').textContent=p?MOUNS.avec(prem?'Connecté : {} · ⭐ Premium':'Connecté : {} · Gratuit',p.email):'Facultatif : MOUNS marche sans compte. Il servira à retrouver ton abonnement Premium sur tous tes téléphones, quand il sortira.';
  document.getElementById('acctBtn').textContent=p?'Se déconnecter':'Se connecter avec Google';
  const b=document.getElementById('acctBuy');b.hidden=!p||prem||!await enVente();
  if(p&&p.purchase_token&&!(new Date(p.premium_until)>new Date(Date.now()+864e5))&&!majCompte.fait){majCompte.fait=1;if((await verifAchat()).premium)return majCompte()}
}
document.getElementById('acctBtn').onclick=()=>{if(sbS){sbS=null;localStorage.removeItem('mouns.sb');majCompte();return}location.href=SB+'/auth/v1/authorize?provider=google&redirect_to='+encodeURIComponent(location.origin+location.pathname)};
async function verifAchat(token){const t=await sbToken();const r=await fetch(SB+'/functions/v1/verifier-abonnement',{method:'POST',headers:{Authorization:'Bearer '+t,apikey:SBK,'Content-Type':'application/json'},body:JSON.stringify({token})});return r.json().catch(()=>({}))}
document.getElementById('acctBuy').onclick=async()=>{
  try{
    await window.getDigitalGoodsService('https://play.google.com/billing');
    const res=await new PaymentRequest([{supportedMethods:'https://play.google.com/billing',data:{sku:'mouns_premium'}}],{total:{label:'MOUNS Premium',amount:{currency:'EUR',value:'5'}}}).show();
    const j=await verifAchat(res.details.purchaseToken);await res.complete(j.premium?'success':'fail');
    dire(j.premium?'Bienvenue en Premium ⭐':(j.error||"Le paiement n'a pas pu être vérifié."));majCompte();
  }catch(e){if(e.name!=='AbortError')dire(MOUNS.avec('Paiement impossible : {}',e.message))}
};
majCompte();
