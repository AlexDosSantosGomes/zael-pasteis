const data=[
{id:1,name:"Pastel de Carne",cat:"Pastéis",desc:"Carne temperada e cebola.",price:12,emoji:"🥟",active:true},
{id:2,name:"Pastel de Queijo",cat:"Pastéis",desc:"Queijo derretido e massa crocante.",price:11,emoji:"🧀",active:true},
{id:3,name:"Pastel Pizza",cat:"Pastéis",desc:"Queijo, presunto, tomate e orégano.",price:13,emoji:"🍕",active:true},
{id:4,name:"Pastel de Frango",cat:"Pastéis",desc:"Frango desfiado bem temperado.",price:12,emoji:"🥟",active:true},
{id:5,name:"Pastel Especial",cat:"Pastéis",desc:"Uma combinação especial da casa.",price:16,emoji:"✨",active:true},
{id:6,name:"Mini Pastéis",cat:"Porções",desc:"Porção para compartilhar.",price:20,emoji:"🍽️",active:true},
{id:7,name:"Caldo de Cana",cat:"Bebidas",desc:"Geladinho para acompanhar.",price:7,emoji:"🥤",active:true},
{id:8,name:"Refrigerante Lata",cat:"Bebidas",desc:"Lata 350 ml.",price:6,emoji:"🥫",active:true},
{id:9,name:"Água Mineral",cat:"Bebidas",desc:"Água 500 ml.",price:4,emoji:"💧",active:true}
];
let category="Todos",cart={},tab="products";
const $=s=>document.querySelector(s), money=n=>n.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
function renderShop(){
 const cats=["Todos","Pastéis","Porções","Bebidas","Doces"];
 $("#cats").innerHTML=cats.map(c=>`<button class="cat ${category===c?"active":""}" data-cat="${c}">${c}</button>`).join("");
 document.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{category=b.dataset.cat;renderShop()});
 const visible=data.filter(p=>p.active&&(category==="Todos"||p.cat===category));
 $("#items").innerHTML=visible.map(p=>`<article class="product"><div class="photo">${p.emoji||"🥟"}</div><div class="pbody"><h3>${esc(p.name)}</h3><p>${esc(p.desc||"")}</p><div class="pfoot">${money(p.price)}<button class="add" data-add="${p.id}">+</button></div></div></article>`).join("")||"<p>Nenhum produto disponível nesta categoria.</p>";
 document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{cart[b.dataset.add]=(cart[b.dataset.add]||0)+1;updateCart()});
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function cartTotal(){let q=0,t=0;Object.entries(cart).forEach(([id,n])=>{const p=data.find(x=>x.id==id);if(p){q+=n;t+=p.price*n}});return{q,t}}
function updateCart(){const t=cartTotal();$("#cartDock").classList.toggle("hide",!t.q);$("#qty").textContent=`${t.q} ${t.q===1?"item":"itens"}`;$("#sum").textContent=money(t.t)}
function openCart(){const entries=Object.entries(cart).filter(([,n])=>n>0);$("#cartLines").innerHTML=entries.length?entries.map(([id,n])=>{let p=data.find(x=>x.id==id);return `<div class="cartline"><span><b>${esc(p.name)}</b><br>${money(p.price)}</span><span><button data-minus="${id}">−</button> ${n} <button data-plus="${id}">+</button></span></div>`}).join(""):"Seu carrinho está vazio.";document.querySelectorAll("[data-minus]").forEach(b=>b.onclick=()=>qty(b.dataset.minus,-1));document.querySelectorAll("[data-plus]").forEach(b=>b.onclick=()=>qty(b.dataset.plus,1));$("#cartSum").textContent=money(cartTotal().t);$("#cartModal").classList.remove("hide")}
function qty(id,n){cart[id]=(cart[id]||0)+n;if(cart[id]<=0)delete cart[id];updateCart();openCart()}
$("#cartOpen").onclick=openCart;$("#cartClose").onclick=()=>$("#cartModal").classList.add("hide");
$("#checkout").onsubmit=e=>{e.preventDefault();alert("Esta é uma demonstração. O envio real de pedidos será ativado depois da conexão com o banco Zael.")};
$("#adminOpen").onclick=()=>{ $("#shop").classList.add("hide");$("#cartDock").classList.add("hide");$("#admin").classList.remove("hide");renderPanel();window.scrollTo(0,0)};
$("#shopBack").onclick=()=>{$("#admin").classList.add("hide");$("#shop").classList.remove("hide");updateCart();window.scrollTo(0,0)};
$("#tabs").onclick=e=>{const b=e.target.closest("[data-tab]");if(!b)return;tab=b.dataset.tab;document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("selected",x===b));renderPanel()};
function renderPanel(){
 $("#prodCount").textContent=data.length;
 const p=$("#panel");
 if(tab==="products"){p.innerHTML=`<div class="paneltop"><div><label>CATÁLOGO</label><h2>Produtos</h2></div><button class="blackbtn" id="newProduct">+ Novo produto</button></div>`+data.map(x=>`<div class="rowitem"><span><b>${esc(x.name)}</b><small>${x.cat} · ${money(x.price)} · ${x.active?"Ativo":"Desativado"}</small></span><span class="actions"><button class="smallbtn" data-edit="${x.id}">Editar</button><button class="smallbtn" data-toggle="${x.id}">${x.active?"Desativar":"Ativar"}</button></span></div>`).join("");$("#newProduct").onclick=()=>editProduct();document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editProduct(Number(b.dataset.edit)));document.querySelectorAll("[data-toggle]").forEach(b=>b.onclick=()=>{let x=data.find(v=>v.id==b.dataset.toggle);x.active=!x.active;renderPanel();renderShop()})}
 else if(tab==="orders"){p.innerHTML=`<label>ACOMPANHAMENTO</label><h2>Pedidos</h2><p class="fine">Pedidos ilustrativos para definir o fluxo do painel.</p>`+[{id:104,name:"Camila",type:"Entrega",items:"2 pastéis · 1 caldo",total:31,status:"Novo"},{id:103,name:"Rafael",type:"Retirada",items:"1 pastel especial",total:16,status:"Aceito"},{id:102,name:"Bruna",type:"Entrega",items:"3 pastéis",total:36,status:"Em preparo"}].map(o=>`<div class="rowitem"><span><b>#${o.id} · ${o.name}</b><small>${o.type} · ${o.items} · ${money(o.total)}</small></span><span class="status">${o.status}</span></div>`).join("")}
 else if(tab==="stock"){p.innerHTML=`<label>CONTROLE INTERNO</label><h2>Estoque</h2><p class="fine">Estrutura planejada para acompanhar quantidade e alertas. Valores abaixo são exemplos.</p>`+data.slice(0,5).map((x,i)=>`<div class="rowitem"><span><b>${x.name}</b><small>Estoque demonstrativo</small></span><b>${[18,7,12,4,21][i]} un.</b></div>`).join("")}
 else if(tab==="cash"){p.innerHTML=`<label>RESUMO FINANCEIRO</label><h2>Fechamento de caixa</h2><div class="stats"><article><small>Dinheiro</small><b>R$ 120,00</b></article><article><small>Pix</small><b>R$ 98,00</b></article><article><small>Cartão</small><b>R$ 68,00</b></article></div><p class="fine">Totais fictícios, apenas para visualizar a organização do financeiro.</p>`}
 else {p.innerHTML=`<label>DADOS DA LOJA</label><h2>Configurações</h2><div class="rowitem"><span><b>Nome da loja</b><small>Zael Pastéis</small></span></div><div class="rowitem"><span><b>Identidade visual</b><small>Preto e branco</small></span></div><div class="rowitem"><span><b>Banco de dados</b><small>Ainda não conectado — segunda conta Supabase</small></span></div><div class="rowitem"><span><b>Publicação</b><small>Desativada até sua aprovação</small></span></div>`}
}
function editProduct(id){const x=data.find(v=>v.id===id);$("#productForm").reset();$("#pid").value=x?.id||"";$("#formTitle").textContent=x?"Editar produto":"Novo produto";if(x){$("#pname").value=x.name;$("#pcat").value=x.cat;$("#pdesc").value=x.desc;$("#pprice").value=x.price;$("#pemoji").value=x.emoji}$("#modal").classList.remove("hide")}
$("#modalClose").onclick=()=>$("#modal").classList.add("hide");
$("#productForm").onsubmit=e=>{e.preventDefault();let id=$("#pid").value;let obj={name:$("#pname").value.trim(),cat:$("#pcat").value,desc:$("#pdesc").value.trim(),price:Number($("#pprice").value),emoji:$("#pemoji").value||"🥟",active:true};if(id)Object.assign(data.find(x=>x.id==id),obj);else data.push({id:Math.max(...data.map(x=>x.id))+1,...obj});$("#modal").classList.add("hide");renderPanel();renderShop()};
renderShop();updateCart();