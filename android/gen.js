const {TwaGenerator,TwaManifest,ConsoleLog}=require('@bubblewrap/core');
(async()=>{
  const url=new URL('https://mouns00.github.io/Mouns-IA/manifest.json');
  const m=TwaManifest.fromWebManifestJson(url,await (await fetch(url)).json());
  Object.assign(m,{packageId:'io.github.mouns00.mouns',name:'MOUNS AI',launcherName:'MOUNS',appVersionName:'1.0.0',appVersionCode:1,fallbackType:'customtabs',enableNotifications:false,orientation:'default',signingKey:{path:'../mouns.keystore',alias:'mouns'},generatorApp:'MOUNS AI'});
  require('fs').writeFileSync(process.argv[2]+'.json',JSON.stringify(m.toJson(),null,1));
  await new TwaGenerator().createTwaProject(process.argv[2],m,new ConsoleLog('twa'));
})().catch(e=>{console.error(e);process.exit(1)});
