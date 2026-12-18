# SONARIS — Alunos e financeiro

App web para cadastrar alunos e controlar as mensalidades da escola.
O site fica no **GitHub Pages** e os dados ficam numa **planilha do Google Sheets**, que funciona como banco de dados. Não tem Supabase e nada pausa por falta de uso.

Cada professor entra com o próprio usuário e senha, cadastrados numa aba da planilha. O app confere a planilha a cada 30 segundos e sempre que você volta para a aba do navegador, então o que um professor muda aparece para o outro.

## O que tem na pasta

| Arquivo | Para que serve |
| --- | --- |
| `index.html` | A estrutura das telas (Painel, Alunos, Financeiro e login) |
| `styles.css` | Cores, fontes e animações da identidade SONARIS |
| `app.js` | Toda a lógica: cadastro, pagamentos, gráficos, login |
| `config.js` | **Onde você cola o link do Apps Script** |
| `favicon.svg` | Ícone da aba (símbolo SONARIS) |
| `apps-script/Code.gs` | O código que vai dentro da planilha e salva os dados |

---

## Passo a passo (uma vez só)

### 1. Criar a planilha
1. No [Google Sheets](https://sheets.google.com), crie uma planilha em branco e dê o nome **SONARIS — Banco de dados**.
2. Vá em **Extensões → Apps Script**.
3. Apague o que estiver no editor, cole todo o conteúdo de `apps-script/Code.gs` e clique em **Salvar** (ícone de disquete).

### 2. Preparar as abas
1. No editor do Apps Script, no seletor de função ao lado de "Executar", escolha **preparar** e clique em **Executar**.
2. O Google vai pedir autorização. Clique em **Revisar permissões**, escolha sua conta e, se aparecer "O Google não verificou este app", clique em **Avançado → Acessar SONARIS (não seguro)** e **Permitir**. O script é seu e só mexe nesta planilha.
3. Volte para a planilha: vão aparecer as abas **Alunos**, **Pagamentos**, **Config** e **Professores**.

### 3. Cadastrar os professores
Na aba **Professores**, preencha uma linha para cada pessoa:

| usuario | senha | nome |
| --- | --- | --- |
| mateus | (uma senha) | Mateus |
| professor2 | (outra senha) | Nome do professor |

O `usuario` e a `senha` são o que vocês digitam no login. O `nome` aparece no app e fica gravado em cada pagamento marcado.

### 4. Publicar o script como App da Web
1. No Apps Script, clique em **Implantar → Nova implantação**.
2. Na engrenagem de "Selecionar tipo", escolha **App da Web**.
3. Em **Executar como**, deixe **Eu**. Em **Quem pode acessar**, escolha **Qualquer pessoa**.
4. Clique em **Implantar** e copie o **URL do app da Web** (termina em `/exec`).

> "Qualquer pessoa" é necessário para o site conseguir falar com a planilha. Mesmo assim, ninguém lê nem grava nada sem um usuário e senha da aba Professores.

### 5. Colar o link no `config.js`
Abra `config.js` e cole o link em `apiUrl`.

### 6. Subir no GitHub
1. Crie um repositório novo (ex.: `sonaris`).
2. Clique em **Add file → Upload files** e arraste todos os arquivos e a pasta `apps-script`.
3. Vá em **Settings → Pages**, em *Branch* escolha `main` e `/ (root)`, e salve.
4. Em 1 a 2 minutos o app fica em `https://SEU-USUARIO.github.io/sonaris/`.

### 7. Dar acesso ao outro professor
- **Para usar o app:** mande o link do site e o usuário e senha que você colocou na aba Professores.
- **Para ele ver a planilha:** compartilhe a planilha com o e-mail dele. Se ele só precisa usar o app, não precisa compartilhar.
- **Para ele mexer no código:** no repositório, vá em **Settings → Collaborators → Add people** e convide pelo usuário do GitHub dele.

---

## Cuidados com a planilha
- **Não renomeie** as abas nem os títulos da primeira linha. O app procura por esses nomes.
- Dá para olhar, filtrar e até corrigir dados direto na planilha. Só não apague a coluna `id`.
- Para tirar o acesso de alguém, apague a linha dele na aba Professores.
- As senhas ficam visíveis para quem abre a planilha. Por isso, não compartilhe a planilha com quem não deve ver as senhas.

## Se mudar o `Code.gs` depois
Vá em **Implantar → Gerenciar implantações**, clique no lápis, em **Versão** escolha **Nova versão** e clique em **Implantar**. Assim o link continua o mesmo e você não precisa mexer no `config.js`.

## Como mudar coisas no app
- **Mensalidade padrão:** direto no app, na aba Financeiro.
- **Lista de instrumentos:** em `app.js`, procure `const INST =`. Cada item é `['Nome', 'var(--i1)']`. As cores `--i1` a `--i11` ficam no começo de `styles.css`.
- **Origens (Igreja, Indicação…):** em `app.js`, `const ORIG =` e `const ORIGC =`.
- **Dias e turnos:** `const DIAS =` e `const TURNOS =`.
- **Cores:** no começo de `styles.css` (Petróleo `#0E3640`, Âmbar `#F2A541`, Areia `#F3EBDC`).

Dica para editar em dupla no GitHub: combinem quem mexe em qual arquivo, ou editem um de cada vez pelo próprio site (ícone de lápis), para um não sobrescrever o trabalho do outro.
