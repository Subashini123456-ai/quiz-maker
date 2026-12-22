(function(){
var mem={};
function load(k,d){try{var v=localStorage.getItem(k);if(v)return JSON.parse(v)}catch(e){}return mem[k]!==undefined?mem[k]:d}
function save(k,v){mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}

var seed=[
 {id:'s1',title:'Web Basics',author:'QuizNest',questions:[
  {q:'What does HTML stand for?',o:['HyperText Markup Language','High Text Machine Language','Hyperlinks and Text Markup','Home Tool Markup Language'],c:0},
  {q:'Which CSS property changes text colour?',o:['font-style','color','text-size','background'],c:1},
  {q:'Which language adds interactivity to web pages?',o:['CSS','SQL','JavaScript','XML'],c:2}]},
 {id:'s2',title:'Healthy Habits',author:'QuizNest',questions:[
  {q:'How much daily exercise do adults need at minimum?',o:['5 minutes','30 minutes','3 hours','None'],c:1},
  {q:'Which of these is a good source of potassium?',o:['Banana','Soda','Candy','Butter'],c:0}]}
];
var users=load('qn_users',[]),quizzes=load('qn_quizzes',null),results=load('qn_results',[]),session=load('qn_session',null);
if(!quizzes){quizzes=seed;save('qn_quizzes',quizzes)}

var app=document.getElementById('app'),nav=document.getElementById('nav'),view='home',ctx={};
function go(v,c){view=v;ctx=c||{};render();window.scrollTo(0,0)}
function me(){return users.find(function(u){return u.email===session})}
document.getElementById('logo').onclick=function(){go('home')};

function renderNav(){
  var u=me(),h='<button class="ghost" data-go="list">Quizzes</button>';
  if(u){h+='<button class="ghost" data-go="create">Create</button><button class="ghost" data-go="profile">Hi, '+esc(u.name.split(' ')[0])+'</button><button id="out">Logout</button>'}
  else h+='<button data-go="auth">Login / Register</button>';
  nav.innerHTML=h;
  nav.querySelectorAll('[data-go]').forEach(function(b){b.onclick=function(){go(b.dataset.go)}});
  var o=document.getElementById('out');if(o)o.onclick=function(){session=null;save('qn_session',null);go('home')};
}

function home(){
  var u=me();
  app.innerHTML='<div class="card center"><h1>Welcome'+(u?', '+esc(u.name.split(' ')[0]):'')+'! 👋</h1>'+
  '<p class="sub">Build your own multiple-choice quizzes, share them and get instant scores.</p>'+
  '<div class="row"><button class="btn" data-go="create">✏️ Create a Quiz</button><button class="btn ghost" data-go="list">🎯 Take a Quiz</button></div></div>';
}

function auth(){
  var mode=ctx.mode||'login';
  app.innerHTML='<div class="card"><div class="tabs"><button class="btn '+(mode==='login'?'':'ghost')+'" data-m="login">Login</button><button class="btn '+(mode==='register'?'':'ghost')+'" data-m="register">Register</button></div>'+
  '<form id="f" novalidate>'+(mode==='register'?'<label for="n">Full name</label><input type="text" id="n" autocomplete="name">':'')+
  '<label for="e">Email</label><input type="email" id="e" autocomplete="email">'+
  '<label for="p">Password</label><input type="password" id="p" autocomplete="'+(mode==='login'?'current-password':'new-password')+'">'+
  '<div id="m"></div><div class="row" style="justify-content:flex-start"><button class="btn" type="submit">'+(mode==='login'?'Login':'Create account')+'</button></div></form>'+
  '<p class="hint">Demo app: accounts are stored only in this browser.</p></div>';
  app.querySelectorAll('[data-m]').forEach(function(b){b.onclick=function(){go('auth',{mode:b.dataset.m,next:ctx.next})}});
  document.getElementById('f').onsubmit=function(ev){
    ev.preventDefault();
    var e=document.getElementById('e').value.trim().toLowerCase(),p=document.getElementById('p').value,m=document.getElementById('m');
    function bad(t){m.innerHTML='<div class="msg">'+t+'</div>'}
    if(!/^\S+@\S+\.\S+$/.test(e))return bad('Enter a valid email address.');
    if(p.length<6)return bad('Password must be at least 6 characters.');
    if(mode==='register'){
      var n=document.getElementById('n').value.trim();
      if(!n)return bad('Please enter your name.');
      if(users.some(function(u){return u.email===e}))return bad('That email is already registered.');
      users.push({name:n,email:e,pw:btoa(unescape(encodeURIComponent(p)))});save('qn_users',users);
    }else{
      var u=users.find(function(u){return u.email===e});
      if(!u||u.pw!==btoa(unescape(encodeURIComponent(p))))return bad('Incorrect email or password.');
    }
    session=e;save('qn_session',e);
    go(ctx.next||'home');
  };
}

function list(){
  var h='<div class="card"><h2>Available Quizzes</h2><p class="sub">Pick one and test yourself.</p><div class="list">';
  quizzes.forEach(function(q){
    var mine=session&&q.owner===session;
    h+='<div class="item"><div><b>'+esc(q.title)+'</b><small>'+q.questions.length+' questions · by '+esc(q.author)+'</small></div><div>'+
    '<button class="btn sm" data-take="'+q.id+'">Take quiz</button>'+(mine?' <button class="btn sm danger" data-del="'+q.id+'">Delete</button>':'')+'</div></div>';
  });
  app.innerHTML=h+'</div></div>';
  app.querySelectorAll('[data-take]').forEach(function(b){b.onclick=function(){go('take',{id:b.dataset.take,i:0,ans:[]})}});
  app.querySelectorAll('[data-del]').forEach(function(b){b.onclick=function(){
    if(b.dataset.arm){quizzes=quizzes.filter(function(q){return q.id!==b.dataset.del});save('qn_quizzes',quizzes);list()}
    else{b.dataset.arm=1;b.textContent='Tap again to confirm'}}});
}

function create(){
  if(!me())return go('auth',{mode:'login',next:'create'});
  var n=ctx.n||2;
  var h='<div class="card"><h2>Create a Quiz</h2><form id="f" novalidate><label for="t">Quiz title</label><input type="text" id="t" placeholder="e.g. World Capitals">';
  for(var i=0;i<n;i++){
    h+='<div class="qbox"><label for="q'+i+'">Question '+(i+1)+'</label><input type="text" id="q'+i+'">';
    for(var j=0;j<4;j++)h+='<div class="opt-row"><input type="radio" name="c'+i+'" value="'+j+'" '+(j===0?'checked':'')+' aria-label="Correct answer '+'ABCD'[j]+'"><input type="text" id="o'+i+'_'+j+'" placeholder="Option '+'ABCD'[j]+'"></div>';
    h+='<p class="hint">Select the radio button beside the correct answer.</p></div>';
  }
  h+='<div id="m"></div><div class="row" style="justify-content:flex-start"><button type="button" class="btn ghost" id="add">+ Add question</button><button type="submit" class="btn">Save quiz</button></div></form></div>';
  app.innerHTML=h;
  var snap={};
  function keep(){app.querySelectorAll('input[type=text]').forEach(function(x){snap[x.id]=x.value});for(var i=0;i<n;i++){var r=app.querySelector('input[name=c'+i+']:checked');if(r)snap['c'+i]=r.value}}
  if(ctx.snap){Object.keys(ctx.snap).forEach(function(k){var el=document.getElementById(k);if(el)el.value=ctx.snap[k];else if(k[0]==='c'){var r=app.querySelector('input[name='+k+'][value="'+ctx.snap[k]+'"]');if(r)r.checked=true}})}
  document.getElementById('add').onclick=function(){keep();go('create',{n:n+1,snap:snap})};
  document.getElementById('f').onsubmit=function(ev){
    ev.preventDefault();
    var m=document.getElementById('m'),t=document.getElementById('t').value.trim(),qs=[];
    function bad(x){m.innerHTML='<div class="msg">'+x+'</div>'}
    if(!t)return bad('Please give your quiz a title.');
    for(var i=0;i<n;i++){
      var q=document.getElementById('q'+i).value.trim(),o=[];
      for(var j=0;j<4;j++)o.push(document.getElementById('o'+i+'_'+j).value.trim());
      if(!q&&o.every(function(x){return!x}))continue;
      if(!q||o.some(function(x){return!x}))return bad('Question '+(i+1)+': fill in the question and all four options.');
      qs.push({q:q,o:o,c:+app.querySelector('input[name=c'+i+']:checked').value});
    }
    if(!qs.length)return bad('Add at least one complete question.');
    var u=me();quizzes.push({id:uid(),title:t,author:u.name,owner:u.email,questions:qs});save('qn_quizzes',quizzes);
    go('list');
  };
}

function take(){
  var q=quizzes.find(function(x){return x.id===ctx.id});
  if(!q)return go('list');
  var i=ctx.i,qq=q.questions[i],tot=q.questions.length,sel=ctx.ans[i];
  var h='<div class="card"><div class="bar"><i style="width:'+(i/tot*100)+'%"></i></div><div class="qno">Question '+(i+1)+'/'+tot+'</div><h2 class="qtext">'+esc(qq.q)+'</h2>';
  qq.o.forEach(function(o,j){h+='<button class="opt '+(sel===j?'sel':'')+'" data-j="'+j+'"><span class="k">'+'ABCD'[j]+'</span>'+esc(o)+'</button>'});
  h+='<div class="row" style="justify-content:space-between"><button class="btn ghost" id="prev" '+(i===0?'disabled style="visibility:hidden"':'')+'>Back</button><button class="btn" id="next" '+(sel===undefined?'disabled style="opacity:.5;cursor:not-allowed"':'')+'>'+(i===tot-1?'Finish':'Next')+'</button></div></div>';
  app.innerHTML=h;
  app.querySelectorAll('.opt').forEach(function(b){b.onclick=function(){ctx.ans[i]=+b.dataset.j;take()}});
  document.getElementById('prev').onclick=function(){ctx.i--;take()};
  document.getElementById('next').onclick=function(){
    if(ctx.ans[i]===undefined)return;
    if(i<tot-1){ctx.i++;take()}
    else{
      var s=0;q.questions.forEach(function(x,k){if(ctx.ans[k]===x.c)s++});
      if(session){results.push({email:session,quiz:q.title,score:s,total:tot,date:new Date().toLocaleDateString()});save('qn_results',results)}
      go('result',{id:q.id,ans:ctx.ans,score:s});
    }
  };
}

function result(){
  var q=quizzes.find(function(x){return x.id===ctx.id});if(!q)return go('list');
  var tot=q.questions.length,pct=Math.round(ctx.score/tot*100);
  var h='<div class="card"><div class="center"><p class="sub">You finished “'+esc(q.title)+'”</p><div class="score">'+ctx.score+' / '+tot+'</div><p class="sub">'+pct+'% — '+(pct>=80?'Excellent work! 🎉':pct>=50?'Good effort, keep going! 👍':'Keep practising! 💪')+'</p>'+
  (session?'':'<p class="hint">Log in next time to save your scores.</p>')+
  '<div class="row"><button class="btn" id="re">Retake</button><button class="btn ghost" id="ls">All quizzes</button></div></div><h2 style="margin-top:24px">Review</h2>';
  q.questions.forEach(function(x,k){
    var a=ctx.ans[k];
    h+='<div class="rev"><h3>'+(k+1)+'. '+esc(x.q)+'</h3>';
    x.o.forEach(function(o,j){
      var cls=j===x.c?'good':(j===a?'wrong':'');
      h+='<div class="opt '+cls+'" style="cursor:default"><span class="k">'+'ABCD'[j]+'</span>'+esc(o)+(j===x.c?' ✓':'')+(j===a&&j!==x.c?' ✗ (your answer)':'')+'</div>';
    });
    h+='</div>';
  });
  app.innerHTML=h+'</div>';
  document.getElementById('re').onclick=function(){go('take',{id:q.id,i:0,ans:[]})};
  document.getElementById('ls').onclick=function(){go('list')};
}

function profile(){
  var u=me();if(!u)return go('auth');
  var mine=results.filter(function(r){return r.email===u.email}).reverse();
  var h='<div class="card"><h2>My Scores</h2><p class="sub">'+esc(u.name)+' · '+esc(u.email)+'</p><div class="list">';
  if(!mine.length)h+='<p class="hint">No quizzes taken yet.</p>';
  mine.forEach(function(r){h+='<div class="item"><div><b>'+esc(r.quiz)+'</b><small>'+r.date+'</small></div><b>'+r.score+' / '+r.total+'</b></div>'});
  app.innerHTML=h+'</div></div>';
}

function render(){
  renderNav();
  ({home:home,auth:auth,list:list,create:create,take:take,result:result,profile:profile})[view]();
  app.querySelectorAll('[data-go]').forEach(function(b){b.onclick=function(){go(b.dataset.go)}});
}
render();
})();
