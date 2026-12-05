# Lina · Onboarding em 5 minutos

**Hacklab Glina 2026 · Desafio 04 "Onboarding em 5 minutos" · nível Médio (construir)**

> Cada dado pedido tem um motivo, e o usuário entende esse motivo.
> O que a máquina confere é mostrado como automático, e o que depende de uma pessoa é mostrado como decisão humana, tanto para o investidor quanto para o analista.

🔗 **Demo:** **https://lina-onboarding.onrender.com** → botão **"Entrar como investidor"** ou **"Entrar como analista"** (um clique, sem cadastro e sem dados reais)
🎬 **Pitch (3 min):** https://youtu.be/addmyzkqpMo

> 🔒 **Tudo aqui é FICTÍCIO.** Perfis TESTE inventados, documentos simulados e nenhum dado real de pessoas. Não envie documentos reais. Nada aqui é recomendação de investimento, e o software não substitui o processo de compliance nem a decisão humana.

---


> ⚠️ **Antes de testar a demo**
> - **O primeiro acesso pode levar até ~50 segundos.** O servidor está no plano gratuito do Render, que "dorme" depois de uns 15 minutos sem uso e acorda na primeira visita. Se a página demorar, espere um pouco e recarregue.
> - **A fila do analista já começa com três casos de exemplo**, um de cada caminho: TESTE-001 (tudo certo), TESTE-002 (comprovante reenviado) e TESTE-003 (endereço divergente, para decisão humana). Eles são recriados sempre que o servidor reinicia. Um cadastro que você enviar em **Fazer o cadastro** aparece no topo da fila.
> - **Slides do pitch:** [docs/slides-pitch.pdf](docs/slides-pitch.pdf)

## 1. O problema

Investir fora do país exige mais documentos do que abrir uma conta digital: identidade, comprovante de residência, residência fiscal, origem dos recursos e termos difíceis de entender. Segundo o enunciado do desafio, **cerca de metade das pessoas abandona o cadastro no meio**. Mas remover etapas sem critério aumenta o risco de fraude e de descumprimento de regras. O desafio é **reduzir o atrito sem reduzir o controle**.

### Principais motivos de abandono (hipóteses de trabalho, a partir do enunciado e do guia)
| # | Motivo | Como a solução responde |
|---|---|---|
| 1 | Não entender **por que** um dado é pedido ("pra que querem isso?") | Uma frase de motivo embaixo de cada campo e de cada documento |
| 2 | Formulário longo, sem saber **quanto falta** | 7 etapas curtas, barra de progresso e tempo estimado restante |
| 3 | Erro sem explicação, ou **perder tudo** ao corrigir | Mensagem no campo dizendo o que corrigir; dados preservados; "Alterar" na revisão sem refazer o cadastro |
| 4 | **Documento recusado** sem saber o que fazer | Mensagem com o que aconteceu, o que fazer e como reenviar; reenvio só do documento com problema |
| 5 | Medo de **assinar algo que não entende** | Resumo em linguagem simples e uma pergunta de checagem ("o que acontece depois de enviar?") |
| 6 | Não saber **o que acontece depois** do envio | Linha do tempo de estados e lista do que foi conferido automaticamente × o que vai para uma pessoa |

### Três perfis fictícios de investidor (personas)
| Persona | Quem é | Medo / barreira | O que precisa ver |
|---|---|---|---|
| **Dona Célia, 58** | Professora aposentada, nunca investiu fora, usa o celular para WhatsApp e banco | Golpe e "letra miúda" | Motivo de cada dado, linguagem simples, saber que uma pessoa revisa |
| **Lucas, 27** | Desenvolvedor, quer diversificar em dólar, tem pressa | Formulário longo e repetitivo | Progresso, tempo restante, leitura automática do documento com confirmação |
| **Rafaela, 41** | Autônoma, mudou de endereço há pouco e o comprovante está no nome antigo | Ser recusada sem entender por quê | Mensagem de pendência clara e reenvio sem perder o resto |

Os três **perfis TESTE** da demo cobrem os caminhos que o guia pede:

| Perfil TESTE | Caminho | O que demonstra |
|---|---|---|
| **TESTE-001** · Marina | Cadastro completo | Fluxo feliz, todas as checagens automáticas OK |
| **TESTE-002** · Rafael | Comprovante chega cortado (ilegível) | "Não conseguimos ler o endereço. Envie novamente o comprovante completo." Reenvio com nova versão, sem perder o histórico |
| **TESTE-003** · Ana | Endereço da ficha ≠ endereço do comprovante | Divergência marcada pela automação e encaminhada para decisão humana |

---

## 2. A solução

### Para o investidor (7 etapas, meta: até 5 minutos de tempo ativo)

> **Nota:** são 8 telas no total: a tela de boas-vindas (escolha do perfil) mais as 7 etapas abaixo. É a mesma contagem da lista de etapas que aparece ao lado do cadastro.
1. **Dados pessoais**: nome, CPF (dígitos verificadores), data de nascimento (18 anos ou mais) e e-mail (só formato, sem prova de titularidade, e isso é dito ao usuário).
2. **Endereço**: CEP com máscara, rua e número (precisam bater com o comprovante).
3. **Documentos**: identidade e comprovante (PDF/JPG/PNG até 5 MB).
4. **Conferir leitura**: o OCR (simulado) mostra o campo lido e a confiança (%), e o usuário confirma.
5. **Declarações**: residência fiscal, origem dos recursos, resumo do que está sendo pedido e uma pergunta de compreensão.
6. **Revisar**: padrão *check answers* do GOV.UK, com "Alterar" em cada linha.
7. **Enviado**: linha do tempo de estados, tempo ativo medido (sem contar a espera simulada) e a lista **"Automático: ok" × "Decisão humana"**.

### Para o analista
- **Fila de casos** e **detalhe do caso** com o parecer separado em automático × humano, mostrando a evidência e a confiança de cada item.
- **Cofre de documentos**: versão do arquivo, classificação, campos extraídos, validade e checklist do que falta.
- **Pergunte ao cofre** (busca em linguagem natural): *"qual o endereço do cliente?"*, *"qual o CPF?"*, *"o que está faltando ou vencido?"*. A resposta sempre traz **a fonte** (documento e versão) e a **confiança**.
- **Decisão sempre humana**: "Aprovar" ou "Pedir novo comprovante". O pedido devolve o caso ao investidor, e o reenvio volta para análise com histórico completo.

### Decisões de UX baseadas em evidências (não em gosto)

**Formato escolhido: assistente conversacional guiado (padrão Nanda/Enem, Maya/Lemonade), com as proteções de um bom formulário.** A Lina faz cada pergunta numa fala, e **os campos e botões ficam dentro da própria fala**. Os perfis de teste aparecem como respostas rápidas. As etapas mais longas foram divididas em duas falas (dados pessoais e declarações), cada resposta vira um balão da pessoa com **"Alterar"**, e a Lina "digita" brevemente antes da próxima pergunta. A lista lateral de etapas e a revisão final em tabela continuam sempre visíveis, e nunca se digita texto livre.

| Decisão | Evidência | Fonte |
|---|---|---|
| Mostrar **por que** cada dado é pedido | Em pesquisa com 7.600 europeus, 92% se dizem preocupados com o uso dos seus dados pelas financeiras, em parte por não entenderem **por que** os dados são necessários. O abandono do onboarding financeiro subiu de 40% (2016) para 68% (2022) | Signicat, *The Battle to Onboard* (2022) |
| **Uma coisa por vez**, em etapas curtas | O GOV.UK recomenda começar com uma pergunta por página: ajuda a entender o que está sendo pedido e funciona melhor para usuários com pouca confiança e no celular | GOV.UK Service Manual / Design System; UK Parliament Design System |
| **Poucos campos visíveis** de cada vez | O número de campos pesa mais no abandono do que o número de etapas. 17% a 18% dos usuários já abandonaram uma compra por processo "longo ou complicado" | Baymard Institute (2024–2025) |
| **Botões e campos guiados**, sem texto livre | Em testes da NN/g, botões e links funcionaram melhor em chatbots quando bem sinalizados. A Intercom defende o híbrido: elementos de formulário dentro da conversa | Nielsen Norman Group; Intercom |
| **Respostas editáveis** ("Alterar") e **revisão final** | Um estudo controlado (JMIR, 2021) achou que o chat **puro** teve pior SUS (57 contra 76) e mais erros, porque era difícil voltar e corrigir. Mitigamos exatamente isso: toda resposta tem "Alterar", e a revisão final segue o padrão *check answers* do GOV.UK | JMIR Human Factors 2021; GOV.UK *Check answers* |
| **Progresso sempre visível**, com etapas fáceis primeiro | Uma meta-análise de 32 experimentos mostrou que barras "rápido → lento" reduzem o abandono e "lento → rápido" aumentam. Começamos por nome e endereço (rápidos) e deixamos documentos para depois | Villar, Callegaro & Yang (2013); Conrad et al. (2010) |
| Mascote guia em **conversa curta**, com o mínimo de dados | É a mesma lógica da Maya, da Lemonade (seguro contratado em ~90 s por chat guiado, uma pergunta por vez), e da Nanda, assistente do Enem/Inep | Lemonade; Inep |

**O que a evidência pede cautela** (e como respondemos): chat puro pode ser mais lento e propenso a erro em contextos formais (JMIR 2021). Por isso: (1) agrupamos campos relacionados em vez de um campo por balão, (2) toda resposta é editável, (3) o estado do sistema fica sempre visível (lista lateral + linha do tempo), (4) a revisão final é estruturada, não conversacional, e (5) a pessoa nunca digita texto livre para "conversar". Os números de fornecedores de formulários (ex.: "+40% de conclusão") **não** foram usados como argumento, por serem dados de marketing.

**Teste interno que já mudou o produto:** num teste da equipe, a caixa "Confirmo o endereço" aparecia bloqueada sem explicação no perfil TESTE-002. Acrescentamos a explicação na própria caixa e uma mensagem de erro específica ("reenvie o comprovante antes de continuar").

### Humano no circuito (*human in the loop*)
A automação **confere e organiza**, e a pessoa **decide**. A automação nunca aprova um cadastro sozinha. O que **não** é verificado automaticamente aparece como tal: identidade real da pessoa, autenticidade dos documentos e coerência da origem dos recursos. Isso segue o princípio de que a decisão final e a responsabilidade ficam com o humano, sem fingir uma análise regulatória real.

---


### Arquitetura e fluxo de execução

```mermaid
flowchart LR
  subgraph Navegador["Navegador (React 18 + Vite + TypeScript + react-i18next PT/EN/ES)"]
    L["Tela inicial<br/>acesso de demonstração em 1 clique"]
    I["Fluxo do investidor<br/>assistente Lina, 8 telas"]
    A["Painel do analista<br/>fila, parecer, cofre"]
  end
  subgraph API["API Node.js 22 + Express (Render)"]
    AU["Autenticação<br/>JWT + bcryptjs, papéis no servidor"]
    ON["Cadastro<br/>validações CPF, CEP, maioridade, e-mail"]
    DOC["Documentos<br/>multer, PDF/JPG/PNG até 5 MB"]
    OCR["Leitura simulada<br/>OCR e classificação por perfil TESTE"]
    CK["Pareceres<br/>automático × humano"]
    VA["Pergunte ao cofre<br/>busca por palavras-chave com fonte"]
  end
  DB[("SQLite (node:sqlite)<br/>usuários, cadastros, eventos, versões")]
  FS[("Disco do servidor<br/>arquivos enviados")]

  L -->|"POST /api/auth/demo"| AU
  I -->|"dados por etapa"| ON
  I -->|"upload e reenvio"| DOC
  DOC --> OCR --> CK
  ON --> CK
  I -->|"Enviar cadastro"| CK
  CK -->|"caso em análise"| A
  A -->|"perguntas ao cofre"| VA
  A -->|"Aprovar ou Pedir novo comprovante"| CK
  CK -->|"pendência: reenviar"| I
  AU --> DB
  ON --> DB
  CK --> DB
  VA --> DB
  DOC --> FS
```

**Como ler:** o investidor responde a Lina tela a tela; cada etapa é validada no servidor. Os documentos passam por uma leitura simulada que alimenta o parecer, separado entre o que a automação conferiu e o que exige uma pessoa. O caso enviado vai para a fila do analista, que consulta o cofre e decide. Se pedir um novo comprovante, o caso volta ao investidor, que reenvia só esse arquivo, e a versão anterior fica guardada. O mesmo servidor Express entrega o frontend compilado e a API, num único serviço do Render (`render.yaml`), com a chave do JWT gerada pelo próprio Render.

## 3. Modelo de domínio

**Estados do cadastro:** `rascunho → enviado → em análise → (pendência ⇄ em análise) → concluído`

**Papéis e acesso (verificado no servidor):**
| Papel | Pode | Não pode |
|---|---|---|
| Investidor | Criar, editar e enviar **o próprio** cadastro; enviar e reenviar documentos; baixar os próprios arquivos | Ver casos de outros, acessar `/api/analyst/*` (→ **403**) |
| Analista | Ver a fila, o detalhe, o cofre e o histórico; perguntar ao cofre; aprovar ou pedir pendência | Editar dados do investidor |

### Matriz de documentos (regras fictícias da demonstração)
| Documento / dado | Finalidade (frase mostrada ao usuário) | Obrigatório | Validade fictícia | Motivo de recusa | Mensagem de reenvio |
|---|---|---|---|---|---|
| Nome completo | Ligar o cadastro ao documento de identidade | Sim | – | Menos de 2 palavras | "Digite nome e sobrenome." |
| CPF | Identificar você e evitar cadastros duplicados | Sim | – | Dígitos verificadores inválidos | "Confira os 11 números do CPF." |
| Data de nascimento | Confirmar que você tem 18 anos ou mais | Sim | – | Menor de idade ou data impossível | "Informe uma data válida (18+)." |
| E-mail | Avisar sobre o andamento (só o formato é conferido) | Sim | – | Formato inválido | "Confira o e-mail." |
| CEP, rua, número | Localizar o endereço que deve bater com o comprovante | Sim | – | Formato ou campo vazio | "Use o formato 00000-000." |
| Documento de identidade | Confirmar quem você é (nome e CPF × ficha) | Sim | Até a data do documento | Ilegível, tipo ou tamanho inválido | "Envie foto nítida, PDF/JPG/PNG até 5 MB." |
| Comprovante de endereço | Confirmar onde você mora | Sim | **90 dias** | Cortado/ilegível, vencido ou endereço divergente | "Não conseguimos ler o endereço. Envie novamente o comprovante completo." |
| Residência fiscal | Regras de investimento no exterior mudam conforme onde você paga impostos | Sim | – | – | – |
| Origem dos recursos | Saber de onde vem o dinheiro; uma pessoa confere se faz sentido | Sim | – | – | Analista pode pedir complemento |

### Tabela tela → dado → motivo
| Tela | Dados pedidos | Por que é pedido | Verificação |
|---|---|---|---|
| 0 · Boas-vindas | Escolha do perfil TESTE | Demonstração com dados inventados | – |
| 1 · Seus dados | Nome, CPF, nascimento, e-mail | Identificar, evitar duplicidade, maioridade, contato | Automática (formato/dígitos/idade) |
| 2 · Endereço | CEP, rua, número | Precisa bater com o comprovante | Automática (formato) + cruzamento |
| 3 · Documentos | Identidade, comprovante | Provar quem é e onde mora | Automática (tipo, tamanho, leitura) |
| 4 · Conferir leitura | Confirmação do que foi lido | Usuário corrige a leitura antes do analista | Usuário + automática (ficha × documento) |
| 5 · Declarações | Residência fiscal, origem, ciência | Regras fiscais, prevenção de fraude, entender o que assina | **Humana** (origem) |
| 6 · Revisar | – | Confiança antes de enviar | – |
| 7 · Enviado | – | Saber o que foi conferido e o que vem depois | Mostra automático × humano |

---

## 4. Como testar (avaliador)

1. Abra a demo e clique em **"Entrar como investidor (perfis TESTE)"**. Cada visitante ganha uma sessão isolada e descartável.
2. Escolha **TESTE-002** para ver o documento ilegível e o reenvio, ou **TESTE-003** para ver a divergência.
3. Conclua o envio, clique em **Sair** e depois em **"Entrar como analista"**. Abra o caso, use **Pergunte ao cofre** e decida.
4. Teste a troca de idioma (PT/EN/ES) e de tema (claro/escuro) no topo.

> ⏱️ A demo roda no plano gratuito do Render: depois de um tempo sem uso, **a primeira abertura pode levar ~50 s** até o servidor acordar. Se demorar demais, use a **versão estática** (link no topo).

---

## 5. Testes realizados

### Testes técnicos (feitos pela equipe)
| Teste | Resultado |
|---|---|
| Build de produção (`npm ci && npm run build`) | ✅ OK |
| Acesso de demo em 1 clique (investidor e analista) | ✅ OK, `200` com token |
| Investidor tentando acessar `/api/analyst/cases` | ✅ **403 forbidden** (proteção no servidor, não só na interface) |
| Sem token em rota protegida | ✅ **401** |
| Outro investidor tentando abrir o cadastro / baixar o documento de um terceiro | ✅ **404** no cadastro, **403** no arquivo |
| Envio com CPF inválido, menor de 18 anos, CEP fora do formato, sem documentos, sem confirmações | ✅ **400** com erro por campo (`cpf`, `nasc_underage`, `cep`, `missing_both`, `confirm_readings`…); a interface mostra a correção no campo |
| Upload de 6 MB / arquivo .txt | ✅ `file_too_large` / `unsupported_type` |
| TESTE-002: comprovante v1 → `unreadable_address`; reenvio → v2 lida (94%), v1 preservada | ✅ OK |
| TESTE-003: divergência ficha × comprovante (endereço lido ≠ ficha) → marcada para revisão humana | ✅ OK (regra em `computeChecks`) |

### Teste com pessoas (o que foi feito, sem exagero)
**Teste interno (1 pessoa da equipe, sem conhecimento prévio do fluxo conversacional):**
| Código | Perfil | O que aconteceu | O que mudamos |
|---|---|---|---|
| E01 (equipe) | Membro da equipe responsável pela apresentação, sem participar do código | No TESTE-002, a caixa "Confirmo que o endereço lido está correto" aparecia **desabilitada sem explicação**, e a mensagem de erro pedia para "confirmar as duas leituras", o que era impossível naquele momento | Explicação na própria caixa ("disponível depois que você reenviar o comprovante") + erro específico ("reenvie o comprovante antes de continuar") |
| E01 (equipe) | Mesmo teste, versão anterior da interface | A interface parecia um formulário comum, e não um assistente | Redesenho para o padrão de assistente (campos dentro da fala da Lina, respostas rápidas, respostas editáveis) |

**Bug encontrado em teste e corrigido:** a data de nascimento aparecia um dia antes (14/05 → 13/05) por causa do fuso horário (`new Date('AAAA-MM-DD')` é lido como UTC). Corrigido em `frontend/src/lib/format.ts`.

**Teste automatizado de ponta a ponta (Playwright)**, rodado a cada mudança de interface, em 1280 px e 390 px (celular): perfil por resposta rápida → CPF inválido (erro dentro da fala) → correção → endereço → documentos → comprovante ilegível → reenvio (v2) → confirmações → declarações em duas falas → revisão → "Alterar E-mail" (abre a fala certa) → envio → analista. Resultado: fluxo completo, **0 erros de JavaScript**.

**Teste com 3 pessoas de fora da equipe (05/12/2026)**, sem conhecimento de investimento no exterior, cada uma no próprio celular, com o perfil fictício TESTE-002 e o [protocolo](docs/protocolo-de-teste.md) (formulário anônimo, sem dados pessoais):

| Código | Perfil | Concluiu | Tempo ativo | Onde travou | "O que acontece depois?" | "Por que o comprovante?" |
|---|---|---|---|---|---|---|
| P01 | 25–39 anos, já investiu em outros produtos | Sim | 3–4 min | Declarações | Uma pessoa analisa ✅ | Confirmar onde mora ✅ |
| P02 | 40–59 anos, só poupança | Sim | 4–5 min | Nenhuma | Uma pessoa analisa ✅ | **Não sei** ❌ |
| P03 | Menos de 25 anos, nunca investiu | Sim | 3–4 min | Nenhuma | Uma pessoa analisa ✅ | Confirmar onde mora ✅ |

| Métrica | Resultado | Meta |
|---|---|---|
| Conclusão | 3 de 3 (100%), todos no celular | 100% |
| Tempo ativo | Todos abaixo de 5 min (2 entre 3–4 min, 1 entre 4–5 min) | Até 5 min |
| Entendeu que uma pessoa decide | 3 de 3 | Maioria |
| Entendeu o que fazer com o comprovante ilegível | 3 de 3, "na hora" | Maioria |
| Entendeu por que o comprovante é pedido | 2 de 3 | Maioria |
| Facilidade (SEQ, 1–7) | 7, 7, 7 | ≥ 5,5 |
| UMUX-Lite (2 itens, 1–7) | 7 em todos os itens; SUS estimado ≈ 88 | ≥ 68 |
| Explicar cada dado deu mais segurança (1–5) | 5, 5, 5 | — |
| Faria um cadastro real assim | 3 de 3 "sim" | — |

**O que mudamos a partir do teste:**
| Achado | Mudança |
|---|---|
| P02 não soube dizer por que o comprovante é pedido: o motivo existia, mas só em letra pequena embaixo do campo | A Lina agora diz o motivo na própria fala: "A identidade confirma quem você é, e o comprovante confirma onde você mora" (PT, EN e ES) |
| P01 travou em Declarações; "residência fiscal" é termo técnico | Explicação em linguagem simples: "É o país onde você declara imposto de renda. Se você só declara no Brasil, escolha 'Só no Brasil'" |

**Limites deste teste:** são só 3 pessoas, recrutadas pela própria equipe, e as notas máximas em todas as escalas indicam efeito teto e provável simpatia. Por isso tratamos as notas de facilidade como sinal, não como prova. As perguntas de compreensão e as etapas em que as pessoas travaram são os dados mais úteis, e foram elas que mudaram o produto. Ninguém tinha 60 anos ou mais nem já tinha investido fora do país: esses são os próximos perfis a testar, antes e depois das mudanças.

## 6. Limitações (com honestidade)
- **OCR, API de verificação e classificação são simulados** (determinísticos, por perfil TESTE). Não há leitura real de imagem nem consulta a bases externas.
- A **busca em linguagem natural** do cofre usa regras de palavras-chave (PT/EN/ES), não um modelo de linguagem. Perguntas fora desses padrões retornam "não encontrado".
- A classificação do cofre cobre identidade e comprovante. **Contrato/termo** ainda não é um documento classificado no cofre.
- Demo no plano gratuito: o servidor dorme e o disco é **efêmero**, então os casos de teste somem quando o servidor reinicia (os usuários demo são recriados automaticamente).
- O nível difícil (agente de parecer com fontes fictícias, prova de atributos e testes automatizados) **não foi implementado**.
- Nada aqui é análise regulatória, jurídica ou de compliance real.

## 7. Dados fictícios e privacidade
- Apenas os perfis TESTE inventados e contas de visitante geradas automaticamente (`visitante-xxxx@demo.teste`).
- Quem acessa: o investidor vê só o próprio caso, e o analista vê os casos da demo.
- Como apagar: botão **"Recomeçar demonstração"**, ou remover `backend/data/` e `backend/uploads/`. No Render, tudo é apagado a cada reinício.

---

## 8. Como rodar localmente

Pré-requisito: **Node.js ≥ 22.5** (usa o módulo nativo `node:sqlite`).

```bash
npm install     # instala backend + frontend (workspaces)
npm run dev     # API (porta 4000) + frontend (porta 5173)
```
Abra **http://localhost:5173**.

**Produção / deploy:**
```bash
npm run build   # gera frontend/dist
npm start       # backend serve API + frontend em http://localhost:4000
```
Deploy no Render: o arquivo `render.yaml` já configura tudo (*New → Blueprint → este repositório*).

| Comando | Descrição |
| --- | --- |
| `npm run dev` | API + frontend com hot reload |
| `npm run build` | Build de produção do frontend |
| `npm start` | Backend (serve também o build) |
| `npm run seed` | Recria os usuários de demonstração |

**Credenciais fictícias** (senha `glina123`): `analista@glina.demo`, `marina@exemplo.teste`, `rafael@exemplo.teste`, `ana@exemplo.teste`. Na demo, prefira os botões de um clique.

### Estrutura
```
backend/src/   index.js (Express) · config.js · db.js (SQLite) · domain.js (validações, OCR simulado,
               parecer automático × humano, cofre) · auth.js (JWT, papéis) · service.js · seed.js
               routes/ auth · onboarding (investidor) · analyst · documents (download protegido)
frontend/src/  pages/investor (fluxo) · pages/analyst (fila + caso) · components · i18n (pt, en, es)
```

### API (resumo)
| Método | Rota | Papel | Descrição |
| --- | --- | --- | --- |
| POST | `/api/auth/demo` | – | acesso de demonstração em 1 clique `{role}` |
| POST | `/api/auth/login` · `/register` | – | login / cadastro |
| GET/POST | `/api/onboarding` | investidor | lista / cria cadastro |
| PATCH | `/api/onboarding/:id` | dono | atualiza campos |
| POST | `/api/onboarding/:id/documents` | dono | upload (multipart) |
| POST | `/api/onboarding/:id/submit` | dono | valida e envia |
| POST | `/api/onboarding/:id/resend` | dono | reenvio de comprovante |
| GET | `/api/analyst/cases` · `/cases/:id` | analista | fila / detalhe |
| POST | `/api/analyst/cases/:id/decide` | analista | `{action: 'ok' \| 'pend'}` |
| POST | `/api/analyst/cases/:id/ask` | analista | pergunte ao cofre |
| GET | `/api/documents/:docId/file` | dono/analista | download protegido |

---

## 9. Tecnologias e licenças de terceiros
| Componente | Versão | Licença |
|---|---|---|
| React, React DOM | 18.3 | MIT |
| React Router DOM | 7.18 | MIT |
| i18next, react-i18next | 27.2 / 18.0 | MIT |
| Vite, @vitejs/plugin-react | 8.4 / 6.3 | MIT |
| TypeScript | 5.9 | Apache-2.0 |
| Express, cors, multer, jsonwebtoken, bcryptjs | – | MIT |
| dotenv | 16.6 | BSD-2-Clause |
| concurrently (dev) | 9.2 | MIT |
| SQLite (`node:sqlite`, nativo do Node.js) | – | Node.js (MIT) / SQLite (domínio público) |

As demais dependências transitivas são MIT, ISC, BSD ou Apache-2.0. **Observação de transparência:** a ferramenta de build Vite usa, de forma transitiva e só em tempo de build, o `lightningcss` (MPL-2.0). Ele **não é distribuído** no código da aplicação nem no bundle servido ao usuário.

**Mascote Lina:** imagens do *Lina kit Hacklab Glina*, fornecido pela organização (Glina) para uso nos projetos do evento, com proporções e cores mantidas.

**Código da equipe:** autoria da equipe, submetido nos termos do Edital nº 01/2026 – Hacklab Glina (item 13: cessão ou licença à Glina). Por isso **não** aplicamos licença aberta ao código próprio.

## 10. Uso de inteligência artificial
Usamos IA generativa como ferramenta de apoio, com revisão e decisão da equipe em cada etapa.

- **Claude (Anthropic)**: apoio na refatoração do frontend (redesenho visual e fluxo em formato de assistente), no acesso de demonstração em um clique, na configuração de deploy (`render.yaml`), na revisão de segurança da configuração, na redação do README e da documentação, na pesquisa de referências de UX e na análise do edital e do enunciado.

**Decisões da equipe:** escolha do desafio; MVP inicial (frontend, backend e regras de negócio); adoção do fluxo em formato de assistente inspirado no Enem/Inep; exigência de que cada escolha de UX tivesse base em pesquisa de mercado; definição do que é automático e do que é decisão humana; teste interno e correções a partir dele; decisão de não inventar resultados de teste.

Todo o código foi executado e testado pela equipe (testes documentados na seção 5). As imagens da Lina vêm do kit oficial do evento.

## 11. Referências consultadas (28/10/2026, via guia do desafio)
- W3C WAI · Formulários acessíveis — https://www.w3.org/WAI/tutorials/forms/
- GOV.UK Design System · Check answers — https://design-system.service.gov.uk/patterns/check-answers/
- ANPD · Guia de segurança da informação para agentes de pequeno porte
- OWASP · Authorization Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
