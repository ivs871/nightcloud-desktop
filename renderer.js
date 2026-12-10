const buttons = [...document.querySelectorAll('[data-page]')];
buttons.forEach(b => b.addEventListener('click', () => {buttons.forEach(x => x.classList.toggle('active', x===b));window.nightcloud.command('page',b.dataset.page);}));
document.querySelectorAll('[data-cmd]').forEach(b=>b.addEventListener('click',()=>window.nightcloud.command(b.dataset.cmd)));
document.getElementById('search').addEventListener('submit',e=>{e.preventDefault();const q=document.getElementById('query').value.trim();if(q){buttons.forEach(x=>x.classList.remove('active'));window.nightcloud.command('search',q);}});
window.nightcloud.onStatus(status=>document.getElementById('status').textContent=status);
