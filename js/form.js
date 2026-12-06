(function(){
  var API='https://www.wixapis.com';
  var CLIENT_ID='c7061906-1ca8-460e-85cc-a5b3b0df1d6d';
  var FORM_ID='fd93040a-84dd-436a-9370-e282905e7682';
  var KEY='wix-visitor-'+CLIENT_ID;
  var root=document.getElementById('form-root');
  if(!root) return;

  function load(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}}
  function save(t){try{localStorage.setItem(KEY,JSON.stringify(t))}catch(e){}}
  function mint(body){
    body.clientId=CLIENT_ID;
    return fetch(API+'/oauth2/token',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
      .then(function(r){if(!r.ok)throw new Error('auth '+r.status);return r.json()})
      .then(function(d){var t={a:d.access_token,r:d.refresh_token,e:Date.now()+d.expires_in*1000};save(t);return t.a});
  }
  function token(){
    var t=load();
    if(t&&t.e-60000>Date.now())return Promise.resolve(t.a);
    if(t&&t.r)return mint({grantType:'refresh_token',refreshToken:t.r}).catch(function(){return mint({grantType:'anonymous'})});
    return mint({grantType:'anonymous'});
  }
  function call(path,opts){
    return token().then(function(a){
      return fetch(API+path,{method:opts.method||'GET',headers:{'Content-Type':'application/json',Authorization:a},body:opts.body?JSON.stringify(opts.body):undefined});
    }).then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok){var e=new Error(j.message||('HTTP '+r.status));e.details=j.details;throw e}return j})});
  }
  function flat(x){
    if(x==null)return'';
    if(typeof x==='string')return x;
    var out=[];
    (function walk(n){if(!n)return;if(n.textData&&n.textData.text)out.push(n.textData.text);(n.nodes||[]).forEach(walk);if(n.type==='PARAGRAPH')out.push('\n')})({nodes:x.nodes||[]});
    return out.join('').trim();
  }
  var BLOCKS={STRING:'stringOptions',NUMBER:'numberOptions',BOOLEAN:'booleanOptions',ARRAY:'arrayOptions'};
  var COMP={TEXT_INPUT:'textInputOptions',PHONE_INPUT:'phoneInputOptions',DROPDOWN:'dropdownOptions',NUMBER_INPUT:'numberInputOptions',RADIO_GROUP:'radioGroupOptions',CHECKBOX:'checkboxOptions',DATE_PICKER:'datePickerOptions'};
  function el(tag,attrs,text){var e=document.createElement(tag);for(var k in attrs)if(attrs[k]!=null)e.setAttribute(k,attrs[k]);if(text!=null)e.textContent=text;return e}

  function toFields(form){
    var order={};
    try{(form.steps[0].layout.large.items||[]).forEach(function(it){order[it.fieldId]=it.row})}catch(e){}
    return (form.formFields||[]).filter(function(f){return f.fieldType==='INPUT'&&!f.hidden})
      .sort(function(a,b){return (order[a.id]||0)-(order[b.id]||0)})
      .map(function(f){
        var io=f.inputOptions||{},blk=io[BLOCKS[io.inputType]]||{},ct=blk.componentType,c=blk[COMP[ct]]||{},v=blk.validation||{};
        var control='text';
        if(ct==='DROPDOWN'||ct==='RADIO_GROUP')control='select';
        else if(f.identifier==='TEXT_AREA')control='textarea';
        else if(v.format==='EMAIL')control='email';
        else if(ct==='PHONE_INPUT'||v.format==='PHONE')control='tel';
        return {target:io.target,label:flat(c.label)||io.target,required:!!io.required,placeholder:c.placeholder||'',control:control,
          choices:(c.options||[]).map(function(o){return {value:o.value,label:o.label||o.value}})};
      });
  }

  function render(form){
    var fields=toFields(form);
    var submitText='Отправить заявку';
    (form.formFields||[]).forEach(function(f){var p=f.displayOptions&&f.displayOptions.pageNavigationOptions;if(p&&p.submitText)submitText=p.submitText});
    var thanks='';
    try{thanks=flat(form.submitSettings.thankYouMessageOptions.richContent)}catch(e){}
    var fm=el('form',{novalidate:''});
    var inputs={};
    fields.forEach(function(f){
      var wrap=el('div',{'class':'fld'});
      var id='f-'+f.target;
      var lab=el('label',{'for':id},f.label);
      if(f.required)lab.appendChild(el('span',{'class':'req','aria-hidden':'true'},'*'));
      var input;
      if(f.control==='select'){
        input=el('select',{id:id,name:f.target});
        input.appendChild(el('option',{value:''},'Выберите…'));
        f.choices.forEach(function(c){input.appendChild(el('option',{value:c.value},c.label))});
      }else if(f.control==='textarea'){
        input=el('textarea',{id:id,name:f.target,rows:'3',placeholder:f.placeholder||null});
      }else{
        input=el('input',{id:id,name:f.target,type:f.control,placeholder:f.placeholder||null});
      }
      input.setAttribute('aria-describedby','err-'+f.target);
      var err=el('p',{'class':'err',id:'err-'+f.target});
      input.addEventListener('blur',function(){check(f)});
      wrap.appendChild(lab);wrap.appendChild(input);wrap.appendChild(err);
      fm.appendChild(wrap);
      inputs[f.target]={input:input,err:err};
    });
    var consentWrap=el('div',{'class':'consent'});
    var cb=el('input',{type:'checkbox',id:'f-consent'});
    var cl=el('label',{'for':'f-consent'});
    cl.innerHTML='Я даю <a href="privacy.html#consent" target="_blank" rel="noopener">согласие на обработку персональных данных</a> и принимаю <a href="privacy.html" target="_blank" rel="noopener">политику обработки персональных данных</a>';
    consentWrap.appendChild(cb);consentWrap.appendChild(cl);
    var formErr=el('p',{'class':'form-err',role:'alert'});
    var btn=el('button',{'class':'btn',type:'submit'},submitText);
    fm.appendChild(consentWrap);fm.appendChild(formErr);fm.appendChild(btn);
    root.innerHTML='';root.appendChild(fm);

    function check(f){
      var x=inputs[f.target],val=x.input.value.trim(),msg='';
      if(f.required&&!val)msg='Заполните это поле';
      else if(val&&f.control==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val))msg='Проверьте адрес почты';
      x.err.textContent=msg;x.input.setAttribute('aria-invalid',msg?'true':'false');
      return !msg;
    }
    fm.addEventListener('submit',function(e){
      e.preventDefault();
      formErr.textContent='';
      var first=null,ok=true;
      fields.forEach(function(f){if(!check(f)){ok=false;if(!first)first=inputs[f.target].input}});
      if(!ok){first.focus();return}
      if(!cb.checked){formErr.textContent='Отметьте согласие на обработку персональных данных.';cb.focus();return}
      var values={};
      fields.forEach(function(f){
        var v=inputs[f.target].input.value.trim();
        if(v!=='')values[f.target]=v;
      });
      btn.disabled=true;btn.textContent='Отправляем…';
      call('/form-submission-service/v4/submissions',{method:'POST',body:{submission:{formId:FORM_ID,submissions:values}}})
        .then(function(){
          root.innerHTML='';
          (thanks||'Спасибо! Заявка получена.').split('\n').filter(Boolean).forEach(function(p){root.appendChild(el('p',{'class':'ok'},p))});
        })
        .catch(function(err){
          btn.disabled=false;btn.textContent=submitText;
          var mapped=false;
          try{(err.details.validationError.fieldViolations||[]).forEach(function(v){
            (((v.data||{}).errors)||[]).forEach(function(x){var t=String(x.errorPath||'').split('/')[0];if(inputs[t]){inputs[t].err.textContent='Проверьте это поле';mapped=true}});
          })}catch(_){}
          formErr.textContent=mapped?'Исправьте отмеченные поля и отправьте ещё раз.':'Не удалось отправить заявку. Проверьте интернет и попробуйте ещё раз или напишите нам в Telegram @visa_china_msc.';
        });
    });
  }

  call('/form-schema-service/v4/forms/'+FORM_ID,{})
    .then(function(j){render(j.form)})
    .catch(function(){root.innerHTML='';root.appendChild(el('p',{'class':'form-err'},'Форма временно недоступна. Напишите нам в Telegram @visa_china_msc.'))});
})();
