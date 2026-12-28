(function(root){
'use strict';
const groups=[
  {
    "title": "Организация кадрового делопроизводства",
    "items": [
      {
        "id": "org",
        "q": "Есть утвержденная организационная структура",
        "action": "Проверить актуальность структуры и согласовать её с фактическими ролями.",
        "critical": false,
        "na": false
      },
      {
        "id": "staff",
        "q": "Есть актуальное штатное расписание",
        "action": "Сверить штатное расписание и фактическую численность.",
        "critical": false,
        "na": false
      },
      {
        "id": "rules",
        "q": "Есть правила внутреннего трудового распорядка",
        "action": "Проверить актуальность правил и применимость к компании.",
        "critical": false,
        "na": false
      },
      {
        "id": "job",
        "q": "Должностные инструкции разработаны",
        "action": "Проверить описание трудовых функций и необходимые должностные инструкции.",
        "critical": false,
        "na": true
      }
    ]
  },
  {
    "title": "Трудовые договоры и кадровые документы",
    "items": [
      {
        "id": "contracts",
        "q": "Трудовые договоры оформлены на всех сотрудников",
        "action": "В первую очередь сверить фактический состав сотрудников с оформленными трудовыми договорами.",
        "critical": true,
        "na": false
      },
      {
        "id": "addendum",
        "q": "Дополнительные соглашения подписаны (если менялись условия труда)",
        "action": "Сверить изменения условий труда с подписанными соглашениями.",
        "critical": true,
        "na": true
      },
      {
        "id": "orders",
        "q": "Приказы оформлены (приём, перевод, увольнение и другие кадровые события)",
        "action": "Проверить соответствие приказов фактическим кадровым событиям.",
        "critical": true,
        "na": false
      },
      {
        "id": "files",
        "q": "Личные дела сотрудников ведутся",
        "action": "Проверить состав, актуальность и защищённость кадровых документов.",
        "critical": false,
        "na": false
      },
      {
        "id": "enbek",
        "q": "Сведения о трудовых договорах, их изменениях и прекращении внесены в ЕСУТД (HR.Enbek) в установленные сроки",
        "action": "Сверить данные в ЕСУТД и сроки внесения сведений; проверить выявленные расхождения.",
        "critical": true,
        "na": false
      }
    ]
  },
  {
    "title": "Рабочее время, отпуска и оплата труда",
    "items": [
      {
        "id": "time",
        "q": "Табели учета рабочего времени ведутся",
        "action": "Сверить табели с фактически отработанным временем и кадровыми событиями.",
        "critical": true,
        "na": false
      },
      {
        "id": "leave",
        "q": "График отпусков утвержден",
        "action": "Проверить график, остатки и фактическое предоставление отпусков.",
        "critical": false,
        "na": true
      },
      {
        "id": "pay",
        "q": "Есть система оплаты труда",
        "action": "Проверить соответствие системы оплаты трудовым договорам и применимым актам.",
        "critical": false,
        "na": false
      },
      {
        "id": "paid",
        "q": "Выплаты производятся своевременно",
        "action": "Проверить сроки и полноту выплат вместе с бухгалтерией.",
        "critical": true,
        "na": false
      },
      {
        "id": "discipline",
        "q": "Оформляются дисциплинарные взыскания (если применялись)",
        "action": "Проверить основания, сроки и документы по дисциплинарным случаям.",
        "critical": true,
        "na": true
      }
    ]
  },
  {
    "title": "Охрана труда",
    "items": [
      {
        "id": "safety_owner",
        "q": "Назначен ответственный за охрану труда (в применимом для компании порядке)",
        "action": "Проверить распределение обязанностей по безопасности и охране труда.",
        "critical": true,
        "na": false
      },
      {
        "id": "safety_instructions",
        "q": "Есть инструкции по ОТ",
        "action": "Проверить актуальность применимых инструкций.",
        "critical": true,
        "na": false
      },
      {
        "id": "safety_logs",
        "q": "Ведутся журналы инструктажей (если требуются)",
        "action": "Проверить подтверждение проведённых инструктажей в установленном порядке.",
        "critical": true,
        "na": true
      },
      {
        "id": "safety_brief",
        "q": "Проводятся инструктажи",
        "action": "Проверить проведение необходимых инструктажей, обучение и учёт.",
        "critical": true,
        "na": false
      }
    ]
  }
];
const labels={yes:'Да',partial:'Частично',no:'Нет',unknown:'Не знаю',na:'Не применимо'};
const points={yes:2,partial:1,no:0,unknown:0};const version='imena-kdp-traffic-light/2027-v1';
const total=groups.reduce((n,g)=>n+g.items.length,0);
function evaluate(answers){
 if(!answers||typeof answers!=='object'||Array.isArray(answers))throw Error('INVALID_ANSWERS');
 const rows=[],blocks=[];let earned=0,max=0,critical=0,unknown=0;
 for(const group of groups){let e=0,m=0;for(const item of group.items){const answer=answers[item.id];if(!Object.prototype.hasOwnProperty.call(labels,answer)||(answer==='na'&&!item.na))throw Error('INVALID_ANSWERS');const applies=answer!=='na';if(applies){m+=2;e+=points[answer];}const priority=applies&&answer!=='yes'&&item.critical;if(priority)critical++;if(answer==='unknown')unknown++;rows.push({...item,group:group.title,answer,label:labels[answer],priority});}earned+=e;max+=m;blocks.push({name:group.title,score:m?Math.floor(e/m*100):null});}
 const ratio=earned/max,score=Math.floor(ratio*100),risk=ratio>=.9?'green':ratio>=.75?'yellow':'red';
 const level=risk==='red'?'Красная зона · высокий риск':risk==='yellow'?'Жёлтая зона · повышенное внимание':'Зелёная зона · низкий риск по ответам';
 const gaps=rows.filter(r=>r.answer!=='yes'&&r.answer!=='na').sort((a,b)=>Number(b.priority)-Number(a.priority));return {version,total,earned,max,score,risk,level,critical,unknown,blocks,rows,gaps};
}
const api={groups,labels,evaluate,version,total};if(typeof module==='object'&&module.exports)module.exports=api;else root.IMENA_KDP=api;
})(typeof window==='object'?window:this);
