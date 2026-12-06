let data=[], categories=[], category="Todos", cart={}, tab="products", orders=[], nextOrder=1001, searchTerm="";
const $=s=>document.querySelector(s);
const money=n=>Number(n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderShop(){
 const cats=["Todos"].concat(categories.filter(c=>c.is_active).map(c=>c.name));
 $("#cats").innerHTML=cats.map(c=>'<button class="cat '+(category===c?"active":"")+'" data-cat="'+esc(c)+'">'+esc(c)+'</button>').join("");
 document.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{category=b.dataset.cat;renderShop()});
 const visible=data.filter(p=>p.active&&(category==="Todos"||p.cat===category)&&((p.name+" "+(p.description||"")).toLowerCase().includes(searchTerm)));
 $("#menuResult").textContent=visible.length+" "+(visible.length===1?"produto encontrado":"produtos encontrados");
 $("#items").innerHTML=visible.map(p=>'<article class="product"><div class="photo">'+(p.image_url?'<img src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'" loading="lazy">':"🥟")+'</div><div class="pbody"><h3>'+esc(p.name)+'</h3><p>'+esc(p.description||"")+'</p><div class="pfoot">'+money(p.price)+'<button class="add" data-add="'+p.id+'">+</button></div></div></article>').join("")||"<p>Nenhum produto disponível nesta categoria.</p>";
 document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{cart[b.dataset.add]=(cart[b.dataset.add]||0)+1;updateCart()});
}
async function loadCatalog(){
 const [cr,pr]=await Promise.all([
  window.zaelSupabase.from("categories").select("id,name,sort_order,is_active").eq("is_active",true).order("sort_order"),
  window.zaelSupabase.from("products").select("id,category_id,name,description,image_url,price,is_available,sort_order").eq("is_available",true).order("sort_order")
 ]);
 if(cr.error||pr.error){console.error(cr.error||pr.error);$("#items").innerHTML="<p>Não foi possível carregar o cardápio agora. Tente novamente.</p>";return}
 categories=cr.data||[];
 const map=new Map(categories.map(c=>[c.id,c.name]));
 data=(pr.data||[]).map(p=>({...p,cat:map.get(p.category_id)||"Outros",active:p.is_available}));
 if(category!=="Todos"&&!categories.some(c=>c.name===category))category="Todos";
 renderShop();updateCart();
}
window.zaelLoadProducts=async function(){
 const [cr,pr]=await Promise.all([
  window.zaelSupabase.from("categories").select("id,name,sort_order,is_active").order("sort_order"),
  window.zaelSupabase.from("products").select("id,category_id,name,description,image_url,price,is_available,sort_order").order("sort_order")
 ]);
 if(cr.error||pr.error){alert("Não foi possível consultar o catálogo no banco.");return}
 categories=cr.data||[];
 const map=new Map(categories.map(c=>[c.id,c.name]));
 data=(pr.data||[]).map(p=>({...p,cat:map.get(p.category_id)||"Sem categoria",active:p.is_available}));
 renderShop();renderPanel();
};
function cartTotal(){let q=0,t=0;Object.entries(cart).forEach(([id,n])=>{const p=data.find(x=>x.id===id);if(p){q+=n;t+=Number(p.price)*n}});return{q,t}}
function updateCart(){const t=cartTotal();$("#cartDock").classList.toggle("hide",!t.q);$("#qty").textContent=t.q+" "+(t.q===1?"item":"itens");$("#sum").textContent=money(t.t)}
function openCart(){
 const entries=Object.entries(cart).filter(([,n])=>n>0);
 $("#cartLines").innerHTML=entries.length?entries.map(([id,n])=>{const p=data.find(x=>x.id===id);return '<div class="cartline"><span><b>'+esc(p.name)+'</b><br>'+money(p.price)+'</span><span><button data-minus="'+id+'">−</button> '+n+' <button data-plus="'+id+'">+</button></span></div>'}).join(""):"Seu carrinho está vazio.";
 document.querySelectorAll("[data-minus]").forEach(b=>b.onclick=()=>qty(b.dataset.minus,-1));
 document.querySelectorAll("[data-plus]").forEach(b=>b.onclick=()=>qty(b.dataset.plus,1));
 $("#cartSum").textContent=money(cartTotal().t);$("#cartModal").classList.remove("hide");
}
function qty(id,n){cart[id]=(cart[id]||0)+n;if(cart[id]<=0)delete cart[id];updateCart();openCart()}
function setupCheckout(){
 const form=$("#checkout"), labels=form.querySelectorAll("label");
 labels[0].innerHTML='Modalidade<input value="Entrega" readonly aria-readonly="true">';
 labels[1].innerHTML='Seu nome<input id="customerName" required placeholder="Digite seu nome">';
 labels[2].innerHTML='Observação<input id="orderNotes" placeholder="Alguma orientação?">';
 const address=document.createElement("label");address.id="addressLabel";address.innerHTML='Endereço de entrega<input id="customerAddress" placeholder="Rua, número e bairro" required>';
 const payment=document.createElement("label");payment.innerHTML='Forma de pagamento<select id="paymentMethod"><option>Pix</option><option>Dinheiro</option><option>Cartão</option></select>';
 const phone=document.createElement("label");phone.innerHTML='Telefone para contato<input id="customerPhone" inputmode="tel" placeholder="(00) 00000-0000">';
 form.insertBefore(address,labels[1]);form.insertBefore(phone,labels[1]);form.insertBefore(payment,form.querySelector("button"));
}
$("#menuSearch").oninput=e=>{searchTerm=e.target.value.trim().toLowerCase();renderShop()};
$("#cartOpen").onclick=openCart;$("#cartClose").onclick=()=>$("#cartModal").classList.add("hide");
$("#checkout").onsubmit=e=>{
 e.preventDefault();const total=cartTotal();if(!total.q){alert("Adicione pelo menos um produto ao pedido.");return}
 const address=$("#customerAddress").value.trim();if(!address){alert("Informe o endereço para entrega.");return}
 const order={id:nextOrder++,name:$("#customerName").value.trim(),phone:$("#customerPhone").value.trim(),type:"Entrega",address,payment:$("#paymentMethod").value,notes:$("#orderNotes").value.trim(),items:Object.entries(cart).map(([id,q])=>{const p=data.find(x=>x.id===id);return{name:p.name,quantity:q,price:Number(p.price)}}),total:total.t,status:"Novo",createdAt:new Date().toLocaleString("pt-BR")};
 orders.unshift(order);cart={};updateCart();$("#cartModal").classList.add("hide");
 alert("Pedido de demonstração #"+order.id+" criado. Ainda não foi enviado à loja.");
};
$("#shopBack").onclick=()=>{$("#admin").classList.add("hide");$("#shop").classList.remove("hide");updateCart();window.scrollTo(0,0)};
$("#tabs").onclick=e=>{const b=e.target.closest("[data-tab]");if(!b)return;tab=b.dataset.tab;document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("selected",x===b));renderPanel()};
function renderPanel(){
 $("#prodCount").textContent=data.length;$("#ordersCount").textContent=orders.length;$("#salesTotal").textContent=money(orders.reduce((s,o)=>s+o.total,0));
 const p=$("#panel");
 if(tab==="products"){
  p.innerHTML='<div class="paneltop"><div><label>CATÁLOGO</label><h2>Produtos</h2></div><button class="blackbtn" id="newProduct">+ Novo produto</button></div>'+data.map(x=>'<div class="rowitem"><span><b>'+esc(x.name)+'</b><small>'+esc(x.cat)+' · '+money(x.price)+' · '+(x.active?"Disponível":"Indisponível")+'</small></span><span class="actions"><button class="smallbtn" data-edit="'+x.id+'">Editar</button><button class="smallbtn" data-toggle="'+x.id+'">'+(x.active?"Desativar":"Ativar")+'</button></span></div>').join("")||"<p class='fine'>Nenhum produto cadastrado. Use Novo produto para começar.</p>";
  $("#newProduct").onclick=()=>editProduct();
  document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editProduct(b.dataset.edit));
  document.querySelectorAll("[data-toggle]").forEach(b=>b.onclick=async()=>{const x=data.find(v=>v.id===b.dataset.toggle);if(!x)return;const {error}=await window.zaelSupabase.from("products").update({is_available:!x.active}).eq("id",x.id);if(error){alert("Não foi possível atualizar a disponibilidade.");return}await window.zaelLoadProducts()});
 }else if(tab==="orders"){
  p.innerHTML='<div class="paneltop"><div><label>ACOMPANHAMENTO</label><h2>Pedidos ('+orders.length+')</h2></div><span class="fine">Pedidos ainda não conectados ao banco</span></div><p class="fine">O checkout está em demonstração e não recebe pedidos reais.</p>';
 }else if(tab==="stock"){
  p.innerHTML='<label>CONTROLE INTERNO</label><h2>Estoque</h2><p class="fine">O módulo será conectado após cadastro dos ingredientes e receitas.</p>';
 }else if(tab==="cash"){
  p.innerHTML='<label>FINANCEIRO</label><h2>Financeiro</h2><p class="fine">O fechamento será conectado depois que os pedidos reais estiverem ativos.</p>';
 }else{
  p.innerHTML='<label>DADOS DA LOJA</label><h2>Configurações</h2><div class="rowitem"><span><b>Nome da loja</b><small>Zael Pastéis</small></span></div><div class="rowitem"><span><b>Operação</b><small>Somente delivery</small></span></div><div class="rowitem"><span><b>Banco de dados</b><small>Supabase Zael conectado</small></span></div><div class="rowitem"><span><b>Publicação</b><small>Desativada até aprovação</small></span></div>';
 }
}
function editProduct(id){
 const x=data.find(v=>v.id===id);$("#productForm").reset();$("#pid").value=x?.id||"";$("#formTitle").textContent=x?"Editar produto":"Novo produto";
 $("#pcat").innerHTML=categories.map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join("");
 if(x){$("#pname").value=x.name;$("#pcat").value=x.category_id||"";$("#pdesc").value=x.description||"";$("#pprice").value=x.price;$("#pemoji").value=x.image_url||""}
 $("#modal").classList.remove("hide");
}
$("#modalClose").onclick=()=>$("#modal").classList.add("hide");
$("#productForm").onsubmit=async e=>{
 e.preventDefault();
 const id=$("#pid").value;
 const payload={name:$("#pname").value.trim(),category_id:$("#pcat").value||null,description:$("#pdesc").value.trim(),price:Number($("#pprice").value),image_url:$("#pemoji").value.trim()||null,is_available:true};
 if(!payload.name||!Number.isFinite(payload.price)||payload.price<=0){alert("Informe nome e preço válido.");return}
 const result=id?await window.zaelSupabase.from("products").update(payload).eq("id",id):await window.zaelSupabase.from("products").insert(payload);
 if(result.error){alert("Não foi possível salvar o produto no banco. Confira os dados.");return}
 $("#modal").classList.add("hide");await window.zaelLoadProducts();
};
setupCheckout();loadCatalog();