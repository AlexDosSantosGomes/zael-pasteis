const data=[
{id:1,name:"Pastel de Carne",cat:"Pastéis",desc:"Carne moída refogada com temperos.",price:20,emoji:"🥟",active:true},
{id:2,name:"Pastel de Queijo",cat:"Pastéis",desc:"Queijo mussarela ou queijo prato derretido.",price:20,emoji:"🧀",active:true},
{id:3,name:"Pastel de Pizza",cat:"Pastéis",desc:"Mussarela, tomate e orégano.",price:20,emoji:"🍕",active:true},
{id:4,name:"Pastel de Frango",cat:"Pastéis",desc:"Frango desfiado temperado.",price:20,emoji:"🥟",active:true},
{id:5,name:"Pastel de Bauru",cat:"Pastéis",desc:"Presunto, queijo, tomate e orégano.",price:20,emoji:"🥪",active:true},
{id:6,name:"Pastel de Calabresa",cat:"Pastéis",desc:"Linguiça calabresa com cebola.",price:20,emoji:"🥟",active:true},
{id:7,name:"Pastel de Palmito",cat:"Pastéis",desc:"Palmito picado refogado em molho cremoso.",price:20,emoji:"🥟",active:true}
];
let category="Todos",cart={},tab="products",orders=[],nextOrder=1001,searchTerm="";
const STORAGE_KEY="zael-pasteis-demo-v1";
function loadDemoState(){
 try{
  const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||"null");
  if(saved){
   if(Array.isArray(saved.products))data.splice(0,data.length,...saved.products);
   if(Array.isArray(saved.orders))orders=saved.orders;
   if(Number.isFinite(saved.nextOrder))nextOrder=saved.nextOrder;
  }
 }catch(error){console.warn("Não foi possível carregar os dados locais do Zael.",error)}
}
function saveDemoState(){
 try{localStorage.setItem(STORAGE_KEY,JSON.stringify({products:data,orders,nextOrder}))}
 catch(error){alert("Não foi possível salvar neste navegador. Verifique o espaço disponível.")}
}
const $=s=>document.querySelector(s), money=n=>n.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderShop(){
 const cats=["Todos",...new Set(data.filter(p=>p.active).map(p=>p.cat))];
 $("#cats").innerHTML=cats.map(c=>`<button class="cat ${category===c?"active":""}" data-cat="${c}">${c}</button>`).join("");
 document.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{category=b.dataset.cat;renderShop()});
 const visible=data.filter(p=>p.active&&(category==="Todos"||p.cat===category)&&(`${p.name} ${p.desc}`.toLowerCase().includes(searchTerm)));
 $("#menuResult").textContent=`${visible.length} ${visible.length===1?"produto encontrado":"produtos encontrados"}`;
 $("#items").innerHTML=visible.map(p=>`<article class="product"><div class="photo">${p.emoji||"🥟"}</div><div class="pbody"><h3>${esc(p.name)}</h3><p>${esc(p.desc||"")}</p><div class="pfoot">${money(p.price)}<button class="add" data-add="${p.id}">+</button></div></div></article>`).join("")||"<p>Nenhum produto disponível nesta categoria.</p>";
 document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{cart[b.dataset.add]=(cart[b.dataset.add]||0)+1;updateCart()});
}
function cartTotal(){let q=0,t=0;Object.entries(cart).forEach(([id,n])=>{const p=data.find(x=>x.id==id);if(p){q+=n;t+=p.price*n}});return{q,t}}
function updateCart(){const t=cartTotal();$("#cartDock").classList.toggle("hide",!t.q);$("#qty").textContent=`${t.q} ${t.q===1?"item":"itens"}` ;$("#sum").textContent=money(t.t)}
function openCart(){
 const entries=Object.entries(cart).filter(([,n])=>n>0);
 $("#cartLines").innerHTML=entries.length?entries.map(([id,n])=>{let p=data.find(x=>x.id==id);return `<div class="cartline"><span><b>${esc(p.name)}</b><br>${money(p.price)}</span><span><button data-minus="${id}">−</button> ${n} <button data-plus="${id}">+</button></span></div>`}).join(""):"Seu carrinho está vazio.";
 document.querySelectorAll("[data-minus]").forEach(b=>b.onclick=()=>qty(b.dataset.minus,-1));
 document.querySelectorAll("[data-plus]").forEach(b=>b.onclick=()=>qty(b.dataset.plus,1));
 $("#cartSum").textContent=money(cartTotal().t);$("#cartModal").classList.remove("hide");
}
function qty(id,n){cart[id]=(cart[id]||0)+n;if(cart[id]<=0)delete cart[id];updateCart();openCart()}
function setupCheckout(){
 const form=$("#checkout");
 const labels=form.querySelectorAll("label");
 labels[0].innerHTML='Receber por<select id="orderType"><option value="Entrega">Entrega</option><option value="Retirada">Retirada</option></select>';
 labels[1].innerHTML='Seu nome<input id="customerName" required placeholder="Digite seu nome">';
 labels[2].innerHTML='Observação<input id="orderNotes" placeholder="Alguma orientação?">';
 const address=document.createElement("label");address.id="addressLabel";address.innerHTML='Endereço de entrega<input id="customerAddress" placeholder="Rua, número e bairro">';
 const payment=document.createElement("label");payment.innerHTML='Forma de pagamento<select id="paymentMethod"><option>Pix</option><option>Dinheiro</option><option>Cartão</option></select>';
 const phone=document.createElement("label");phone.innerHTML='Telefone para contato<input id="customerPhone" inputmode="tel" placeholder="(00) 00000-0000">';
 form.insertBefore(address,labels[1]);form.insertBefore(phone,labels[1]);form.insertBefore(payment,form.querySelector("button"));
 $("#orderType").onchange=()=>{const delivery=$("#orderType").value==="Entrega";$("#addressLabel").classList.toggle("hide",!delivery);$("#customerAddress").required=delivery};
 $("#orderType").dispatchEvent(new Event("change"));
}
$("#menuSearch").oninput=e=>{searchTerm=e.target.value.trim().toLowerCase();renderShop()};\n$("#cartOpen").onclick=openCart;$("#cartClose").onclick=()=>$("#cartModal").classList.add("hide");
$("#checkout").onsubmit=e=>{
 e.preventDefault();const total=cartTotal();if(!total.q){alert("Adicione pelo menos um produto ao pedido.");return}
 const type=$("#orderType").value,address=$("#customerAddress").value.trim();
 if(type==="Entrega"&&!address){alert("Informe o endereço para entrega.");return}
 const order={id:nextOrder++,name:$("#customerName").value.trim(),phone:$("#customerPhone").value.trim(),type,address,payment:$("#paymentMethod").value,notes:$("#orderNotes").value.trim(),items:Object.entries(cart).map(([id,q])=>{const p=data.find(x=>x.id==id);return{name:p.name,quantity:q,price:p.price}}),total:total.t,status:"Novo",createdAt:new Date().toLocaleString("pt-BR")};
 orders.unshift(order);saveDemoState();cart={};updateCart();$("#cartModal").classList.add("hide");
 alert(`Pedido de demonstração #${order.id} criado!\nModalidade: ${type}\nTotal: ${money(order.total)}\n\nEste pedido existe somente nesta sessão do navegador.`);
};
$("#adminOpen").onclick=()=>{$("#shop").classList.add("hide");$("#cartDock").classList.add("hide");$("#admin").classList.remove("hide");renderPanel();window.scrollTo(0,0)};
$("#shopBack").onclick=()=>{$("#admin").classList.add("hide");$("#shop").classList.remove("hide");updateCart();window.scrollTo(0,0)};
$("#tabs").onclick=e=>{const b=e.target.closest("[data-tab]");if(!b)return;tab=b.dataset.tab;document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("selected",x===b));renderPanel()};
function renderPanel(){
 $("#prodCount").textContent=data.length;$("#ordersCount").textContent=orders.length;$("#salesTotal").textContent=money(orders.reduce((sum,o)=>sum+o.total,0));const p=$("#panel");
 if(tab==="products"){
  p.innerHTML=`<div class="paneltop"><div><label>CATÁLOGO</label><h2>Produtos</h2></div><button class="blackbtn" id="newProduct">+ Novo produto</button></div>`+data.map(x=>`<div class="rowitem"><span><b>${esc(x.name)}</b><small>${x.cat} · ${money(x.price)} · ${x.active?"Ativo":"Desativado"}</small></span><span class="actions"><button class="smallbtn" data-edit="${x.id}">Editar</button><button class="smallbtn" data-toggle="${x.id}">${x.active?"Desativar":"Ativar"}</button></span></div>`).join("");
  $("#newProduct").onclick=()=>editProduct();document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editProduct(Number(b.dataset.edit)));
  document.querySelectorAll("[data-toggle]").forEach(b=>b.onclick=()=>{let x=data.find(v=>v.id==b.dataset.toggle);x.active=!x.active;saveDemoState();renderPanel();renderShop()});
 }else if(tab==="orders"){
  p.innerHTML=`<div class="paneltop"><div><label>ACOMPANHAMENTO</label><h2>Pedidos (${orders.length})</h2></div><span class="fine">Pedidos criados nesta sessão</span></div>`+(orders.length?orders.map(o=>`<article class="order-card"><div class="order-head"><div><b>Pedido #${o.id} · ${esc(o.name)}</b><small>${o.createdAt} · ${o.type}</small></div><span class="status">${o.status}</span></div><div class="order-info">${o.items.map(i=>`<div>${i.quantity}× ${esc(i.name)} <span>${money(i.price*i.quantity)}</span></div>`).join("")}<p><b>Total: ${money(o.total)}</b></p><small>Pagamento: ${esc(o.payment)} · ${esc(o.phone||"Sem telefone")}</small>${o.type==="Entrega"?`<small>Endereço: ${esc(o.address)}</small>`:""}${o.notes?`<small>Obs.: ${esc(o.notes)}</small>`:""}</div><div class="actions order-actions"><select data-status="${o.id}">${["Novo","Aceito","Em preparo","Pronto","Saiu para entrega","Disponível para retirada","Entregue","Retirado","Cancelado"].map(s=>`<option ${s===o.status?"selected":""}>${s}</option>`).join("")}</select><button class="smallbtn dark" data-print="${o.id}">Imprimir comanda</button></div></article>`).join(""):"<p class='fine'>Ainda não há pedidos nesta sessão. Faça um pedido pelo cardápio para testar o fluxo.</p>");
  document.querySelectorAll("[data-status]").forEach(s=>s.onchange=()=>{const o=orders.find(x=>x.id==s.dataset.status);o.status=s.value;saveDemoState();renderPanel()});
  document.querySelectorAll("[data-print]").forEach(b=>b.onclick=()=>printOrder(Number(b.dataset.print)));
 }else if(tab==="stock"){
  p.innerHTML=`<label>CONTROLE INTERNO</label><h2>Estoque</h2><p class="fine">Estrutura demonstrativa. A baixa automática e o controle real serão implementados após definir os ingredientes e receitas.</p>`+data.slice(0,5).map((x,i)=>`<div class="rowitem"><span><b>${esc(x.name)}</b><small>Quantidade fictícia</small></span><b>${[18,7,12,4,21][i]} un.</b></div>`).join("");
 }else if(tab==="cash"){
  const paid=orders.filter(o=>["Entregue","Retirado"].includes(o.status));const sum=m=>paid.filter(o=>o.payment===m).reduce((a,o)=>a+o.total,0);
  p.innerHTML=`<label>RESUMO FINANCEIRO</label><h2>Financeiro da demonstração</h2><p class="fine">Considera somente pedidos marcados como Entregue ou Retirado nesta sessão.</p><div class="stats"><article><small>Dinheiro</small><b>${money(sum("Dinheiro"))}</b></article><article><small>Pix</small><b>${money(sum("Pix"))}</b></article><article><small>Cartão</small><b>${money(sum("Cartão"))}</b></article></div><div class="rowitem"><span><b>Total recebido na demonstração</b></span><b>${money(paid.reduce((a,o)=>a+o.total,0))}</b></div>`;
 }else{
  p.innerHTML=`<label>DADOS DA LOJA</label><h2>Configurações</h2><div class="rowitem"><span><b>Nome da loja</b><small>Zael Pastéis</small></span></div><div class="rowitem"><span><b>Identidade visual</b><small>Preto e branco</small></span></div><div class="rowitem"><span><b>Banco de dados</b><small>Ainda não conectado — segunda conta Supabase</small></span></div><div class="rowitem"><span><b>Segurança</b><small>Autenticação de funcionários ainda não implementada</small></span></div><div class="rowitem"><span><b>Publicação</b><small>Desativada até sua aprovação</small></span></div>`;
 }
}
function printOrder(id){
 const o=orders.find(x=>x.id===id);if(!o)return;
 const w=window.open("","_blank","width=420,height=650");if(!w){alert("Permita a abertura de janelas para imprimir a comanda.");return}
 w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Comanda #${o.id}</title><style>body{font:14px Arial;margin:18px;color:#000}h1{text-align:center;font-size:20px}hr{border:0;border-top:1px dashed #000;margin:12px 0}.line{display:flex;justify-content:space-between;margin:8px 0}.muted{font-size:12px}</style></head><body><h1>ZAEL PASTÉIS</h1><center>COMANDA DE DEMONSTRAÇÃO</center><hr><b>PEDIDO #${o.id}</b><p>${esc(o.createdAt)}</p><p><b>${esc(o.name)}</b></p><p>${esc(o.type)} · ${esc(o.payment)}</p>${o.type==="Entrega"?`<p>Endereço: ${esc(o.address)}</p>`:""}<hr>${o.items.map(i=>`<div class="line"><span>${i.quantity}x ${esc(i.name)}</span><b>${money(i.price*i.quantity)}</b></div>`).join("")}<hr><div class="line"><b>TOTAL</b><b>${money(o.total)}</b></div><p>Observação: ${esc(o.notes||"—")}</p><hr><center class="muted">Prévia — não é pedido real</center><script>window.onload=()=>window.print()<\/script></body></html>`);
 w.document.close();
}
function editProduct(id){
 const x=data.find(v=>v.id===id);$("#productForm").reset();$("#pid").value=x?.id||"";$("#formTitle").textContent=x?"Editar produto":"Novo produto";
 if(x){$("#pname").value=x.name;$("#pcat").value=x.cat;$("#pdesc").value=x.desc;$("#pprice").value=x.price;$("#pemoji").value=x.emoji}
 $("#modal").classList.remove("hide");
}
$("#modalClose").onclick=()=>$("#modal").classList.add("hide");
$("#productForm").onsubmit=e=>{e.preventDefault();let id=$("#pid").value;let obj={name:$("#pname").value.trim(),cat:$("#pcat").value,desc:$("#pdesc").value.trim(),price:Number($("#pprice").value),emoji:$("#pemoji").value||"🥟",active:true};if(id)Object.assign(data.find(x=>x.id==id),obj);else data.push({id:Math.max(...data.map(x=>x.id))+1,...obj});$("#modal").classList.add("hide");saveDemoState();renderPanel();renderShop()};
loadDemoState();setupCheckout();renderShop();updateCart();