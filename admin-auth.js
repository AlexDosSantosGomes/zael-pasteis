(() => {
  const client = window.zaelSupabase;
  const $ = (s) => document.querySelector(s);
  const panel = document.createElement("div");
  panel.id = "zaelAuth";
  panel.className = "shade hide";
  panel.innerHTML = `
    <section class="dialog auth-dialog">
      <button class="x" id="zaelAuthClose" aria-label="Fechar">×</button>
      <label>ÁREA RESTRITA</label><h2>Acesso administrativo</h2>
      <p class="fine">Entre com o e-mail e a senha da sua conta Zael.</p>
      <form id="zaelAuthForm">
        <label>E-mail<input id="zaelEmail" type="email" autocomplete="email" required value="Alexabc220@gmail.com"></label>
        <label>Senha<input id="zaelPassword" type="password" autocomplete="current-password" minlength="8" required placeholder="Mínimo de 8 caracteres"></label>
        <button class="blackbtn full" type="submit">Entrar</button>
      </form>
      <button id="zaelCreateAccount" class="auth-link" type="button">Primeiro acesso? Criar conta de administrador</button>
      <p id="zaelAuthMessage" class="fine" role="status"></p>
    </section>`;
  document.body.append(panel);
  const message = (text) => { $("#zaelAuthMessage").textContent = text; };
  const passwordPanel = document.createElement("div");
  passwordPanel.id = "zaelPasswordPanel";
  passwordPanel.className = "shade hide";
  passwordPanel.innerHTML = `
    <section class="dialog">
      <button class="x" id="passwordClose" aria-label="Fechar">×</button>
      <label>SEGURANÇA DA CONTA</label><h2>Definir ou alterar senha</h2>
      <form id="passwordForm">
        <label>Nova senha<input id="newPassword" type="password" minlength="8" autocomplete="new-password" required></label>
        <label>Confirmar senha<input id="confirmPassword" type="password" minlength="8" autocomplete="new-password" required></label>
        <button class="blackbtn full" type="submit">Salvar senha</button>
      </form>
      <p id="passwordMessage" class="fine" role="status"></p>
    </section>`;
  document.body.append(passwordPanel);
  $("#passwordOpen").onclick = () => { passwordPanel.classList.remove("hide"); $("#passwordMessage").textContent = ""; };
  $("#passwordClose").onclick = () => passwordPanel.classList.add("hide");
  $("#passwordForm").onsubmit = async (event) => {
    event.preventDefault();
    const password = $("#newPassword").value;
    if (password.length < 8 || password !== $("#confirmPassword").value) {
      $("#passwordMessage").textContent = "As senhas precisam ser iguais e ter pelo menos 8 caracteres.";
      return;
    }
    const { error } = await client.auth.updateUser({ password });
    if (error) { $("#passwordMessage").textContent = "Não foi possível atualizar a senha. Tente novamente."; return; }
    $("#passwordMessage").textContent = "Senha atualizada com sucesso.";
    $("#passwordForm").reset();
  };

  const close = () => panel.classList.add("hide");
  $("#zaelAuthClose").onclick = close;
  $("#adminOpen").onclick = () => { panel.classList.remove("hide"); message(""); };
  $("#zaelAuthForm").onsubmit = async (event) => {
    event.preventDefault();
    const email = $("#zaelEmail").value.trim().toLowerCase();
    const password = $("#zaelPassword").value;
    message("Verificando acesso...");
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) { message("Não foi possível entrar. Confira o e-mail e a senha."); return; }
    await verifyAdmin(data.user);
  };
  $("#zaelCreateAccount").onclick = async () => {
    const email = $("#zaelEmail").value.trim().toLowerCase();
    const password = $("#zaelPassword").value;
    if (email !== "alexabc220@gmail.com") { message("O cadastro inicial está restrito ao e-mail administrador autorizado."); return; }
    if (password.length < 8) { message("Crie uma senha com pelo menos 8 caracteres."); return; }
    message("Criando a conta...");
    const { data, error } = await client.auth.signUp({
      email, password, options: { data: { full_name: "Administrador Zael" } }
    });
    if (error) { message("Não foi possível criar a conta. Verifique se o e-mail já está cadastrado."); return; }
    if (!data.session) { message("Conta criada. Confira a caixa de entrada para confirmar o e-mail e depois faça login."); return; }
    await verifyAdmin(data.user);
  };
  let verifyingUserId = null;
  async function verifyAdmin(user) {
    if (verifyingUserId === user.id) return;
    verifyingUserId = user.id;
    const { data: employee, error } = await client.from("employees")
      .select("full_name, role, is_active").eq("user_id", user.id).maybeSingle();
    if (error || !employee || !employee.is_active) {
      await client.auth.signOut();
      message("Este usuário não possui acesso ativo ao Zael.");
      verifyingUserId = null;
      return;
    }
    close();
    $("#shop").classList.add("hide");
    $("#cartDock").classList.add("hide");
    $("#admin").classList.remove("hide");
    const roleNames = { admin: "Administrador", attendant: "Atendimento", courier: "Entregador" };
    $("#zaelAuthState").textContent = "Conectado: " + employee.full_name + " · " + (roleNames[employee.role] || employee.role);
    $("#zaelSignOut").classList.remove("hide");
    $("#passwordOpen").classList.remove("hide");
    $(".notice").textContent = "Painel administrativo conectado ao banco do Zael. A loja permanece fechada até ser configurada e aberta pelo administrador.";
    if (employee.role === "admin") await window.zaelLoadProducts();
    window.zaelConfigureAccess?.(employee.role);
    window.zaelStartOrderRealtime?.();
    window.scrollTo(0, 0);
    verifyingUserId = null;
  }
  $("#zaelSignOut").onclick = async () => {
    await client.auth.signOut();
    $("#admin").classList.add("hide");
    $("#shop").classList.remove("hide");
    $("#zaelSignOut").classList.add("hide");
    $("#passwordOpen").classList.add("hide");
    $("#zaelAuthState").textContent = "";
    window.zaelCurrentRole = null;
    window.scrollTo(0, 0);
  };
  client.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") { $("#zaelSignOut").classList.add("hide"); verifyingUserId = null; }
  });
  client.auth.getSession().then(({ data }) => {
    if (data.session?.user) verifyAdmin(data.session.user);
  });
})();