const {evaluate}=require('../assets/kdp-audit-data.js');
function webhook(){
 for(const candidate of [process.env.BITRIX_LEAD_WEBHOOK,process.env.TELEGRAM_BITRIX_WEBHOOK,process.env.BITRIX_WEBHOOK,process.env.BITRIX_WEBHOOK_URL]){
  try{const u=new URL(String(candidate||'').trim());if(u.protocol==='https:'&&u.hostname==='imena1.bitrix24.kz'&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/rest\/\d+\/[a-z0-9_-]+\/?$/i.test(u.pathname))return u.href.replace(/\/+$/,'');}catch{}
 }return '';
}
const clean=(v,max=200)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,max);
const reply=(res,status,payload)=>res.status(status).setHeader('Cache-Control','no-store').json(payload);
async function call(root,method,body){const r=await fetch(root+'/'+method+'.json',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});const d=await r.json();if(!r.ok||d.error)throw Error(typeof d.error==='string'?d.error:'BITRIX_HTTP_'+r.status);return d.result;}
module.exports=async function(req,res){
 if(req.method!=='POST'){res.setHeader('Allow','POST');return reply(res,405,{ok:false});}
 const root=webhook();if(!root)return reply(res,503,{ok:false,message:'Интеграция не настроена'});
 let body;try{body=typeof req.body==='string'?JSON.parse(req.body):req.body||{}}catch{return reply(res,400,{ok:false})}
 const name=clean(body.name,100),company=clean(body.company,150),phone=clean(body.phone,50),staff=clean(body.staff_count,20),id=clean(body.request_id,80);
 if(!name||!company||phone.replace(/\D/g,'').length<7||!['on','yes'].includes(body.consent)||!/^\d+$/.test(staff)||Number(staff)>1000000||!/^[-a-z0-9]{8,80}$/i.test(id))return reply(res,400,{ok:false,message:'Заполните контактные данные и согласие'});
 let e;try{e=evaluate(body.answers)}catch{return reply(res,400,{ok:false,message:'Завершите опрос'})}
 const tags=['utm_source','utm_medium','utm_campaign'].map(k=>clean(body[k],100)).filter(Boolean).join(' / ');
 const comments=[
 'САМОСТОЯТЕЛЬНЫЙ ЭКСПРЕСС-АУДИТ КДП · ИМЕНА',
 'Методика: '+e.version,'ID: '+id,'Компания: '+company,'Численность: '+staff,
 'Итог: '+e.score+'% ('+e.earned+'/'+e.max+') — '+e.level,
 'Приоритетных пунктов: '+e.critical+'; ответов «Не знаю»: '+e.unknown,
 'По разделам: '+e.blocks.map(b=>b.name+': '+(b.score??'—')+'%').join('; '),
 '', 'Все ответы:',...e.rows.map(x=>'• '+x.group+' | '+x.q+' — '+x.label),
 '', 'Приоритетные рекомендации:', ...e.gaps.map(x=>'• '+(x.priority?'[Приоритет] ':'')+x.action),
 '', 'Оценка по самоответам, без проверки документов. Не юридическое заключение.'
 ].join('\n').slice(0,14000);
 try{
  // Look up a submission ID before writing, to guard against duplicate manual retries.
  const existing=await call(root,'crm.lead.list',{filter:{'=ORIGINATOR_ID':'IMENA_KDP_AUDIT','=ORIGIN_ID':id},select:['ID']});
  if(Array.isArray(existing)&&existing.length&&existing[0].ID)return reply(res,200,{ok:true,id:existing[0].ID});
  const leadId=await call(root,'crm.lead.add',{fields:{TITLE:('Экспресс-аудит КДП — '+company+' — '+e.score+'%').slice(0,200),NAME:name,COMPANY_TITLE:company,PHONE:[{VALUE:phone,VALUE_TYPE:'WORK'}],SOURCE_ID:'WEB',SOURCE_DESCRIPTION:'imena.kz · самостоятельный аудит кадрового делопроизводства'+(tags?' · '+tags:''),COMMENTS:comments,ORIGINATOR_ID:'IMENA_KDP_AUDIT',ORIGIN_ID:id,OPENED:'N'}});
  if(!leadId)throw new Error('CRM_NOT_CONFIRMED');
  console.log('KDP self audit created',{leadId,score:e.score});return reply(res,200,{ok:true,id:leadId});
 }catch(error){console.error('KDP self audit CRM failed',String(error.message||'ERROR').replace(/[^a-z0-9_]/gi,'_').slice(0,80));return reply(res,502,{ok:false,message:'Отправка в CRM не подтверждена'});}
};
