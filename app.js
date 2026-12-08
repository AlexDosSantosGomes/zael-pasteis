let data=[], categories=[], category="Todos", cart={}, tab="products", orders=[], nextOrder=1001, searchTerm="", storeOpen=false, storeSettings=null;
window.zaelCurrentRole=null;
const $=s=>document.querySelector(s);
const money=n=>Number(n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
// Ações visuais locais: não consultam nem gravam dados no Supabase.
function applyTheme(theme){
 document.body.classList.toggle("dark-theme",theme==="dark");
 const button=$("#themeToggle");
 if(button){button.setAttribute("aria-label",theme==="dark"?"Ativar modo claro":"Ativar modo escuro");button.title=theme==="dark"?"Ativar modo claro":"Ativar modo escuro";button.querySelector("span").textContent=theme==="dark"?"☀":"◐"}
}
try{applyTheme(localStorage.getItem("zael-theme")||"light")}catch{applyTheme("light")}
$("#themeToggle").onclick=()=>{
 const next=document.body.classList.contains("dark-theme")?"light":"dark";
 applyTheme(next);
 try{localStorage.setItem("zael-theme",next)}catch{}
};
$("#shareProfile").onclick=async()=>{
 const shareData={title:"Zael Pastéis",text:"Confira o cardápio da Zael Pastéis:",url:window.location.href};
 try{
  if(navigator.share) await navigator.share(shareData);
  else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(window.location.href);alert("Link do cardápio copiado!")}
  else window.prompt("Copie o link do cardápio:",window.location.href);
 }catch(error){if(error?.name!=="AbortError")alert("Não foi possível compartilhar agora.")}
};
function renderShop(){
 const cats=["Todos"].concat(categories.filter(c=>c.is_active).map(c=>c.name));
 $("#cats").innerHTML=cats.map(c=>'<button class="cat '+(category===c?"active":"")+'" data-cat="'+esc(c)+'">'+esc(c)+'</button>').join("");
 document.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{category=b.dataset.cat;renderShop()});
 const visible=data.filter(p=>p.active&&(category==="Todos"||p.cat===category)&&((p.name+" "+(p.description||"")).toLowerCase().includes(searchTerm)));
 $("#menuResult").textContent=visible.length+" "+(visible.length===1?"produto encontrado":"produtos encontrados");
 $("#items").innerHTML=visible.map(p=>'<article class="product"><div class="photo">'+(p.image_url?'<img src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'" loading="lazy">':"🥟")+'</div><div class="pbody"><h3>'+esc(p.name)+'</h3><p>'+esc(p.description||"")+'</p><div class="pfoot">'+money(p.price)+'<button class="add" data-add="'+p.id+'" '+(storeOpen?"":"disabled aria-label=\"Loja fechada\"")+'>+</button></div></div></article>').join("")||"<p>Nenhum produto disponível nesta categoria.</p>";
 document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{if(!storeOpen)return;cart[b.dataset.add]=(cart[b.dataset.add]||0)+1;updateCart()});
}
async function loadStoreStatus(){
 const {data,error}=await window.zaelSupabase.rpc("zael_public_store_status");
 if(error||!data){storeOpen=false;storeSettings=null;renderShop();updateCart();return}
 storeSettings=data;storeOpen=Boolean(data.is_open);
 const notice=$("#storeNotice");
 if(notice){
  notice.classList.toggle("is-open",storeOpen);
  notice.innerHTML='<b>'+(storeOpen?"Estamos recebendo pedidos!":"No momento estamos fechados")+'</b><span>'+esc(data.opening_message|| (storeOpen?"Faça seu pedido pelo cardápio.":"Volte em nosso próximo horário de atendimento."))+'</span>';
 }
 renderShop();updateCart();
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
function updateCart(){const t=cartTotal();const fee=Number(storeSettings?.delivery_fee||0);$("#cartDock").classList.toggle("hide",!t.q||!storeOpen);$("#qty").textContent=t.q+" "+(t.q===1?"item":"itens");$("#sum").textContent=money(t.t+fee)}
function openCart(){
 if(!storeOpen){alert("A loja está fechada no momento.");return}
 const entries=Object.entries(cart).filter(([,n])=>n>0);
 $("#cartLines").innerHTML=entries.length?entries.map(([id,n])=>{const p=data.find(x=>x.id===id);return '<div class="cartline"><span><b>'+esc(p.name)+'</b><br>'+money(p.price)+'</span><span><button data-minus="'+id+'">−</button> '+n+' <button data-plus="'+id+'">+</button></span></div>'}).join(""):"Seu carrinho está vazio.";
 document.querySelectorAll("[data-minus]").forEach(b=>b.onclick=()=>qty(b.dataset.minus,-1));
 document.querySelectorAll("[data-plus]").forEach(b=>b.onclick=()=>qty(b.dataset.plus,1));
 const subtotal=cartTotal().t,fee=Number(storeSettings?.delivery_fee||0),minimum=Number(storeSettings?.minimum_order||0);
 $("#cartSum").textContent=money(subtotal+fee);
 $("#cartDeliveryInfo").textContent="Produtos: "+money(subtotal)+" · Entrega: "+money(fee)+(minimum>0?" · Pedido mínimo: "+money(minimum):"");
 const submit=$("#checkout button[type=submit]");if(submit){submit.disabled=subtotal<minimum;submit.textContent=subtotal<minimum?"Adicione mais produtos":"Enviar pedido"}
 $("#cartModal").classList.remove("hide");
}
function qty(id,n){cart[id]=(cart[id]||0)+n;if(cart[id]<=0)delete cart[id];updateCart();openCart()}
function setupCheckout(){
 $("#checkout").innerHTML=`
  <label>Seu nome<input id="customerName" maxlength="100" required autocomplete="name" placeholder="Nome completo"></label>
  <label>Telefone<input id="customerPhone" required inputmode="tel" autocomplete="tel" placeholder="(00) 00000-0000"></label>
  <label>Rua / Avenida<input id="customerStreet" required maxlength="160" autocomplete="address-line1" placeholder="Nome da rua"></label>
  <label>Número<input id="customerNumber" required maxlength="30" placeholder="Número"></label>
  <label>Complemento<input id="customerComplement" maxlength="100" placeholder="Apartamento, casa..."></label>
  <label>Bairro<input id="customerNeighborhood" required maxlength="100" autocomplete="address-level3" placeholder="Seu bairro"></label>
  <label>Cidade<input id="customerCity" required maxlength="100" autocomplete="address-level2" placeholder="Sua cidade"></label>
  <label>Estado<input id="customerState" maxlength="2" autocomplete="address-level1" placeholder="UF"></label>
  <label>CEP<input id="customerPostalCode" inputmode="numeric" maxlength="9" autocomplete="postal-code" placeholder="00000-000"></label>
  <label>Ponto de referência<input id="customerReference" maxlength="160" placeholder="Próximo a..."></label>
  <label>Forma de pagamento<select id="paymentMethod" required><option value="pix">Pix</option><option value="cash">Dinheiro</option><option value="card">Cartão</option></select></label>
  <label id="changeLabel" class="hide">Troco para (R$)<input id="changeFor" type="number" min="0" step="0.01" placeholder="0,00"></label>
  <label>Observações<input id="orderNotes" maxlength="500" placeholder="Alguma orientação?"></label>
  <label class="hp-field" aria-hidden="true">Não preencher<input id="website" tabindex="-1" autocomplete="off"></label>
  <button class="blackbtn full" type="submit">Enviar pedido</button>`;
 $("#paymentMethod").onchange=()=>$("#changeLabel").classList.toggle("hide",$("#paymentMethod").value!=="cash");
}
$("#menuSearch").oninput=e=>{searchTerm=e.target.value.trim().toLowerCase();renderShop()};
$("#cartOpen").onclick=openCart;$("#cartClose").onclick=()=>$("#cartModal").classList.add("hide");
$("#checkout").onsubmit=async e=>{
 e.preventDefault();
 if(!storeOpen){alert("A loja está fechada no momento.");return}
 const entries=Object.entries(cart).filter(([,quantity])=>quantity>0);
 if(!entries.length){alert("Adicione pelo menos um produto ao pedido.");return}
 const payload={
  customer_name:$("#customerName").value.trim(),
  customer_phone:$("#customerPhone").value.trim(),
  street:$("#customerStreet").value.trim(),
  number:$("#customerNumber").value.trim(),
  complement:$("#customerComplement").value.trim(),
  neighborhood:$("#customerNeighborhood").value.trim(),
  city:$("#customerCity").value.trim(),
  state:$("#customerState").value.trim().toUpperCase(),
  postal_code:$("#customerPostalCode").value.trim(),
  reference:$("#customerReference").value.trim(),
  payment_method:$("#paymentMethod").value,
  change_for:$("#changeFor").value||null,
  notes:$("#orderNotes").value.trim(),
  website:$("#website").value.trim(),
  items:entries.map(([product_id,quantity])=>({product_id,quantity}))
 };
 const button=$("#checkout button[type=submit]");
 button.disabled=true;button.textContent="Enviando pedido...";
 try{
  const {data:result,error}=await window.zaelSupabase.functions.invoke("create-delivery-order",{body:payload});
  if(error)throw error;
  if(!result?.success||!result?.order?.order_number)throw new Error(result?.error||"Não foi possível confirmar o pedido.");
  const orderNumber=result.order.order_number;
  cart={};updateCart();$("#cartModal").classList.add("hide");$("#checkout").reset();
  alert("Pedido #"+orderNumber+" enviado com sucesso! Total: "+money(result.order.total)+". A loja recebeu seu pedido.");
 }catch(error){
  let message=error?.message||"Tente novamente em instantes.";
  try{const details=await error?.context?.json();if(details?.error)message=details.error}catch{}
  alert("Não foi possível enviar o pedido: "+message);
 }finally{
  button.disabled=false;button.textContent="Enviar pedido";
 }
};
$("#shopBack").onclick=()=>{$("#admin").classList.add("hide");$("#shop").classList.remove("hide");updateCart();window.scrollTo(0,0)};
$("#tabs").onclick=e=>{const b=e.target.closest("[data-tab]");if(!b)return;tab=b.dataset.tab;document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("selected",x===b));renderPanel()};
function printOrder(orderId){
 const order=orders.find(item=>item.id===orderId);if(!order)return;
 const popup=window.open("","_blank","width=420,height=720");
 if(!popup){alert("Permita a abertura da janela para imprimir a comanda.");return}
 const address=[order.delivery_street,order.delivery_number,order.delivery_complement,order.delivery_neighborhood,order.delivery_city,order.delivery_state,order.delivery_postal_code].filter(Boolean).join(", ");
 const items=(order.order_items||[]).map(item=>'<div class="print-line"><span>'+esc(item.quantity)+' × '+esc(item.product_name)+'</span><b>'+money(item.line_total)+'</b></div>').join("");
 popup.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Pedido #'+esc(order.order_number)+'</title><style>body{font:12px monospace;padding:12px;color:#000}h1,h2{text-align:center;font-size:18px}.print-line{display:flex;justify-content:space-between;gap:8px;border-bottom:1px dashed #777;padding:6px 0}.center{text-align:center}.total{font-size:17px;font-weight:bold;border-top:1px solid;padding-top:10px;margin-top:10px}</style></head><body><h1>ZAEL PASTÉIS</h1><h2>VIA DO CAIXA</h2><p class="center">PEDIDO #'+esc(order.order_number)+'</p><p>'+new Date(order.created_at).toLocaleString("pt-BR")+'</p><p><b>Cliente:</b> '+esc(order.customer_name)+'<br><b>Telefone:</b> '+esc(order.customer_phone)+'</p><p><b>Endereço:</b><br>'+esc(address)+'</p>'+items+'<p>Entrega: '+money(order.delivery_fee)+'</p><p class="total">TOTAL: '+money(order.total)+'</p><p>Pagamento: '+esc(({cash:"Dinheiro",pix:"Pix",card:"Cartão"})[order.payment_method]||order.payment_method)+'</p>'+(order.change_for?'<p>Troco para: '+money(order.change_for)+'</p>':"")+(order.delivery_reference?'<p>Referência: '+esc(order.delivery_reference)+'</p>':"")+(order.notes?'<p>Obs.: '+esc(order.notes)+'</p>':"")+'<p class="center">Obrigado pela preferência!</p><script>window.onload=()=>window.print()<\/script></body></html>');
 popup.document.close();
}
async function loadOrders(){
 const host=$("#ordersList");if(!host)return;
 host.innerHTML="<p class='fine'>Atualizando pedidos...</p>";
 const {data:rows,error}=await window.zaelSupabase.from("orders")
  .select("id,order_number,customer_name,customer_phone,delivery_street,delivery_number,delivery_complement,delivery_neighborhood,delivery_city,delivery_state,delivery_postal_code,delivery_reference,subtotal,delivery_fee,total,payment_method,change_for,notes,status,created_at,order_items(id,product_name,quantity,unit_price,line_total)")
  .order("created_at",{ascending:false}).limit(100);
 if(error){host.innerHTML="<p class='fine'>Não foi possível carregar os pedidos. Confira sua conexão.</p>";return}
 orders=rows||[];
 $("#ordersCount").textContent=orders.length;
 $("#salesTotal").textContent=money(orders.filter(o=>o.status!=="cancelled").reduce((sum,o)=>sum+Number(o.total||0),0));
 if(!orders.length){host.innerHTML="<p class='fine'>Nenhum pedido recebido ainda.</p>";return}
 const statuses={pending:"Novo",accepted:"Aceito",preparing:"Em preparo",out_for_delivery:"Saiu para entrega",delivered:"Entregue",cancelled:"Cancelado"};
 const statusOptions=(o)=>{
  const role=window.zaelCurrentRole;
  const allowed=role==="courier"?(o.status==="out_for_delivery"?["delivered"]:[]):(o.status==="pending"?["accepted","cancelled"]:o.status==="accepted"?["preparing","cancelled"]:o.status==="preparing"?["out_for_delivery","cancelled"]:o.status==="out_for_delivery"?(role==="admin"?["delivered","cancelled"]:[]):[]);
  if(!allowed.includes(o.status))allowed.unshift(o.status);
  return allowed.map(status=>'<option value="'+status+'" '+(o.status===status?"selected":"")+'>'+esc(statuses[status]||status)+'</option>').join("");
 };

 host.innerHTML=orders.map(o=>'<article class="order-card"><div class="order-head"><div><b>Pedido #'+esc(o.order_number)+'</b><small>'+new Date(o.created_at).toLocaleString("pt-BR")+' · '+esc(o.customer_name)+'</small><small>'+esc(o.customer_phone)+'</small></div><strong>'+money(o.total)+'</strong></div><div class="order-info">'+(o.order_items||[]).map(i=>'<div><span>'+esc(i.quantity)+' × '+esc(i.product_name)+'</span><b>'+money(i.line_total)+'</b></div>').join("")+'<p>Entrega: '+money(o.delivery_fee)+' · '+esc(({cash:"Dinheiro",pix:"Pix",card:"Cartão"})[o.payment_method]||o.payment_method)+'</p><small>Endereço: '+esc([o.delivery_street,o.delivery_number,o.delivery_complement,o.delivery_neighborhood,o.delivery_city,o.delivery_state].filter(Boolean).join(", "))+'</small>'+(o.delivery_reference?'<small>Referência: '+esc(o.delivery_reference)+'</small>':"")+(o.notes?'<small>Obs.: '+esc(o.notes)+'</small>':"")+(o.change_for?'<small>Troco para: '+money(o.change_for)+'</small>':"")+'</div><div class="rowitem order-actions"><button class="smallbtn" data-print-order="'+o.id+'">Imprimir comanda</button><span class="status">'+esc(statuses[o.status]||o.status)+'</span><select data-order-status="'+o.id+'" aria-label="Status do pedido">'+statusOptions(o)+'</select></div></article>').join("");
 host.querySelectorAll("[data-print-order]").forEach(button=>button.onclick=()=>printOrder(button.dataset.printOrder));
 host.querySelectorAll("[data-order-status]").forEach(select=>select.onchange=async()=>{
  const {error}=await window.zaelSupabase.rpc("zael_update_order_status",{p_order_id:select.dataset.orderStatus,p_status:select.value});
  if(error){alert(error.message||"Não foi possível atualizar o status.");await loadOrders();return}
  await loadOrders();
 });
}
let orderRealtimeChannel=null;
window.zaelStartOrderRealtime=function(){
 if(orderRealtimeChannel)return;
 orderRealtimeChannel=window.zaelSupabase.channel("zael-admin-orders")
  .on("postgres_changes",{event:"*",schema:"public",table:"orders"},()=>{if(tab==="orders")loadOrders()})
  .subscribe();
};
window.zaelConfigureAccess=function(role){
 window.zaelCurrentRole=role;
 const admin=role==="admin";
 document.querySelectorAll("#tabs [data-tab]").forEach(button=>button.classList.toggle("hide",!admin&&button.dataset.tab!=="orders"));
 $("#admin .stats").classList.toggle("hide",!admin);
 tab=admin?"products":"orders";
 renderPanel();
};
function renderPanel(){
 $("#prodCount").textContent=data.length;$("#ordersCount").textContent=orders.length;$("#salesTotal").textContent=money(orders.reduce((s,o)=>s+o.total,0));
 const p=$("#panel");
 if(tab==="products"){
  p.innerHTML='<div class="paneltop"><div><label>CATÁLOGO</label><h2>Produtos</h2></div><button class="blackbtn" id="newProduct">+ Novo produto</button></div>'+data.map(x=>'<div class="rowitem"><span><b>'+esc(x.name)+'</b><small>'+esc(x.cat)+' · '+money(x.price)+' · '+(x.active?"Disponível":"Indisponível")+'</small></span><span class="actions"><button class="smallbtn" data-edit="'+x.id+'">Editar</button><button class="smallbtn" data-toggle="'+x.id+'">'+(x.active?"Desativar":"Ativar")+'</button></span></div>').join("")||"<p class='fine'>Nenhum produto cadastrado. Use Novo produto para começar.</p>";
  $("#newProduct").onclick=()=>editProduct();
  document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editProduct(b.dataset.edit));
  document.querySelectorAll("[data-toggle]").forEach(b=>b.onclick=async()=>{const x=data.find(v=>v.id===b.dataset.toggle);if(!x)return;const {error}=await window.zaelSupabase.from("products").update({is_available:!x.active}).eq("id",x.id);if(error){alert("Não foi possível atualizar a disponibilidade.");return}await window.zaelLoadProducts()});
 }else if(tab==="orders"){
  p.innerHTML='<div class="paneltop"><div><label>ACOMPANHAMENTO</label><h2>Pedidos</h2></div><button class="smallbtn" id="refreshOrders">Atualizar</button></div><div id="ordersList"><p class="fine">Carregando pedidos...</p></div>';
  $("#refreshOrders").onclick=loadOrders;
  loadOrders();
 }else if(tab==="stock"){
  p.innerHTML='<div class="paneltop"><div><label>CONTROLE DE INGREDIENTES</label><h2>Estoque</h2></div><button class="smallbtn" id="refreshStock">Atualizar</button></div><div class="stock-grid"><form id="newStockItem" class="mini-form"><b>Novo ingrediente</b><label>Nome<input id="stockName" required maxlength="100" placeholder="Ex.: Carne moída"></label><label>Unidade<input id="stockUnit" required maxlength="20" placeholder="kg, g, L, un..."></label><label>Estoque mínimo<input id="stockMinimum" type="number" min="0" step="0.001" value="0" required></label><label>Custo por unidade (R$)<input id="stockCost" type="number" min="0" step="0.01" value="0" required></label><button class="blackbtn" type="submit">Cadastrar ingrediente</button></form><form id="stockMovement" class="mini-form"><b>Movimentar estoque</b><label>Ingrediente<select id="movementItem" required></select></label><label>Tipo<select id="movementType"><option value="entry">Entrada</option><option value="exit">Saída / uso</option><option value="waste">Desperdício</option></select></label><label>Quantidade<input id="movementQuantity" type="number" min="0.001" step="0.001" required></label><label>Custo unitário (opcional)<input id="movementCost" type="number" min="0" step="0.01"></label><label>Motivo<input id="movementReason" maxlength="250" placeholder="Compra, uso, perda..."></label><button class="blackbtn" type="submit">Registrar movimentação</button></form><form id="recipeForm" class="mini-form"><b>Ficha técnica do produto</b><label>Produto<select id="recipeProduct" required></select></label><label>Ingrediente<select id="recipeIngredient" required></select></label><label>Quantidade usada por unidade<input id="recipeQuantity" type="number" min="0.001" step="0.001" required></label><button class="blackbtn" type="submit">Salvar ingrediente na receita</button></form></div><div id="stockList"><p class="fine">Carregando estoque...</p></div><p id="stockFeedback" class="fine" role="status"></p>';
  $("#refreshStock").onclick=loadStock;
  loadStock();
 }else if(tab==="cash"){
  p.innerHTML='<div class="paneltop"><div><label>CONTROLE FINANCEIRO</label><h2>Financeiro</h2></div><button class="smallbtn" id="refreshFinance">Atualizar</button></div><div id="financeContent"><p class="fine">Carregando financeiro...</p></div>';
  $("#refreshFinance").onclick=loadFinance;
  loadFinance();
 }else if(tab==="employees"){
  p.innerHTML='<div class="paneltop"><div><label>ACESSOS</label><h2>Equipe</h2></div><button class="smallbtn" id="refreshEmployees">Atualizar</button></div><form id="inviteEmployeeForm" class="mini-form"><b>Convidar funcionário</b><label>Nome completo<input id="employeeName" required maxlength="100"></label><label>E-mail<input id="employeeEmail" type="email" required maxlength="254"></label><label>Telefone<input id="employeePhone" maxlength="24"></label><label>Função<select id="employeeRole"><option value="attendant">Atendimento</option><option value="courier">Entregador</option></select></label><button class="blackbtn" type="submit">Enviar convite por e-mail</button></form><div id="employeeList"><p class="fine">Carregando equipe...</p></div><p id="employeeFeedback" class="fine" role="status"></p>';
  $("#refreshEmployees").onclick=loadEmployees;
  loadEmployees();
 }else{
  p.innerHTML='<label>DADOS DA LOJA</label><h2>Configurações</h2><p class="fine">A loja começa fechada. Não abra antes da conclusão dos testes e da autorização de publicação.</p><form id="storeSettingsForm" class="settings-form"><label>Nome da loja<input id="settingName" maxlength="100" required></label><label>Telefone<input id="settingPhone" maxlength="24"></label><label>WhatsApp<input id="settingWhatsapp" maxlength="24"></label><label>Taxa de entrega (R$)<input id="settingDeliveryFee" type="number" min="0" step="0.01" required></label><label>Pedido mínimo (R$)<input id="settingMinimum" type="number" min="0" step="0.01" required></label><label>Mensagem de funcionamento<input id="settingMessage" maxlength="250"></label><label class="setting-toggle"><input id="settingOpen" type="checkbox"> Loja aberta para receber pedidos</label><button class="blackbtn" type="submit">Salvar configurações</button><p id="settingsFeedback" class="fine" role="status"></p></form><div class="rowitem"><span><b>Operação</b><small>Somente delivery</small></span></div><div class="rowitem"><span><b>Banco de dados</b><small>Supabase exclusivo do Zael</small></span></div><div class="rowitem"><span><b>Publicação</b><small>Desativada até aprovação</small></span></div>';
  loadStoreSettings();
 }
}
async function loadEmployees(){
 const host=$("#employeeList");if(!host)return;
 const {data,error}=await window.zaelSupabase.from("employees").select("id,user_id,full_name,role,phone,is_active,created_at").order("created_at",{ascending:true});
 if(error){host.innerHTML="<p class='fine'>Não foi possível carregar a equipe.</p>";return}
 const employees=data||[];
 host.innerHTML='<h3>Funcionários ('+employees.length+')</h3>'+employees.map(e=>'<div class="rowitem"><span><b>'+esc(e.full_name)+'</b><small>'+esc(({admin:"Administrador",manager:"Gerente",attendant:"Atendimento",courier:"Entregador"})[e.role]||e.role)+' · '+esc(e.phone||"Sem telefone")+'</small></span><span class="actions"><span class="status">'+(e.is_active?"Ativo":"Inativo")+'</span>'+(e.role==="admin"?"":'<button class="smallbtn" data-employee-toggle="'+e.id+'">'+(e.is_active?"Desativar":"Ativar")+'</button>')+'</span></div>').join("")||'<p class="fine">Nenhum funcionário cadastrado.</p>';
 host.querySelectorAll("[data-employee-toggle]").forEach(button=>button.onclick=async()=>{const employee=employees.find(e=>e.id===button.dataset.employeeToggle);if(!employee)return;const {error}=await window.zaelSupabase.from("employees").update({is_active:!employee.is_active}).eq("id",employee.id);if(error){$("#employeeFeedback").textContent="Não foi possível alterar o acesso.";return}await loadEmployees()});
 $("#inviteEmployeeForm").onsubmit=async event=>{
  event.preventDefault();
  const button=$("#inviteEmployeeForm button[type=submit]");button.disabled=true;button.textContent="Enviando convite...";
  const payload={full_name:$("#employeeName").value.trim(),email:$("#employeeEmail").value.trim(),phone:$("#employeePhone").value.trim(),role:$("#employeeRole").value};
  const {data:result,error}=await window.zaelSupabase.functions.invoke("invite-employee",{body:payload});
  button.disabled=false;button.textContent="Enviar convite por e-mail";
  if(error||!result?.success){$("#employeeFeedback").textContent=result?.error||error?.message||"Não foi possível enviar o convite. A função de convites precisa estar implantada.";return}
  $("#employeeFeedback").textContent=result.message||"Convite enviado.";
  $("#inviteEmployeeForm").reset();await loadEmployees();
 };
}
async function loadFinance(){
 const host=$("#financeContent");if(!host)return;
 const start=new Date(Date.now()-29*24*60*60*1000).toISOString().slice(0,10);
 const [sessionResult,salesResult,expenseResult]=await Promise.all([
  window.zaelSupabase.from("cash_sessions").select("id,opening_amount,opened_at").is("closed_at",null).order("opened_at",{ascending:false}).limit(1),
  window.zaelSupabase.from("orders").select("id,total,payment_method,created_at").eq("status","delivered").gte("created_at",start+"T00:00:00"),
  window.zaelSupabase.from("expenses").select("id,description,category,amount,payment_method,incurred_on").gte("incurred_on",start).order("incurred_on",{ascending:false}).limit(100)
 ]);
 if(sessionResult.error||salesResult.error||expenseResult.error){host.innerHTML="<p class='fine'>Não foi possível carregar o financeiro.</p>";return}
 const session=sessionResult.data?.[0]||null,sales=salesResult.data||[],expenses=expenseResult.data||[];
 const cashEntriesResult=session?await window.zaelSupabase.from("cash_entries").select("entry_type,payment_method,amount,description,created_at").eq("cash_session_id",session.id).order("created_at",{ascending:true}):{data:[],error:null};
 if(cashEntriesResult.error){host.innerHTML="<p class='fine'>Não foi possível carregar o movimento do caixa.</p>";return}
 const sessionEntries=cashEntriesResult.data||[];
 const expectedCash=Number(session?.opening_amount||0)+sessionEntries.filter(x=>x.entry_type==="sale"&&x.payment_method==="cash").reduce((a,x)=>a+Number(x.amount),0)-sessionEntries.filter(x=>x.entry_type==="expense"&&x.payment_method==="cash").reduce((a,x)=>a+Number(x.amount),0);
 const totalSales=sales.reduce((sum,x)=>sum+Number(x.total||0),0),totalExpenses=expenses.reduce((sum,x)=>sum+Number(x.amount||0),0);
 const byMethod={cash:0,pix:0,card:0};sales.forEach(x=>byMethod[x.payment_method]=(byMethod[x.payment_method]||0)+Number(x.total||0));
 host.innerHTML='<div class="stats"><article><small>Vendas entregues (30 dias)</small><b>'+money(totalSales)+'</b><span>'+sales.length+' pedidos</span></article><article><small>Despesas registradas</small><b>'+money(totalExpenses)+'</b><span>Últimos 30 dias</span></article><article><small>Resultado parcial</small><b>'+money(totalSales-totalExpenses)+'</b><span>Vendas menos despesas</span></article></div><h3>Vendas por pagamento</h3><div class="rowitem"><span>Dinheiro</span><b>'+money(byMethod.cash)+'</b></div><div class="rowitem"><span>Pix</span><b>'+money(byMethod.pix)+'</b></div><div class="rowitem"><span>Cartão</span><b>'+money(byMethod.card)+'</b></div><h3>Caixa</h3>'+(session?'<div class="order-card"><b>Caixa aberto</b><small>Desde '+new Date(session.opened_at).toLocaleString("pt-BR")+'</small><div class="rowitem"><span>Valor inicial</span><b>'+money(session.opening_amount)+'</b></div><form id="closeCashForm" class="mini-form"><label>Valor contado no fechamento (R$)<input id="closingAmount" type="number" min="0" step="0.01" required></label><button class="blackbtn" type="submit">Fechar caixa</button></form></div>':'<form id="openCashForm" class="mini-form"><b>Abrir caixa</b><label>Valor inicial (R$)<input id="openingAmount" type="number" min="0" step="0.01" value="0" required></label><button class="blackbtn" type="submit">Abrir caixa</button></form>')+'<h3>Registrar despesa</h3><form id="newExpenseForm" class="mini-form"><label>Descrição<input id="expenseDescription" required maxlength="160" placeholder="Ex.: Compra de óleo"></label><label>Categoria<input id="expenseCategory" maxlength="60" placeholder="Ingredientes, embalagem..."></label><label>Valor (R$)<input id="expenseAmount" type="number" min="0.01" step="0.01" required></label><label>Pagamento<select id="expensePayment"><option value="cash">Dinheiro</option><option value="pix">Pix</option><option value="card">Cartão</option></select></label><label>Data<input id="expenseDate" type="date" value="'+new Date().toISOString().slice(0,10)+'" required></label><button class="blackbtn" type="submit">Salvar despesa</button></form><h3>Despesas recentes</h3>'+(expenses.map(x=>'<div class="rowitem"><span><b>'+esc(x.description)+'</b><small>'+esc(x.category||"Sem categoria")+' · '+new Date(x.incurred_on+"T12:00:00").toLocaleDateString("pt-BR")+'</small></span><b>'+money(x.amount)+'</b></div>').join("")||'<p class="fine">Nenhuma despesa registrada nos últimos 30 dias.</p>')+'<p id="financeFeedback" class="fine" role="status"></p>';
 if(session){
  host.innerHTML+='<div class="rowitem"><span><b>Dinheiro esperado no caixa</b><small>Valor inicial + vendas em dinheiro − despesas em dinheiro</small></span><b>'+money(expectedCash)+'</b></div><h3>Movimentações deste caixa</h3>'+(sessionEntries.map(x=>'<div class="rowitem"><span><b>'+esc(x.description|| (x.entry_type==="sale"?"Venda":"Despesa"))+'</b><small>'+esc(({cash:"Dinheiro",pix:"Pix",card:"Cartão"})[x.payment_method]||"")+' · '+new Date(x.created_at).toLocaleTimeString("pt-BR")+'</small></span><b>'+money(x.amount)+'</b></div>').join("")||'<p class="fine">Nenhuma movimentação registrada neste caixa.</p>');
  const closeLabel=$("#closeCashForm label");if(closeLabel)closeLabel.insertAdjacentHTML("beforeend",'<small>Diferença será calculada com base no valor esperado de '+money(expectedCash)+'.</small>');
 }
 const employee=async()=>{const {data:{user}}=await window.zaelSupabase.auth.getUser();if(!user)return null;const {data}=await window.zaelSupabase.from("employees").select("id").eq("user_id",user.id).maybeSingle();return data?.id||null};
 const openForm=$("#openCashForm");
 if(openForm)openForm.onsubmit=async event=>{event.preventDefault();const employeeId=await employee();const {error}=await window.zaelSupabase.from("cash_sessions").insert({opened_by:employeeId,opening_amount:Number($("#openingAmount").value)});if(error){$("#financeFeedback").textContent="Não foi possível abrir o caixa. Verifique se já existe um caixa aberto.";return}await loadFinance()};
 const closeForm=$("#closeCashForm");
 if(closeForm)closeForm.onsubmit=async event=>{event.preventDefault();const employeeId=await employee();const {error}=await window.zaelSupabase.from("cash_sessions").update({closed_by:employeeId,closing_amount:Number($("#closingAmount").value),closed_at:new Date().toISOString()}).eq("id",session.id);if(error){$("#financeFeedback").textContent="Não foi possível fechar o caixa.";return}await loadFinance()};
 $("#newExpenseForm").onsubmit=async event=>{event.preventDefault();const employeeId=await employee();const payload={description:$("#expenseDescription").value.trim(),category:$("#expenseCategory").value.trim()||null,amount:Number($("#expenseAmount").value),payment_method:$("#expensePayment").value,incurred_on:$("#expenseDate").value,employee_id:employeeId};const {error}=await window.zaelSupabase.from("expenses").insert(payload);if(error){$("#financeFeedback").textContent="Não foi possível registrar a despesa.";return}await loadFinance()};
}
async function loadStock(){
 const host=$("#stockList");if(!host)return;
 const [itemsResult,movesResult,recipesResult]=await Promise.all([
  window.zaelSupabase.from("inventory_items").select("id,name,unit,quantity,minimum_quantity,unit_cost,is_active").eq("is_active",true).order("name"),
  window.zaelSupabase.from("inventory_movements").select("id,inventory_item_id,movement_type,quantity,reason,created_at").order("created_at",{ascending:false}).limit(20),
  window.zaelSupabase.from("product_recipes").select("product_id,inventory_item_id,quantity_required")
 ]);
 if(itemsResult.error){host.innerHTML="<p class='fine'>Não foi possível carregar o estoque.</p>";return}
 const items=itemsResult.data||[];
 $("#movementItem").innerHTML=items.map(i=>'<option value="'+i.id+'">'+esc(i.name)+' ('+esc(i.unit)+')</option>').join("")||'<option value="">Cadastre um ingrediente primeiro</option>';
 $("#recipeIngredient").innerHTML=items.map(i=>'<option value="'+i.id+'">'+esc(i.name)+' ('+esc(i.unit)+')</option>').join("");
 $("#recipeProduct").innerHTML=data.filter(p=>p.active).map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join("");
 if(recipesResult.error){host.innerHTML="<p class='fine'>Não foi possível carregar as fichas técnicas.</p>";return}
 const recipeRows=recipesResult.data||[];
 const low=items.filter(i=>Number(i.quantity)<=Number(i.minimum_quantity));
 host.innerHTML='<h3>Ingredientes cadastrados ('+items.length+')</h3>'+(low.length?'<p class="stock-alert">Atenção: '+low.length+' ingrediente(s) no mínimo ou abaixo do mínimo.</p>':"")+(items.map(i=>'<div class="rowitem"><span><b>'+esc(i.name)+'</b><small>'+Number(i.quantity).toLocaleString("pt-BR")+' '+esc(i.unit)+' · mínimo '+Number(i.minimum_quantity).toLocaleString("pt-BR")+' · custo '+money(i.unit_cost)+'</small></span><span class="status">'+(Number(i.quantity)<=Number(i.minimum_quantity)?"Estoque baixo":"Normal")+'</span></div>').join("")||'<p class="fine">Nenhum ingrediente cadastrado.</p>');
 if(movesResult.data?.length){
  host.innerHTML+='<h3>Movimentações recentes</h3>'+movesResult.data.map(m=>{const item=items.find(i=>i.id===m.inventory_item_id);return '<div class="rowitem"><span><b>'+esc(item?.name||"Ingrediente")+' · '+esc(({entry:"Entrada",exit:"Saída",waste:"Desperdício",adjustment:"Ajuste"})[m.movement_type]||m.movement_type)+'</b><small>'+Number(m.quantity).toLocaleString("pt-BR")+' '+esc(item?.unit||"")+' · '+esc(m.reason||"Sem observação")+'</small></span><small>'+new Date(m.created_at).toLocaleDateString("pt-BR")+'</small></div>'}).join("");
 }
 host.innerHTML+='<h3>Fichas técnicas</h3>'+(recipeRows.map(r=>{const product=data.find(p=>p.id===r.product_id),ingredient=items.find(i=>i.id===r.inventory_item_id);return '<div class="rowitem"><span><b>'+esc(product?.name||"Produto")+'</b><small>'+esc(ingredient?.name||"Ingrediente")+' · '+Number(r.quantity_required).toLocaleString("pt-BR")+' '+esc(ingredient?.unit||"")+' por unidade</small></span><button class="smallbtn" data-recipe-delete="'+r.product_id+'|'+r.inventory_item_id+'">Remover</button></div>'}).join("")||'<p class="fine">Nenhuma ficha técnica cadastrada. Sem ficha técnica, o sistema não desconta ingredientes automaticamente.</p>');
 host.querySelectorAll("[data-recipe-delete]").forEach(button=>button.onclick=async()=>{const [product_id,inventory_item_id]=button.dataset.recipeDelete.split("|");const {error}=await window.zaelSupabase.from("product_recipes").delete().eq("product_id",product_id).eq("inventory_item_id",inventory_item_id);if(error){$("#stockFeedback").textContent="Não foi possível remover o ingrediente da receita.";return}await loadStock()});
 $("#recipeForm").onsubmit=async event=>{event.preventDefault();const payload={product_id:$("#recipeProduct").value,inventory_item_id:$("#recipeIngredient").value,quantity_required:Number($("#recipeQuantity").value)};const {error}=await window.zaelSupabase.from("product_recipes").upsert(payload,{onConflict:"product_id,inventory_item_id"});if(error){$("#stockFeedback").textContent="Não foi possível salvar a ficha técnica.";return}$("#recipeForm").reset();$("#stockFeedback").textContent="Ficha técnica atualizada. O consumo será descontado ao aceitar o pedido.";await loadStock()};

 $("#newStockItem").onsubmit=async event=>{
  event.preventDefault();
  const payload={name:$("#stockName").value.trim(),unit:$("#stockUnit").value.trim(),quantity:0,minimum_quantity:Number($("#stockMinimum").value),unit_cost:Number($("#stockCost").value),is_active:true};
  const {error}=await window.zaelSupabase.from("inventory_items").insert(payload);
  if(error){$("#stockFeedback").textContent="Não foi possível cadastrar o ingrediente.";return}
  $("#newStockItem").reset();$("#stockMinimum").value="0";$("#stockCost").value="0";$("#stockFeedback").textContent="Ingrediente cadastrado com estoque inicial zero.";await loadStock();
 };
 $("#stockMovement").onsubmit=async event=>{
  event.preventDefault();
  const itemId=$("#movementItem").value;
  if(!itemId){$("#stockFeedback").textContent="Cadastre um ingrediente primeiro.";return}
  const {data,error}=await window.zaelSupabase.rpc("zael_record_inventory_movement",{p_inventory_item_id:itemId,p_movement_type:$("#movementType").value,p_quantity:Number($("#movementQuantity").value),p_reason:$("#movementReason").value.trim()||null,p_unit_cost:$("#movementCost").value?Number($("#movementCost").value):null});
  if(error){$("#stockFeedback").textContent=error.message||"Não foi possível registrar a movimentação.";return}
  $("#stockMovement").reset();$("#stockFeedback").textContent="Movimentação registrada. Novo saldo: "+Number(data).toLocaleString("pt-BR");await loadStock();
 };
}
async function loadStoreSettings(){
 const form=$("#storeSettingsForm");if(!form)return;
 const {data:rows,error}=await window.zaelSupabase.from("store_settings").select("id,store_name,phone,whatsapp,delivery_fee,minimum_order,is_open,opening_message").order("created_at",{ascending:true}).limit(1);
 if(error){$("#settingsFeedback").textContent="Não foi possível carregar as configurações.";return}
 const row=rows?.[0]||{};
 $("#settingName").value=row.store_name||"Zael Pastéis";
 $("#settingPhone").value=row.phone||"";
 $("#settingWhatsapp").value=row.whatsapp||"";
 $("#settingDeliveryFee").value=Number(row.delivery_fee||0).toFixed(2);
 $("#settingMinimum").value=Number(row.minimum_order||0).toFixed(2);
 $("#settingMessage").value=row.opening_message||"";
 $("#settingOpen").checked=Boolean(row.is_open);
 form.onsubmit=async event=>{
  event.preventDefault();
  const isOpen=$("#settingOpen").checked;
  if(isOpen&&!confirm("Confirma abrir a loja? Só faça isso depois de concluir os testes e autorizar a operação."))return;
  const payload={store_name:$("#settingName").value.trim(),phone:$("#settingPhone").value.trim()||null,whatsapp:$("#settingWhatsapp").value.trim()||null,delivery_fee:Number($("#settingDeliveryFee").value),minimum_order:Number($("#settingMinimum").value),opening_message:$("#settingMessage").value.trim()||null,is_open:isOpen};
  if(!payload.store_name||!Number.isFinite(payload.delivery_fee)||payload.delivery_fee<0||!Number.isFinite(payload.minimum_order)||payload.minimum_order<0){$("#settingsFeedback").textContent="Confira o nome e os valores informados.";return}
  const result=row.id?await window.zaelSupabase.from("store_settings").update(payload).eq("id",row.id):await window.zaelSupabase.from("store_settings").insert(payload);
  if(result.error){$("#settingsFeedback").textContent="Não foi possível salvar. Confira sua conexão e tente novamente.";return}
  $("#settingsFeedback").textContent="Configurações salvas. "+(isOpen?"Loja marcada como aberta.":"Loja permanece fechada.");await loadStoreStatus();
 };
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
 const current=id?data.find(item=>item.id===id):null;
 const payload={name:$("#pname").value.trim(),category_id:$("#pcat").value||null,description:$("#pdesc").value.trim(),price:Number($("#pprice").value),image_url:$("#pemoji").value.trim()||null,is_available:current?current.active:true};
 if(!payload.name||!Number.isFinite(payload.price)||payload.price<=0){alert("Informe nome e preço válido.");return}
 const result=id?await window.zaelSupabase.from("products").update(payload).eq("id",id):await window.zaelSupabase.from("products").insert(payload);
 if(result.error){alert("Não foi possível salvar o produto no banco. Confira os dados.");return}
 $("#modal").classList.add("hide");await window.zaelLoadProducts();
};
setupCheckout();loadStoreStatus();loadCatalog();